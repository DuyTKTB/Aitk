/* ============================================================
   ElecAiAgentSidebar.jsx — Thanh Trợ lý AI Agent Gắn Cạnh Phải Toàn Trang
   - Luôn bám theo mọi trang sau đăng nhập (đọc ngữ cảnh "Đang xem: ...")
   - Hỗ trợ đầy đủ năng lực AI Agent:
     • Điều hướng trang trực tiếp (Phòng thi ảo, Lộ trình, Sổ lỗi sai, Bảng tuần hoàn, Lab...)
     • Tự động lập Kế hoạch tuần 7 ngày & thêm nhiệm vụ hôm nay (weeklyPlanService)
     • Quét Sổ lỗi sai trực tiếp (wrongQuestionService)
     • Cân bằng PTHH tất định (chemBalance) & công cụ khoa học (scientificTools)
     • Bật phiên Pomodoro tập trung (focusSessionStore)
     • Giải bài tập từ ảnh dán Ctrl+V hoặc tải lên (Gemini Vision)
     • Đồng bộ lịch sử đoạn chat với Cột 3 PetWidget (cs-elec-companion-sessions)
   ============================================================ */

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import { useLiveStreak } from '../hooks.js';
import { askAI } from '../lib/ai.js';
import { runWithCredit } from '../lib/creditService.js';
import { MarkdownLike } from './ChatMarkdown.jsx';
import { focusSession } from '../lib/focusSessionStore.js';
import { getUserAspirationsState } from '../lib/aspirationService.js';
import { getUserProfile, USER_PROFILE_CHANGE_EVENT } from '../lib/userProfileService.js';
import { getWrongQuestions } from '../lib/wrongQuestionService.js';
import { runScientificTools } from '../lib/scientificTools.js';
import { balanceEquation } from '../lib/chemBalance.js';
import { findAppGuideAnswer } from '../lib/appGuideKnowledge.js';
import { getStudentElo, loadTargetUniversity } from '../lib/studentAnalytics.js';
import {
  getWeeklyPlan,
  addWeeklyTask,
  generateAiWeeklyPlan,
  getCurrentDayIndex,
} from '../lib/weeklyPlanService.js';
import { ELEC_SRC } from './PetSkins.jsx';
import '../styles/elec-ai-agent-sidebar.css';

/* 4 phong cách AI Agent */
const AGENT_PERSONAS = [
  { id: 'gentle', label: 'ELEC AI Dịu dàng', short: 'Dịu dàng', desc: 'Ân cần, giải thích dễ hiểu từng bước' },
  { id: 'tactical', label: 'ELEC AI Chiến thần', short: 'Chiến thần', desc: 'Tối ưu tốc độ, mẹo bấm Casio, tránh bẫy' },
  { id: 'socratic', label: 'ELEC AI Socratic', short: 'Socratic', desc: 'Gợi mở tư duy bản chất, không chép đáp án' },
  { id: 'strict', label: 'ELEC AI Nghiêm khắc', short: 'Nghiêm khắc', desc: 'Kỷ luật, chỉ thẳng lỗi sai & khắc phục' },
];

/* Ngữ cảnh theo từng trang (tên hiển thị "Đang xem: ..." + 3 gợi ý mở đầu chuẩn từng trang) */
const PAGE_AGENT_META = {
  home: {
    title: 'Trang chủ học tập',
    suggestions: [
      { label: 'Lập kế hoạch học 7 ngày theo mục tiêu', prompt: 'Lập kế hoạch 7 ngày theo mục tiêu cho mình' },
      { label: 'Phân tích Sổ lỗi sai & khắc phục', prompt: 'Phân tích Sổ lỗi sai và các câu sai của mình' },
      { label: 'Gợi ý 1 việc vừa sức để bắt đầu ngay', prompt: 'Gợi ý cho mình 1 việc vừa sức trong 20 phút để bắt đầu buổi học hôm nay.' },
    ],
  },
  roadmap: {
    title: 'Lộ trình KHTN',
    suggestions: [
      { label: 'Nên học chương nào trước?', prompt: 'Dựa trên mục tiêu thi THPTQG 2026–2027, mình nên học chương nào trước để chắc nền 7+ nhanh nhất?' },
      { label: 'Gợi ý lộ trình luyện tập tuần này', prompt: 'Lập kế hoạch 7 ngày theo mục tiêu cho mình' },
      { label: 'Môn nào mình đang yếu nhất?', prompt: 'Phân tích Sổ lỗi sai và chỉ ra môn / chuyên đề mình đang yếu nhất cần ưu tiên.' },
    ],
  },
  'virtual-exams': {
    title: 'Phòng thi ảo',
    suggestions: [
      { label: 'Chiến thuật phân bổ 50 phút 3 phần', prompt: 'Chỉ mình chiến thuật phân bổ thời gian tối ưu cho đề 3 phần chuẩn GDPT 2018 (18 TN + 4 Đ/S + 6 TLN) trong 50 phút.' },
      { label: 'Cách tránh mất điểm Phần II Đúng/Sai', prompt: 'Mẹo làm Phần II Trắc nghiệm Đúng/Sai để không bị mất điểm oan từ 1.0 xuống 0.25.' },
      { label: 'Ra nhanh 3 câu luyện phản xạ KHTN', prompt: 'Ra nhanh 3 câu trắc nghiệm KHTN mức độ Thông hiểu – Vận dụng chuẩn THPTQG kèm đáp án ở cuối để mình tự test.' },
    ],
  },
  quiz: {
    title: 'Phòng thi & Luyện đề',
    suggestions: [
      { label: 'Chiến thuật phân bổ 50 phút 3 phần', prompt: 'Chỉ mình chiến thuật phân bổ thời gian tối ưu cho đề 3 phần chuẩn GDPT 2018 trong 50 phút.' },
      { label: 'Cách tránh mất điểm Phần II Đúng/Sai', prompt: 'Mẹo làm Phần II Trắc nghiệm Đúng/Sai để không bị mất điểm oan.' },
      { label: 'Phân tích Sổ lỗi sai của mình', prompt: 'Phân tích Sổ lỗi sai và các câu sai của mình' },
    ],
  },
  'doc-studio': {
    title: 'AI Doc Studio',
    suggestions: [
      { label: 'Cách học Flashcard FSRS nhớ lâu gấp 3', prompt: 'Hướng dẫn mình cách kết hợp tóm tắt PDF, Mindmap và ôn Flashcard FSRS trong Doc Studio hiệu quả nhất.' },
      { label: 'Tạo 5 câu hỏi ôn tập nhanh theo chủ đề', prompt: 'Hãy tạo 5 câu hỏi trắc nghiệm ôn tập ngắn gọn về chủ đề mình sắp nhập (hỏi lại mình chủ đề trước nếu cần).' },
      { label: 'Thêm việc ôn tài liệu vào kế hoạch hôm nay', prompt: 'Thêm nhiệm vụ Ôn tập Flashcard trên AI Doc Studio 20 phút vào kế hoạch hôm nay' },
    ],
  },
  notebook: {
    title: 'Sổ tay lỗi sai',
    suggestions: [
      { label: 'Quét & phân tích toàn bộ Sổ lỗi sai', prompt: 'Phân tích Sổ lỗi sai và các câu sai của mình' },
      { label: 'Thêm nhiệm vụ chữa 5 câu sai hôm nay', prompt: 'Thêm nhiệm vụ Chữa và làm lại 5 câu trong Sổ lỗi sai vào lịch hôm nay' },
      { label: 'Quy trình 3 bước đọc đề hết sai vặt', prompt: 'Chỉ mình quy trình đọc đề 3 bước để hết lỗi đọc thiếu đề và nhầm từ khóa phủ định.' },
    ],
  },
  table: {
    title: 'Bảng tuần hoàn 118 NT',
    suggestions: [
      { label: 'Quy luật biến đổi bán kính & độ âm điện', prompt: 'Tóm tắt cực dễ nhớ quy luật biến đổi bán kính nguyên tử, độ âm điện và tính kim loại – phi kim trong bảng tuần hoàn.' },
      { label: 'Các ngoại lệ cấu hình e hay ra thi', prompt: 'Liệt kê các nguyên tố có ngoại lệ cấu hình electron (Cr, Cu...) hay ra trong đề thi THPTQG.' },
      { label: 'Cân bằng nhanh 1 phương trình Hóa học', prompt: 'Cân bằng phương trình: Fe + HNO3 -> Fe(NO3)3 + NO + H2O' },
    ],
  },
  balance: {
    title: 'Cân bằng PTHH',
    suggestions: [
      { label: 'Cân bằng mẫu: Fe + HNO3 → Fe(NO3)3 + NO + H2O', prompt: 'Cân bằng phương trình: Fe + HNO3 -> Fe(NO3)3 + NO + H2O' },
      { label: 'Mẹo cân bằng oxi hóa – khử siêu tốc', prompt: 'Chỉ mình mẹo cân bằng phản ứng oxi hóa – khử bằng phương pháp thăng bằng electron trong 30 giây.' },
      { label: 'Các phản ứng Hóa học hay bẫy nhất', prompt: 'Tổng hợp 5 phản ứng Hóa học có điều kiện đặc biệt hay gây bẫy trong đề thi.' },
    ],
  },
  formulas: {
    title: 'Công thức KHTN',
    suggestions: [
      { label: '5 công thức Vật lí 12 hay thi nhất', prompt: 'Tóm tắt 5 công thức Vật lí 12 hay xuất hiện nhất trong đề THPTQG kèm đơn vị SI chuẩn.' },
      { label: '5 công thức Hóa học giải nhanh 30s', prompt: 'Tóm tắt 5 công thức tính nhanh Hóa học (bảo toàn e, bảo toàn khối lượng, mol khí...) dùng nhiều nhất.' },
      { label: 'Công thức Di truyền Sinh học trọng tâm', prompt: 'Tóm tắt ngắn gọn bộ công thức ADN, ARN, phiên mã – dịch mã và quy luật Men-đen.' },
    ],
  },
  analyze: {
    title: 'Phân tích Hợp chất',
    suggestions: [
      { label: 'Bảng màu kết tủa & khí nhận biết nhanh', prompt: 'Lập bảng gọn màu sắc các kết tủa và khí đặc trưng dùng để nhận biết ion vô cơ.' },
      { label: 'Nhận biết anđehit, ancol, axit cacboxylic', prompt: 'So sánh nhanh thuốc thử nhận biết ancol, phenol, anđehit và axit cacboxylic.' },
      { label: 'Mở Bảng tuần hoàn nguyên tố', prompt: 'Mở bảng tuần hoàn' },
    ],
  },
  admission: {
    title: 'Tra cứu điểm chuẩn ĐH',
    suggestions: [
      { label: 'Chiến thuật xếp nguyện vọng an toàn', prompt: 'Hướng dẫn mình cách chia 3 nhóm nguyện vọng (Ước mơ – Vừa sức – An toàn) khi đăng ký xét tuyển Đại học.' },
      { label: 'Đánh giá mục tiêu NV1 của mình', prompt: 'Đánh giá mục tiêu nguyện vọng hiện tại của mình và gợi ý phân bổ điểm 3 môn để đạt chắc chắn.' },
      { label: 'Nên thi thêm ĐGNL HSA / TSA không?', prompt: 'Phân tích ưu nhược điểm khi thi thêm ĐGNL (HSA/V-ACT) hoặc ĐGTD (TSA) song song THPTQG.' },
    ],
  },
  career: {
    title: 'Hướng nghiệp AI',
    suggestions: [
      { label: 'Gợi ý khối thi phù hợp thế mạnh KHTN', prompt: 'Mình học tốt Lý – Hóa – Sinh thì nên cân nhắc những khối thi và nhóm ngành nào có triển vọng 5 năm tới?' },
      { label: 'So sánh nhóm ngành Kỹ thuật & Y Dược', prompt: 'So sánh nhanh lộ trình học tập và cơ hội nghề nghiệp giữa khối A00/A01 (Kỹ thuật – CNTT) và B00 (Y – Sinh).' },
      { label: 'Mở Tra cứu điểm chuẩn 105 trường', prompt: 'Mở tra cứu điểm chuẩn' },
    ],
  },
  'physics-lab': {
    title: 'Phòng Lab Vật lí Ảo',
    suggestions: [
      { label: 'Giải thích bản chất thí nghiệm Ném xiên & Sóng', prompt: 'Giải thích ngắn gọn các đại lượng quan trọng và công thức lõi của chuyển động ném xiên và giao thoa sóng.' },
      { label: 'Mẹo tránh nhầm đơn vị trong Vật lí', prompt: 'Liệt kê 5 lỗi đổi đơn vị Vật lí hay làm mất điểm nhất khi bấm máy tính.' },
      { label: 'Mở máy tính Casio fx-580VN X', prompt: 'Mở máy tính casio' },
    ],
  },
  'biology-lab': {
    title: 'Phòng Lab Sinh học 3D',
    suggestions: [
      { label: 'Tóm tắt cấu trúc tế bào & nhân đôi ADN', prompt: 'Tóm tắt súc tích cơ chế nhân đôi ADN, phiên mã, dịch mã và các điểm hay ra câu hỏi Đúng/Sai.' },
      { label: 'Ra 2 câu vận dụng Sinh học thực tế', prompt: 'Ra 2 câu trắc nghiệm Sinh học gắn với thực tế chuẩn GDPT 2018 kèm giải thích ở cuối.' },
      { label: 'Mở Lộ trình ôn thi KHTN', prompt: 'Mở lộ trình' },
    ],
  },
  'sim-lab': {
    title: 'Mô phỏng Lý & Sinh',
    suggestions: [
      { label: 'Giải thích cộng hưởng mạch RLC & Y-âng', prompt: 'Tóm tắt điều kiện cộng hưởng mạch RLC nối tiếp và công thức vân sáng/vân tối giao thoa Y-âng.' },
      { label: 'Cách tính nhanh xác suất lai Punnett', prompt: 'Chỉ mình cách lập bảng Punnett và tính nhanh tỉ lệ kiểu hình không bị nhầm.' },
      { label: 'Mở Phòng thi ảo luyện đề', prompt: 'Mở phòng thi ảo' },
    ],
  },
  stats: {
    title: 'Thống kê học tập',
    suggestions: [
      { label: 'Đọc chỉ số ELO & tốc độ làm bài thế nào?', prompt: 'Hướng dẫn mình đọc chỉ số ELO, độ chính xác và tốc độ (giây/câu) để biết mình đang thiếu kiến thức hay thiếu tốc độ.' },
      { label: 'Lập kế hoạch tăng +1.5 điểm tuần tới', prompt: 'Lập kế hoạch 7 ngày theo mục tiêu cho mình' },
      { label: 'Phân tích Sổ lỗi sai của mình', prompt: 'Phân tích Sổ lỗi sai và các câu sai của mình' },
    ],
  },
  leaderboard: {
    title: 'Bảng xếp hạng',
    suggestions: [
      { label: 'Cách tăng ELO & Lực chiến nhanh nhất', prompt: 'Làm thế nào để tăng điểm ELO và giữ chuỗi học (streak) hiệu quả trên ELEC AI?' },
      { label: 'Vào Phòng thi ảo cày điểm ngay', prompt: 'Mở phòng thi ảo' },
      { label: 'Bật 25 phút tập trung Pomodoro', prompt: 'Bật 25 phút tập trung Pomodoro' },
    ],
  },
  tools: {
    title: 'Kho công cụ KHTN',
    suggestions: [
      { label: 'Giới thiệu nhanh các công cụ mạnh nhất', prompt: 'Hướng dẫn sử dụng website ELEC AI' },
      { label: 'Mở Phòng thi ảo 3 phần', prompt: 'Mở phòng thi ảo' },
      { label: 'Mở AI Doc Studio tóm tắt PDF', prompt: 'Mở doc studio' },
    ],
  },
  'my-classes': {
    title: 'Lớp học của tôi',
    suggestions: [
      { label: 'Cách vào phòng thi của giáo viên', prompt: 'Hướng dẫn mình cách nhập mã hoặc link để vào phòng thi của giáo viên giao.' },
      { label: 'Mẹo ôn nhanh trước khi làm bài kiểm tra', prompt: 'Cho mình quy trình ôn nước rút 15 phút trước khi vào làm bài kiểm tra lớp học.' },
      { label: 'Thêm lịch ôn bài kiểm tra hôm nay', prompt: 'Thêm nhiệm vụ Ôn tập chuẩn bị kiểm tra trên lớp vào lịch hôm nay' },
    ],
  },
  casio: {
    title: 'Máy tính fx-580VN X',
    suggestions: [
      { label: 'Mẹo bấm SHIFT SOLVE & TABLE nhanh', prompt: 'Chỉ mình mẹo dùng SHIFT SOLVE, TABLE và hệ phương trình trên Casio fx-580VN X để giải nhanh bài Lý – Hóa.' },
      { label: 'Cách đổi đơn vị & lưu biến A, B, C', prompt: 'Hướng dẫn nhanh cách gán biến STO A, B, C và tính số phức mạch xoay chiều trên Casio 580.' },
      { label: 'Mở Công thức KHTN', prompt: 'Mở công thức' },
    ],
  },
  grade: {
    title: 'Tính điểm xét tuyển',
    suggestions: [
      { label: 'Công thức tính điểm xét tốt nghiệp 50–50', prompt: 'Giải thích ngắn gọn công thức tính điểm xét tốt nghiệp THPT theo quy chế mới 50% điểm thi + 50% học bạ.' },
      { label: 'Mở Tra cứu điểm chuẩn 105 trường', prompt: 'Mở tra cứu điểm chuẩn' },
      { label: 'Lập kế hoạch kéo điểm mục tiêu', prompt: 'Lập kế hoạch 7 ngày theo mục tiêu cho mình' },
    ],
  },
  schedule: {
    title: 'Thời khóa biểu',
    suggestions: [
      { label: 'Lập kế hoạch tự học 7 ngày cân bằng', prompt: 'Lập kế hoạch 7 ngày theo mục tiêu cho mình' },
      { label: 'Cách phân bổ thời gian học 3 môn KHTN', prompt: 'Nên chia tỷ lệ thời gian tự học Lý – Hóa – Sinh trong tuần thế nào để không bị học lệch?' },
      { label: 'Bật 25 phút tập trung Pomodoro', prompt: 'Bật 25 phút tập trung Pomodoro' },
    ],
  },
  chalkboard: {
    title: 'Bảng phấn 3D',
    suggestions: [
      { label: 'Gợi ý bài tập hình học / cơ học để vẽ', prompt: 'Gợi ý 1 bài toán cơ học hoặc quang hình hay để mình mô phỏng trên bảng phấn.' },
      { label: 'Mở Phòng Lab Vật lí Ảo', prompt: 'Mở lab vật lí' },
      { label: 'Mở Công thức KHTN', prompt: 'Mở công thức' },
    ],
  },
  notes: {
    title: 'Ghi chú học tập',
    suggestions: [
      { label: 'Cách ghi chú Cornell dễ ôn thi', prompt: 'Hướng dẫn mình cách ghi chú bài học KHTN ngắn gọn theo phương pháp Cornell.' },
      { label: 'Tóm tắt nhanh 1 chuyên đề vào ghi chú', prompt: 'Hãy tóm tắt ngắn gọn chuyên đề Dao động điều hòa để mình dán vào Ghi chú.' },
      { label: 'Mở Sổ tay lỗi sai', prompt: 'Mở sổ lỗi sai' },
    ],
  },
  profile: {
    title: 'Hồ sơ cá nhân',
    suggestions: [
      { label: 'Tối ưu mục tiêu trường ĐH & khối thi', prompt: 'Hướng dẫn mình đặt mục tiêu trường Đại học và khối thi hợp lý để ELEC AI cá nhân hóa lộ trình.' },
      { label: 'Phân tích Sổ lỗi sai của mình', prompt: 'Phân tích Sổ lỗi sai và các câu sai của mình' },
      { label: 'Hướng dẫn sử dụng ELEC AI', prompt: 'Hướng dẫn sử dụng website ELEC AI' },
    ],
  },
  games: {
    title: 'Trò chơi Khoa học',
    suggestions: [
      { label: 'Gợi ý game vừa chơi vừa nhớ Hóa – Lý', prompt: 'Nên chơi trò chơi nào trong Kho game ELEC AI để nhớ nhanh nguyên tố và công thức?' },
      { label: 'Mở Phòng thi ảo luyện đề', prompt: 'Mở phòng thi ảo' },
      { label: 'Mở Bảng tuần hoàn 118 NT', prompt: 'Mở bảng tuần hoàn' },
    ],
  },
};

const SLASH_AGENT_COMMANDS = [
  { cmd: '/plan', label: 'Lập kế hoạch 7 ngày', prompt: 'Lập kế hoạch 7 ngày theo mục tiêu cho mình' },
  { cmd: '/soloi', label: 'Quét Sổ lỗi sai', prompt: 'Phân tích Sổ lỗi sai và các câu sai của mình' },
  { cmd: '/task', label: 'Thêm việc hôm nay', prompt: 'Thêm nhiệm vụ ' },
  { cmd: '/canbang', label: 'Cân bằng PTHH', prompt: 'Cân bằng phương trình: Fe + HNO3 -> Fe(NO3)3 + NO + H2O' },
  { cmd: '/pomodoro', label: 'Bật 25p Pomodoro', prompt: 'Bật 25 phút tập trung Pomodoro' },
  { cmd: '/thi', label: 'Mở Phòng thi ảo', prompt: 'Mở phòng thi ảo' },
];

/* Bảng ánh xạ lệnh điều hướng trực tiếp của AI Agent */
const NAV_INTENTS = [
  { keywords: ['phòng thi ảo', 'phòng thi', 'làm đề', 'thi thử', '/thi'], hash: 'virtual-exams', label: 'Phòng thi ảo' },
  { keywords: ['lộ trình', 'roadmap'], hash: 'roadmap', label: 'Lộ trình KHTN' },
  { keywords: ['sổ lỗi sai', 'sổ tay lỗi'], hash: 'notebook', label: 'Sổ tay lỗi sai' },
  { keywords: ['bảng tuần hoàn'], hash: 'table', label: 'Bảng tuần hoàn 118 NT' },
  { keywords: ['doc studio', 'tóm tắt pdf'], hash: 'doc-studio', label: 'AI Doc Studio' },
  { keywords: ['máy tính casio', 'casio 580', 'fx-580'], hash: 'casio', label: 'Máy tính fx-580VN X' },
  { keywords: ['công thức'], hash: 'formulas', label: 'Công thức KHTN' },
  { keywords: ['điểm chuẩn', 'tra cứu điểm'], hash: 'admission', label: 'Tra cứu điểm chuẩn ĐH' },
  { keywords: ['hướng nghiệp'], hash: 'career', label: 'Hướng nghiệp AI' },
  { keywords: ['lab vật lí', 'lab vật lý', 'thí nghiệm lý'], hash: 'physics-lab', label: 'Phòng Lab Vật lí Ảo' },
  { keywords: ['lab sinh', 'thí nghiệm sinh'], hash: 'biology-lab', label: 'Phòng Lab Sinh học 3D' },
  { keywords: ['thống kê'], hash: 'stats', label: 'Thống kê học tập' },
  { keywords: ['bảng xếp hạng'], hash: 'leaderboard', label: 'Bảng xếp hạng' },
  { keywords: ['lớp học'], hash: 'my-classes', label: 'Lớp học của tôi' },
  { keywords: ['thời khóa biểu'], hash: 'schedule', label: 'Thời khóa biểu' },
  { keywords: ['bảng phấn'], hash: 'chalkboard', label: 'Bảng phấn 3D' },
  { keywords: ['trò chơi', 'game khoa học'], hash: 'games', label: 'Trò chơi Khoa học' },
  { keywords: ['hồ sơ'], hash: 'profile', label: 'Hồ sơ cá nhân' },
];

function formatCreditShort(val) {
  if (val == null || Number.isNaN(Number(val))) return '—';
  const n = Number(val);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  return n.toLocaleString('vi-VN');
}

export default function ElecAiAgentSidebar({
  page = 'home',
  credits = null,
  isOpen = true,
  onToggle,
  isMobileScreen = false,
}) {
  const { user } = useAuth();
  const uid = user?.id || user?.uid || 'guest';
  const { count: liveStreak = 0 } = useLiveStreak() || {};

  const [userProfile, setUserProfile] = useState(() => getUserProfile(uid, user));
  useEffect(() => {
    const onProf = () => setUserProfile(getUserProfile(uid, user));
    window.addEventListener(USER_PROFILE_CHANGE_EVENT, onProf);
    return () => window.removeEventListener(USER_PROFILE_CHANGE_EVENT, onProf);
  }, [uid, user]);

  const studentName = userProfile?.fullName || user?.displayName || (user?.email ? user.email.split('@')[0] : 'Bạn');
  const SESSIONS_KEY = `cs-elec-companion-sessions:${uid}`;

  const loadSessions = useCallback(() => {
    try {
      const raw = localStorage.getItem(SESSIONS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }, [SESSIONS_KEY]);

  const saveSessions = useCallback((list) => {
    try {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(list));
      window.dispatchEvent(new CustomEvent('cs-companion-sessions-update', { detail: { uid } }));
    } catch { /* ignore */ }
  }, [SESSIONS_KEY, uid]);

  const [sessions, setSessions] = useState(loadSessions);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [personaId, setPersonaId] = useState('gentle');
  const [depthMode, setDepthMode] = useState('fast'); // 'fast' | 'deep'
  const [attachedImage, setAttachedImage] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const [showSessionsMenu, setShowSessionsMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showPersonaMenu, setShowPersonaMenu] = useState(false);
  const [showStudioMenu, setShowStudioMenu] = useState(false);
  const [showSlashMenu, setShowSlashMenu] = useState(false);

  const endRef = useRef(null);
  const reqRef = useRef(null);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  const pageMeta = useMemo(() => {
    if (PAGE_AGENT_META[page]) return PAGE_AGENT_META[page];
    if (page?.startsWith('games/')) {
      return {
        title: 'Trò chơi Khoa học',
        suggestions: PAGE_AGENT_META.games.suggestions,
      };
    }
    if (page === 'study') {
      return {
        title: 'Bài giảng chi tiết',
        suggestions: [
          { label: 'Tóm tắt trọng tâm bài học này', prompt: 'Tóm tắt cực gọn 3 ý trọng tâm nhất của bài học này và công thức cần nhớ.' },
          { label: 'Ra 3 câu trắc nghiệm kiểm tra ngay', prompt: 'Ra 3 câu trắc nghiệm nhanh kiểm tra hiểu bài (có đáp án ở cuối).' },
          { label: 'Thêm việc ôn bài này vào lịch hôm nay', prompt: 'Thêm nhiệm vụ Ôn tập lại bài giảng đang học 20 phút vào kế hoạch hôm nay' },
        ],
      };
    }
    return {
      title: 'ELEC Science AI',
      suggestions: PAGE_AGENT_META.home.suggestions,
    };
  }, [page]);

  const activePersona = AGENT_PERSONAS.find((p) => p.id === personaId) || AGENT_PERSONAS[0];

  /* Đồng bộ danh sách đoạn chat khi đổi uid hoặc PetWidget cập nhật */
  useEffect(() => {
    setSessions(loadSessions());
  }, [loadSessions]);

  useEffect(() => {
    const onSync = () => setSessions(loadSessions());
    window.addEventListener('cs-companion-sessions-update', onSync);
    window.addEventListener('cs-cloud-sync-update', onSync);
    return () => {
      window.removeEventListener('cs-companion-sessions-update', onSync);
      window.removeEventListener('cs-cloud-sync-update', onSync);
    };
  }, [loadSessions]);

  /* Tự động ẩn thanh AI Agent khi bất kỳ hộp thoại / modal nào đang mở
     (ElementModal Bảng tuần hoàn, modal Phòng thi, Hồ sơ, Tủ đồ, Đăng xuất...) để không đè lên modal */
  const [modalOpen, setModalOpen] = useState(false);
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    let raf = 0;
    const isVisible = (el) => {
      if (!el || el.closest('.eag-sidebar')) return false;
      if (el.getClientRects().length === 0) return false;
      const cs = window.getComputedStyle(el);
      return cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.02;
    };
    const check = () => {
      raf = 0;
      const nodes = document.querySelectorAll('[aria-modal="true"], dialog[open], .backdrop > .emodal, .pay-overlay, .pp-overlay, .share-ach-backdrop');
      let found = false;
      for (let i = 0; i < nodes.length; i += 1) {
        if (isVisible(nodes[i])) { found = true; break; }
      }
      setModalOpen((prev) => (prev === found ? prev : found));
      document.documentElement.classList.toggle('elec-modal-open', found);
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(check); };
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['open', 'aria-modal', 'hidden'],
    });
    check();
    return () => {
      mo.disconnect();
      if (raf) cancelAnimationFrame(raf);
      document.documentElement.classList.remove('elec-modal-open');
    };
  }, []);

  const visibleOpen = isOpen && !modalOpen;

  /* Cuộn mượt xuống tin nhắn mới nhất */
  useEffect(() => {
    if (isOpen && messages.length > 0) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, busy, isOpen]);

  /* Đóng các dropdown khi click ra ngoài */
  useEffect(() => {
    const onDocDown = (e) => {
      if (!e.target.closest?.('.eag-popover-anchor')) {
        setShowSessionsMenu(false);
        setShowMoreMenu(false);
        setShowPersonaMenu(false);
        setShowStudioMenu(false);
        setShowSlashMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, []);

  /* Cho phép trang khác gửi prompt trực tiếp vào AI Agent Sidebar */
  useEffect(() => {
    const onAskSidebar = (e) => {
      const q = e.detail?.prompt || e.detail?.text;
      if (!isOpen && onToggle) onToggle(true);
      if (q) {
        setTimeout(() => sendMessage(q), 80);
      } else {
        setTimeout(() => textareaRef.current?.focus(), 100);
      }
    };
    window.addEventListener('elec-agent-ask', onAskSidebar);
    return () => window.removeEventListener('elec-agent-ask', onAskSidebar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, onToggle]);

  /* Snapshot dữ liệu học sinh cho Agent */
  const getStudentContext = useCallback(() => {
    const elo = getStudentElo(uid)?.elo || 1200;
    const nv1 = loadTargetUniversity(uid);
    const asp = getUserAspirationsState(uid);
    const targetAsp = nv1
      ? `${nv1.uni} — ${nv1.major}`
      : (asp?.aspirations?.[0]?.name || 'Mục tiêu THPTQG 2026–2027');
    const wrongs = getWrongQuestions(uid) || [];
    const plan = getWeeklyPlan(uid);
    const todayIdx = getCurrentDayIndex();
    const todayTasks = (plan?.tasks || []).filter((t) => t.dayIndex === todayIdx);
    const pendingToday = todayTasks.filter((t) => !t.completed).length;
    return { elo, nv1, targetAsp, wrongs, wrongCount: wrongs.length, todayIdx, pendingToday };
  }, [uid]);

  /* Lưu tin nhắn vào lịch sử sessions */
  const persistSession = useCallback((nextMsgs, existingId) => {
    if (!nextMsgs || nextMsgs.length === 0) return;
    const firstUser = nextMsgs.find((m) => m.role === 'user');
    const title = (firstUser?.text || 'Đoạn chat mới').slice(0, 42);
    const sid = existingId || `ag_${Date.now()}`;
    setActiveSessionId(sid);
    setSessions((prev) => {
      const cleanMsgs = nextMsgs.map(({ imageBase64, ...rest }) => rest);
      const updated = [
        { id: sid, title, updatedAt: Date.now(), messages: cleanMsgs },
        ...prev.filter((s) => s.id !== sid),
      ].slice(0, 24);
      saveSessions(updated);
      return updated;
    });
  }, [saveSessions]);

  const startNewChat = () => {
    stopStreaming();
    setActiveSessionId(null);
    setMessages([]);
    setAttachedImage(null);
    setShowSessionsMenu(false);
    setShowMoreMenu(false);
    setTimeout(() => textareaRef.current?.focus(), 60);
  };

  const loadSession = (sess) => {
    stopStreaming();
    setActiveSessionId(sess.id);
    setMessages(Array.isArray(sess.messages) ? sess.messages : []);
    setShowSessionsMenu(false);
  };

  const deleteSession = (e, sid) => {
    e.stopPropagation();
    const next = sessions.filter((s) => s.id !== sid);
    setSessions(next);
    saveSessions(next);
    if (activeSessionId === sid) {
      setActiveSessionId(null);
      setMessages([]);
    }
  };

  const stopStreaming = () => {
    try { reqRef.current?.abort?.(); } catch { /* ignore */ }
    reqRef.current = null;
    setBusy(false);
  };

  /* Đọc ảnh tải lên hoặc dán Ctrl+V */
  const attachImageFile = (file) => {
    if (!file || !file.type?.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIdx = dataUrl.indexOf(',');
      const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
      setAttachedImage({
        dataUrl,
        mimeType: file.type || 'image/png',
        base64,
        name: file.name || 'anh-de-bai.png',
      });
    };
    reader.readAsDataURL(file);
  };

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i += 1) {
      if (items[i].type?.startsWith('image/')) {
        const f = items[i].getAsFile();
        if (f) {
          e.preventDefault();
          attachImageFile(f);
          return;
        }
      }
    }
  };

  /* Thực thi các hành động Agent thực sự tác động vào ứng dụng */
  const executeAgentAction = (action, payload) => {
    const ctx = getStudentContext();
    if (action === 'navigate' && payload) {
      window.location.hash = String(payload).replace(/^#/, '');
      return;
    }
    if (action === 'start_pomodoro') {
      focusSession.setMode('focus');
      focusSession.start();
      window.location.hash = 'pomodoro';
      return;
    }
    if (action === 'open_hub') {
      window.dispatchEvent(new CustomEvent('elec-open-companion-modal'));
      return;
    }
    if (action === 'generate_plan') {
      generateAiWeeklyPlan(uid, ctx.targetAsp);
      window.dispatchEvent(new CustomEvent('elec-weekly-plan-changed'));
      setMessages((prev) => {
        const next = [
          ...prev,
          {
            id: `ag_sys_${Date.now()}`,
            role: 'assistant',
            toolBadge: 'Đã cập nhật Kế hoạch tuần 7 ngày',
            text: `Mình đã dựng lại **Lộ trình 7 ngày** bám sát mục tiêu **${ctx.targetAsp}** vào Kế hoạch tuần của bạn rồi nhé!`,
            actions: [
              { label: 'Mở bảng Kế hoạch tuần', action: 'open_hub' },
              { label: 'Bật 25p Pomodoro', action: 'start_pomodoro' },
            ],
          },
        ];
        persistSession(next, activeSessionId);
        return next;
      });
      return;
    }
    if (action === 'add_task') {
      const title = String(payload || 'Ôn tập chuyên đề KHTN cùng ELEC AI').trim();
      addWeeklyTask(uid, ctx.todayIdx, title, 'KHTN', 20);
      window.dispatchEvent(new CustomEvent('elec-weekly-plan-changed'));
      setMessages((prev) => {
        const next = [
          ...prev,
          {
            id: `ag_task_${Date.now()}`,
            role: 'assistant',
            toolBadge: 'Đã thêm vào Kế hoạch hôm nay',
            text: `Đã thêm nhiệm vụ **"${title}"** vào lịch học hôm nay của bạn!`,
            actions: [
              { label: 'Mở Kế hoạch tuần', action: 'open_hub' },
              { label: 'Bắt đầu 25p tập trung', action: 'start_pomodoro' },
            ],
          },
        ];
        persistSession(next, activeSessionId);
        return next;
      });
      return;
    }
    if (action === 'ask_followup' && payload) {
      sendMessage(String(payload));
    }
  };

  /* Bộ não chính của ELEC AI Agent */
  const sendMessage = async (overrideText) => {
    const text = String(overrideText ?? input).trim();
    if ((!text && !attachedImage) || busy) return;

    const currentImg = attachedImage;
    setInput('');
    setAttachedImage(null);
    setShowSlashMenu(false);

    const userMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: text || 'Giải chi tiết từng bước đề bài trong ảnh này giúp mình.',
      image: currentImg?.dataUrl || null,
      imageMime: currentImg?.mimeType || null,
      imageBase64: currentImg?.base64 || null,
    };

    const nextLog = [...messages, userMsg];
    setMessages(nextLog);
    setBusy(true);

    const norm = text.toLowerCase();
    const ctx = getStudentContext();

    // 1. AGENT INTENT: Bật Pomodoro ngay
    if (!currentImg && (norm.includes('pomodoro') || norm.includes('tập trung 25') || norm.includes('/pomodoro'))) {
      focusSession.setMode('focus');
      focusSession.start();
      const botMsg = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        toolBadge: 'Agent đã khởi chạy Pomodoro 25 phút',
        text: `Mình đã bật sẵn đồng hồ tập trung **25 phút Pomodoro** cho **${studentName}** rồi! Bạn có thể bấm mở Phòng Tập Trung để bật nhạc Lofi / 40Hz Binaural nhé.`,
        actions: [
          { label: 'Mở Phòng Tập Trung', action: 'navigate', payload: 'pomodoro' },
          { label: 'Xem Kế hoạch tuần', action: 'open_hub' },
        ],
      };
      const doneLog = [...nextLog, botMsg];
      setMessages(doneLog);
      persistSession(doneLog, activeSessionId);
      setBusy(false);
      return;
    }

    // 2. AGENT INTENT: Thêm nhiệm vụ vào kế hoạch hôm nay
    if (!currentImg && (/^(thêm nhiệm vụ|thêm việc|\/task)\s+/i.test(text))) {
      const taskTitle = text.replace(/^(thêm nhiệm vụ|thêm việc|\/task)\s+/i, '').replace(/\s+vào\s+(lịch|kế hoạch).*$/i, '').trim();
      if (taskTitle) {
        addWeeklyTask(uid, ctx.todayIdx, taskTitle, 'KHTN', 20);
        window.dispatchEvent(new CustomEvent('elec-weekly-plan-changed'));
        const botMsg = {
          id: `a_${Date.now()}`,
          role: 'assistant',
          toolBadge: 'Agent đã thêm nhiệm vụ hôm nay',
          text: `Xong ngay! Mình đã thêm **"${taskTitle}"** vào Kế hoạch học hôm nay của bạn.`,
          actions: [
            { label: 'Xem Kế hoạch tuần', action: 'open_hub' },
            { label: 'Bật 25p Pomodoro', action: 'start_pomodoro' },
          ],
        };
        const doneLog = [...nextLog, botMsg];
        setMessages(doneLog);
        persistSession(doneLog, activeSessionId);
        setBusy(false);
        return;
      }
    }

    // 3. AGENT INTENT: Điều hướng trực tiếp trang (khi user ra lệnh ngắn kiểu "mở phòng thi ảo", "vào lộ trình"...)
    if (!currentImg && text.length <= 42 && /^(mở|vào|chuyển sang|đi tới|xem|\/thi)\b/i.test(norm)) {
      const navHit = NAV_INTENTS.find((n) => n.keywords.some((kw) => norm.includes(kw)));
      if (navHit) {
        window.location.hash = navHit.hash;
        const botMsg = {
          id: `a_${Date.now()}`,
          role: 'assistant',
          toolBadge: `Agent đã mở: ${navHit.label}`,
          text: `Mình đã chuyển màn hình sang **${navHit.label}** rồi nhé! Bạn cần mình hỗ trợ gì thêm trên trang này cứ nhắn ngay.`,
          actions: [
            { label: 'Lập kế hoạch 7 ngày', action: 'generate_plan' },
          ],
        };
        const doneLog = [...nextLog, botMsg];
        setMessages(doneLog);
        persistSession(doneLog, activeSessionId);
        setBusy(false);
        return;
      }
    }

    // 4. AGENT INTENT: Quét & phân tích Sổ lỗi sai trực tiếp
    if (!currentImg && (norm.includes('lỗi sai') || norm.includes('sổ lỗi') || norm.includes('câu sai') || norm.includes('/soloi'))) {
      const wrongs = ctx.wrongs;
      let reply = '';
      let actions = [];
      if (wrongs.length > 0) {
        const bySubj = {};
        wrongs.forEach((w) => {
          const s = w.subject || w.subjectName || 'KHTN';
          bySubj[s] = (bySubj[s] || 0) + 1;
        });
        const subjStr = Object.entries(bySubj).map(([k, v]) => `**${k}**: ${v} câu`).join(' · ');
        const topics = wrongs.slice(0, 3).map((w) => w.question?.topic || w.topic || w.examTitle || 'Chuyên đề').join(', ');
        reply = `Mình vừa quét **Sổ lỗi sai** của bạn: hiện có **${wrongs.length} câu** cần củng cố (${subjStr}).\n\n- **Chuyên đề hay nhầm:** ${topics}\n- **Đề xuất Agent:** Dành 15 phút chữa dứt điểm 5 câu đầu để tránh lặp lại bẫy điểm số.`;
        actions = [
          { label: 'Thêm việc chữa 5 câu sai', action: 'add_task', payload: 'Chữa và làm lại 5 câu trong Sổ lỗi sai' },
          { label: 'Mở Sổ tay lỗi sai', action: 'navigate', payload: 'notebook' },
        ];
      } else {
        reply = `**Sổ lỗi sai** của bạn hiện đang sạch bóng (**0 câu tồn đọng**)! Phong độ quá tốt — bạn nên vào **Phòng thi ảo** làm 1 đề bấm giờ 50 phút để kiểm tra điểm yếu tiềm ẩn nhé.`;
        actions = [
          { label: 'Vào Phòng thi ảo', action: 'navigate', payload: 'virtual-exams' },
          { label: 'Lập kế hoạch 7 ngày', action: 'generate_plan' },
        ];
      }
      const botMsg = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        toolBadge: `Agent đã quét Sổ lỗi sai (${wrongs.length} câu)`,
        text: reply,
        actions,
      };
      const doneLog = [...nextLog, botMsg];
      setMessages(doneLog);
      persistSession(doneLog, activeSessionId);
      setBusy(false);
      return;
    }

    // 5. AGENT INTENT: Tự động dựng Kế hoạch 7 ngày
    if (!currentImg && (norm.includes('lập kế hoạch') || norm.includes('kế hoạch tuần') || norm.includes('lộ trình 7 ngày') || norm.includes('/plan'))) {
      generateAiWeeklyPlan(uid, ctx.targetAsp);
      window.dispatchEvent(new CustomEvent('elec-weekly-plan-changed'));
      const botMsg = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        toolBadge: 'Agent đã tạo Lộ trình 7 ngày',
        text: `Mình đã dựng xong **Lộ trình học 7 ngày** bám sát mục tiêu **${ctx.targetAsp}** và lưu vào Kế hoạch tuần của bạn:\n\n- **T2 – T3:** Củng cố nền tảng & công thức lõi\n- **T4 – T5:** Luyện tốc độ & kỹ năng Casio / Đúng-Sai\n- **T6 – T7:** Làm đề tổng hợp bấm giờ 50 phút\n- **Chủ nhật:** Chữa Sổ lỗi sai & phục hồi năng lượng`,
        actions: [
          { label: 'Mở bảng Kế hoạch tuần', action: 'open_hub' },
          { label: 'Bật 25p Pomodoro', action: 'start_pomodoro' },
        ],
      };
      const doneLog = [...nextLog, botMsg];
      setMessages(doneLog);
      persistSession(doneLog, activeSessionId);
      setBusy(false);
      return;
    }

    // 6. AGENT INTENT: Cân bằng PTHH tất định
    const isChemEq = (text.includes('->') || text.includes('-->') || text.includes('=>') || text.includes('=')) && text.includes('+');
    if (!currentImg && (isChemEq || norm.includes('/canbang'))) {
      try {
        const rawEq = text.replace(/^(cân bằng(\s+phương trình)?[:\s]*|\/canbang\s*)/i, '').trim();
        const balanced = balanceEquation(rawEq);
        if (balanced && (balanced.pretty || balanced.equation)) {
          const leftStr = balanced.left.map((t) => `${t.coef > 1 ? t.coef : ''}${t.formula}`).join(' + ');
          const rightStr = balanced.right.map((t) => `${t.coef > 1 ? t.coef : ''}${t.formula}`).join(' + ');
          const prettyEq = balanced.pretty || `${leftStr} → ${rightStr}`;
          const botMsg = {
            id: `a_${Date.now()}`,
            role: 'assistant',
            toolBadge: 'Agent Cân bằng PTHH chuẩn xác',
            text: `**Phương trình đã cân bằng:**\n\n$$${prettyEq}$$\n\n- **Tỉ lệ hệ số tối giản:** \`${balanced.coeffL.join(' : ')} → ${balanced.coeffR.join(' : ')}\``,
            actions: [
              { label: 'Lưu vào Kế hoạch hôm nay', action: 'add_task', payload: `Ôn PTHH: ${prettyEq}` },
              { label: 'Mở Công cụ Cân bằng', action: 'navigate', payload: 'balance' },
            ],
          };
          const doneLog = [...nextLog, botMsg];
          setMessages(doneLog);
          persistSession(doneLog, activeSessionId);
          setBusy(false);
          return;
        }
      } catch { /* fallback to LLM */ }
    }

    // 7. AGENT INTENT: Hướng dẫn sử dụng website ELEC AI
    if (!currentImg && (norm.includes('hướng dẫn sử dụng') || norm.includes('/huongdan'))) {
      const guideAns = findAppGuideAnswer(text);
      if (guideAns) {
        const botMsg = {
          id: `a_${Date.now()}`,
          role: 'assistant',
          toolBadge: 'Hướng dẫn ELEC AI',
          text: guideAns,
          actions: [
            { label: 'Vào Phòng thi ảo', action: 'navigate', payload: 'virtual-exams' },
            { label: 'Mở Lộ trình KHTN', action: 'navigate', payload: 'roadmap' },
          ],
        };
        const doneLog = [...nextLog, botMsg];
        setMessages(doneLog);
        persistSession(doneLog, activeSessionId);
        setBusy(false);
        return;
      }
    }

    // 8. FULL AI AGENT (LLM + Scientific Tools + Vision + Live Page Context)
    const botId = `a_${Date.now()}`;
    setMessages((prev) => [...prev, { id: botId, role: 'assistant', text: '', streaming: true }]);

    const sciRes = text ? runScientificTools(text) : null;
    const sciBlock = sciRes?.summary ? `\n[Kết quả tính toán khoa học tất định]:\n${sciRes.summary}` : '';

    const historyForApi = nextLog.slice(-8).map((m) => {
      const parts = [];
      if (m.imageBase64 && m.imageMime) {
        parts.push({ inlineData: { mimeType: m.imageMime, data: m.imageBase64 } });
      }
      if (m.text) parts.push({ text: m.text });
      return { role: m.role === 'assistant' ? 'model' : 'user', parts };
    });

    const depthInstr = depthMode === 'fast'
      ? 'Trả lời ngắn gọn, sắc nét, đi thẳng trọng tâm, có gạch đầu dòng rõ ràng.'
      : 'Phân tích chuyên sâu từng bước, giải thích bản chất khoa học, nêu công thức lõi và chỉ rõ bẫy đề thi hay gặp.';

    let accumulated = '';
    try {
      const res = await runWithCredit(
        {
          userId: user?.uid || (uid && uid !== 'guest' ? uid : null),
          imageCount: currentImg ? 1 : 0,
          reason: currentImg ? 'ELEC AI Agent giải đề từ ảnh' : `ELEC AI Agent (${pageMeta.title})`,
        },
        async () => {
          const req = askAI(
            historyForApi,
            (chunk) => {
              if (!chunk) return;
              accumulated = chunk;
              setMessages((prev) =>
                prev.map((m) => (m.id === botId ? { ...m, text: accumulated } : m))
              );
            },
            null,
            {
              uid,
              grade: userProfile?.grade || 'Lớp 12',
              useContext: true,
              useTools: true,
              useKnowledge: true,
              verify: depthMode === 'deep',
              extra: `Bạn là ELEC AI Agent — trợ lý học tập thông minh luôn gắn bên cạnh học sinh trên nền tảng ELEC Science AI (chuẩn GDPT 2018).
NGỮ CẢNH THỜI GIAN THỰC:
- Học sinh: ${studentName} (${userProfile?.grade || 'Lớp 12'})
- Đang xem trang: ${pageMeta.title} (route: #${page})
- Mục tiêu: ${ctx.targetAsp} | ELO: ${ctx.elo} | Streak: ${liveStreak} ngày | Câu sai tồn đọng: ${ctx.wrongCount} | Việc hôm nay chưa xong: ${ctx.pendingToday}
- Phong cách: ${activePersona.label} (${activePersona.desc})
- Chế độ: ${depthInstr}${sciBlock}

QUY TẮC TRÌNH BÀY:
- Xưng hô thân thiện ("mình – bạn"), KHÔNG dùng emoji.
- Mọi công thức Toán/Lý/Hóa/Sinh bọc trong LaTeX $...$ hoặc $$...$$ (Hóa học dùng $\\ce{...}$).
- Nếu giải bài tập hoặc ảnh đề bài, trình bày rõ: Tóm tắt dữ kiện → Công thức lõi → Lời giải từng bước → Bẫy đề cần tránh.`,
            }
          );
          reqRef.current = req;
          try {
            return await req;
          } finally {
            if (reqRef.current === req) reqRef.current = null;
          }
        }
      );

      const finalText = String(typeof res === 'string' ? res : (res?.text || accumulated || '')).trim()
        || 'Mình chưa nhận được phản hồi, bạn thử gửi lại giúp mình nhé!';

      const smartActions = [
        { label: 'Thêm vào lịch hôm nay', action: 'add_task', payload: text ? text.slice(0, 42) : 'Ôn bài tập cùng ELEC AI' },
        ...(page !== 'virtual-exams' ? [{ label: 'Vào Phòng thi ảo', action: 'navigate', payload: 'virtual-exams' }] : [{ label: 'Bật 25p Pomodoro', action: 'start_pomodoro' }]),
      ];

      setMessages((prev) => {
        const updated = prev.map((m) =>
          m.id === botId ? { ...m, text: finalText, streaming: false, actions: smartActions } : m
        );
        persistSession(updated, activeSessionId);
        return updated;
      });
    } catch (err) {
      const errMsg = (err?.isAbort || err?.name === 'AbortError')
        ? (accumulated.trim() || 'Đã dừng phản hồi.')
        : (err?.message || 'Kết nối AI tạm gián đoạn, bạn thử gửi lại nhé!');
      setMessages((prev) =>
        prev.map((m) => (m.id === botId ? { ...m, text: errMsg, streaming: false } : m))
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = (id, text) => {
    try {
      navigator.clipboard?.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch { /* ignore */ }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const activeSessionTitle = useMemo(() => {
    if (!activeSessionId) return 'Đoạn chat mới';
    const found = sessions.find((s) => s.id === activeSessionId);
    return found?.title || 'Đoạn chat mới';
  }, [activeSessionId, sessions]);

  return (
    <>
      {/* Nền mờ khi mở dạng drawer trên mobile/tablet */}
      {visibleOpen && isMobileScreen && (
        <div className="eag-mobile-backdrop" onClick={() => onToggle?.(false)} aria-hidden="true" />
      )}

      {/* Thanh AI Agent gắn cạnh phải */}
      <aside
        className={`eag-sidebar ${visibleOpen ? 'is-open' : 'is-closed'}`}
        aria-label="Trợ lý ELEC AI Agent"
        aria-hidden={!visibleOpen}
      >
        {/* 1. HEADER: Avatar + ELEC AI + Đang xem: <Trang> + ... + >> */}
        <header className="eag-head">
          <div className="eag-brand">
            <div className="eag-avatar-wrap">
              <img
                src={busy ? ELEC_SRC.think : ELEC_SRC.happy}
                alt="ELEC AI"
                className="eag-avatar"
                draggable={false}
              />
              <span className={`eag-live-dot ${busy ? 'is-busy' : ''}`} />
            </div>
            <div className="eag-brand-meta">
              <div className="eag-brand-name">ELEC AI</div>
              <div className="eag-brand-ctx" title={`Đang xem: ${pageMeta.title}`}>
                Đang xem: {pageMeta.title}
              </div>
            </div>
          </div>

          <div className="eag-head-actions eag-popover-anchor">
            <button
              type="button"
              className="eag-icon-btn"
              onClick={() => setShowMoreMenu((v) => !v)}
              title="Tùy chọn & Bảng 3 cột"
              aria-label="Tùy chọn ELEC AI"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="5" cy="12" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="19" cy="12" r="2" />
              </svg>
            </button>

            <button
              type="button"
              className="eag-icon-btn"
              onClick={() => onToggle?.(false)}
              title="Thu gọn thanh ELEC AI"
              aria-label="Thu gọn thanh ELEC AI"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="13 17 18 12 13 7" />
                <polyline points="6 17 11 12 6 7" />
              </svg>
            </button>

            {showMoreMenu && (
              <div className="eag-dropdown eag-dropdown-right">
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    window.dispatchEvent(new CustomEvent('elec-open-companion-modal'));
                  }}
                >
                  <span>Mở Thống kê & Kế hoạch tuần (3 cột)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    window.location.hash = 'ai';
                  }}
                >
                  <span>Mở ELEC AI Studio toàn màn hình</span>
                </button>
                <button type="button" onClick={startNewChat}>
                  <span>Làm mới đoạn chat hiện tại</span>
                </button>
              </div>
            )}
          </div>
        </header>

        {/* 2. SUB-BAR: Đoạn chat mới v  |  + */}
        <div className="eag-subbar eag-popover-anchor">
          <button
            type="button"
            className="eag-session-btn"
            onClick={() => setShowSessionsMenu((v) => !v)}
            title="Lịch sử đoạn chat"
          >
            <span className="eag-session-title">{activeSessionTitle}</span>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          <button
            type="button"
            className="eag-new-btn"
            onClick={startNewChat}
            title="Đoạn chat mới"
            aria-label="Tạo đoạn chat mới"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>

          {showSessionsMenu && (
            <div className="eag-dropdown eag-dropdown-sessions">
              <div className="eag-dropdown-label">Lịch sử hội thoại</div>
              {sessions.length === 0 ? (
                <div className="eag-dropdown-empty">Chưa có đoạn chat nào được lưu.</div>
              ) : (
                sessions.slice(0, 10).map((s) => (
                  <div
                    key={s.id}
                    className={`eag-sess-row ${s.id === activeSessionId ? 'is-active' : ''}`}
                    onClick={() => loadSession(s)}
                  >
                    <span className="eag-sess-name">{s.title || 'Đoạn chat'}</span>
                    <button
                      type="button"
                      className="eag-sess-del"
                      onClick={(e) => deleteSession(e, s.id)}
                      title="Xóa đoạn chat"
                      aria-label="Xóa"
                    >
                      ×
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* 3. BODY: Gợi ý mở đầu (khi chưa có tin nhắn) HOẶC luồng chat Agent */}
        <div className="eag-body">
          {messages.length === 0 ? (
            <div className="eag-empty">
              <div className="eag-section-kicker">GỢI Ý ĐỂ BẮT ĐẦU</div>
              <div className="eag-suggest-list">
                {pageMeta.suggestions.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    className="eag-suggest-card"
                    onClick={() => sendMessage(item.prompt)}
                  >
                    <span>{item.label}</span>
                    <svg className="eag-suggest-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="7" y1="17" x2="17" y2="7" />
                      <polyline points="7 7 17 7 17 17" />
                    </svg>
                  </button>
                ))}
              </div>

              <div className="eag-agent-hint">
                <span className="eag-agent-badge">AI Agent</span>
                <p>
                  Gõ lệnh trực tiếp như <b>"Mở phòng thi ảo"</b>, <b>"Lập kế hoạch 7 ngày"</b>, <b>"Thêm nhiệm vụ ôn Hóa"</b> hoặc dán ảnh bài tập (<code>Ctrl+V</code>) để ELEC AI thực thi ngay.
                </p>
              </div>
            </div>
          ) : (
            <div className="eag-messages">
              {messages.map((m) => (
                <div key={m.id} className={`eag-msg ${m.role === 'user' ? 'is-user' : 'is-bot'}`}>
                  {m.role === 'user' ? (
                    <div className="eag-user-bubble">
                      {m.image && (
                        <img src={m.image} alt="Ảnh đính kèm" className="eag-msg-img" />
                      )}
                      <div>{m.text}</div>
                    </div>
                  ) : (
                    <div className="eag-bot-card">
                      {m.toolBadge && (
                        <div className="eag-tool-pill">
                          <span className="eag-tool-dot" />
                          <span>{m.toolBadge}</span>
                        </div>
                      )}
                      <div className="eag-bot-content">
                        {m.text ? (
                          <MarkdownLike text={m.text} />
                        ) : (
                          <div className="eag-typing">
                            <span />
                            <span />
                            <span />
                          </div>
                        )}
                      </div>

                      {!m.streaming && m.actions?.length > 0 && (
                        <div className="eag-action-row">
                          {m.actions.map((act, idx) => (
                            <button
                              key={`${m.id}_act_${idx}`}
                              type="button"
                              className="eag-action-chip"
                              onClick={() => executeAgentAction(act.action, act.payload)}
                            >
                              {act.label}
                            </button>
                          ))}
                        </div>
                      )}

                      {!m.streaming && m.text && (
                        <div className="eag-msg-foot">
                          <button
                            type="button"
                            className="eag-copy-btn"
                            onClick={() => handleCopy(m.id, m.text)}
                          >
                            {copiedId === m.id ? 'Đã chép' : 'Sao chép'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
              <div ref={endRef} />
            </div>
          )}
        </div>

        {/* 4. COMPOSER: Thanh Persona + Chế độ Nhanh/Chuyên sâu + Ô nhập + Ảnh + Studio + Credit + Gửi */}
        <footer className="eag-composer-wrap">
          <div className="eag-mode-row eag-popover-anchor">
            <button
              type="button"
              className="eag-mode-pill"
              onClick={() => setShowPersonaMenu((v) => !v)}
              title="Đổi phong cách gia sư AI"
            >
              <span>{activePersona.label}</span>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            <button
              type="button"
              className={`eag-mode-pill ${depthMode === 'deep' ? 'is-accent' : ''}`}
              onClick={() => setDepthMode((d) => (d === 'fast' ? 'deep' : 'fast'))}
              title={depthMode === 'fast' ? 'Chế độ Nhanh (nhấn để chuyển Chuyên sâu)' : 'Chế độ Chuyên sâu (nhấn để chuyển Nhanh)'}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
              <span>{depthMode === 'fast' ? 'Nhanh' : 'Chuyên sâu'}</span>
            </button>

            {showPersonaMenu && (
              <div className="eag-dropdown eag-dropdown-up">
                {AGENT_PERSONAS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={p.id === personaId ? 'is-selected' : ''}
                    onClick={() => {
                      setPersonaId(p.id);
                      setShowPersonaMenu(false);
                    }}
                  >
                    <strong>{p.label}</strong>
                    <small>{p.desc}</small>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="eag-composer-box">
            {attachedImage && (
              <div className="eag-attach-preview">
                <img src={attachedImage.dataUrl} alt="Ảnh đính kèm" />
                <button
                  type="button"
                  onClick={() => setAttachedImage(null)}
                  aria-label="Xóa ảnh đính kèm"
                >
                  ×
                </button>
              </div>
            )}

            <textarea
              ref={textareaRef}
              className="eag-textarea"
              rows={2}
              value={input}
              onChange={(e) => {
                const v = e.target.value;
                setInput(v);
                setShowSlashMenu(v.trim() === '/');
              }}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder="Hỏi ELEC AI hoặc dán ảnh bài tập (Ctrl+V)..."
            />

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) attachImageFile(f);
                e.target.value = '';
              }}
            />

            <div className="eag-composer-bar">
              <div className="eag-composer-left eag-popover-anchor">
                <button
                  type="button"
                  className="eag-tool-icon"
                  onClick={() => setShowSlashMenu((v) => !v)}
                  title="Lệnh nhanh AI Agent (/)"
                  aria-label="Lệnh nhanh"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="4" />
                    <path d="M9 15l6-6" />
                  </svg>
                </button>

                <button
                  type="button"
                  className="eag-tool-icon"
                  onClick={() => fileInputRef.current?.click()}
                  title="Tải ảnh đề bài lên"
                  aria-label="Đính kèm ảnh"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                  </svg>
                </button>

                <button
                  type="button"
                  className="eag-studio-btn"
                  onClick={() => setShowStudioMenu((v) => !v)}
                  title="Chuyển nhanh sang Studio hoặc Kế hoạch 3 cột"
                >
                  <span>Studio</span>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>

                {showSlashMenu && (
                  <div className="eag-dropdown eag-dropdown-up eag-dropdown-slash">
                    <div className="eag-dropdown-label">Lệnh AI Agent nhanh</div>
                    {SLASH_AGENT_COMMANDS.map((c) => (
                      <button
                        key={c.cmd}
                        type="button"
                        onClick={() => {
                          setShowSlashMenu(false);
                          if (c.cmd === '/task') {
                            setInput(c.prompt);
                            textareaRef.current?.focus();
                          } else {
                            sendMessage(c.prompt);
                          }
                        }}
                      >
                        <strong>{c.cmd}</strong>
                        <small>{c.label}</small>
                      </button>
                    ))}
                  </div>
                )}

                {showStudioMenu && (
                  <div className="eag-dropdown eag-dropdown-up">
                    <button
                      type="button"
                      onClick={() => {
                        setShowStudioMenu(false);
                        window.location.hash = 'ai';
                      }}
                    >
                      <strong>ELEC AI Studio</strong>
                      <small>Không gian giải đề toàn màn hình</small>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowStudioMenu(false);
                        window.dispatchEvent(new CustomEvent('elec-open-companion-modal'));
                      }}
                    >
                      <strong>Kế hoạch tuần & Thống kê</strong>
                      <small>Mở bảng 3 cột Bé Elec</small>
                    </button>
                  </div>
                )}
              </div>

              <div className="eag-composer-right">
                <span className="eag-credit-chip" title="Số dư ELEC Credit">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                  </svg>
                  <span>Credit {formatCreditShort(credits)}</span>
                </span>

                {busy ? (
                  <button
                    type="button"
                    className="eag-send-btn is-stop"
                    onClick={stopStreaming}
                    title="Dừng phản hồi"
                    aria-label="Dừng"
                  >
                    <span className="eag-stop-sq" />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="eag-send-btn"
                    disabled={!input.trim() && !attachedImage}
                    onClick={() => sendMessage()}
                    title="Gửi câu hỏi (Enter)"
                    aria-label="Gửi"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="19" x2="12" y2="5" />
                      <polyline points="5 12 12 5 19 12" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          </div>
        </footer>
      </aside>
    </>
  );
}
