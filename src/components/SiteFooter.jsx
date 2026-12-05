import { IconFlask } from './Icons.jsx';
import { OFFICIAL_YOUTUBE_CHANNEL_URL, OFFICIAL_TEACHER_ZALO_GROUP_URL } from '../lib/youtubeService.js';
import './site-footer.css';

/* ============================================================
   SiteFooter — Footer xanh Royal Cobalt bo góc trên + Watermark ELEC AI
   ============================================================ */
export default function SiteFooter() {
  return (
    <footer className="sf">
      <div className="sf-watermark" aria-hidden="true">ELEC AI</div>

      <div className="sf-inner">
        <div className="sf-grid">
          {/* Cột 1: Thương hiệu, Kết nối & Chứng nhận */}
          <div className="sf-brand-col">
            <a href="/" className="sf-brand-row">
              <span className="sf-logo-wrap">
                <img src="/img/logo-96.webp" alt="ELEC AI" width={30} height={30} className="sf-logo" loading="lazy" />
              </span>
              <span className="sf-brand-name">
                <b>ELEC</b><em>AI</em>
              </span>
            </a>

            <p className="sf-desc">
              Nền tảng học tập, trợ lý AI giải bài từng bước và phòng thi ảo Khoa học Tự nhiên (Lý · Hóa · Sinh) chuẩn GDPT 2018 tại <strong>elecai.id.vn</strong>.
            </p>

            <div className="sf-connect">
              <span>KẾT NỐI VỚI ELEC AI</span>
              <div className="sf-social-row">
                <a href={OFFICIAL_YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener noreferrer" aria-label="YouTube ELEC AI" title="YouTube ELEC AI">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" /></svg>
                </a>
                <a href="https://www.facebook.com/nguyentheduytk" target="_blank" rel="me noopener noreferrer" aria-label="Facebook Nhà sáng lập" title="Facebook Nhà sáng lập">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4a22 22 0 0 0-2.5-.1c-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7V22h3.3z" /></svg>
                </a>
                <a href={OFFICIAL_TEACHER_ZALO_GROUP_URL} target="_blank" rel="noopener noreferrer" aria-label="Nhóm Zalo Giáo viên" title="Nhóm Zalo Giáo viên">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z" /></svg>
                </a>
                <a href="/nha-sang-lap" aria-label="Hồ sơ Nhà sáng lập" title="Hồ sơ Nhà sáng lập">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 20c1.6-3.6 4.5-5 8-5s6.4 1.4 8 5" /></svg>
                </a>
              </div>
            </div>

            <a href="/nha-sang-lap#founder-awards" className="sf-trust-badge">
              <span className="sf-trust-dot" aria-hidden="true" />
              <span>Giải Ba Khởi nghiệp Hưng Yên 2026</span>
            </a>
          </div>

          {/* 5 Cột liên kết SEO giữ nguyên 100% */}
          <div className="sf-col">
            <h4>Học online &amp; AI</h4>
            <a href="/hoc-online-mien-phi">Học online miễn phí</a>
            <a href="/ai-giao-duc">AI trong giáo dục</a>
            <a href="/gia-su-ai">Gia sư AI 24/7</a>
            <a href="/giai-bai-tap-bang-ai">Giải bài tập bằng AI</a>
            <a href="/app-giai-bai-tap-bang-camera">Chụp ảnh giải bài tập</a>
            <a href="/tro-ly-ai-giai-hoa">AI Giải Hóa từng bước</a>
          </div>

          <div className="sf-col">
            <h4>Giáo viên &amp; Khảo thí</h4>
            <a href="/tron-de-trac-nghiem">Trộn đề Word A4</a>
            <a href="/so-sanh-phan-mem-tron-de-cham-thi">So sánh phần mềm trộn đề</a>
            <a href="/phan-mem-tao-de-thi">Phần mềm tạo đề AI</a>
            <a href="/cham-bai-trac-nghiem-tu-dong">Chấm phiếu OMR camera</a>
            <a href="/cho-giao-vien">LMS &amp; Quản lý lớp học</a>
            <a href="/bang-phan-tuong-tac">Bảng phấn tương tác</a>
          </div>

          <div className="sf-col">
            <h4>Ôn thi THPT &amp; ĐH</h4>
            <a href="/de-thi-thpt-quoc-gia-2026">Đề thi THPTQG 2026</a>
            <a href="/de-thi">Kho 66+ Đề thi 3 phần</a>
            <a href="/tinh-diem-tot-nghiep-thpt-2026">Tính điểm tốt nghiệp 50-50</a>
            <a href="/diem-chuan">Điểm chuẩn 105 Trường ĐH</a>
            <a href="/luyen-thi-thpt-quoc-gia">Luyện thi THPT Quốc gia</a>
            <a href="/phong-thi-ao">Phòng thi ảo bấm giờ</a>
          </div>

          <div className="sf-col">
            <h4>Kho công cụ KHTN</h4>
            <a href="/bang-hoa-tri-nguyen-tu-khoi">Bảng hóa trị &amp; NTK</a>
            <a href="/bang-tuan-hoan">Bảng tuần hoàn 118 NT</a>
            <a href="/can-bang-phuong-trinh-hoa-hoc">Cân bằng PTHH tự động</a>
            <a href="/cong-thuc">Sổ tay Công thức 2026</a>
            <a href="/phuong-trinh">65+ Phương trình Hóa</a>
            <a href="/kien-thuc">125 Chuyên đề THPT</a>
          </div>

          <div className="sf-col">
            <h4>Giới thiệu &amp; Pháp lý</h4>
            <a href="/cong-dong">Cộng đồng hỏi đáp</a>
            <a href="/gioi-thieu">Giới thiệu ELEC AI</a>
            <a href="/nha-sang-lap">Hồ sơ Nhà sáng lập</a>
            <a href="/nha-sang-lap#founder-press">Báo chí &amp; .edu.vn</a>
            <a href="/chinh-sach-bao-mat">Chính sách bảo mật</a>
            <a href="/dieu-khoan-su-dung">Điều khoản sử dụng</a>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="sf-bot">
          <small className="sf-copy">
            © 2026 ELEC Science AI. All rights reserved. · Sáng lập:{' '}
            <a href="/nha-sang-lap">Nguyễn Thế Duy (Duy TK)</a> ·{' '}
            <a href="/nha-sang-lap#founder-copyright">Chứng thực SHA-256</a>
          </small>
          <small className="sf-made">
            Made with <IconFlask size={13} style={{ color: '#7dd3fc' }} /> in Vietnam
          </small>
        </div>
      </div>
    </footer>
  );
}
