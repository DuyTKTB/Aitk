// ============================================================
// SePay Webhook — Tự động cộng credits khi nhận chuyển khoản
// Deploy: supabase functions deploy sepay-webhook
// ============================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SEPAY_API_KEY = Deno.env.get('SEPAY_API_KEY') || ''
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || ''
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''

// Bảng quy đổi (phải khớp với CREDIT_PACKAGES ở frontend)
const CREDIT_PACKAGES = {
  10000: 10000,
  25000: 25000,
  30000: 30000,
  50000: 50000,
  60000: 60000,
  100000: 100000,
  200000: 220000,
  500000: 600000,
}

function calculateCredits(amountVnd) {
  if (CREDIT_PACKAGES[amountVnd]) return CREDIT_PACKAGES[amountVnd]
  return Math.floor(amountVnd)
}

function constantTimeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder()
  const ab = enc.encode(a)
  const bb = enc.encode(b)
  if (ab.length !== bb.length) return false
  let diff = 0
  for (let i = 0; i < ab.length; i += 1) {
    diff |= ab[i] ^ bb[i]
  }
  return diff === 0
}

Deno.serve(async (req) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': 'https://www.elecai.id.vn',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      },
    })
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ success: false, message: 'Method Not Allowed' }),
      { status: 405, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // ========== 1. Xác thực API Key từ SePay (FAIL-CLOSED bắt buộc!) ==========
  if (!SEPAY_API_KEY) {
    console.error('[webhook] SEPAY_API_KEY chưa được cấu hình — từ chối toàn bộ request!')
    return new Response(
      JSON.stringify({ success: false, message: 'Webhook secret not configured' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    )
  }

  const authHeader = req.headers.get('Authorization') || ''
  if (!constantTimeEqual(authHeader, `Apikey ${SEPAY_API_KEY}`)) {
    console.warn('[webhook] Unauthorized request')
    return new Response(
      JSON.stringify({ success: false, message: 'Unauthorized' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // ========== 2. Parse payload từ SePay ==========
  let data
  try {
    data = await req.json()
  } catch {
    return new Response(
      JSON.stringify({ success: false, message: 'Invalid JSON' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  const {
    id: sepayTxId,
    transferType,
    transferAmount,
    content,
    code,
  } = data

  console.log(`[webhook] Nhận giao dịch: type=${transferType}, amount=${transferAmount}, content=${content}`)

  // Chỉ xử lý tiền VÀO
  if (transferType !== 'in') {
    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // ========== 3. Bóc tách order_code ==========
  // Format nội dung CK: "ELEC ABC123"
  const match = (content || '').match(/ELEC\s+([A-Z0-9]{4,})/i)
  const orderCode = match?.[1]?.toUpperCase() || code?.toUpperCase() || ''

  if (!orderCode) {
    console.warn('[webhook] Không tìm thấy order code trong:', content)
    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )
  }

  console.log(`[webhook] Order code: ${orderCode}`)

  // ========== 4. Xử lý nghiệp vụ ==========
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

  // Tìm đơn hàng pending
  const { data: order, error: orderErr } = await supabase
    .from('payment_orders')
    .select('*')
    .eq('order_code', orderCode)
    .eq('status', 'pending')
    .maybeSingle()

  if (orderErr || !order) {
    console.warn('[webhook] Không tìm order:', orderCode, orderErr?.message)
    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // Idempotency: đã xử lý rồi thì bỏ qua
  if (order.status === 'paid') {
    console.log('[webhook] Order đã paid, skip')
    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // Kiểm tra số tiền hợp lệ (cho phép chênh 1.000đ do phí CK)
  const numericAmount = Number(transferAmount)
  if (!Number.isFinite(numericAmount) || numericAmount <= 0 || numericAmount < order.amount_vnd - 1000) {
    console.warn(`[webhook] Số tiền không khớp: nhận ${transferAmount}, cần ${order.amount_vnd}`)
    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // ========== 5. Khóa đơn nguyên tử TRƯỚC khi cộng credits (chống race-condition cộng 2 lần) ==========
  const { data: claimedOrder, error: claimErr } = await supabase
    .from('payment_orders')
    .update({
      status: 'paid',
      paid_at: new Date().toISOString(),
      sepay_tx_id: String(sepayTxId || ''),
    })
    .eq('id', order.id)
    .eq('status', 'pending')
    .select('id, user_id, amount_vnd')
    .maybeSingle()

  if (claimErr || !claimedOrder) {
    console.log('[webhook] Order đã được xử lý bởi request khác, bỏ qua:', orderCode)
    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // ========== 6. Tính credits ĐỘC LẬP từ số tiền thực nhận trên server (không tin order.credits từ client) ==========
  const creditsToAdd = calculateCredits(Math.round(numericAmount))

  const { error: creditErr } = await supabase.rpc('add_credits', {
    p_user_id: claimedOrder.user_id,
    p_amount: creditsToAdd,
    p_type: 'purchase',
    p_description: `Nạp ${Math.round(numericAmount).toLocaleString()}đ → +${creditsToAdd} điểm`,
    p_order_id: claimedOrder.id,
  })

  if (creditErr) {
    console.error('[webhook] Lỗi cộng credits, hoàn trạng thái pending:', creditErr)
    await supabase
      .from('payment_orders')
      .update({ status: 'pending', paid_at: null, sepay_tx_id: null })
      .eq('id', claimedOrder.id)
    return new Response(
      JSON.stringify({ success: false }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }

  console.log(`[webhook] ✅ Thành công: user=${claimedOrder.user_id}, +${creditsToAdd} credits`)

  return new Response(
    JSON.stringify({ success: true }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  )
})
