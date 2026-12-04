-- ============================================================
-- 009_security_hardening.sql — Siết bảo mật hệ thống Credit & Payment Orders
-- ============================================================
-- Mục tiêu:
--  1. Chống giả mạo `add_credits` từ phía client (chỉ cho phép service_role
--     cấp loại 'purchase', giới hạn định mức & cooldown server cho daily_free/
--     signup_bonus/refund, cấm truyền số dương với ai_text/ai_image).
--  2. Chống thao túng cột `credits` khi client INSERT vào `payment_orders`
--     (trigger luôn tính lại số credit chuẩn trên server từ `amount_vnd`).
--  3. Cố định `SET search_path = public` cho hàm SECURITY DEFINER.
-- ============================================================

CREATE OR REPLACE FUNCTION public.calc_server_credits_for_vnd(p_amount_vnd INTEGER)
RETURNS INTEGER AS $$
BEGIN
  IF p_amount_vnd IS NULL OR p_amount_vnd <= 0 THEN
    RETURN 0;
  END IF;
  RETURN CASE p_amount_vnd
    WHEN 10000  THEN 10000
    WHEN 25000  THEN 25000
    WHEN 30000  THEN 30000
    WHEN 50000  THEN 50000
    WHEN 60000  THEN 60000
    WHEN 100000 THEN 100000
    WHEN 200000 THEN 220000
    WHEN 500000 THEN 600000
    ELSE p_amount_vnd
  END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Trigger bảo vệ payment_orders: không tin cột `credits` hoặc `status` từ client
CREATE OR REPLACE FUNCTION public.enforce_payment_order_integrity()
RETURNS TRIGGER AS $$
DECLARE
  v_jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', true), '');
BEGIN
  IF v_jwt_role <> 'service_role' THEN
    IF NEW.amount_vnd IS NULL OR NEW.amount_vnd < 1000 OR NEW.amount_vnd > 50000000 THEN
      RAISE EXCEPTION 'Invalid amount_vnd';
    END IF;
    NEW.status := 'pending';
    NEW.paid_at := NULL;
    NEW.sepay_tx_id := NULL;
    NEW.credits := public.calc_server_credits_for_vnd(NEW.amount_vnd);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_payment_orders_integrity ON public.payment_orders;
CREATE TRIGGER trg_payment_orders_integrity
  BEFORE INSERT ON public.payment_orders
  FOR EACH ROW EXECUTE FUNCTION public.enforce_payment_order_integrity();

-- Hàm add_credits tăng cường bảo mật (tương thích ngược với webhook & client hiện tại)
CREATE OR REPLACE FUNCTION public.add_credits(
  p_user_id TEXT,
  p_amount INTEGER,
  p_type TEXT,
  p_description TEXT DEFAULT NULL,
  p_order_id UUID DEFAULT NULL
) RETURNS INTEGER AS $$
DECLARE
  v_new_balance INTEGER;
  v_jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', true), '');
  v_is_admin BOOLEAN := FALSE;
  v_last_free TIMESTAMPTZ;
  v_has_signup BOOLEAN;
  v_has_recent_spend BOOLEAN;
BEGIN
  IF p_user_id IS NULL OR length(trim(p_user_id)) = 0 THEN
    RAISE EXCEPTION 'Invalid user_id';
  END IF;
  IF p_amount IS NULL OR p_amount = 0 THEN
    RAISE EXCEPTION 'Invalid credit amount';
  END IF;

  -- Kiểm tra quyền admin từ JWT claim (khi bật Third-Party Auth Firebase)
  BEGIN
    v_is_admin := COALESCE((current_setting('request.jwt.claims', true)::jsonb ->> 'admin')::boolean, false);
  EXCEPTION WHEN OTHERS THEN
    v_is_admin := FALSE;
  END;

  -- 1. Nạp tiền thật ('purchase'): TUYỆT ĐỐI CHỈ service_role (SePay Webhook)
  IF p_type = 'purchase' AND v_jwt_role <> 'service_role' THEN
    RAISE EXCEPTION 'Forbidden: purchase credits can only be granted by server webhook';
  END IF;

  -- 2. Trừ điểm dùng AI ('ai_text', 'ai_image'): chỉ cho phép số âm
  IF p_type IN ('ai_text', 'ai_image') AND p_amount > 0 THEN
    RAISE EXCEPTION 'Invalid amount: AI usage must deduct credits';
  END IF;

  -- 3. Điểm danh hàng ngày ('daily_free'): giới hạn <= 50 và cooldown >= 20 giờ trên DB
  IF p_type = 'daily_free' AND v_jwt_role <> 'service_role' THEN
    IF p_amount < 1 OR p_amount > 50 THEN
      RAISE EXCEPTION 'Invalid daily_free amount';
    END IF;
    SELECT last_free_at INTO v_last_free FROM public.user_credits WHERE user_id = p_user_id;
    IF v_last_free IS NOT NULL AND v_last_free > NOW() - INTERVAL '20 hours' THEN
      RAISE EXCEPTION 'Daily free already claimed recently';
    END IF;
  END IF;

  -- 4. Quà đăng ký mới ('signup_bonus'): tối đa 100 và chỉ 1 lần duy nhất cho mỗi user
  IF p_type = 'signup_bonus' AND v_jwt_role <> 'service_role' THEN
    IF p_amount < 1 OR p_amount > 100 THEN
      RAISE EXCEPTION 'Invalid signup_bonus amount';
    END IF;
    SELECT EXISTS(
      SELECT 1 FROM public.credit_transactions
      WHERE user_id = p_user_id AND type = 'signup_bonus'
    ) INTO v_has_signup;
    IF v_has_signup THEN
      RAISE EXCEPTION 'Signup bonus already granted';
    END IF;
  END IF;

  -- 5. Hoàn tiền AI lỗi ('refund'): tối đa 5000 và phải có giao dịch tiêu thụ AI trong 15 phút gần nhất
  IF p_type = 'refund' AND v_jwt_role <> 'service_role' THEN
    IF p_amount < 1 OR p_amount > 5000 THEN
      RAISE EXCEPTION 'Invalid refund amount';
    END IF;
    SELECT EXISTS(
      SELECT 1 FROM public.credit_transactions
      WHERE user_id = p_user_id
        AND type IN ('ai_text', 'ai_image')
        AND amount < 0
        AND created_at > NOW() - INTERVAL '15 minutes'
    ) INTO v_has_recent_spend;
    IF NOT v_has_recent_spend THEN
      RAISE EXCEPTION 'No recent AI spend eligible for refund';
    END IF;
  END IF;

  -- 6. Admin cộng/trừ thủ công: yêu cầu service_role hoặc JWT claim admin = true (khi đã bật Third-Party Auth)
  IF p_type IN ('admin_grant', 'admin_deduct') AND v_jwt_role <> 'service_role' AND NOT v_is_admin THEN
    IF v_jwt_role = 'authenticated' THEN
      RAISE EXCEPTION 'Forbidden: admin privilege required';
    END IF;
  END IF;

  -- Upsert user_credits nguyên tử
  INSERT INTO public.user_credits (user_id, balance, total_earned, total_spent, last_free_at)
  VALUES (
    p_user_id,
    GREATEST(0, p_amount),
    CASE WHEN p_amount > 0 THEN p_amount ELSE 0 END,
    CASE WHEN p_amount < 0 THEN ABS(p_amount) ELSE 0 END,
    CASE WHEN p_type = 'daily_free' THEN NOW() ELSE NULL END
  )
  ON CONFLICT (user_id) DO UPDATE SET
    balance = GREATEST(0, public.user_credits.balance + p_amount),
    total_earned = CASE
      WHEN p_amount > 0 THEN public.user_credits.total_earned + p_amount
      ELSE public.user_credits.total_earned
    END,
    total_spent = CASE
      WHEN p_amount < 0 THEN public.user_credits.total_spent + ABS(p_amount)
      ELSE public.user_credits.total_spent
    END,
    last_free_at = CASE
      WHEN p_type = 'daily_free' THEN NOW()
      ELSE public.user_credits.last_free_at
    END
  RETURNING balance INTO v_new_balance;

  INSERT INTO public.credit_transactions (user_id, amount, type, description, order_id)
  VALUES (p_user_id, p_amount, p_type, p_description, p_order_id);

  RETURN v_new_balance;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
