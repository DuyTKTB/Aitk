# NHẬT KÝ TOÀN TẬP HÀNH TRÌNH LÀM WEB: ELEC SCIENCE AI (`elecai.id.vn`)

> **Bản ghi chép chi tiết, chuẩn xác 100% từng ngày làm việc, từng lần cập nhật tính năng và từng lần sửa lỗi — đối chiếu trực tiếp toàn bộ 231 lượt lưu mã nguồn (commit) trên Git từ ngày đầu tiên (28/09/2026) đến tối nay (03/12/2026)**

| Thông tin cuốn nhật ký | Chi tiết xác thực từ kho mã nguồn & hồ sơ dự án |
| :--- | :--- |
| **Tác giả (Ngôi kể)** | **Nguyễn Thế Duy** *(Duy TK / Tk Media)* — sinh năm 2010, lớp **11A7 K60**, Trường THPT Đông Thụy Anh |
| **Đồng đội & Cố vấn** | Thành viên **Nguyễn Bùi Nguyệt Minh** (10A1) · GVHD: Cô **Nguyễn Thị Thanh Hà** & Cô **Nguyễn Thị Hợp** |
| **Sản phẩm** | **ELEC Science AI** (`elec-science-ai` v1.0.0) — [https://www.elecai.id.vn/](https://www.elecai.id.vn/) |
| **Kho lưu trữ Git** | `https://github.com/DuyTKTB/Aitk.git` (nhánh chính `main`) |
| **Thời gian hành trình** | **10/09/2026 → 03/12/2026** *(85 ngày liên tục · 42 ngày có lượt đẩy mã nguồn trực tiếp lên Git)* |
| **Tổng khối lượng trên Git** | **231 commits** (`#1` → `#231`) · **1.032 tệp nguồn (`src/`)** · **91 tệp kiểm thử (`tests/`)** · **7 API máy chủ** |
| **Thành tích & Bảo hộ** | Giải Ba Khởi nghiệp Hưng Yên 2026 (27/11/2026) · Mã DOI quốc tế `10.5281/zenodo.24627147` · SHA-256 & OpenTimestamps trên chuỗi khối Bitcoin · Bộ hồ sơ Cục Bản quyền tác giả |

```mermaid
flowchart LR
    P0["Chuẩn bị<br/>10/09 - 27/09<br/>Khảo sát 216 mẫu<br/>& Thiết kế 4 tầng"] --> C1["Chương I<br/>28/09 - 30/09<br/>Commit #1 - #7<br/>46 tệp đầu tiên"]
    C1 --> C2["Chương II<br/>01/10 - 11/10<br/>Commit #8 - #49<br/>Mobile, PWA, MediaPipe<br/>& Cú lộ khóa bảo mật"]
    C2 --> C3["Chương III<br/>12/10 - 26/10<br/>Commit #50 - #84<br/>OMR Camera, AutoExam,<br/>BigInt, Lab 3D & GVBM"]
    C3 --> C4["Chương IV<br/>29/10 - 10/11<br/>Commit #85 - #92<br/>191 HS thực nghiệm,<br/>Xoay đa khóa AI & 486 test"]
    C4 --> C5["Chương V<br/>12/11 - 18/11<br/>Commit #93 - #142<br/>elecai.id.vn, Anti-DDoS,<br/>Native UI & 3 vòng Audit"]
    C5 --> C6["Chương VI<br/>21/11 - 26/11<br/>Commit #143 - #205<br/>6 Trụ cột, 105 ĐH,<br/>Tủ sách 3D & OMR 3x Burst"]
    C6 --> C7["Chương VII<br/>27/11 - 03/12<br/>Commit #206 - #231<br/>Giải Ba Hưng Yên, Bản quyền,<br/>546 pSEO, Zalo Bot & Studio"]
```

---

## LỜI MỞ ĐẦU — VÌ SAO TÔI VIẾT CUỐN NHẬT KÝ NÀY?

Cuốn nhật ký này không chỉ kể lại những lúc vinh quang khi đứng trên sân khấu nhận giải hay nhìn trang web chạy mượt mà. Nó ghi lại **toàn bộ sự thật trần trụi phía sau màn hình**: từ 1 giờ sáng gõ dòng mã đầu tiên, những buổi chiều đẩy liền 9 bản cập nhật chỉ để căn lại nút bấm, cú thót tim lúc 21 giờ tối vì lỡ đẩy nhầm khóa bảo mật lên Git, lỗi `ERR_REQUIRE_ESM` làm sập máy chủ vừa triển khai, lỗi tràn bộ nhớ cục bộ `QuotaExceededError (ID: b815)`, lỗi chữ trắng trên nền trắng, lỗi camera quét phiếu bị tranh chấp luồng, cho đến 3 vòng tổng rà soát sửa lỗi xuyên đêm để kịp đưa sản phẩm đến tay thầy cô và học sinh.

Mỗi ngày dưới đây đều gắn đúng **số thứ tự commit (`#1` đến `#231`)**, **giờ phút thực tế** và **mã định danh Git** để bất cứ lúc nào mở lại, tôi đều biết rõ mình đã cập nhật gì và đã tự tay vá những lỗi gì.

---

## GIAI ĐOẠN TIỀN KHỞI TẠO: TỪ Ý TƯỞNG ĐẾN BẢN THIẾT KẾ (10/09/2026 – 27/09/2026)

- **Ngày 10/09/2026:** Tại phòng Tin học Trường THPT Đông Thụy Anh, tôi cùng bạn **Nguyễn Bùi Nguyệt Minh** (lớp 10A1) họp khởi động dự án dưới sự hướng dẫn của cô **Nguyễn Thị Thanh Hà** (môn Sinh học) và cô **Nguyễn Thị Hợp** (Thạc sĩ Hệ thống thông tin, môn Tin học). Đề cương nghiên cứu được Ban Giám hiệu phê duyệt ở *"Mức an toàn để thực hiện"*.
- **Ngày 13/09 – 17/09/2026:** Thiết kế hai bộ phiếu khảo sát Google Forms và thu về **216 phản hồi thực tế** (**61 giáo viên** và **155 học sinh**). Dữ liệu chỉ rõ nỗi đau thật: giáo viên quá tải vì lập ma trận đề 3 dạng thức mới (GDPT 2018) và chấm phiếu thủ công; học sinh học Lý – Hóa – Sinh bị phân mảnh ở quá nhiều trang web và hay bị chatbot đại trà "bịa số" khi giải bài tập tính toán.
- **Ngày 21/09 – 25/09/2026:** Chốt tài liệu đặc tả yêu cầu **SRS** (28 yêu cầu chức năng, 12 yêu cầu phi chức năng: phản hồi dưới 1,5 giây, bảo mật khóa API, chạy ổn trên Safari iOS, tuân thủ Nghị định 13/2023/NĐ-CP) và vẽ kiến trúc 4 tầng kết nối React PWA, Firebase, Supabase và Edge AI MediaPipe.

---

## CHƯƠNG I: ĐÊM ĐẦU TIÊN ĐẨY MÃ NGUỒN & HÌNH HÀI SƠ KHAI (28/09/2026 – 30/09/2026)

### Ngày 28/09/2026 — 01:14 sáng: Dòng mã đầu tiên (`#1` · `bb0dc87`)

Đêm nay tôi thức quá 1 giờ sáng để hoàn tất bản dựng đầu tiên và đẩy lên GitHub với tên kỷ niệm đúng lớp học của mình: **`A7 K60 DTA`**.

- **Đã cập nhật / xây mới (46 tệp tin, +14.492 dòng):**
  - Dựng khung nền ứng dụng bằng **React 18 + Vite 5** (`App.jsx`, `main.jsx`, `index.css` dài 3.756 dòng) cùng cấu hình quy tắc Firebase ban đầu (`firebase-rules.json`).
  - Xây dựng bộ công cụ Hóa học & Khoa học nền tảng đầu tiên: **Bảng tuần hoàn 118 nguyên tố** (`elements.js`, `PeriodicTable.jsx`, `ElementCard.jsx`, `ElementModal.jsx`), **Máy cân bằng phương trình** (`EquationBalancer.jsx`), **Tính phân tử khối** (`MolarMass.jsx`), **Phân tích hợp chất** (`CompoundAnalyzer.jsx`), **Máy tính công thức** (`FormulaCalculator.jsx`), **Tính điểm học tập** (`GradeCalculator.jsx`) và **Đồng hồ đếm ngược kỳ thi** (`ExamCountdown.jsx`).
  - Tích hợp **Trợ lý AI đầu tiên** (`src/lib/ai.js` — 142 dòng đầu đời, `AIChat.jsx`, `ChatWidget.jsx`), sổ ghi chú (`Notes.jsx`), đồng hồ tập trung (`Pomodoro.jsx`), trắc nghiệm (`Quiz.jsx`), thuật toán ghi nhớ ngắt quãng (`srs.js`), thú cưng học tập (`Pet.jsx`, `PetWidget.jsx`) và hai trò chơi thử nghiệm đầu tay (**Bắt gà 2D** & **Bắt gà 3D bằng Three.js**).

---

### Ngày 30/09/2026 — Buổi chiều 6 lần cập nhật liên tiếp & hệ thống đăng nhập đầu tiên (`#2` – `#7` · `8d5879e` → `b5aa6d6`)

Vừa đưa bản đầu tiên cho bạn bè và hai cô dùng thử, tôi ngồi liên tục từ 14:48 đến 18:54 để nâng cấp mạnh cả giao diện lẫn tài khoản.

- **Đã cập nhật / xây mới:**
  - (`#2` – `#6`) Thiết kế lại toàn bộ biểu tượng sang chuẩn **SVG sắc nét** (`Icons.jsx`, `PetIcons.jsx`, `QuizIcons.jsx`, `AIMark.jsx`); thêm thanh **so sánh nguyên tố** (`CompareBar.jsx`), chú giải xu hướng tuần hoàn (`TrendLegend.jsx`), hệ thống thành tích (`achievements.js`) và mở rộng liền **5 trò chơi & mô phỏng mới**: **Sudoku Hóa học** (`ChemSudoku`), **Đấu nguyên tố** (`ElementBattle`), **Jeopardy**, **Ná cao su** (`SlingshotGame`) và **Phòng thí nghiệm ảo** (`VirtualLab`).
  - (`#7`, 18:54) Xây dựng hoàn chỉnh **hệ thống Tài khoản & Phân hạng**: trang đăng nhập (`LoginPage.jsx`), trang cá nhân (`ProfilePage.jsx`), tích xanh xác thực (`VerifiedBadge.jsx`), kết nối `firebase.js`, quản lý đăng nhập `useAuth.jsx`, hạn mức dùng AI (`quota.js`) và phân hạng gói (`tier.js`).
- **Đã sửa lỗi:**
  - (`#2` · `8d5879e`) **Sửa lỗi thuật toán ôn tập ngắt quãng SRS** (`src/lib/srs.js`) tính sai chu kỳ lặp lại câu hỏi.
  - (`#4`, `#6`) Chỉnh sửa nhiều lần luồng gọi và xử lý phản hồi trong `src/lib/ai.js` cùng bố cục khung trò chuyện AI bị vỡ giao diện.
- **Cột mốc cuối tháng:** Hai cô giáo hướng dẫn ký xác nhận đạt 100% tiến độ **Tháng 9/2026**.

---

## CHƯƠNG II: CÀY XUYÊN ĐÊM ĐẦU THÁNG 10 — DI ĐỘNG, KHO ĐỀ, PWA, MEDIAPIPE & CÚ THÓT TIM LỘ KHÓA (01/10/2026 – 11/10/2026)

### Ngày 01/10/2026 — Thức xuyên 0 giờ nâng cấp Lab, giao diện điện thoại & nút chụp ảnh (`#8` – `#15` · `3e30b66` → `484cfab`)

Một ngày cày 8 commits từ 00:17 rạng sáng đến 23:53 đêm!

- **Đã cập nhật / xây mới:**
  - (`#8`, 00:17) Đại tu **Phòng thí nghiệm ảo** nhiều dụng cụ (`LabStage`, `LabTools`, `LabScene`, `LabNotebook`, `labEngine.js`), thêm tìm kiếm hóa chất; bổ sung màn hình **Bảo trì hệ thống** (`Maintenance.jsx`) và bộ giao diện hồ sơ mới (`AuthKit.jsx`, `ProfileFB.css`, `LabProfile.css`).
  - (`#9`, 01:07) Ra mắt **thanh tiêu đề di động** (`MobileHeader.jsx`), thanh điều hướng dưới đáy, tính năng **thu gọn tin nhắn AI dài** và **nút chụp ảnh đề bài trực tiếp**.
  - (`#10` – `#15`) Tạo bộ hiển thị Markdown công thức (`ChatMarkdown.jsx`, `chemText.js`), hiệu ứng chuyển động cuộn trang (`useScrollMotion.js`, `DotOrb.jsx`), trang **Trung tâm Công cụ** (`ToolsPage.jsx`), khu vực thành tích & thống kê hồ sơ (`ProfileAchievements`, `ProfileStats`) và khối tiêu đề trang chủ mới (`HeroLindy.jsx`).
- **Đã sửa lỗi:**
  - (`#8` · `3e30b66`) **Sửa lỗi kết nối mô hình AI Gemini** trong `src/lib/ai.js` và cập nhật dữ liệu phản ứng hóa học (`reactions.js`).
  - (`#11` · `5cfbae0`) Xóa tệp rác `h` lỡ tạo nhầm lúc 1 giờ sáng và tinh chỉnh lỗi hiển thị CSS trên trang chủ/khung chat.

---

### Ngày 02/10/2026 — 9 lượt đẩy mã: Kho đề thi, Sổ câu sai, Thư viện & Trang Quản trị (`#16` – `#24` · `509f25b` → `a82dfe9`)

- **Đã cập nhật / xây mới:**
  - (`#16` – `#23`) Thêm ảnh mã QR (`public/img/qr.png`), xây **Thư viện câu lệnh gợi ý (Prompt Library)** (`PromptLibrary.jsx`, `promptData.js`, `hotData.js`), hoàn thiện thanh điều hướng dưới đáy `BottomNav.jsx`, bộ biểu tượng chat AI và làm mới logo chính thức.
  - (`#24`, 23:17 — 47 tệp) Cú mở rộng lớn đầu tiên: sinh ra toàn bộ phân hệ **Kho đề thi** (`ExamBank`, `ExamDetail`, `ExamTaking`, `ExamResult`), **Sổ tay câu sai** (`WrongNotebook.jsx`), **Thư viện tài liệu** (`DocsLibrary.jsx`), **Thư viện công thức** (`FormulaLibrary.jsx`), **Trang thống kê** (`StatsPage.jsx`) và **Bảng điều khiển Quản trị Admin** (`AdminPanel.jsx`, `admin/ActivityPage.jsx`).
- **Đã sửa lỗi:**
  - (`#17`, `#21`, `#22`, `#23`) Sửa lỗi luồng đăng nhập trong `useAuth.jsx` và `LoginPage.jsx`; tạo tệp `AIChat-fix.css` để vá lỗi tràn khung và lệch căn lề trên màn hình trò chuyện AI.

---

### Ngày 03/10/2026 — Biến web thành ứng dụng PWA, Thanh tìm kiếm nhanh & Trung tâm Đồng hồ (`#25` – `#33` · `14a6708` → `1e11312`)

Một ngày đẩy 9 commits với gần 200 tệp thay đổi:

- **Đã cập nhật / xây mới:**
  - (`#25`, 14:08 — 118 tệp) Tích hợp **PWA cài đặt ra màn hình chính** (`public/manifest.json`, `public/sw.js`), thêm **Thanh lệnh tìm kiếm nhanh** (`CommandPalette.jsx`), thanh điều hướng máy tính (`DesktopNav.jsx`), trang phục thú cưng (`PetSkins.jsx`) và **Bảng học tập nhanh** (`StudySheet.jsx`).
  - (`#27`, `#28`) Thêm hộp thoại **So sánh gói & tính năng** (`CompareModal.jsx`), lời nhắc nâng cấp (`UpgradePrompt.jsx`) và đồng bộ ảnh `prom.png` cho toàn bộ thẻ gợi ý Prompt (`e8bc769`).
  - (`#33`, 22:56 — 69 tệp) Xây dựng **Trung tâm Đồng hồ** (`ClockHub.jsx`), hướng dẫn sổ câu sai (`NotebookGuide.jsx`), giao diện đăng nhập thế hệ 2 (`LoginPage-v2.css`) và mở rộng hệ quản trị (`ApiUsagePanel.jsx`, `CreateExam.jsx`, `GuidePage.jsx`).
- **Đã sửa lỗi:**
  - (`#26`, `#29` – `#32`) Sửa lỗi giao diện thanh điều hướng mới (`nav-home-v2.css`) và đẩy liền **4 bản chỉnh sửa liên tiếp cho `src/lib/ai.js`** trong 33 phút (từ 15:27 đến 16:00) để ổn định phản hồi AI và hộp thoại so sánh.

---

### Ngày 04/10/2026 — AI Tự tạo Quiz & Bộ theo dõi lưu lượng API (`#34` – `#35` · `c8beb38`, `f47d40d`)

- **Đã cập nhật / xây mới:**
  - (`#34`, 00:29) Ra mắt **Trình tạo trắc nghiệm bằng AI** (`AIQuizGenerator.jsx`, `AiPanel.jsx`, `AiQuiz.jsx`), cổng kiểm tra gói VIP (`VipGate.jsx`, `useVip.js`), hook gọi AI (`useAsk.js`) và bộ đo lưu lượng API (`apiTracker.js`); nâng cấp giao diện Bảng tuần hoàn (`periodic-table.css`, `element-modal.css`).
- **Đã sửa lỗi:**
  - (`#35`, 00:58) Đồng bộ lại logic xử lý giữa `src/lib/ai.js`, `src/services/ai.js` và `src/services/apiTracker.js` để không bị đếm sai lượt gọi.

---

### Ngày 08/10 – 09/10/2026 — Bản kiểm toán đầu tiên, Trang giới thiệu & Chân trang (`#36` – `#40` · `2bc3662` → `87e0b55`)

- **Đã cập nhật / xây mới:**
  - (`#36`, 08/10) Viết bản **Kiểm toán nâng cấp toàn diện hệ thống** (`docs/AUDIT-NANG-CAP-AITK.md`); bổ sung kho chủ đề Hóa (`chemTopics.js`), ngân hàng câu hỏi cho trò chơi (`gameQuestionBank.js`, `QuestionBankPicker.jsx`), âm thanh trò chơi (`gameAudio.js`) và cải tiến toàn bộ loạt mini-game KHTN.
  - (`#37`, 08/10) Viết lại tài liệu kỹ thuật `README.md`.
  - (`#38` – `#40`, đêm 08/10 → rạng sáng 09/10) Xây dựng **Trang giới thiệu công khai** (`Landing.jsx`), thanh dùng thử cho khách (`GuestBar.jsx`), video giới thiệu AI (`ai-intro.mp4`), **Chân trang chính thức** (`SiteFooter.jsx`) và ảnh bìa (`banner.png`).

---

### Ngày 10/10/2026 — Đặt nền móng Giám sát phòng thi Edge AI MediaPipe & Lớp học số (`#41` · `9657e82`)

- **Đã cập nhật / xây mới (122 tệp tin):**
  - Đưa thẳng các mô hình trí tuệ nhân tạo biên **MediaPipe Vision** chạy cục bộ xuống trình duyệt (`face_landmarker.task`, `hand_landmarker.task`, `vision_wasm_internal.wasm`) kèm trang chế độ ngoại tuyến (`public/offline.html`).
  - Xây dựng toàn bộ hạ tầng **Lớp học & Phòng thi trực tuyến**: `ClassDetailModal.jsx`, `DashShell.jsx`, `ExamCreate.jsx`, `ExamJoin.jsx`, `LiveProctorView.jsx` (màn hình giáo viên giám sát trực tiếp), `LiveSessionBanner.jsx` và tệp phân quyền `firestore.rules`.

---

### Ngày 11/10/2026 — Ngân hàng câu hỏi giáo viên, Cú thót tim lộ khóa bảo mật & Bộ đệm chống mất bài (`#42` – `#49` · `bb25fbf` → `d5e6f32`)

Một ngày đầy kịch tính với **8 commits** từ 02:51 sáng đến 21:52 tối:

- **Đã cập nhật / xây mới:**
  - (`#42`, 02:51) Thêm hộp thoại **Xin thi lại** (`RetryRequestModal.jsx`), dịch vụ proxy Gemini (`gemini.js`, `useGeminiProxy.js`) và nâng cấp luồng lớp học `MyClasses`, `StudentClass`, `TeacherDashboard`.
  - (`#43`, 14:01) Xây dựng **Ngân hàng câu hỏi cho Giáo viên** (`QuestionBank.jsx`, `QuestionBankForm.jsx`, `ExamPickerFromBank.jsx`, `questionBank.js`), đồng thời dọn sạch **40 tệp quản trị bị trùng lặp** trong thư mục thừa `admin/admin/`.
  - (`#46`, 21:27) Bổ sung hàng loạt module trụ cột cho độ tin cậy: **`ErrorBoundary.jsx`** (bắt lỗi toàn ứng dụng tránh màn hình trắng), **`ExamManagePanel.jsx`**, **`seededShuffle.js`** (đảo đề theo hạt giống nhất quán), **`serverClock.js`** (đồng bộ giờ máy chủ), **`submitQueue.js`** (hàng đợi nộp bài dự phòng khi mạng yếu), `functions/index.js` và script phân quyền `setAdmin.mjs`.
- **Đã sửa lỗi (Cực kỳ quan trọng):**
  - (`#44`, 14:08 · `5e2cd47`) **Sửa lỗi sai đường dẫn nhập `ai.js`** từ thư mục `lib` trong `src/services/api.js`.
  - (`#45`, 14:15 · `1ae632c`) **Sửa lỗi hook `useAsk.js`** gọi sai chức năng AI.
  - (`#46`, `#47`, 21:27–21:29 · `1f5b80c`, `1390e3b`) **Xử lý sự cố bảo mật đầu đời:** phát hiện đẩy nhầm tệp khóa tài khoản dịch vụ (Service Account key) lên kho Git → lập tức thu hồi khóa cũ, xóa bỏ hoàn toàn khóa bị lộ khỏi mã nguồn và siết chặt `.gitignore`.

---

## CHƯƠNG III: CÚ ĐỘT PHÁ KHẢO THÍ SỐ — OMR CAMERA, AUTOEXAM, `BigInt`, LAB 3D & QUẢN TRỊ GVBM (12/10/2026 – 26/10/2026)

### Ngày 12/10/2026 — Ngày bùng nổ: Chấm phiếu A4 bằng Camera & AutoExam Ma trận (`#50` – `#54` · `54c30bd` → `b26b5a3`)

- **Đã cập nhật / xây mới:**
  - (`#50`, 02:41) Chuẩn hóa thư mục kỹ năng phát triển `.agents/` và tinh chỉnh toàn bộ luồng Firebase Functions, giao diện hồ sơ & trang chủ.
  - (`#51`, 12:50 · `e0780ca`) **Tích hợp chấm phiếu trắc nghiệm A4 OMR qua camera** (`PaperGrading.jsx`, `src/lib/omr.js`, `paperGrade.js`, `paperStore.js`) bằng thuật toán nắn ảnh Homography DLT và tách kênh màu Đỏ ngay trên trình duyệt.
  - (`#52`, 13:10 · `68c8616`) Hoàn thiện trình chỉnh sửa phiếu **SheetEditor** kèm phân tích camera trực tiếp.
  - (`#53`, 13:35 · `3c0aa09`) Ra mắt **AutoExam Studio** (`AutoExamStudio.jsx`, `matrixAiService.js`) — trợ lý AI hỏi kỹ cấu trúc và sinh đề thi đúng ma trận 3 dạng thức mới GDPT 2018.
  - (`#54`, 15:14 · `b26b5a3`) Nâng cấp toàn diện giao diện quản trị giáo viên **toàn màn hình xanh Sapphire**, thêm **Bộ mô phỏng thi thử cho giáo viên** (`ExamPreviewSimulator`, `TeacherSimulatorHub`), phân tích lớp học (`classInsights.js`), **bản in A4** và **đảo 4 mã đề tự động**.

---

### Ngày 13/10/2026 — Bộ nhập/xuất đề thi & Hệ linh kiện giao diện Giáo viên (`#55` – `#56` · `8fd0c24`, `9f3e21f`)

- **Đã cập nhật / xây mới:**
  - (`#55`, 17:46) Tạo **Bảng phân tích chuyên sâu** (`InsightPanel.jsx`) và bộ linh kiện giao diện giáo viên chuẩn hóa (`BentoCard`, `GlassCard`, `HexStat`, `PillTabs`, `SidePanel`, `Skeleton`...).
  - (`#56`, 21:32) Xây dựng **Trình nhập đề thi đa định dạng** (`ExamImporter.jsx`, `examParser.js`), **Trình xuất đề thi** (`examExport.js`), danh mục chuyên đề theo môn (`topicsBySubject.js`) và nâng cấp trình sinh phiếu OMR (`omrSheetGenerator.js`).

---

### Ngày 14/10/2026 — Hệ thống nạp Credit tự động, Thẻ VIP & Kết nối Supabase (`#57` · `b210a67`)

- **Đã cập nhật / xây mới:**
  - Xây dựng hoàn chỉnh phân hệ **Nạp Credit VietQR / SePay** (`CreditTopUp.jsx`, `creditService.js`), **Thẻ trạng thái VIP** (`VipStatusCard.jsx`, `vipService.js`), hiệu ứng chuyển động thú cưng (`usePetAnim.js`), cấu hình liên kết **Supabase** và bản vá hiển thị giáo viên trên điện thoại (`teacher-mobile-fix.css`).

---

### Ngày 16/10/2026 — Game cử chỉ Camera, Linh vật Bé Elec bản SVG & Dọn 10 tệp CSS thừa (`#58` · `5011553`)

*(Trong ngày 15/10 và rạng sáng 16/10, tôi hoàn thiện lõi tính toán tất định `chemBalance.js` dùng khử Gauss-Jordan phân số `BigInt`, `scientificTools.js` chống ảo giác AI và đóng gói bản cập nhật lớn lúc 00:18)*

- **Đã cập nhật / xây mới (126 tệp tin):**
  - Ra mắt **Trò chơi điều khiển bằng cử chỉ Camera** (`CameraGame.jsx`), bộ 4 sắc thái **linh vật Bé Elec** (`elec-default/happy/think/wink.svg`), ảnh nền định dạng `.avif` siêu nhẹ cho trang giới thiệu và viết 4 tài liệu thiết kế chuẩn (`ADMIN-TEACHER-UI.md`, `AI-NANG-CAP.md`, `TEN-NGUYEN-TO.md`, `UI-AI.md`, `.env.example`).
- **Đã sửa lỗi & dọn dẹp:**
  - Xóa bỏ **10 tệp CSS cũ chồng chéo** của khung trò chuyện AI (`AIChat-fix.css`, `AIChat-pro.css`, `AIChat-glass.css`...) để hết xung đột kiểu dáng.

---

### Ngày 18/10 – 21/10/2026 — Lab Hóa học 3D, Tối ưu Lazy-Load CSS & Khung AI Toàn màn hình (`#59` – `#65` · `d904526` → `91ca12b`)

- **Đã cập nhật / xây mới:**
  - (`#59`, 18/10) Tài liệu hóa & triển khai **Phòng thí nghiệm Hóa học 3D Three.js** (`docs/LAB-3D.md`), thực hiện kế hoạch **Hợp nhất & tải lười CSS** (`CSS_CONSOLIDATION_PLAN.md`, `CSS_LAZY_LOADING_COMPLETE.md`), hướng dẫn bảo mật API (`API_SECURITY_GUIDE.md`) và Cloud Functions.
  - (`#61` – `#65`, 18/10 → 21/10) Tạo đội ngũ nhân vật `ElecCrew.jsx` / `ElecBuddies.jsx`, bảng cơ sở dữ liệu câu sai trên Supabase (`004_wrong_questions.sql`), nâng cấp **giao diện Trợ lý AI toàn màn hình hiện đại** (`ai-fullscreen.css`, `ai-chatgpt.css`, `ChatGptIcons.jsx`) và làm mới Thư viện Prompt (`prompt-library.css`).
- **Song song ngoài thực tế:** Bắt đầu triển khai **Thực nghiệm sư phạm đối chứng trên 191 học sinh** Trường THPT Đông Thụy Anh (94 HS thực nghiệm lớp 11A5, 11A7 và 97 HS đối chứng).

---

### Ngày 22/10 – 23/10/2026 — Thời khóa biểu, Đề thi dạng giấy, Chế độ Máy yếu & Bảo vệ đa tầng (`#66` – `#73` · `8797f24` → `5368121`)

- **Đã cập nhật / xây mới:**
  - (`#66` – `#68`, 22/10) Ra mắt **Thời khóa biểu liên môn** (`Schedule.jsx`), bộ chấm điểm tự động chuẩn 3 phần (`examScoring.js`), **Chế độ hiển thị đề thi dạng tờ giấy** (`ExamPaperView.jsx`, `examLayout.js`), tính năng tự ẩn thanh điều hướng khi làm bài và hook **chống gian lận trên di động** (`useMobileGuard.js`).
  - (`#69` – `#73`, 23/10) Bổ sung **chống gian lận bằng cảm biến chuyển động** (`useMotionGuard.js`), chuẩn hóa nộp bài (`examSubmit.js`), làm mới `ClockHub` & `Pomodoro` phong cách cực quang Aurora, tăng cường quy tắc `firestore.rules.fixed`, và tạo **Chế độ Tối ưu Hiệu năng Máy yếu** (`src/lib/perf.js`, `src/perf-lite.css`).
- **Đã sửa lỗi:**
  - (`#70`, `#71`, `#72`) Sửa liên tiếp 2 lần lỗi dàn trang đề thi trong `examLayout.js` và vá lỗi gọi AI trong `src/lib/ai.js`.

---

### Ngày 25/10 – 26/10/2026 — Nâng cấp GVBM, Trung tâm Phân tích AI, Bảng xếp hạng & Khai sinh SEO (`#74` – `#84` · `f5bd7f7` → `27e7c63`)

- **Đã cập nhật / xây mới:**
  - (`#74`, `#76`, 25/10) Viết các kịch bản dựng Báo cáo khoa học 50 trang (`report/`), tạo bộ kiểm tra khởi động nhanh `boot-guard.js` và đo hiệu năng thực tế trên cả máy tính lẫn điện thoại `360×640`.
  - (`#77`, 26/10 sáng) Biên soạn và triển khai 3 gói nâng cấp lớn: **Quản trị Giáo viên**, **Phân quyền Giáo viên bộ môn (GVBM) bằng khóa base32 32 ký tự + Trung tâm Learning Analytics AI**, và **Lộ trình kiến thức gắn chuẩn `topic_id`** liên thông Sổ câu sai SRS (119 ca kiểm thử đầu tiên đạt 100%).
  - (`#80` – `#84`, 26/10 tối) Ra mắt **Bảng xếp hạng lớp học** (`LeaderboardCard.jsx`, `leaderboard.js`, kèm `tests/leaderboard.test.js`); lần đầu tiên đặt nền móng **SEO cho website**: tạo `public/robots.txt`, `public/sitemap.xml`, ảnh chia sẻ `og-image.png`, tệp `vercel.json` và xác minh **Google Search Console** (`google2cde4e78cb642518.html`).
- **Đã sửa lỗi:**
  - (`#75`, 25/10 · `8181e2a`) **Sửa lỗi `.gitignore`:** tách riêng dòng `*.db` để chặn triệt để các tệp cơ sở dữ liệu cục bộ bị đẩy nhầm lên Git.
  - (`#78`, `#79`, 26/10) Rà soát và sửa lỗi trên cả **4 lớp bảo vệ phòng thi** (`useExamGuard`, `useMobileGuard`, `useMotionGuard`, `useProctorCamera`) cùng phiên làm bài `examSession.js` và quy tắc `firestore.rules`.
  - (`#83`, `#84`, 26/10) Hai lần tinh chỉnh `vercel.json` lúc 23:11 và 23:20 để định tuyến đúng tệp xác minh Google.

---

## CHƯƠNG IV: KẾT QUẢ THỰC NGHIỆM, XOAY ĐA KHÓA AI CHỐNG LỖI 429 & NGHIỆM THU CẤP TRƯỜNG (29/10/2026 – 10/11/2026)

### Ngày 29/10 – 01/11/2026 — AI Nguyện vọng 3 tầng, Báo cáo 70 trang & Nghiệm thu 18 Mini-games (`#85` – `#87` · `3a0680f` → `93a7625`)

- **Đã cập nhật / xây mới:**
  - (`#85`, `#86`, 29/10 — 273 tệp, +77.584 dòng) Triển khai **Động cơ AI Tư vấn Nguyện vọng Đại học 3 tầng rủi ro** (Mơ ước 25% – Vừa sức 50% – An toàn 25%) dựa trên hơn 100 trường ĐH; chạy script Python vẽ biểu đồ hiệu năng 3 nhóm thiết bị, sơ đồ ERD và cây phân quyền; hoàn tất bài **Post-test trên 191 học sinh** với kết quả nhóm thực nghiệm tăng **+19,2%** điểm trung bình (6,25 → 7,45), nộp bài đúng hạn **93,8%**, làm chủ câu sai **89,6%**.
  - (`#87`, 01/11 — 147 tệp) Chạy kiểm định toàn bộ 18 trò chơi KHTN, hoàn thiện bản **Báo cáo khoa học 70 trang**, Kế hoạch nghiên cứu và Phiếu khai báo minh bạch AI chuẩn Thông tư 84.

---

### Ngày 06/11 – 07/11/2026 — Chẩn đoán đề thi AI, Định dạng Công thức Hóa & Vòng xoay đa khóa chống lỗi 429 (`#88` – `#92` · `19d049e` → `7a576a5`)

- **Đã cập nhật / xây mới:**
  - (`#88`, 06/11 — 337 tệp) Nạp kho tài liệu đề thi thử 2025–2026 các trường/sở và soạn tầm nhìn `DINH_HUONG_ELEC_AI_2027.md`.
  - (`#89`, `#90`, 06/11) Thêm **Chẩn đoán bẫy đề thi bằng AI** (`ExamAiDiagnostic.jsx`) và bộ **tự động chuẩn hóa chỉ số công thức hóa học** (`chemFormulaFormatter.js`) cho xuất đề Word/PDF.
  - (`#91`, `#92`, 00:54 sáng 07/11 · `7cb3a2a`, `7a576a5`) Xây dựng cơ chế **Vòng xoay đa khóa AI và tự động chuyển đổi dự phòng (Multi-key Rotation & Auto-Failover)** trong `ai.js`, `aiRouter.js`, `examAiUtils.js` kèm kiểm thử `aiRouter.test.js` — giúp web không bao giờ bị chết giữa chừng khi một khóa API hết hạn hoặc chạm giới hạn `HTTP 429`.
- **Mốc 08/11 – 10/11/2026:** Toàn bộ **486/486 ca kiểm thử Vitest (47 tệp)** vượt qua 100% trong 9,08 giây; chấm thử 50 phiếu OMR đạt chính xác **98,2%** (1,4 giây/phiếu). Ngày **10/11/2026**, dự án được Hội đồng khoa học Trường THPT Đông Thụy Anh **Nghiệm thu Xuất sắc cấp trường**.

---

## CHƯƠNG V: LÊN TÊN MIỀN `elecai.id.vn`, DỰNG LÁ CHẮN ANTI-DDOS, NATIVE MOBILE & 3 VÒNG ĐẠI RÀ SOÁT SỬA LỖI (12/11/2026 – 18/11/2026)

### Ngày 12/11/2026 — Lên tên miền chính thức `elecai.id.vn`, Prerender 15 route & 20 bài PR (`#93` – `#99` · `e832321` → `e060c7d`)

- **Đã cập nhật / xây mới:**
  - (`#93`, `#96`, `#97`) Đóng gói bản hoàn chỉnh Báo cáo KHKT, bộ 6 ảnh truyền thông Fanpage, **20 bài viết truyền thông & chuyên môn**, cùng các trang pháp lý công khai (`nha-sang-lap.html`, `gioi-thieu.html`, `chinh-sach-bao-mat.html`, `dieu-khoan-su-dung.html`) và nâng cấp Service Worker lên phiên bản v3.
  - (`#98`, `#99`) Viết kịch bản **kết xuất trước HTML tĩnh (prerender)** cho 15 đường dẫn công cụ công khai (`scripts/prerender-seo-routes.mjs`) và xác minh **Bing Webmaster** (`BingSiteAuth.xml`).
- **Đã sửa lỗi:**
  - (`#94` · `5494692`) **Sửa lỗi thiếu `favicon.ico` và bộ biểu tượng logo đa kích thước** (48px, 96px, 144px, 192px), chuẩn hóa dữ liệu cấu trúc Schema.org.
  - (`#95` · `e8b1943`) **Sửa lỗi Review Snippet không hợp lệ trên Google Search** bằng cách chuyển sang đúng chuẩn `SoftwareApplication`.

---

### Ngày 13/11/2026 — Email OTP tên miền riêng, Chống DDoS, Cứu sập Vercel & Lột xác Teacher Workspace (`#100` – `#108` · `4256a82` → `5b937ba`)

Một ngày dày đặc 9 commits — vừa lên tính năng, vừa dập lửa production:

- **Đã cập nhật / xây mới:**
  - (`#100`, 12:48) Tích hợp **Resend Transactional Email** gửi mã OTP xác thực từ đúng tên miền **`elecai.id.vn`** (`api/email-otp.js`, `VerifyEmailGate.jsx`, `OnboardingSurveyModal.jsx`, giao diện OTP sáng đẹp có ảnh động và avatar).
  - (`#102`, 19:32 · `a3ab1d1`) Lắp **lá chắn bảo mật đa lớp**: thêm tiêu đề **CSP**, giới hạn tần suất theo IP (**IP Rate Limiting**), bẫy bot chống DDoS và viết tài liệu hướng dẫn chống DDoS với Cloudflare (`huong-dan-chong-ddos-cloudflare.md`).
  - (`#104` – `#108`, 20:27–21:19) Cải tổ mạnh **Bảng điều khiển Giáo viên** theo phong cách phần mềm SaaS hiện đại (lấy cảm hứng từ Floe / Tasklify / DoDo): xóa bỏ biểu tượng cảm xúc (emoji) thừa, làm sạch kiểu chữ và icon SVG, thiết kế lại lưới KPI, thẻ thư mục pastel và bổ sung **xuất bảng điểm Excel chuẩn vnEdu**.
- **Đã sửa lỗi:**
  - (`#101`, 12:57 · `d21611b`) **Cứu lỗi sập máy chủ `ERR_REQUIRE_ESM` trên Vercel Node runtime** chỉ trong 9 phút bằng cách hạ phiên bản `firebase-admin` về v13.
  - (`#103`, 19:59 · `cc44dde`) **Sửa lỗi bị cắt chữ trên thanh điều hướng trang giới thiệu máy tính** bằng cách nới rộng khung chứa và đệm nút bấm (`landing-ocean.css`).

---

### Ngày 14/11/2026 — Xuất Excel vnEdu, Nhập đề Word/PDF chính xác cao & Đại kiểm toán sửa lỗi 95 tệp (`#109` – `#113` · `9f47090` → `332ccbf`)

- **Đã cập nhật / xây mới:**
  - (`#109`, 10:04) Làm mới **Teacher Studio v2**, tạo biểu trưng thương hiệu `ElecBrandMark.jsx`, mô-đun xuất Excel vnEdu (`excelExport.js`), dọn sạch 14 tệp giáo viên cũ thừa và bổ sung bộ test mới.
  - (`#112`, 21:39) Nâng cấp giao diện nhập đề Word (`word-importer.css`), **trình đọc đề PDF độ chính xác cao** (`pdfExamReader.js`) và **xuất đề thi PDF khổ A4**.
- **Đã sửa lỗi:**
  - (`#110`, 19:32 · `95199cd`) **Sửa lỗi đăng nhập Google bị chính sách CSP chặn:** bổ sung tên miền Google/Firebase vào CSP, thêm cơ chế đăng nhập chuyển hướng dự phòng và cho phép bỏ qua Service Worker khi xác thực (`tests/googleAuthConfig.test.js`).
  - (`#111`, 20:58 · `a4d6121`) **Sửa hàng loạt lỗi khảo thí:** nhập tệp Word lỗi định dạng, gán bài cho lớp học, nén ảnh tự động (`imageUtils.js`) và vá đứt gãy luồng tạo đề bằng AI.
  - (`#113`, 23:53 · `332ccbf`) **Đợt tổng rà soát sửa lỗi toàn diện trên 95 tệp tin:** vá lỗi trải dài từ xác thực tài khoản, bài thi, công cụ giáo viên, trợ lý AI, lộ trình, trò chơi, cộng đồng, trang quản trị cho tới Lab 3D.

---

### Ngày 15/11/2026 — Kỷ lục 25 commits trong một ngày: AEO/GEO, Native iOS Super-App & 3 vòng Deep Audit (`#114` – `#138` · `7350f4d` → `60782e5`)

Ngày làm việc căng thẳng và năng suất nhất tháng 11 — liên tục từ 16:32 chiều tới 23:56 đêm:

- **Đã cập nhật / xây mới:**
  - (`#114`, 16:32) Tối ưu **AEO & GEO** (tối ưu cho công cụ tìm kiếm AI): ra mắt `public/llms-full.txt`, Schema `Speakable` & `HowTo`, và giao thức báo chỉ mục tức thì **IndexNow**.
  - (`#117` – `#119`, 17:23–18:04) Thêm **AI Server Proxy** (`api/ai-chat.js`), **Phòng mô phỏng Lý – Sinh** (`ScienceSimLab.jsx`), **Gia sư giọng nói (Voice Tutor)**, chế độ luyện nhanh **5 phút vá lỗ hổng**, **Thẻ chia sẻ thành tích dạng vé Coupon** (`ShareAchievementModal.jsx`), tách nhỏ gói build Vite và đồng bộ 100% icon vector + linh vật Bé Elec.
  - (`#120` – `#126`, 18:19–19:54) Nâng cấp Mega Menu máy tính và **lột xác hoàn toàn giao diện di động thành trải nghiệm ứng dụng iOS Native / Super-App** (`native-mobile-app.css`) đồng bộ trên Trang chủ, Phòng thi ảo, Chat AI, Lộ trình, Sổ câu sai, Bảng tuần hoàn, Cân bằng PTHH, Hướng nghiệp, Điểm chuẩn, Tính điểm và thanh dock mang logo ELEC AI xanh dương.
  - (`#127`, 20:31) Gia cố **chống gian lận phòng thi**: thêm giám sát âm thanh (`useAudioGuard.js`), kiểm tra camera người thật (liveness) và điều khiển trực tiếp từ giáo viên (`tests/proctorSecurity.test.js`).
  - (`#135` – `#137`, 23:14–23:48) Nâng cấp giao diện Studio Bento cho `ClassDetailModal` và hợp nhất không gian làm việc **Giáo viên bộ môn (GVBM)**.
- **Đã sửa lỗi (12 lượt vá lỗi lớn nhỏ chỉ riêng trong tối 15/11!):**
  - (`#115`, `#116` · `c2b851e`, `d07cee2`) **Chống nhầm lẫn danh tính & ảnh cá nhân** vì AI tìm kiếm hay nhầm tên *"Nguyễn Thế Duy"* với người trùng tên ở Tập đoàn Dầu khí (PetroVietnam) + thêm tham số xóa cache CDN để ảnh chân dung hiển thị ngay.
  - (`#120`, `#121` · `adbd588`, `5dc8bfc`) **Sửa "vùng chết" điều hướng di động ở độ rộng màn hình `721–768px`**, dọn rối menu công cụ và sửa lỗi tràn ngang ở phần tiêu đề/thẻ Bento trên điện thoại.
  - (`#128` · `eb1565c`) **Giảm cảnh báo gian lận nhầm (false-positive)** khi học sinh phóng to/thu nhỏ, thi trên điện thoại hoặc có tiếng ồn micro nhẹ.
  - (`#129` · `4d14ab1`) **Sửa 4 lỗi nền tảng:** lệch ca kiểm thử `aiPrompts`, thiếu ảnh linh vật Bé Elec, lỗ hổng bảo mật ở `api/ai-chat.js` và lỗi định tuyến tệp WASM/Service Worker trên Vercel.
  - (`#130` · `392b915`) **Sửa lỗi đọc giọng robot khô cứng:** ép trình duyệt chọn giọng tiếng Việt tự nhiên và bổ sung **Gemini TTS đám mây dự phòng**.
  - (`#131` · `4710381`) **Sửa lỗi chữ mờ thiếu tương phản ở Chế độ Sáng** trên Bảng phấn tương tác 3D.
  - (`#132`, `#133`, `#134` · `1605a81`, `b16fff8`, `255a7bb`) **Thực hiện 3 vòng đại kiểm toán sửa lỗi liên tiếp cho phân hệ Giáo viên:** sửa quyền đồng bộ OMR, dự phòng AI proxy, giao đề nhanh, hạn mức thi lại, lưu ngân hàng câu hỏi, cấu hình phát hành đề, nhập OMR, quy tắc Firestore, đồng bộ lớp, hộp thoại sửa đề, bộ mô phỏng, xuất đề và luồng giám sát.
  - (`#135`, `#136`, `#138`) **Sửa lỗi biểu đồ tròn 0%**, lỗi biến màu phản hồi trong chi tiết lớp và **đại tu sửa lỗi logic/căn chỉnh bảng Giáo viên bộ môn** (`SubjectTeacherPanel`).

---

### Ngày 17/11 – 18/11/2026 — Gói VIP/PRO công bằng, Chế độ Tối & Viên gạch đầu cho Zalo Bot (`#139` – `#142` · `207f34e` → `e0fec2d`)

- **Đã cập nhật / xây mới:**
  - (`#139`, `#140`, 17/11) Thiết kế lại bảng giá gói minh bạch (`entitlements.js`, `TeacherVipLock.jsx`), tặng sẵn giáo viên **10 lượt nhập đề Word + 30 lượt tạo đề thủ công miễn phí**, tinh chỉnh giao diện di động cho cả học sinh lẫn giáo viên và gia cố cách ly bộ nhớ đệm VIP (`vipCacheIsolation.test.js`).
  - (`#142`, 18/11) Cập nhật khu vực video hướng dẫn YouTube, gắn nhóm cộng đồng Zalo và dựng phiên bản đầu tiên của **ELEC Zalo Bot** (`api/zalo-bot.js`, `scripts/zalo-bot/`).
- **Đã sửa lỗi:**
  - (`#139` · `207f34e`) **Sửa lỗi giao diện Chế độ Tối (Dark Mode)** trên 73 tệp khắp toàn ứng dụng và AI Agent.
  - (`#141` · `e2d4689`) **Sửa lỗi trang Quản trị:** vá hàng rào bảo vệ liên kết sâu (deep-link guard), nút thao tác thanh trên, giao diện tối/di động và **đồng bộ gói VIP/PRO 199k/399k trên Firestore** (`tests/adminProSync.test.js`).

---

## CHƯƠNG VI: KỶ NGUYÊN QUANTUM BLUEPRINT, 6 TRỤ CỘT SƯ PHẠM, 105 ĐẠI HỌC & OMR 3x BURST (21/11/2026 – 26/11/2026)

### Ngày 21/11/2026 — 7 Lab Vật lí, Casio 580, 6 Trụ cột Sư phạm & Diệt lỗi Firestore `b815` (`#143` – `#155` · `d2c9619` → `e6397cf`)

13 commits dồn dập biến ELEC Science AI thành nền tảng học thuật chuẩn mực:

- **Đã cập nhật / xây mới:**
  - (`#143`, 16:31 — 212 tệp) Ra mắt **Phòng thí nghiệm Vật lí Studio 7 mô phỏng**, chuẩn công thức GDPT 2026 (**đkc `24,79 L/mol`**), **AI Chat Studio Pro**, **Credit & Streak 2.0**, **máy tính giả lập Casio fx-580VNX** (`Casio580Page/Widget`), **biểu đồ nhiệt học tập 365 ngày** (`ActivityHeatmap365`), **Cửa hàng đổi thưởng** (`RewardShopModal`), thẻ kiểm tra tư duy Socratic, chấm thi phía máy chủ (`api/submit-exam.js`) và mô hình nhận diện vật thể gian lận (`efficientdet_lite0.tflite`).
  - (`#146`, `#147`, 20:20) Nâng cấp bài **Kiểm tra chẩn đoán** lên bản phân tầng 25/40 câu phủ kín **100% 49 chương KHTN** (`roadmapExercisesExpansion.js`) và đồng bộ tông xanh thương hiệu **ELEC Cobalt Blue (`#2f6bff`)**.
  - (`#148`, `#149`, `#151`, `#152`, 20:49–22:43) Triển khai **Nâng cấp 6 Trụ cột Sư phạm**:
    1. **Inq-ITS Lab Coach & Thang đánh giá CER** (Khẳng định – Bằng chứng – Lập luận) kèm biểu đồ xu hướng SVG trực tiếp cho toàn bộ **11 phòng thí nghiệm KHTN**.
    2. **Chấm bài tự luận theo thang điểm kiểu Gradescope** (`EssayRubricGrader.jsx`) hỗ trợ xuất Word.
    3. **Trung tâm sư phạm giáo viên chuẩn Công văn 5512 / 7991 / Thông tư 22** (`TeacherPedagogyWorkbench.jsx`) kèm bảng ma trận 6 cột.
    4. **Kiến trúc thi chẩn đoán 3 pha kiểu Bluebook** (gạch bỏ phương án nhiễu, đồng hồ từng câu).
    5. **Gia sư Socratic & Cầu nối Lab gắn trực tiếp vào từng bài SGK**.
    6. Tra cứu nhanh mọi chuyên đề theo mã **`[ELEC-ID]`** trong `CommandPalette`.
  - (`#154`, `#155`, 22:58–23:11) Nâng cấp thanh điều hướng máy tính lên biểu tượng vector chuẩn Apple SF-Symbols và kiến trúc **3 vùng không gian kiểu Apple visionOS × Linear**.
- **Đã sửa lỗi:**
  - (`#145`, 20:00 · `62a2eb1`) **Triệt tiêu hoàn toàn lỗi tràn bộ nhớ cục bộ `QuotaExceededError (ID: b815)` của Firestore** bằng cách tắt cơ chế `WebStorageSharedClientState` và viết bộ bảo vệ tự dọn dẹp `localStorage` khi đầy.
  - (`#150`, 22:03 · `66da76e`) **Sửa lỗi thiếu xuất dữ liệu `ROADMAP_EXERCISES`** khiến tìm kiếm `[ELEC-ID]` trên `CommandPalette` không hiển thị kết quả.
  - (`#153`, 22:52 · `6bf01d4`) **Sửa lỗi tràn thanh công cụ nhập tin nhắn** trong khung trò chuyện AI.

---

### Ngày 22/11/2026 — Liquid Notch Navbar, Đồng bộ đa thiết bị & Kiểm toán hoàn tiền Credit (`#156` – `#169` · `9789af5` → `725fd6f`)

14 commits từ 08:40 sáng tới 14:05 chiều, tập trung vào độ tinh xảo và sự ổn định tuyệt đối:

- **Đã cập nhật / xây mới:**
  - (`#156` – `#160`) Phủ lớp hoàn thiện **Apple visionOS × Linear Cobalt** toàn hệ thống (`apple-cobalt-polish.css`), ra mắt thanh điều hướng **Liquid Notch** bo cong ngược độc đáo, hệ thống giao diện **ELEC Quantum Blueprint** với HUD Ngọn lửa Streak & Năng lượng Credit.
  - (`#162`, `#165`, `#169`) Nâng cấp trí tuệ **Teacher AI Copilot**, thiết kế lại trải nghiệm `#ai` & `#virtual-exams` riêng cho điện thoại `<=768px`, và thay áo mới hoàn toàn cho trang cá nhân (`ProfileAtlasDashboard.jsx` kiểu Spatial Pearl & Royal Cobalt Bento Atlas).
- **Đã sửa lỗi:**
  - (`#161` · `4ddaf66`) **Sửa lỗi hệ thống hướng dẫn tự động "cướp lời"** khi học sinh đang tải tài liệu lên nhờ AI phân tích (`tests/docChatPipeline.test.js`).
  - (`#162` · `dd4b627`) **Sửa lỗi hộp bật lên `#ai`** bị lệch vị trí.
  - (`#163` · `d0b50d5`) **Sửa lỗi mất lịch sử chat khi đổi máy:** đồng bộ toàn bộ đoạn trò chuyện AI học sinh và Teacher Studio lên Firestore theo từng `uid` (`tests/cloudChatSync.test.js`).
  - (`#164` · `2586f4b`) **Sửa lỗi thanh bên `.ds-sidebar` bị lớp phủ mờ đè lên** trên màn hình nhỏ `<=900px` bằng cách nâng đúng thứ tự `z-index`.
  - (`#166` · `92a039f`) **Sửa lỗi linh vật Bé Elec phóng quá khổ trên StudySheet**, vá lỗi xếp chồng hộp thoại và xây **`cloudStudySync.js`** hợp nhất đồng bộ đa thiết bị cho toàn bộ chuỗi Streak, điểm XP, lịch sử học, bài thi và nguyện vọng.
  - (`#167` · `efcf9fe`) **Kiểm toán và bịt chặt toàn bộ luồng Credit AI trên 27 tệp:** đảm bảo tính phí đúng biểu giá và **tự động hoàn Credit khi AI lỗi** (`tests/creditAudit.test.js`).
  - (`#168` · `d1b51de`) **Kiểm toán đồng bộ tài khoản trên 39 tệp:** sửa lỗi trò chuyện thời gian thực, đảm bảo dọn sạch dấu vết phiên cũ khi đăng xuất và bổ sung các kho dữ liệu bị đồng bộ sót (`tests/accountSyncAudit.test.js`).

---

### Ngày 23/11/2026 — Chuẩn đa môn GDPT 2025 & Bộ ba hộp thoại OMR chuyên nghiệp (`#170` · `a68fc3f`)

- **Đã cập nhật / xây mới (90 tệp tin):**
  - Mở rộng chuẩn đa môn theo quy định Bộ GD&ĐT 2025, tách riêng 3 giao diện OMR chuyên sâu (`OmrCameraModal.jsx`, `OmrPrintStudioModal.jsx`, `SheetAnswerOverlay.jsx`, kèm kiểm thử `omrSheetGenerator.test.js`) và rà soát độ tin cậy toàn bộ quy trình giáo viên.

---

### Ngày 24/11/2026 — Ngày sáng tạo bùng nổ: 26 commits — 105 Trường ĐH, 105 Trang phục Bé Elec, Tủ sách 3D & Trái tim 3D (`#171` – `#196` · `98dfe82` → `adecd54`)

Một ngày kỷ lục khác với **26 commits** liên tiếp:

- **Đã cập nhật / xây mới:**
  - (`#171`, 10:01) Nâng cấp **Doc Studio Pro**, gói công cụ nâng cao Học sinh/Giáo viên, **mô hình Trái tim 3D** (`Heart3DViewer.jsx`, `heart-3d.glb`), **Phát hiện thông đồng gian lận bài thi** (`examCollusionDetector.js`), **Bộ công cụ lớp học** (`ClassroomToolkitModal`), **Bảng kiểm soát Quản trị** (`AuditLogPage`, `FinanceHealthPage`, `ReportManager`) và phát thông báo dạng poster bo góc.
  - (`#173`, `#175`, `#176`) Nâng cấp **Hướng nghiệp RIASEC & Lập kế hoạch Nguyện vọng 3 tầng**, nạp **ảnh khuôn viên thật dạng WebP + hồ sơ tuyển sinh 2026 của đầy đủ 105 trường Đại học Việt Nam**, và ra mắt **Tủ đồ 105 trang phục Đại học cho Bé Elec** (`public/img/elec/outfits/`).
  - (`#177`, `#178`, `#183`) Xây dựng **Thư viện Tủ sách gỗ 3D tương tác 100% KHTN (Lý – Hóa – Sinh)** (`KnowledgeBookshelfView.jsx`) với độ dày gáy sách tỷ lệ theo số chương và trình đọc sách giáo khoa 3 cột đầy đủ công thức KaTeX, bẫy đề thi, thẻ ghi nhớ và ví dụ giải mẫu.
  - (`#179` – `#181`) Chuyển hệ biểu tượng sang **Jiggicons Glass màu Xanh Đại dương** (phát sáng pha lê băng khi kích hoạt và xanh neon ở chế độ tối).
  - (`#184` – `#188`, `#192`) Thiết kế lại **Phòng thi ảo** kiểu Apple/Linear Bento với thanh tìm kiếm cố định bên phải, làm mới thanh công cụ Lộ trình 2 hàng gọn gàng và thêm **hiệu ứng mờ chân trang chuyển tiếp** trên toàn bộ các trang.
- **Đã sửa lỗi (10 bản vá chuẩn xác trong chiều 24/11):**
  - (`#172` · `960c8d8`) **Sửa lỗi Admin bị khóa cứng bởi chính thông báo bắt buộc:** cho phép quản trị viên bỏ qua và đóng poster thông báo không thể tắt.
  - (`#174` · `3093e91`) **Sửa lỗi viền ảnh lem và thiếu nền trắng** bằng cách tách nền lại chuẩn xác toàn bộ **22 ảnh PNG linh vật Bé Elec**.
  - (`#182` · `6601360`) **Sửa lỗi nghiêm trọng làm tàng hình biểu tượng:** gỡ bỏ quy tắc CSS `stroke/fill url(#...)` bị lỗi che khuất icon SVG và Jiggicons Glass.
  - (`#189` · `f7b4db9`) **Sửa lỗi chữ trắng trên nền trắng** ở thẻ bên trái Bảng điều khiển Lộ trình do xung đột CSS ghi đè.
  - (`#190` · `04bf738`) **Sửa đường dẫn ảnh linh vật hướng dẫn bị vỡ** trong Tủ sách 3D.
  - (`#191` · `c699bc9`) **Sửa lỗi hộp thoại Chẩn đoán bị cắt xén bảng bên phải** bằng cách mở rộng khung chứa lên `1140px` và dùng lưới `minmax(0, ...)`.
  - (`#193`, `#194` · `6480293`, `7008fc6`) **Sửa lỗi lớp mờ chân trang bị khuất:** nâng `z-index` lên 85, nâng cấp lên **4 lớp mờ chuyển tiếp thật** và miễn trừ khỏi chế độ máy yếu `perf-lite`.
  - (`#195` · `06ccdab`) **Kiểm toán sửa sạch lỗi Chế độ Sáng/Tối** đồng loạt trên Lộ trình, Phòng thi ảo, Tủ sách 3D và Hộp thoại Chẩn đoán.
  - (`#196` · `adecd54`) **Sửa lỗi giao diện Phòng thi ảo:** chữ nút *"Làm bài ngay"* bị gãy dòng xấu, thanh lọc bên phải bị cắt và hàng thống kê bị rớt dòng.

---

### Ngày 25/11/2026 — Phòng học tập trung Focus Studio, Nguyên tử 3D & Tìm nhạc YouTube (`#197` · `5998ab8`)

- **Đã cập nhật / xây mới (91 tệp tin):**
  - Ra mắt **Focus Studio** (`FocusStudioPage.jsx`, `focusLiveService.js`, `focusSessionStore.js`) tích hợp **API tìm kiếm nhạc học bài trên YouTube** (`api/youtube-search.js`), **Trình xem Nguyên tử 3D** (`Atom3DViewer.jsx`), **Bảng tuần hoàn 3D** (`Periodic3DView.jsx`) và nâng cấp hiệu ứng chân thực cho **Phòng Lab 3D** (`LabRealismFX`, `LabStations3D`, `LabHud`).

---

### Ngày 26/11/2026 — Cộng đồng ELEC Realtime, Thông báo đẩy `@mọi người` & OMR 3x Burst Consensus (`#198` – `#205` · `be0755a` → `790b221`)

- **Đã cập nhật / xây mới:**
  - (`#198`, `#199`) Đại tu **Cộng đồng ELEC** (`SocialFeedPanel`, `StudyTogetherRoom`, `MessengerNotesBar`, `globalLeaderboardEngine.js`) có xếp hạng bài nổi bật, định tuyến SSR SEO cho Hỏi đáp (`api/community-seo.js`, `api/sitemap-community.js`), tính năng nhắc **`@mọi người`** và **thông báo đẩy Web Push thời gian thực** (`GlobalPushBanner.jsx`, `mentionPush.js`).
  - (`#201`, `#204`) Nâng cấp **Phiếu OMR A4** chữ lớn sắc nét, nhãn hướng dẫn ô tô, dòng kẻ sọc ngựa vằn chống tô nhầm hàng, phóng to xem trước trong Studio và ra mắt thuật toán **Quét 3 khung hình đồng thuận (3x Burst Consensus)** giúp chấm phiếu chống rung tay siêu chuẩn (`tests/omrProUpgrade.test.js`).
  - (`#205`, 23:38) Nâng cấp toàn diện **Schema SEO/AEO/GEO**, sơ đồ ảnh, kết xuất trước trang Phòng thí nghiệm Vật lí, chuyển hướng 301 chuẩn hóa đường dẫn, thêm script `ping-indexnow.mjs` và cập nhật chính xác năm sinh nhà sáng lập là **`2010`**.
- **Đã sửa lỗi:**
  - (`#200` · `672ebb6`) **Sửa lỗi thiếu ổn định luồng đẩy `@mọi người`:** chuyển sang tập hợp `communityMentions` trên Firestore kết hợp quét chat RTDB và thêm thanh tự xác nhận gửi thành công ngay lập tức.
  - (`#202` · `cfeb592`) **Sửa 4 lỗi camera OMR:** loại bỏ tranh chấp luồng camera (`race condition`), kiểm tra chất lượng vùng quét xoay ngang, sửa đặt lại thu phóng (zoom reset) và tăng tốc phương án dự phòng quét toàn khung.
  - (`#203` · `f1b65af`) **Gia cố nhận diện phiếu OMR:** sửa sai lệch bắt 4 mốc góc định vị, lọc bỏ đồ vật bừa bộn xung quanh bàn học và kiểm tra chất lượng riêng vùng giấy trắng (`omrQuality.js`).

---

## CHƯƠNG VII: GIẢI BA KHỞI NGHIỆP HƯNG YÊN, BẢO HỘ BẢN QUYỀN, 546 TRANG pSEO, ZALO BOT V2.0 & CỘT MỐC HÔM NAY (27/11/2026 – 03/12/2026)

### Ngày 27/11/2026 — 01:25 sáng trau chuốt Bé Elec & Ban ngày nhận Giải Ba cấp Tỉnh! (`#206` – `#212` · `ae029b7` → `954f4a4`)

- **Đã cập nhật / xây mới (01:25 – 01:52 rạng sáng):**
  - (`#206` – `#209`) Ra mắt bộ **7 hiệu ứng giao diện tương tác** (`ElecEffectsKit.jsx`: chuyển chế độ Bể cá, thanh điều hướng ánh sáng Spotlight, hào quang AI, nút hạt năng lượng, hiệu ứng nạp điện, tia quét đọc PDF, linh vật đăng nhập và quét mã OTP); thay robot mặc định bằng **sprite PNG chính thức của Bé Elec** ngay trên màn hình đăng nhập và nút gạt Sáng/Tối.
  - (`#210`) Bổ sung **khu vực So sánh đẳng cấp Apple**, lưới xem trước công cụ kiểu VisionOS, bảng giá Bento, đánh giá hai chiều và **bộ thẻ Flashcard vuốt vật lý** (`AppleShowcaseSections.jsx`).
- **Đã sửa lỗi:**
  - (`#211`, 01:58 · `b0f6f92`) **Sửa lỗi viền sáng bị lặp đôi** trên các ô nhập đăng nhập và tinh chỉnh các thẻ bảng giá/vuốt thẻ.
  - (`#212`, 07:22 · `954f4a4`) **Sửa lỗi lệch quyền Giáo viên PRO trên 19 tệp:** đồng bộ xuyên suốt giữa Supabase, Firestore, hạn mức `quota.js`, trạng thái gói thời gian thực và hàng rào quản trị.
- **Sự kiện lịch sử ban ngày 27/11/2026:** Dự án đạt **Giải Ba Cuộc thi "Học sinh phổ thông với ý tưởng khởi nghiệp" tỉnh Hưng Yên năm 2026** (Sở GD&ĐT Hưng Yên trao Giấy chứng nhận) và tôi được phóng viên **Đài Phát thanh – Truyền hình Hưng Yên (HYTV)** phỏng vấn trực tiếp ngay tại gian trưng bày của Trường THPT Đông Thụy Anh!

---

### Ngày 28/11/2026 — Bản quyền SHA-256 + Bitcoin, Mã DOI Zenodo, Lab Sinh học, 377 trang pSEO & Cắt -83% dung lượng JS (`#213` – `#217` · `5fa4273` → `bde03ba`)

- **Đã cập nhật / xây mới:**
  - (`#213`, 18:32) Đưa **6 ảnh bản quyền chính thức giải thưởng Hưng Yên 2026** lên website, thêm `COPYRIGHT.md`, `LICENSE`, bảng mã băm **SHA-256 Manifest cho 1.741 tệp (284,99 MB)** và chứng chỉ dấu thời gian **OpenTimestamps trên chuỗi khối Bitcoin** (`MANIFEST-SHA256.txt.ots`), cùng kịch bản đóng **Bộ hồ sơ Cục Bản quyền tác giả** (`build-cov-dossier.mjs` — 75 trang mã nguồn A4 trích từ 15.519 trang sạch + gói 02 đĩa CD).
  - (`#214`, 19:28) Gắn mã xuất bản học thuật quốc tế **Zenodo DOI `10.5281/zenodo.24627147`**, liên kết chéo Wikipedia, Product Hunt, Viblo và lưu trọn bộ `docs/PR-SEO-KIT-ELEC-AI-2026.md`.
  - (`#215`, 20:02 — 110 tệp) Xây dựng **Phòng thí nghiệm Sinh học ảo** (`BiologyLabPage.jsx`, `BiologyInquiryWorkbench.jsx`, `bioEngine.js`), tách khung ứng dụng công khai & đã đăng nhập (`PublicToolShell`, `AuthenticatedAppShell`), và ra mắt hệ thống **31 trang Pillar/Tool + 377 trang SEO lập trình tĩnh (pSEO)** (`generate-pseo-pages.mjs`, `sitemap-pseo.xml`).
  - (`#216`, 20:06 · `bb28c9f`) **Tối ưu tốc độ tải ngoạn mục:** trì hoãn tải các mô-đun phụ (`feedback`, `emailOtp`, `seoPillarRoutes`) khỏi gói khởi đầu — **giảm ngay 83% dung lượng JavaScript tải ban đầu!**
- **Đã sửa lỗi:**
  - (`#217`, 20:11 · `bde03ba`) **Sửa lỗi mất định tuyến `SeoPillarLanding`** sau khi tách vỏ ứng dụng và **chặn `SettingsContext` tự ý ghi đè làm mất tiêu đề thương hiệu ELEC AI** trên thẻ trình duyệt.

---

### Ngày 29/11/2026 — Word A4 + ZIP QM 2025, 546 trang pSEO, Vá lỗi 403 đồng hồ & 6.326 câu hỏi Sinh học (`#218` – `#221` · `f8e8ea7` → `aea047b`)

- **Đã cập nhật / xây mới:**
  - (`#218`, 20:35) Nâng cấp xuất đề **Word A4 Times New Roman 12pt + gói ZIP đáp án Excel chuẩn phần mềm chấm QM 2025** (`tests/examExportPrintAndQm2025.test.js`), ra mắt hộp thoại **tạo lớp nhanh bằng cách dán danh sách từ Excel** (`CreateClassModal.jsx`, `classRosterParser.js`), mở rộng kho **pSEO lên 546 trang tĩnh** (`sitemap-index.xml`) và dọn bỏ 5 tệp cũ không còn dùng.
  - (`#220`, 21:15) Bổ sung **5 trang trụ cột (Pillar) từ khóa cạnh tranh cao** (`seoPillarDeepContent.js` dài 724 dòng) với bảng so sánh chuyên sâu, lược đồ `TechArticle`, tiêu đề tối ưu tỷ lệ nhấp và **mạng liên kết nội bộ 2 chiều qua 509 trang**.
  - (`#221`, 22:36 — 85 tệp) Nạp liền **69 bộ tài liệu Sinh học GDPT 2018 (tổng cộng 6.326 câu hỏi)** vào Thư viện đọc `DocsLibrary` và đưa đề thi thử **Sở GD&ĐT Hà Tĩnh 2026 Lần 2** chuẩn 3 phần có hình vẽ vào Phòng thi ảo.
- **Đã sửa lỗi:**
  - (`#218` · `f8e8ea7`) **Sửa nhiều lỗi thực thi (runtime)** trên `PetWidget`, `Pomodoro`, `ChemSudoku`, `TugOfWarGame`, `ProfileCard` và `ExamImporter`.
  - (`#219`, 20:50 · `f03ffd2`) **Sửa chuỗi lỗi nghiêm trọng trong phòng thi:** ngăn lỗi **403 báo đóng đề thi oan** do đồng hồ máy tính học sinh bị lệch, bắt buộc đồng bộ giờ máy chủ trước khi vào thi, sửa thanh thông báo xin thi lại và sửa lỗi không cập nhật điểm mới khi học sinh nộp bài thi lại (`tests/examAntiCheatLevel2.test.js`).

---

### Ngày 30/11/2026 — 980 câu hỏi Lộ trình & Một buổi tối 8 commits hoàn thiện ELEC Zalo Bot v2.0 (`#222` – `#230` · `31305b7` → `becfbd5`)

- **Đã cập nhật / xây mới:**
  - (`#222`, 14:40) Mở rộng toàn bộ **49 chương Lộ trình kiến thức** từ 8 lên **20 câu hỏi gốc mỗi chương** — đạt **980 câu hỏi gốc** (`roadmapExpansionBio/Chem1011/Chem12/Phys.js`) và tăng kích thước phiên ôn luyện.
  - (`#223` – `#226`, 20:39–21:47) Nâng cấp **ELEC Zalo Bot lên v2.0**: kho tri thức **RAG bám sát thực tế**, ghi nhớ ngữ cảnh nhiều lượt hỏi đáp, định tuyến thông minh, chống xử lý trùng lặp webhook (`tests/zaloBot.test.js`), xây **bảng điều khiển đám mây 100% SVG** kèm gói triển khai độc lập; tối ưu tốc độ phản hồi bằng ưu tiên mô hình Gemini/Groq nhanh, đặt `thinkingBudget = 0` và giới hạn **7,5 giây** để không bao giờ bị quá giờ webhook.
  - (`#227`, `#228`, `#230`, 21:57–22:56) Tính năng tự động **gửi ảnh hướng dẫn HD cho cả 18 chủ đề** qua Zalo `sendPhoto`, viết kịch bản **`captureRealWebGuides.mjs` tự chụp ảnh màn hình thật của web `elecai.id.vn` và vẽ vòng tròn đỏ khoanh đúng vị trí nút bấm rồi gửi riêng qua tin nhắn DM cho người hỏi**, cùng bộ **ảnh đại diện tròn 1024×1024 chính thức** và thẻ chào mừng lịch sự.
- **Đã sửa lỗi:**
  - (`#229`, 22:38 · `cef8b7a`) **Sửa lỗi ảnh hướng dẫn bị che mất nút bấm:** ẩn lớp phủ poster quảng cáo trước khi chụp tự động và căn chỉnh lại chính xác tọa độ các vòng tròn đỏ khoanh vùng trên toàn bộ ảnh hướng dẫn thực tế.

---

### Ngày 03/12/2026 — 19:50 tối nay: Commit `#231` — Apple × ELEC AI Teacher Studio & Không gian Giáo viên Chủ nhiệm (`#231` · `9af39ef`)

Bản cập nhật lớn nhất đầu tháng 12 vừa được đẩy lên cách đây chưa đầy một tiếng (**269 tệp thay đổi, +26.036 dòng thêm mới, -10.013 dòng tái cấu trúc**):

- **Đã cập nhật / xây mới:**
  - Đại tu toàn bộ **Teacher Studio** theo chuẩn thẩm mỹ **Apple × ELEC AI** (`teacher-calm-unified.css`, `teacher-clarity-polish.css`, `typography.css`), bổ sung 4 ảnh bìa riêng sắc nét cho Lớp học, Đề thi, Giám sát trực tiếp và Chấm phiếu OMR (`public/img/teacher/hero-*.jpg`).
  - Tích hợp **AutoExam Agent Chat** — trợ lý hội thoại tạo, sửa và tinh chỉnh đề thi trực tiếp trong không gian giáo viên, cùng phòng mở phiên thi trực tuyến mới (`OpenLiveSessionStudio.jsx`).
  - Ra mắt **Không gian Giáo viên Chủ nhiệm (Homeroom Workspace)** hoàn chỉnh (`HomeroomWorkspace.jsx`, `homeroomCore.js`, `homeroomService.js`, `homeroom-workspace.css`, kèm bộ kiểm thử mới `tests/homeroom.test.js`).
- **Đã sửa lỗi & đồng bộ:**
  - **Đồng bộ hoàn chỉnh Chế độ Sáng/Tối cho trình soạn thảo Word trực tuyến** (`WordDocxEditor`, `word-docx-editor.css`), tinh chỉnh lại quy tắc bảo mật `firestore.rules` và cập nhật đồng loạt các bộ kiểm thử phân quyền, danh sách lớp và đồng bộ gói PRO.

---

## PHỤ LỤC: TỔNG KẾT BẢNG SĂN LỖI TIÊU BIỂU & CON SỐ BIẾT NÓI

### 1. Những nhóm lỗi lớn nhất đã từng gặp và tự tay xử lý dứt điểm

| Nhóm sự cố | Các lỗi tiêu biểu đã gặp thực tế | Mã commit xử lý |
| :--- | :--- | :--- |
| **Bảo mật & Triển khai** | Lỡ đẩy nhầm khóa Service Account lên Git; lỗi sập máy chủ `ERR_REQUIRE_ESM` của `firebase-admin` trên Vercel; CSP chặn đăng nhập Google; định tuyến WASM/SW và bảo mật AI Proxy | `1f5b80c`, `1390e3b`, `d21611b`, `a3ab1d1`, `95199cd`, `4d14ab1` |
| **Phòng thi & Giám sát** | Cảnh báo gian lận nhầm (zoom/điện thoại/micro); lỗi 403 báo đóng đề thi oan do lệch giờ máy khách; lỗi không cập nhật điểm sau khi thi lại | `161f3f6`, `eb1565c`, `f03ffd2` |
| **Chấm phiếu OMR Camera** | Tranh chấp luồng camera (`race condition`); lỗi kiểm tra vùng xoay ngang; nhiễu đồ vật trên bàn làm lệch 4 mốc góc giấy; sai số do rung tay | `1605a81`, `cfeb592`, `f1b65af`, `5c48b5d` |
| **Đồng bộ Đám mây & Credit** | Lỗi tràn bộ nhớ cục bộ Firestore `QuotaExceededError (ID: b815)`; mất lịch sử chat khi đổi máy; lệch quyền VIP/PRO giữa Supabase & Firestore; thất thoát Credit khi AI lỗi | `62a2eb1`, `d0b50d5`, `92a039f`, `efcf9fe`, `d1b51de`, `e2d4689`, `954f4a4` |
| **Trí tuệ nhân tạo & Dữ liệu** | Sai số SRS; sai đường dẫn `ai.js` / `useAsk.js`; chạm giới hạn `HTTP 429`; hướng dẫn tự động "cướp lời" khi đọc tài liệu; thiếu xuất `ROADMAP_EXERCISES`; giọng đọc robot; timeout webhook Zalo | `8d5879e`, `5e2cd47`, `1ae632c`, `7cb3a2a`, `392b915`, `4ddaf66`, `66da76e`, `94aff15` |
| **Giao diện, Di động & Sáng/Tối** | Vùng chết di động `721–768px`; tràn thanh công cụ chat; `.ds-sidebar` bị lớp phủ che; icon SVG/Jiggicons tàng hình do CSS `url(#...)`; chữ trắng trên nền trắng; hộp thoại Chẩn đoán bị cắt; viền ảnh Bé Elec bị lem; nút *"Làm bài ngay"* gãy dòng; poster che ảnh chụp hướng dẫn Zalo Bot | `cc44dde`, `adbd588`, `5dc8bfc`, `4710381`, `207f34e`, `2586f4b`, `3093e91`, `6601360`, `f7b4db9`, `c699bc9`, `06ccdab`, `adecd54`, `cef8b7a` |
| **SEO & Tìm kiếm AI** | Thiếu `favicon.ico`; lỗi Review Snippet; AI nhầm tên với người tại PetroVietnam; `SettingsContext` ghi đè tiêu đề thương hiệu; mất route `SeoPillarLanding` | `5494692`, `e8b1943`, `c2b851e`, `d07cee2`, `bde03ba` |

### 2. Chặng đường 85 ngày nhìn qua các con số thật

| Tiêu chí | Đêm bắt đầu (`28/09/2026`) | Tối hôm nay (`03/12/2026`) |
| :--- | :---: | :---: |
| **Số lượt lưu mã nguồn (Git Commits)** | `1` (`bb0dc87`) | **`231`** (`9af39ef`) trên **42 ngày code** |
| **Tổng tệp nguồn trong `src/`** | `~38` tệp | **`1.032`** tệp |
| **Hệ thống kiểm thử tự động (`tests/`)** | `0` tệp | **`91`** tệp (`486+` ca kiểm thử) |
| **API phía máy chủ (`api/`)** | `0` | **`7`** API (AI Proxy, Email OTP, Nộp bài, Tìm nhạc YouTube, Cộng đồng SSR, Sitemap, Zalo Bot) |
| **Trang SEO / pSEO tĩnh** | `1` trang SPA | **`546+`** trang tĩnh kết xuất trước |
| **Cơ sở dữ liệu học thuật** | 118 nguyên tố cơ bản | **118 nguyên tố, 1.500+ & 6.326 câu Sinh, 980 câu Lộ trình 49 chương, 105 ĐH + 105 trang phục Bé Elec, 11 Lab ảo (Lý – Hóa – Sinh)** |
| **Thành tích & Pháp lý** | Ý tưởng lớp 11A7 K60 | **Giải Ba Khởi nghiệp Hưng Yên 2026 · Phỏng vấn HYTV · Zenodo DOI `10.5281/zenodo.24627147` · Bitcoin OpenTimestamps · Hồ sơ Cục Bản quyền** |

---

> *Mỗi lỗi từng vá, mỗi đêm từng thức, mỗi dòng mã trong 231 lần nhấn `git push` đều là một viên gạch thật sự. Không có phép màu nào làm nên một trang web lớn chỉ sau một đêm — chỉ có sự lì đòn sửa hết lỗi này đến lỗi khác trong suốt 85 ngày không bỏ cuộc.*
>
> — **Nguyễn Thế Duy (Duy TK / Tk Media)** · *Trường THPT Đông Thụy Anh · 03/12/2026*
