-- ============================================================
-- 010_fix_add_credits_overload.sql
-- Sửa lỗi: "Could not choose the best candidate function between:
--   public.add_credits(p_user_id text, p_amount integer, p_type text, p_description text)
--   public.add_credits(p_user_id text, p_amount integer, p_type text, p_description text, p_order_id uuid)"
--
-- Nguyên nhân: trên database tồn tại 2 phiên bản (overload) của add_credits.
-- Bản 5 tham số có p_order_id DEFAULT NULL, nên khi client gọi với 4 tham số
-- PostgREST/Postgres không biết chọn hàm nào → lỗi trừ ELEC Credit.
--
-- Cách sửa: xóa bản 4 tham số cũ, chỉ giữ bản 5 tham số chuẩn (009_security_hardening).
-- Bản 5 tham số vẫn nhận lời gọi 4 tham số nhờ p_order_id DEFAULT NULL.
-- ============================================================

DROP FUNCTION IF EXISTS public.add_credits(text, integer, text, text);

-- Báo PostgREST nạp lại schema cache ngay để hết lỗi mà không cần restart
NOTIFY pgrst, 'reload schema';
