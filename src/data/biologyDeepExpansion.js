/* ============================================================
   biologyDeepExpansion.js — BỔ SUNG BÀI HỌC CHUYÊN SÂU SINH HỌC (GDPT 2018)
   ------------------------------------------------------------
   Làm dày toàn bộ 13/13 chuyên đề Sinh học Lớp 10–11–12 chuẩn GDPT 2018
   (danh pháp chuẩn: DNA, RNA, mRNA, tRNA, rRNA, gene, allele, Operon Lac):
     • Lớp 10: Bào quan, Enzyme, Hô hấp tế bào & Quang hợp ·
               Bài toán Nguyên phân – Giảm phân & Công nghệ tế bào ·
               Chuyển hóa & Sinh trưởng Vi sinh vật (4 pha) & Chu trình Virus
     • Lớp 11: Nước, Khoáng (Nitrogen), Quang hợp C3/C4/CAM & Hô hấp thực vật ·
               Tiêu hóa, Hô hấp, Cảm ứng (Synapse) & Sinh sản ở Động vật
     • Lớp 12: Phiên mã, Dịch mã, Operon Lac & Đột biến gene ·
               Công nghệ DNA tái tổ hợp & Ứng dụng ·
               Đột biến cấu trúc & Đột biến số lượng NST ·
               Mở rộng Mendel: Tương tác gene & Thường biến ·
               Hoán vị gene (f ≤ 50%), Liên kết giới tính & Di truyền ngoài nhân ·
               Quần thể tự thụ phấn, Hardy–Weinberg (Nhóm máu & gene trên X) ·
               Xác suất Phả hệ nâng cao & Y học di truyền tư vấn ·
               Bằng chứng tiến hóa, 5 nhân tố tiến hóa & Hình thành loài ·
               Quần xã, Diễn thế, Lưới thức ăn & Hiệu suất sinh thái (10%)
   ============================================================ */

export const BIOLOGY_CHAPTER_TITLE_FIXES = {
  'sinh-c5-tienhoa': 'Tiến hóa tổng hợp hiện đại',
  'sinh-c4-quanthe': 'Di truyền học Quần thể (Tự thụ · Hardy–Weinberg)',
  'sinh-c7-sinh11-cothe': 'Sinh lí Thực vật (Nước · Khoáng · Quang hợp · Hô hấp)',
  'sinh-c8-sinh10-tebao-virus': 'Vi sinh vật & Virus',
};

export const BIOLOGY_EXTRA_LESSONS_BY_CHAPTER = {
  'sinh-c1-tebao': [
    {
      id: 'sinh10-bao-quan-enzyme-chuyen-hoa',
      title: 'Tế bào nhân sơ & nhân thực, Enzyme và Chuyển hóa năng lượng (Hô hấp & Quang hợp)',
      questionsCount: 50,
      durationMinutes: 30,
      grade: 10,
      subjectKey: 'sinh',
      concepts: [
        {
          title: 'Phân biệt Tế bào nhân sơ và Tế bào nhân thực',
          desc: 'Tế bào nhân sơ (vi khuẩn) kích thước nhỏ ($1{-}5\\,\\mu\\text{m}$), chưa có màng nhân, DNA dạng vòng không liên kết histone, không có bào quan có màng (chỉ có ribosome 70S). Tế bào nhân thực có nhân hoàn chỉnh, hệ thống nội màng (lưới nội chất, bộ máy Golgi, lysosome), ti thể và lục lạp (DNA vòng riêng, ribosome 70S).',
        },
        {
          title: 'Enzyme và cơ chế xúc tác sinh học',
          desc: 'Enzyme có bản chất protein (một số kết hợp cofactor), làm GIẢM năng lượng hoạt hóa của phản ứng mà không bị biến đổi sau phản ứng. Hoạt tính enzyme phụ thuộc nhiệt độ, pH, nồng độ cơ chất, chất ức chế cạnh tranh/không cạnh tranh và điều hòa ngược âm tính.',
        },
        {
          title: 'Hô hấp tế bào hiếu khí (3 giai đoạn) & Quang hợp (2 pha)',
          desc: 'Hô hấp tế bào: (1) Đường phân ở bào tương (2 ATP, 2 NADH, 2 pyruvate) → (2) Chu trình Krebs ở chất nền ti thể → (3) Chuỗi truyền electron ở màng trong ti thể (tạo phần lớn ATP, $O_2$ là chất nhận electron cuối cùng, tổng khoảng 30–32 ATP/glucose). Quang hợp gồm pha sáng ở màng thylakoid (tạo ATP, NADPH, $O_2$ từ quang phân li nước) và chu trình Calvin ở chất nền stroma (cố định $CO_2$ tạo glucose).',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Xác định vị trí xảy ra từng giai đoạn chuyển hóa',
          instruction: 'Ghi nhớ bảng định vị: Đường phân → Bào tương; Chu trình Krebs → Chất nền ti thể; Chuỗi truyền e hô hấp → Màng trong ti thể; Pha sáng → Màng thylakoid; Chu trình Calvin → Chất nền stroma lục lạp.',
        },
        {
          step: 2,
          title: 'Phân tích bài toán vận chuyển qua màng & dung dịch ưu/nhược/đẳng trương',
          instruction: 'Nước luôn thẩm thấu từ nơi thế nước cao (nồng độ chất tan thấp) sang nơi thế nước thấp (nồng độ chất tan cao). Tế bào động vật vỡ trong môi trường nhược trương; tế bào thực vật có thành cellulose nên chỉ trương nước không vỡ, và co nguyên sinh trong môi trường ưu trương.',
        },
      ],
      formulas: [
        {
          label: 'Phương trình tổng quát Hô hấp tế bào hiếu khí',
          formula: '\\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2 \\longrightarrow 6\\text{CO}_2 + 6\\text{H}_2\\text{O} + \\text{Năng lượng (30–32 ATP + nhiệt)}',
          displayLatex: '\\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2 \\longrightarrow 6\\text{CO}_2 + 6\\text{H}_2\\text{O} + \\text{ATP}',
          notes: 'Chất nhận electron cuối cùng trong chuỗi truyền e là $O_2$ (tạo $H_2O$).',
        },
        {
          label: 'Phương trình tổng quát Quang hợp',
          formula: '6\\text{CO}_2 + 12\\text{H}_2\\text{O} \\xrightarrow{\\text{Ánh sáng, diệp lục}} \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2 + 6\\text{H}_2\\text{O}',
          displayLatex: '6\\text{CO}_2 + 12\\text{H}_2\\text{O} \\xrightarrow{\\text{AS}} \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2 + 6\\text{H}_2\\text{O}',
          notes: 'Toàn bộ phân tử $O_2$ giải phóng ra có nguồn gốc từ quá trình quang phân li NƯỚC ($H_2O$), không phải từ $CO_2$.',
        },
      ],
      traps: [
        {
          trap: 'Cho rằng $O_2$ sinh ra trong quang hợp có nguồn gốc từ $CO_2$',
          avoid: 'Thí nghiệm đánh dấu đồng vị $^{18}O$ chứng minh $O_2$ giải phóng ra hoàn toàn bắt nguồn từ $H_2O$ ở pha sáng.',
        },
        {
          trap: 'Nghĩ rằng vi khuẩn không có ti thể nên không thể hô hấp hiếu khí',
          avoid: 'Vi khuẩn hiếu khí thực hiện chuỗi truyền electron ngay trên nếp gấp màng sinh chất (mesosome).',
        },
      ],
      flashcards: [
        {
          id: 'fc-sinh10-cell-1',
          front: 'Giai đoạn nào của hô hấp tế bào tạo ra nhiều ATP nhất và diễn ra ở đâu?',
          back: 'Chuỗi truyền electron hô hấp (phosphoryl hóa oxi hóa), diễn ra tại màng trong ti thể (tạo khoảng 26–28 ATP/glucose).',
        },
        {
          id: 'fc-sinh10-cell-2',
          front: 'Hai bào quan nào ở tế bào nhân thực có màng kép và chứa DNA vòng riêng?',
          back: 'Ti thể và Lục lạp (đều có khả năng tự nhân đôi độc lập một phần với nhân tế bào).',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-sinh10-cell-1',
          type: 'mcq',
          level: 'Thông hiểu',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Trong quá trình quang hợp ở thực vật, nguyên tử oxygen trong khí $O_2$ giải phóng ra môi trường có nguồn gốc trực tiếp từ phân tử nào sau đây?',
          options: ['H₂O trong pha sáng', 'CO₂ trong chu trình Calvin', 'Glucose mới tổng hợp', 'ATP và NADPH'],
          correct: 0,
          solution: 'Ở pha sáng tại màng thylakoid, năng lượng ánh sáng thực hiện quang phân li nước ($2H_2O \\to 4H^+ + 4e^- + O_2$), tạo ra khí $O_2$.',
          trapAlert: 'Nhiều học sinh nhầm $O_2$ tách ra từ $CO_2$.',
          fastTip: 'Quang phân li $H_2O \\to O_2$; $CO_2$ đi vào khung carbon của đường.',
        },
      ],
    },
  ],

  'sinh-c2-phanbao': [
    {
      id: 'sinh10-bai-toan-phan-bao-cong-nghe-te-bao',
      title: 'Bài toán đếm NST, Chromatid, DNA qua Nguyên phân – Giảm phân & Công nghệ tế bào',
      questionsCount: 50,
      durationMinutes: 30,
      grade: 10,
      subjectKey: 'sinh',
      concepts: [
        {
          title: 'Biến đổi số lượng NST, Chromatid và Hàm lượng DNA qua các kì',
          desc: 'Từ 1 tế bào lưỡng bội $2n$ (hàm lượng DNA ban đầu $2C$): Sau pha S (kì trung gian) → $2n$ NST kép ($4n$ chromatid, $4C$). Nguyên phân: Kì sau có $4n$ NST đơn ($0$ chromatid, $4C$), kết thúc tạo 2 tế bào con giống hệt mẹ ($2n$ đơn, $2C$). Giảm phân I: Kì sau I có $2n$ NST kép tách về 2 cực → 2 tế bào con ($n$ NST kép, $2n$ chromatid). Giảm phân II: Kì sau II có $2n$ NST đơn → 4 tế bào con ($n$ NST đơn, $1C$).',
        },
        {
          title: 'Ý nghĩa tiến hóa của Giảm phân & Thụ tinh',
          desc: 'Trao đổi chéo giữa các chromatid khác nguồn tại Kì đầu I + sự phân li độc lập và tổ hợp tự do của các cặp NST tương đồng tại Kì giữa I – Kì sau I tạo vô số loại giao tử, làm tăng biến dị tổ hợp cho tiến hóa và chọn giống.',
        },
        {
          title: 'Công nghệ tế bào thực vật & động vật (GDPT 2018)',
          desc: 'Dựa trên tính toàn năng của tế bào: Nuôi cấy mô tế bào (nhân nhanh giống đồng nhất), Dung hợp tế bào trần (tạo giống lai khác loài), Nuôi cấy hạt phấn rồi lưỡng bội hóa (tạo dòng thuần chủng $2n$ đồng hợp tất cả các cặp gene). Ở động vật: Nhân bản vô tính (cừu Dolly) và Liệu pháp tế bào gốc.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Nhận diện nhanh kì phân bào qua số NST và trạng thái đơn/kép',
          instruction: 'Cứ thấy "chromatid = 0" → chỉ có thể là Kì sau/Kì cuối Nguyên phân, Kì sau II/Kì cuối II Giảm phân, hoặc Pha G1. Thấy "xếp 2 hàng trên mặt phẳng xích đạo" → Kì giữa I. Thấy "xếp 1 hàng" → Kì giữa Nguyên phân ($2n$ kép) hoặc Kì giữa II ($n$ kép).',
        },
        {
          step: 2,
          title: 'Tính số tế bào con, số NST môi trường cung cấp & số giao tử',
          instruction: '$a$ tế bào nguyên phân $k$ lần liên tiếp tạo $a \\cdot 2^k$ tế bào con; số NST đơn mới môi trường cung cấp $= a \\cdot 2n \\cdot (2^k - 1)$. Trong giảm phân: 1 tế bào sinh tinh tạo 4 tinh trùng; 1 tế bào sinh trứng tạo 1 trứng + 3 thể cực.',
        },
      ],
      formulas: [
        {
          label: 'Số tế bào con & Số NST môi trường cung cấp sau $k$ lần nguyên phân',
          formula: 'N_{\\text{TB}} = a \\cdot 2^k; \\quad \\text{NST}_{\\text{mt}} = a \\cdot 2n \\cdot (2^k - 1)',
          displayLatex: 'N_{\\text{TB}} = a \\cdot 2^k; \\quad \\text{NST}_{\\text{mt}} = a \\cdot 2n \\cdot (2^k - 1)',
          notes: 'Số thoi vô sắc hình thành trong quá trình nguyên phân là $a(2^k - 1)$.',
        },
        {
          label: 'Bảng trạng thái NST & Chromatid trong Giảm phân',
          formula: '\\text{G1: } 2n\\text{ đơn} \\to \\text{Kì giữa I: } 2n\\text{ kép} \\to \\text{Kì giữa II: } n\\text{ kép} \\to \\text{Kì sau II: } 2n\\text{ đơn} \\to \\text{Giao tử: } n\\text{ đơn}',
          displayLatex: '\\text{Kì giữa I: } 2n\\text{ kép } (4n\\text{ cr}) \\to \\text{Kì sau II: } 2n\\text{ đơn } (0\\text{ cr}) \\to \\text{Giao tử: } n\\text{ đơn}',
          notes: 'Bẫy kinh điển: Kì sau II có $2n$ NST đơn giống tế bào sinh dưỡng nhưng có $0$ chromatid!',
        },
      ],
      traps: [
        {
          trap: 'Nghĩ rằng ở Kì sau I các NST kép tách nhau ở tâm động thành $4n$ NST đơn',
          avoid: 'Ở Kì sau I, các NST KÉP trong cặp tương đồng phân li nguyên vẹn về 2 cực (KHÔNG tách tâm động); chỉ đến Kì sau II mới tách tâm động thành $2n$ NST đơn.',
        },
        {
          trap: 'Nhầm 1 tế bào sinh trứng giảm phân tạo ra 4 trứng',
          avoid: '1 tế bào sinh trứng giảm phân chỉ tạo 1 trứng có khả năng thụ tinh và 3 thể cực bị tiêu biến.',
        },
      ],
      flashcards: [
        {
          id: 'fc-sinh10-div-1',
          front: 'Trao đổi chéo giữa hai chromatid không chị em xảy ra ở kì nào của giảm phân?',
          back: 'Kì đầu I của giảm phân (lúc các cặp NST tương đồng bắt đôi tiếp hợp).',
        },
        {
          id: 'fc-sinh10-div-2',
          front: 'Điểm kiểm soát nào trong chu kì tế bào nếu hỏng có thể dẫn tới phân chia mất kiểm soát (ung thư)?',
          back: 'Các điểm kiểm soát $G_1/S$, $G_2/M$ và điểm kiểm soát thoi phân bào (kì giữa M).',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-sinh10-div-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Một loài động vật có bộ NST $2n = 16$. Số chromatid có trong một tế bào đang ở Kì giữa II của giảm phân là bao nhiêu?',
          options: ['16 chromatid', '32 chromatid', '8 chromatid', '0 chromatid'],
          correct: 0,
          solution: 'Ở Kì giữa II, mỗi tế bào chứa $n = 8$ NST kép. Mỗi NST kép gồm 2 chromatid nên tổng số chromatid là $2n = 16$.',
          trapAlert: 'Nhầm Kì giữa II có $n = 8$ chromatid hoặc nhầm với Kì giữa I ($32$ chromatid).',
          fastTip: 'Kì giữa I: $4n$ chromatid; Kì giữa II: $2n$ chromatid; Kì sau II: $0$ chromatid.',
        },
      ],
    },
  ],

  'sinh-c8-sinh10-tebao-virus': [
    {
      id: 'sinh10-vi-sinh-vat-4-pha-virus',
      title: 'Các kiểu dinh dưỡng, 4 pha sinh trưởng Vi sinh vật & Chu trình nhân lên của Virus',
      questionsCount: 50,
      durationMinutes: 28,
      grade: 10,
      subjectKey: 'sinh',
      concepts: [
        {
          title: '4 kiểu dinh dưỡng ở Vi sinh vật (Nguồn năng lượng × Nguồn Carbon)',
          desc: 'Quang tự dưỡng (AS + $CO_2$: vi khuẩn lam, tảo đơn bào); Hóa tự dưỡng (Oxi hóa vô cơ + $CO_2$: vi khuẩn nitrat hóa); Quang dị dưỡng (AS + chất hữu cơ: vi khuẩn không chứa lưu huỳnh màu lục/tía); Hóa dị dưỡng (Chất hữu cơ + chất hữu cơ: nấm men, phần lớn vi khuẩn).',
        },
        {
          title: '4 pha sinh trưởng của quần thể vi khuẩn trong nuôi cấy KHÔNG liên tục',
          desc: '(1) Pha tiềm phát (Lag): thích nghi, tổng hợp enzyme, số lượng chưa tăng; (2) Pha lũy thừa (Log): phân chia tốc độ tối đa hằng số ($N_t = N_0 \\cdot 2^n$); (3) Pha cân bằng: số sinh ra = số chết đi (số lượng cực đại); (4) Pha suy vong: chất dinh dưỡng cạn kiệt, chất độc tích lũy nên số lượng giảm mạnh.',
        },
        {
          title: 'Cấu tạo & 5 giai đoạn chu trình nhân lên của Virus',
          desc: 'Virus chưa có cấu tạo tế bào, sống kí sinh nội bào bắt buộc, gồm lõi acid nucleic (DNA hoặc RNA) và vỏ protein (capsid), một số có thêm vỏ ngoài (envelope mang gai glycoprotein như HIV, SARS-CoV-2). 5 bước nhân lên: Hấp phụ → Xâm nhập → Tổng hợp → Lắp ráp → Phóng thích (chu trình sinh tan hoặc tiềm tan).',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Tính số lượng tế bào vi khuẩn trong pha lũy thừa',
          instruction: 'Số lần phân chia $n = t / g$ (với $g$ là thời gian thế hệ). Số tế bào sau thời gian $t$: $N_t = N_0 \\cdot 2^{t/g}$.',
        },
        {
          step: 2,
          title: 'Phân biệt nuôi cấy không liên tục và nuôi cấy liên tục',
          instruction: 'Để thu sinh khối vi sinh vật tối đa và tránh pha suy vong, công nghiệp sinh học dùng nuôi cấy LIÊN TỤC (bổ sung đều dịch dinh dưỡng mới và rút bớt dịch nuôi cấy cũ).',
        },
      ],
      formulas: [
        {
          label: 'Công thức sinh trưởng pha lũy thừa của vi khuẩn',
          formula: 'N_t = N_0 \\cdot 2^n = N_0 \\cdot 2^{t/g}',
          displayLatex: 'N_t = N_0 \\cdot 2^{t/g} \\implies g = \\frac{t}{n}',
          notes: 'VD *E. coli* trong điều kiện tối ưu có thời gian thế hệ $g = 20\\text{ phút}$.',
        },
        {
          label: 'Phân biệt các hình thức lên men tiêu biểu',
          formula: '\\text{Lên men rượu: Glucose} \\xrightarrow{\\text{Nấm men}} 2\\text{C}_2\\text{H}_5\\text{OH} + 2\\text{CO}_2; \\quad \\text{Lên men lactic: Glucose} \\to 2\\text{CH}_3\\text{CH(OH)COOH}',
          displayLatex: '\\text{Lên men lactic đồng hình: } \\text{C}_6\\text{H}_{12}\\text{O}_6 \\longrightarrow 2\\text{C}_3\\text{H}_6\\text{O}_3',
          notes: 'Lên men là phân giải kị khí chất hữu cơ, chất nhận electron cuối cùng là phân tử hữu cơ.',
        },
      ],
      traps: [
        {
          trap: 'Cho rằng thuốc kháng sinh tiêu diệt được virus cúm hoặc HIV',
          avoid: 'Kháng sinh chỉ ức chế vi khuẩn (thành tế bào peptidoglycan, ribosome 70S); virus không có cấu tạo tế bào nên kháng sinh KHÔNG diệt được virus.',
        },
        {
          trap: 'Nhầm virus có đồng thời cả DNA và RNA trong cùng một hạt virus',
          avoid: 'Mỗi loại virus chỉ chứa MỘT loại lõi di truyền: hoặc DNA hoặc RNA (không bao giờ có cả hai).',
        },
      ],
      flashcards: [
        {
          id: 'fc-sinh10-vir-1',
          front: 'Ở pha nào trong nuôi cấy không liên tục tốc độ sinh trưởng riêng của vi khuẩn đạt cực đại?',
          back: 'Pha lũy thừa (pha Log), khi tế bào phân chia mạnh nhất theo cấp số nhân $2^n$.',
        },
        {
          id: 'fc-sinh10-vir-2',
          front: 'Tại sao HIV lại làm suy giảm miễn dịch ở người?',
          back: 'Vì HIV tấn công đặc hiệu vào tế bào lympho T hỗ trợ ($T_{CD4}$ — tế bào điều phối miễn dịch) nhờ gai gp120 gắn khớp thụ thể CD4.',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-sinh10-vir-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Một quần thể vi khuẩn *E. coli* có thời gian thế hệ $g = 20\\text{ phút}$. Từ $10^3$ tế bào ban đầu ở pha lũy thừa, sau $2\\text{ giờ}$ số tế bào trong quần thể là bao nhiêu?',
          options: ['6,4·10⁴ tế bào', '3,2·10⁴ tế bào', '1,28·10⁵ tế bào', '6,0·10³ tế bào'],
          correct: 0,
          solution: 'Đổi $t = 2\\text{ giờ} = 120\\text{ phút}$. Số lần phân chia $n = 120 / 20 = 6$. Số tế bào: $N = 10^3 \\cdot 2^6 = 64\\cdot 10^3 = 6{,}4\\cdot 10^4$ tế bào.',
          trapAlert: 'Nhân nhầm $10^3 \\cdot 6 = 6000$ thay vì lũy thừa $2^6$.',
          fastTip: '$2^6 = 64$, nhớ bảng lũy thừa của 2 từ $2^1$ đến $2^{10} = 1024$.',
        },
      ],
    },
  ],

  'sinh-c7-sinh11-cothe': [
    {
      id: 'sinh11-nuoc-khoang-quang-hop-c3-c4-cam',
      title: 'Trao đổi nước, Dinh dưỡng Nitrogen, Quang hợp C3 – C4 – CAM & Hô hấp thực vật',
      questionsCount: 50,
      durationMinutes: 35,
      grade: 11,
      subjectKey: 'sinh',
      concepts: [
        {
          title: 'Dòng mạch gỗ (Xylem) & Dòng mạch rây (Phloem)',
          desc: 'Mạch gỗ gồm tế bào chết (quản bào, mạch ống) vận chuyển nước & ion khoáng theo 1 chiều từ rễ lên lá nhờ 3 động lực: áp suất rễ, lực hút thoát hơi nước ở lá (động lực chính), lực liên kết giữa các phân tử nước và thành mạch. Mạch rây gồm tế bào sống (ống rây, tế bào kèm) vận chuyển saccharose, amino acid, hormone từ cơ quan nguồn (lá) đến cơ quan chứa (rễ, củ, quả).',
        },
        {
          title: 'Dinh dưỡng Nitrogen ở thực vật',
          desc: 'Thực vật CHỈ hấp thụ trực tiếp được hai dạng ion khoáng là $NH_4^+$ (amoni) và $NO_3^-$ (nitrat). Trong tế bào thực vật, $NO_3^-$ phải được khử qua 2 bước ($NO_3^- \\to NO_2^- \\to NH_4^+$) rồi đồng hóa thành amino acid; quá trình cố định $N_2$ khí quyển nhờ vi khuẩn nốt sần (*Rhizobium*) có enzyme nitrogenase.',
        },
        {
          title: 'So sánh 3 nhóm thực vật quang hợp: C3, C4 và CAM',
          desc: 'C3 (lúa, khoai): 1 loại lục lạp tế bào mô giậu, chất nhận $CO_2$ là RuBP (5C), sản phẩm đầu 3-PGA (3C), CÓ hô hấp sáng nên năng suất trung bình. C4 (ngô, mía, cao lương): phân tách KHÔNG GIAN (cố định $CO_2$ tại tế bào mô giậu tạo OAA 4C nhờ PEP carboxylase → chu trình Calvin tại tế bào bao bó mạch), KHÔNG hô hấp sáng, năng suất cao nhất. CAM (dứa, xương rồng, thanh long): phân tách THỜI GIAN (mở khí khổng ban ĐÊM lấy $CO_2$ tích trữ malic acid → đóng khí khổng ban NGÀY chạy chu trình Calvin), tiết kiệm nước tối đa.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Nhận diện nhanh câu hỏi Đúng/Sai về C3 – C4 – CAM',
          instruction: 'Điểm giống nhau của cả 3 nhóm: Đều có pha sáng giống nhau và đều có chu trình Calvin tạo glucose. Khác nhau ở giai đoạn cố định $CO_2$ sơ cấp, không gian/thời gian và hô hấp sáng.',
        },
        {
          step: 2,
          title: 'Đọc đồ thị cường độ quang hợp theo ánh sáng & nồng độ $CO_2$',
          instruction: 'Điểm bù ánh sáng: cường độ AS tại đó cường độ quang hợp = cường độ hô hấp (cây không tích lũy chất khô). Thực vật C4 có điểm bù $CO_2$ thấp hơn, điểm bão hòa ánh sáng cao hơn và hệ số thoát hơi nước thấp hơn thực vật C3.',
        },
      ],
      formulas: [
        {
          label: 'Con đường khử Nitrat trong cây',
          formula: '\\text{NO}_3^- \\xrightarrow{\\text{Nitrate reductase}} \\text{NO}_2^- \\xrightarrow{\\text{Nitrite reductase}} \\text{NH}_4^+ \\longrightarrow \\text{Amino acid}',
          displayLatex: '\\text{NO}_3^- \\longrightarrow \\text{NO}_2^- \\longrightarrow \\text{NH}_4^+ \\longrightarrow \\text{Amino acid}',
          notes: 'Cây không thể hấp thụ trực tiếp khí $N_2$ phân tử hay protein/xác hữu cơ chưa khoáng hóa.',
        },
        {
          label: 'So sánh nhanh C3 – C4 – CAM',
          formula: '\\text{C3: 1 giai đoạn (RuBP} \\to \\text{3-PGA)} \\; | \\; \\text{C4: Tách không gian (PEP} \\to \\text{OAA)} \\; | \\; \\text{CAM: Tách thời gian (Đêm lấy CO}_2\\text{)}',
          displayLatex: '\\text{Năng suất: C4} > \\text{C3} > \\text{CAM}; \\quad \\text{Tiết kiệm nước: CAM} > \\text{C4} > \\text{C3}',
          notes: 'Hô hấp sáng chỉ xảy ra mạnh ở thực vật C3 khi nắng nóng, nồng độ $O_2$ cao, $CO_2$ thấp.',
        },
      ],
      traps: [
        {
          trap: 'Nghĩ rằng thực vật CAM đóng khí khổng vào ban đêm để giữ nước',
          avoid: 'NGƯỢC LẠI! Thực vật CAM sống ở sa mạc nên ĐÓNG khí khổng ban NGÀY (tránh mất nước) và MỞ khí khổng ban ĐÊM để nhận $CO_2$.',
        },
        {
          trap: 'Cho rằng thực vật C4 và CAM không có chu trình Calvin',
          avoid: 'Cả C3, C4 và CAM ĐỀU có chu trình Calvin để tổng hợp chất hữu cơ (chỉ khác bước cố định $CO_2$ ban đầu).',
        },
      ],
      flashcards: [
        {
          id: 'fc-sinh11-pl-1',
          front: 'Vì sao khi bón quá nhiều phân hóa học một lúc, cây có thể bị héo và chết?',
          back: 'Dung dịch đất trở nên ƯU TRƯƠNG (thế nước đất thấp hơn dịch tế bào rễ), khiến rễ không hút được nước thậm chí bị rút nước ngược ra ngoài.',
        },
        {
          id: 'fc-sinh11-pl-2',
          front: 'Hai con đường vận chuyển nước từ lông hút vào mạch gỗ của rễ là gì? Con đường nào được kiểm soát chọn lọc?',
          back: 'Con đường gian bào (nhanh, bị đai Caspary ở nội bì chặn lại) và con đường tế bào chất (đi qua màng tế bào nên được chọn lọc ion khoáng).',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-sinh11-pl-1',
          type: 'mcq',
          level: 'Thông hiểu',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Đặc điểm nào sau đây giúp thực vật C4 (ngô, mía) có năng suất sinh học cao hơn thực vật C3 (lúa, khoai) trong điều kiện nhiệt đới nắng nóng?',
          options: [
            'Có enzyme PEP carboxylase ái lực cao với CO₂ và không xảy ra hô hấp sáng',
            'Mở khí khổng vào ban đêm và đóng hoàn toàn vào ban ngày',
            'Không cần sử dụng ATP trong chu trình Calvin',
            'Chỉ có pha sáng mà không cần pha tối',
          ],
          correct: 0,
          solution: 'Thực vật C4 cố định $CO_2$ sơ cấp ở tế bào mô giậu nhờ PEP carboxylase rồi bơm $CO_2$ vào tế bào bao bó mạch nên nồng độ $CO_2$ cao quanh enzyme RuBisCO, triệt tiêu hô hấp sáng.',
          trapAlert: 'Nhầm đặc điểm đóng khí khổng ban ngày là của thực vật CAM.',
          fastTip: 'C4 = Tách KHÔNG GIAN (mô giậu / bao bó mạch) + KHÔNG hô hấp sáng.',
        },
      ],
    },
  ],

  'sinh-c7b-dongvat': [
    {
      id: 'sinh11-tieu-hoa-ho-hap-cam-ung-synapse',
      title: 'Tiêu hóa, Hô hấp, Cảm ứng (Synapse · Cung phản xạ) & Sinh sản ở Động vật',
      questionsCount: 50,
      durationMinutes: 32,
      grade: 11,
      subjectKey: 'sinh',
      concepts: [
        {
          title: 'Hệ tuần hoàn hở, kín (đơn / kép) & Chu kì tim người',
          desc: 'Tuần hoàn hở (thân mềm, chân khớp): máu chảy trong khoang cơ thể, áp lực thấp. Tuần hoàn kín đơn (cá): tim 2 ngăn, 1 vòng tuần hoàn. Tuần hoàn kín kép: lưỡng cư (3 ngăn, máu pha), bò sát (3 ngăn vách hụt trừ cá sấu), chim và thú (4 ngăn hoàn chỉnh, không pha máu). Chu kì tim người bình thường dài $0{,}8\\text{ s}$ (75 nhịp/phút): tâm nhĩ co $0{,}1\\text{ s}$ → tâm thất co $0{,}3\\text{ s}$ → giãn chung $0{,}4\\text{ s}$.',
        },
        {
          title: 'Trao đổi khí ở động vật (4 hình thức) & Phổi chim hiệu quả nhất',
          desc: '4 hình thức: Qua bề mặt cơ thể (giun đất), Hệ thống ống khí (côn trùng — không qua máu), Mang (cá — dòng nước chảy ngược chiều dòng máu tối ưu khuếch tán), Phổi (lưỡng cư, bò sát, chim, thú). Chim hô hấp hiệu quả nhất trên cạn nhờ hệ thống túi khí giúp không khí giàu $O_2$ đi qua phổi theo 1 chiều cả khi hít vào và thở ra (không có khí cặn).',
        },
        {
          title: 'Truyền tin qua Synapse hóa học & Điều hòa nội môi (Gan · Thận)',
          desc: 'Xung thần kinh truyền qua synapse hóa học CHỈ THEO 1 CHIỀU (từ chùy synapse có túi chất trung gian hóa học như acetylcholine → khe synapse → thụ thể ở màng sau synapse) và chậm hơn truyền trên sợi trục. Điều hòa đường huyết: tuyến tụy tiết Insulin (khi đường huyết cao → chuyển glucose thành glycogen ở gan) và Glucagon (khi đường huyết thấp → phân giải glycogen thành glucose).',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Phân tích biến thiên Huyết áp – Vận tốc máu – Tổng tiết diện mạch',
          instruction: 'Từ Động mạch → Mao mạch → Tĩnh mạch: Huyết áp GIẢM DẦN liên tục; Tổng tiết diện LỚN NHẤT ở mao mạch; Vận tốc máu NHỎ NHẤT ở mao mạch (giúp trao đổi chất hiệu quả) rồi tăng trở lại ở tĩnh mạch.',
        },
        {
          step: 2,
          title: 'Giải thích cơ chế phản ứng miễn dịch & tiêm vaccine',
          instruction: 'Miễn dịch không đặc hiệu (da, niêm mạc, thực bào, phản ứng viêm) phản ứng nhanh; miễn dịch đặc hiệu (tế bào B tạo kháng thể — dịch thể; tế bào T độc tiêu diệt tế bào nhiễm virus — qua trung gian tế bào) tạo tế bào nhớ. Tiêm vaccine là tạo miễn dịch chủ động nhân tạo.',
        },
      ],
      formulas: [
        {
          label: 'Chu kì hoạt động của tim người (75 nhịp/phút)',
          formula: 'T_{\\text{tim}} = 0{,}8\\text{ s} = 0{,}1\\text{ s (nhĩ co)} + 0{,}3\\text{ s (thất co)} + 0{,}4\\text{ s (giãn chung)}',
          displayLatex: 'T_{\\text{tim}} = 0{,}1\\text{ s} + 0{,}3\\text{ s} + 0{,}4\\text{ s} = 0{,}8\\text{ s} \\; (\\text{Nhịp tim} = \\frac{60}{T_{\\text{tim}}})',
          notes: 'Nhờ thời gian nghỉ nhiều hơn thời gian co (tâm nhĩ nghỉ 0,7s; tâm thất nghỉ 0,5s), tim hoạt động suốt đời không mệt.',
        },
        {
          label: 'Trật tự biến đổi trong hệ mạch máu',
          formula: '\\text{Huyết áp: ĐM} > \\text{MM} > \\text{TM}; \\quad \\text{Vận tốc: ĐM} > \\text{TM} > \\text{MM}; \\quad \\text{Tổng tiết diện: MM} > \\text{TM} > \\text{ĐM}',
          displayLatex: 'P_{\\text{ĐM}} > P_{\\text{MM}} > P_{\\text{TM}}; \\quad v_{\\text{MM}} \\text{ nhỏ nhất vì } S_{\\text{MM}} \\text{ lớn nhất}',
          notes: 'Bẫy cực hay ra ở Phần II Đúng/Sai THPT 2025–2026!',
        },
      ],
      traps: [
        {
          trap: 'Cho rằng vận tốc máu nhỏ nhất ở tĩnh mạch vì huyết áp tĩnh mạch thấp nhất',
          avoid: 'Vận tốc máu tỉ lệ nghịch với TỔNG TIẾT DIỆN mạch ($v = Q/S$), nên vận tốc máu NHỎ NHẤT ở MAO MẠCH, không phải tĩnh mạch!',
        },
        {
          trap: 'Nhầm Insulin làm tăng đường huyết và Glucagon làm giảm đường huyết',
          avoid: 'Insulin (tế bào $\\beta$ tụy) làm GIẢM đường huyết; Glucagon (tế bào $\\alpha$ tụy) làm TĂNG đường huyết.',
        },
      ],
      flashcards: [
        {
          id: 'fc-sinh11-an-1',
          front: 'Vì sao xung thần kinh chỉ truyền theo một chiều qua synapse hóa học?',
          back: 'Vì chỉ màng trước synapse (chùy synapse) mới có túi chứa chất trung gian hóa học, còn chỉ màng sau synapse mới có thụ thể tiếp nhận chất đó.',
        },
        {
          id: 'fc-sinh11-an-2',
          front: 'Côn trùng (châu chấu, ong) vận chuyển khí $O_2$ đến tế bào bằng con đường nào?',
          back: 'Trực tiếp qua hệ thống ỐNG KHÍ phân nhánh đến tận từng tế bào, KHÔNG thông qua hệ tuần hoàn (máu).',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-sinh11-an-1',
          type: 'mcq',
          level: 'Thông hiểu',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Trong hệ mạch máu của người, tại vị trí nào tổng tiết diện mạch lớn nhất và vận tốc máu chảy chậm nhất?',
          options: ['Mao mạch', 'Động mạch chủ', 'Tĩnh mạch chủ', 'Tiểu động mạch'],
          correct: 0,
          solution: 'Hệ thống mao mạch phân nhánh dày đặc nên có tổng tiết diện $S$ lớn nhất, làm vận tốc dòng máu giảm xuống thấp nhất ($\\approx 0{,}5\\text{ mm/s}$) để kịp trao đổi chất và khí với tế bào.',
          trapAlert: 'Hay nhầm với tĩnh mạch chủ vì huyết áp tĩnh mạch thấp nhất.',
          fastTip: 'Huyết áp giảm dần (ĐM → MM → TM); Vận tốc đáy chữ U (thấp nhất ở Mao mạch).',
        },
      ],
    },
  ],

  'sinh-c1-phantu': [
    {
      id: 'sinh12-phien-ma-dich-ma-operon-dot-bien',
      title: 'Phiên mã, Dịch mã, Điều hòa Operon Lac & Đột biến gene (Chuẩn THPT 2026)',
      questionsCount: 50,
      durationMinutes: 35,
      grade: 12,
      subjectKey: 'sinh',
      concepts: [
        {
          title: 'Mã di truyền, Phiên mã & Phiên mã ngược (GDPT 2018)',
          desc: 'Mã di truyền là mã bộ ba trên mRNA ($4^3 = 64$ bộ ba: 1 bộ ba mở đầu $5\'\\text{AUG}3\'$ mã hóa Met ở nhân thực / fMet ở nhân sơ; 3 bộ ba kết thúc $5\'\\text{UAA}3\', 5\'\\text{UAG}3\', 5\'\\text{UGA}3\'$ không mã hóa amino acid; 61 bộ ba mã hóa 20 loại amino acid). Phiên mã tổng hợp RNA theo chiều $5\' \\to 3\'$ dựa trên mạch khuôn $3\' \\to 5\'$ của gene nhờ RNA polymerase (A–U, T–A, G–C, C–G). Phiên mã ngược tổng hợp cDNA từ RNA nhờ enzyme reverse transcriptase (gặp ở retrovirus như HIV).',
        },
        {
          title: 'Cơ chế Dịch mã & Polyribosome (Polysome)',
          desc: 'Ribosome trượt trên mRNA theo chiều $5\' \\to 3\'$, tRNA mang bộ ba đối mã (anticodon) bắt cặp bổ sung ngược chiều ($3\' \\to 5\'$) với codon trên mRNA. Nhiều ribosome cùng trượt trên 1 phân tử mRNA (polysome) giúp tăng hiệu suất tổng hợp cùng một loại chuỗi polypeptide.',
        },
        {
          title: 'Cấu trúc & Cơ chế điều hòa Operon Lac ở *E. coli* (GDPT 2018)',
          desc: 'Operon Lac gồm vùng khởi động ($P$), vùng vận hành ($O$) và 3 gene cấu trúc $lacZ, lacY, lacA$ (lưu ý: gene điều hòa $lacI$ nằm NGOÀI operon, tổng hợp protein ức chế). Khi KHÔNG có lactose: protein ức chế bám vào vùng $O$ ngăn RNA polymerase → các gene $Z, Y, A$ không phiên mã. Khi CÓ lactose: allolactose gắn vào protein ức chế làm biến đổi cấu hình khiến nó rời khỏi $O$ → RNA polymerase phiên mã đồng thời $Z, Y, A$ tạo 1 phân tử mRNA đa cistron.',
        },
        {
          title: 'Đột biến điểm (Thay thế, Mất, Thêm 1 cặp nucleotide)',
          desc: 'Đột biến thay thế 1 cặp nu chỉ ảnh hưởng tối đa 1 bộ ba (có thể đồng nghĩa, sai nghĩa hoặc vô nghĩa) và KHÔNG làm thay đổi chiều dài gene ($L$). Đột biến mất hoặc thêm 1 cặp nu gây dịch khung đọc (frameshift) từ vị trí đột biến trở về sau, làm biến đổi hàng loạt amino acid.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Xác định nhanh chiều $3\' \\to 5\'$ mạch khuôn và $5\' \\to 3\'$ của mRNA',
          instruction: 'Khi đề cho đoạn mạch gene, LUÔN kiểm tra đầu $3\'$ và $5\'$. Mạch mã hóa ($5\' \\to 3\'$) có trình tự giống hệt mRNA ($5\' \\to 3\'$) chỉ thay T bằng U!',
        },
        {
          step: 2,
          title: 'Chẩn đoán hậu quả đột biến trong Operon Lac',
          instruction: 'Đột biến làm hỏng vùng $O$ (protein ức chế không bám được) hoặc hỏng gene $lacI$ (protein ức chế mất chức năng) → $Z, Y, A$ phiên mã LIÊN TỤC ngay cả khi không có lactose. Đột biến làm hỏng vùng $P$ của operon → $Z, Y, A$ KHÔNG phiên mã ngay cả khi có lactose.',
        },
      ],
      formulas: [
        {
          label: 'Liên hệ Gene (DNA) – mRNA – Chuỗi Polypeptide',
          formula: 'N_{\\text{mRNA}} = \\frac{N_{\\text{DNA}}}{2}; \\quad \\text{Số aa chuỗi hoàn chỉnh} = \\frac{N_{\\text{mRNA}}}{3} - 2',
          displayLatex: '\\text{Số codon} = \\frac{N_{\\text{mRNA}}}{3}; \\quad \\text{Số aa môi trường cung cấp} = \\frac{N_{\\text{mRNA}}}{3} - 1; \\quad \\text{Số aa hoàn chỉnh} = \\frac{N_{\\text{mRNA}}}{3} - 2',
          notes: 'Trừ 1 bộ ba kết thúc (ra số aa cần dùng), trừ thêm 1 aa mở đầu Met bị cắt (ra số aa chuỗi hoàn chỉnh).',
        },
        {
          label: 'Thay đổi liên kết Hydrogen ($H$) trong đột biến điểm',
          formula: '\\text{Thay A–T bằng G–C: } \\Delta H = +1; \\quad \\text{Mất 1 cặp A–T: } \\Delta H = -2; \\quad \\text{Mất 1 cặp G–C: } \\Delta H = -3',
          displayLatex: 'H = 2A + 3G; \\quad \\Delta L = 0 \\text{ (thay thế)}, \\; \\Delta L = \\pm 3{,}4\\text{ \\AA} \\text{ (thêm/mất 1 cặp)}',
          notes: 'Dạng toán xác định dạng đột biến điểm cực phổ biến ở Phần III điền số!',
        },
      ],
      traps: [
        {
          trap: 'Xếp gene điều hòa $lacI$ nằm TRONG cấu trúc của Operon Lac',
          avoid: 'Gene điều hòa $lacI$ nằm NGOÀI Operon Lac (có promoter riêng và luôn phiên mã tạo protein ức chế dù có hay không có lactose).',
        },
        {
          trap: 'Đọc ngược chiều bộ ba kết thúc ($3\'\\text{UAA}5\'$ là SAI, chuẩn phải là $5\'\\text{UAA}3\'$, $5\'\\text{UAG}3\'$, $5\'\\text{UGA}3\'$)',
          avoid: 'Luôn kiểm tra chiều $5\' \\to 3\'$ trên mRNA khi tra bộ ba mở đầu AUG và 3 bộ ba kết thúc!',
        },
      ],
      flashcards: [
        {
          id: 'fc-sinh12-mol-1',
          front: 'Khi đột biến xảy ra ở vùng vận hành $O$ của Operon Lac làm protein ức chế không bám được, hiện tượng gì xảy ra?',
          back: 'Các gene cấu trúc $lacZ, lacY, lacA$ phiên mã liên tục ngay cả khi môi trường KHÔNG có lactose.',
        },
        {
          id: 'fc-sinh12-mol-2',
          front: 'Đột biến điểm dạng nào làm thay đổi số liên kết hydrogen nhưng KHÔNG làm thay đổi chiều dài của gene?',
          back: 'Đột biến THAY THẾ 1 cặp A–T bằng 1 cặp G–C (tăng 1 LK H) hoặc ngược lại (giảm 1 LK H).',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-sinh12-mol-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Một gene có chiều dài $5100\\text{ \\AA}$ và có $3900$ liên kết hydrogen. Sau đột biến điểm, allele mới có chiều dài không đổi nhưng có $3899$ liên kết hydrogen. Dạng đột biến đã xảy ra là:',
          options: [
            'Thay thế 1 cặp G–C bằng 1 cặp A–T',
            'Thay thế 1 cặp A–T bằng 1 cặp G–C',
            'Mất 1 cặp A–T',
            'Thêm 1 cặp G–C',
          ],
          correct: 0,
          solution: 'Chiều dài không đổi $\\implies$ đột biến thay thế cặp nucleotide. Số liên kết hydrogen giảm 1 ($3900 \\to 3899$) $\\implies$ thay 1 cặp G–C (3 LK H) bằng 1 cặp A–T (2 LK H).',
          trapAlert: 'Nhầm chiều tăng/giảm liên kết hydrogen giữa A–T (2) và G–C (3).',
          fastTip: '$\\Delta L = 0$ → thay thế; $\\Delta H = -1$ → thay G–C bằng A–T.',
        },
      ],
    },
    {
      id: 'sinh12-cong-nghe-dna-tai-to-hop',
      title: 'Công nghệ DNA tái tổ hợp, Vector Plasmid, PCR & Ứng dụng di truyền phân tử',
      questionsCount: 50,
      durationMinutes: 25,
      grade: 12,
      subjectKey: 'sinh',
      concepts: [
        {
          title: 'Quy trình tạo DNA tái tổ hợp (3 bước chuẩn GDPT 2018)',
          desc: 'Bước 1: Tách chiết DNA chứa gene cần chuyển và thể truyền (plasmid của vi khuẩn hoặc DNA virus). Bước 2: Dùng CÙNG MỘT loại enzyme cắt giới hạn (Restriction enzyme — *restrictase*) cắt tạo đầu dính bổ sung, sau đó dùng enzyme nối *DNA ligase* gắn gene vào plasmid tạo DNA tái tổ hợp. Bước 3: Chuyển DNA tái tổ hợp vào tế bào nhận (VD *E. coli* nhờ $CaCl_2$ hoặc xung điện) và phân lập dòng tế bào mang gene mong muốn (nhờ gene đánh dấu kháng kháng sinh).',
        },
        {
          title: 'Ứng dụng sinh vật biến đổi gene (GMO) & Kỹ thuật PCR',
          desc: 'Sản xuất insulin người nhờ vi khuẩn *E. coli* mang gene insulin, tạo giống lúa gạo vàng giàu $\\beta$-carotene (tiền vitamin A), cừu chuyển gene tạo protein người trong sữa. Kỹ thuật PCR (Polymerase Chain Reaction) nhân bản nhanh hàng triệu bản sao một đoạn DNA đặc hiệu trong ống nghiệm qua các chu kì biến tính – bắt cặp mồi – kéo dài (dùng *Taq polymerase* chịu nhiệt).',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Nhớ chính xác vai trò từng enzyme trong kỹ thuật di truyền',
          instruction: 'Enzyme cắt: Restrictase (cắt tại trình tự nhận biết đặc hiệu tạo đầu dính). Enzyme nối: DNA ligase (tạo liên kết phosphodiester). Enzyme nhân bản chịu nhiệt trong PCR: *Taq* DNA polymerase.',
        },
        {
          step: 2,
          title: 'Phân biệt chọn dòng tế bào mang DNA tái tổ hợp',
          instruction: 'Plasmid thường mang 2 gene đánh dấu (VD kháng ampicillin và gene *lacZ*). Gene cần chuyển chèn vào giữa *lacZ* làm mất hoạt tính *lacZ* giúp nhận diện khuẩn lạc trắng (mang DNA tái tổ hợp) so với khuẩn lạc xanh.',
        },
      ],
      formulas: [
        {
          label: 'Số bản sao đoạn DNA mục tiêu sau $n$ chu kì PCR',
          formula: 'N_{\\text{bản sao}} = N_0 \\cdot 2^n',
          displayLatex: 'N = N_0 \\cdot 2^n \\quad (\\text{VD sau } 20 \\text{ chu kì: } 2^{20} \\approx 10^6 \\text{ bản sao})',
          notes: 'Mỗi chu kì PCR gồm 3 bước nhiệt độ: Biến tính (~95 °C) → Bắt cặp mồi (~55–65 °C) → Kéo dài (~72 °C).',
        },
        {
          label: 'Bộ đôi enzyme tạo DNA tái tổ hợp',
          formula: '\\text{Cắt: Restrictase (cùng loại)} \\; + \\; \\text{Nối: DNA Ligase} \\longrightarrow \\text{DNA tái tổ hợp}',
          displayLatex: '\\text{Gene cần chuyển} + \\text{Plasmid} \\xrightarrow{\\text{Restrictase + Ligase}} \\text{DNA tái tổ hợp}',
          notes: 'Bắt buộc cắt gene và plasmid bằng CÙNG 1 loại restrictase để tạo đầu dính khớp bổ sung.',
        },
      ],
      traps: [
        {
          trap: 'Nhầm enzyme nối là DNA polymerase thay vì DNA ligase',
          avoid: 'DNA polymerase tổng hợp mạch mới; enzyme nối hai đoạn DNA tạo liên kết phosphodiester là **DNA ligase**.',
        },
        {
          trap: 'Dùng hai loại restrictase khác nhau tạo đầu dính không khớp để nối trực tiếp',
          avoid: 'Phải dùng cùng một loại restrictase (hoặc hai loại tạo đầu dính tương thích) mới ghép nối bổ sung được.',
        },
      ],
      flashcards: [
        {
          id: 'fc-sinh12-rec-1',
          front: 'Vai trò của muối $CaCl_2$ hoặc xung điện khi đưa DNA tái tổ hợp vào tế bào vi khuẩn nhận?',
          back: 'Làm giãn nở màng sinh chất của tế bào vi khuẩn để phân tử DNA tái tổ hợp dễ dàng đi qua màng vào trong tế bào.',
        },
        {
          id: 'fc-sinh12-rec-2',
          front: 'Vì sao kỹ thuật PCR phải dùng enzyme *Taq* DNA polymerase tách từ vi khuẩn suối nước nóng?',
          back: 'Vì *Taq* polymerase chịu được nhiệt độ cao (~95 °C ở bước biến tính DNA) mà không bị biến tính mất hoạt tính.',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-sinh12-rec-1',
          type: 'mcq',
          level: 'Nhận biết',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Trong kỹ thuật tạo DNA tái tổ hợp, cặp enzyme được dùng lần lượt để cắt và nối đoạn gene vào thể truyền plasmid là:',
          options: [
            'Restrictase và DNA ligase',
            'DNA polymerase và RNA polymerase',
            'Helicase và Primase',
            'Amylase và DNA ligase',
          ],
          correct: 0,
          solution: 'Restrictase (enzyme cắt giới hạn) cắt tạo đầu dính bổ sung trên gene và plasmid; DNA ligase nối chúng thành phân tử DNA tái tổ hợp.',
          trapAlert: 'Hay nhầm Restrictase với Helicase (enzyme tháo xoắn khi nhân đôi).',
          fastTip: 'Cắt = Restrictase; Nối = Ligase.',
        },
      ],
    },
  ],

  'sinh-c1b-nst': [
    {
      id: 'sinh12-dot-bien-cau-truc-so-luong-nst',
      title: 'Chi tiết Đột biến Cấu trúc NST & Đột biến Số lượng NST (Thể lệch bội · Đa bội)',
      questionsCount: 50,
      durationMinutes: 32,
      grade: 12,
      subjectKey: 'sinh',
      concepts: [
        {
          title: '4 dạng Đột biến cấu trúc NST và hệ quả di truyền',
          desc: 'Mất đoạn: giảm số lượng gene, thường gây chết hoặc bệnh nặng (hội chứng tiếng mèo kêu mất đoạn NST số 5), dùng để lập bản đồ gene hoặc loại bỏ gene xấu nhỏ. Lặp đoạn: tăng số bản sao gene (tăng hoạt tính enzyme amylase ở đại mạch, mắt dẹt ở ruồi giấm), tạo nguyên liệu tiến hóa. Đảo đoạn: KHÔNG đổi số lượng gene, đổi trật tự phân bố → giảm khả năng sinh sản ở thể dị hợp, góp phần hình thành loài mới. Chuyển đoạn (tương hỗ / không tương hỗ): chuyển nhóm gene liên kết giữa các NST không tương đồng (ứng dụng phòng trừ sâu hại; chuyển đoạn NST 22–9 gây bệnh bạch cầu ác tính).',
        },
        {
          title: 'Đột biến Lệch bội ($2n \\pm 1, 2n \\pm 2$) & Hội chứng ở người',
          desc: 'Do một hoặc một số cặp NST không phân li trong giảm phân (hoặc nguyên phân). Thể ba ($2n+1$): Hội chứng Down (3 NST số 21), Hội chứng Klinefelter (XXY), Siêu nữ (XXX). Thể một ($2n-1$): Hội chứng Turner (XO). Ở loài có bộ $2n$, số loại thể ba khác nhau tối đa là $n$ (VD cà độc dược $2n = 24$ có 12 dạng thể ba).',
        },
        {
          title: 'Tự đa bội ($3n, 4n$) & Dị đa bội (Song nhị bội $2n_A + 2n_B$)',
          desc: 'Tự đa bội: tăng nguyên lần bộ NST đơn bội của cùng 1 loài (lệch bội lẻ $3n$ như dưa hấu không hạt, chuối nhà thường bất thụ; chẵn $4n$ hữu thụ, cơ quan sinh dưỡng to). Dị đa bội: lai xa giữa hai loài khác nhau ($n_A + n_B$ bất thụ) kèm đa bội hóa (nhờ colchicine ức chế thoi phân bào) tạo thể song nhị bội ($2n_A + 2n_B$) hữu thụ — con đường hình thành loài nhanh ở thực vật.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Viết giao tử của cơ thể tứ bội $4n$ bằng quy tắc Hình chữ nhật',
          instruction: 'Với kiểu gene $AAaa$: viết 4 allele ở 4 đỉnh hình chữ nhật, nối 4 cạnh và 2 đường chéo được 6 cặp → tỉ lệ giao tử lưỡng bội: $\\frac{1}{6}AA : \\frac{4}{6}Aa : \\frac{1}{6}aa$. Tương tự: $AAAa \\to \\frac{1}{2}AA : \\frac{1}{2}Aa$; $Aaaa \\to \\frac{1}{2}Aa : \\frac{1}{2}aa$.',
        },
        {
          step: 2,
          title: 'Viết giao tử của thể ba $2n+1$ ($AAa$, $Aaa$) bằng quy tắc Tam giác',
          instruction: 'Vẽ tam giác với 3 allele ở 3 đỉnh: 3 đỉnh là giao tử $n$, 3 cạnh là giao tử $n+1$. VD $AAa \\to \\frac{1}{6}A : \\frac{2}{6}a : \\frac{2}{6}Aa : \\frac{1}{6}AA$? Kiểm tra cẩn thận: $AAa$ có 2 đỉnh $A$, 1 đỉnh $a$, 1 cạnh $AA$, 2 cạnh $Aa$ → đúng là $\\frac{2}{6}A : \\frac{1}{6}a : \\frac{1}{6}AA : \\frac{2}{6}Aa$!',
        },
      ],
      formulas: [
        {
          label: 'Tỉ lệ giao tử chuẩn của thể tứ bội ($4n$) và thể ba ($2n+1$)',
          formula: 'AAaa \\to \\frac{1}{6}AA : \\frac{4}{6}Aa : \\frac{1}{6}aa; \\quad AAa \\to \\frac{2}{6}A : \\frac{1}{6}a : \\frac{1}{6}AA : \\frac{2}{6}Aa',
          displayLatex: 'AAaa \\to \\frac{1}{6}AA : \\frac{4}{6}Aa : \\frac{1}{6}aa; \\quad Aaa \\to \\frac{1}{6}A : \\frac{2}{6}a : \\frac{2}{6}Aa : \\frac{1}{6}aa',
          notes: 'Khi lai $AAaa \\times AAaa$ (trội hoàn toàn): tỉ lệ kiểu hình lặn $aaaa = \\frac{1}{6} \\cdot \\frac{1}{6} = \\frac{1}{36} \\implies 35\\text{ trội} : 1\\text{ lặn}$.',
        },
        {
          label: 'Cơ chế tác động của Colchicine gây đa bội',
          formula: '\\text{Colchicine} \\longrightarrow \\text{Ức chế hình thành thoi phân bào} \\longrightarrow \\text{NST nhân đôi nhưng không phân li} \\longrightarrow 4n',
          displayLatex: '2n \\xrightarrow{\\text{Colchicine (tác động pha G2 / kì đầu)}} 4n',
          notes: 'Áp dụng vào đỉnh sinh trưởng hoặc hạt đang nảy mầm.',
        },
      ],
      traps: [
        {
          trap: 'Nhầm tỉ lệ kiểu hình $AAaa \\times AAaa$ là $3:1$ như $Aa \\times Aa$',
          avoid: '$AAaa$ cho $\\frac{1}{6}aa$ nên $AAaa \\times AAaa$ cho tỉ lệ kiểu hình **$35\\text{ trội} : 1\\text{ lặn}$** (với trội hoàn toàn)!',
        },
        {
          trap: 'Nhầm $AAa$ cho $\\frac{2}{6}a$ thay vì $\\frac{1}{6}a$',
          avoid: 'Kiểm tra nhanh bằng số lượng chữ: $AAa$ có 2 chữ $A$, 1 chữ $a$ nên giao tử đơn bội luôn có tỉ lệ $2A : 1a$, và giao tử lưỡng bội là $1AA : 2Aa$.',
        },
      ],
      flashcards: [
        {
          id: 'fc-sinh12-chr-1',
          front: 'Dạng đột biến cấu trúc NST nào KHÔNG làm thay đổi số lượng gene trên NST?',
          back: 'Đột biến ĐẢO ĐOẠN (chỉ thay đổi trật tự sắp xếp các gene, có thể làm thay đổi mức độ biểu hiện gene).',
        },
        {
          id: 'fc-sinh12-chr-2',
          front: 'Phép lai $AAaa \\times Aaaa$ (trội hoàn toàn) cho tỉ lệ kiểu hình ở đời con là bao nhiêu?',
          back: 'Giao tử lặn: $\\frac{1}{6}aa \\times \\frac{1}{2}aa = \\frac{1}{12}aaaa \\implies 11\\text{ trội} : 1\\text{ lặn}$.',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-sinh12-chr-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Ở một loài thực vật, allele $A$ quy định quả đỏ trội hoàn toàn so với $a$ quy định quả vàng. Cho cây tứ bội $AAaa$ tự thụ phấn (giảm phân tạo giao tử $2n$ bình thường, thụ tinh bình thường). Tỉ lệ kiểu hình ở đời $F_1$ là:',
          options: ['35 đỏ : 1 vàng', '11 đỏ : 1 vàng', '3 đỏ : 1 vàng', '5 đỏ : 1 vàng'],
          correct: 0,
          solution: 'Cây $AAaa$ tạo giao tử theo tỉ lệ $\\frac{1}{6}AA : \\frac{4}{6}Aa : \\frac{1}{6}aa$. Tỉ lệ cây quả vàng $aaaa = \\frac{1}{6} \\cdot \\frac{1}{6} = \\frac{1}{36} \\implies$ tỉ lệ $35\\text{ đỏ} : 1\\text{ vàng}$.',
          trapAlert: 'Nhầm $AAaa$ giảm phân cho $1/2\\,aa$ sẽ ra bẫy 3 đỏ : 1 vàng.',
          fastTip: '$AAaa \\times AAaa \\to 35:1$; $AAaa \\times Aaaa \\to 11:1$; $Aaaa \\times Aaaa \\to 3:1$.',
        },
      ],
    },
  ],

  'sinh-c2-ditruyen': [
    {
      id: 'sinh12-tuong-tac-gene-thuong-bien',
      title: 'Mở rộng học thuyết Mendel: Tương tác gene không allele, Gene đa hiệu & Thường biến',
      questionsCount: 50,
      durationMinutes: 35,
      grade: 12,
      subjectKey: 'sinh',
      concepts: [
        {
          title: 'Tương tác giữa các gene không allele (Sản phẩm protein cùng tham gia 1 tính trạng)',
          desc: 'Bản chất không phải các gene trực tiếp tác động nhau mà sản phẩm protein (enzyme) của chúng phối hợp trong cùng một con đường chuyển hóa hoặc cùng cộng gộp quy định 1 tính trạng. Phép lai $AaBb \\times AaBb$ phân li độc lập cho biến dạng của tỉ lệ $9:3:3:1$ gồm: Tương tác bổ sung ($9:7$ hoặc $9:6:1$ hoặc $9:3:3:1$), Tương tác át chế ($12:3:1$ hoặc $13:3$), Tương tác cộng gộp (tính trạng số lượng như màu da, chiều cao: $15:1$ hoặc phổ biến thiên $1:4:6:4:1$).',
        },
        {
          title: 'Gene đa hiệu & Trội không hoàn toàn / Đồng trội',
          desc: 'Một gene chi phối nhiều tính trạng gọi là gene đa hiệu (VD gene đột biến $HbS$ gây hồng cầu hình liềm đồng thời gây thiếu máu, tắc mạch, suy tim, kháng sốt rét ở dị hợp). Trội không hoàn toàn (hoa phấn đỏ $\\times$ trắng $\\to$ hồng, $F_2$ tỉ lệ $1:2:1$). Đồng trội (nhóm máu ABO ở người: $I^A I^B$ biểu hiện cả hai kháng nguyên A và B).',
        },
        {
          title: 'Tương tác kiểu gene – môi trường, Mức phản ứng & Thường biến',
          desc: 'Kiểu hình là kết quả tương tác giữa kiểu gene và môi trường. Tập hợp các kiểu hình của CÙNG MỘT kiểu gene ứng với các môi trường khác nhau gọi là **mức phản ứng** (do kiểu gene quy định, di truyền được). Sự biến đổi kiểu hình của cùng 1 kiểu gene trước sự thay đổi môi trường là **thường biến** (KHÔNG di truyền, giúp sinh vật thích nghi linh hoạt — VD hoa cẩm tú cầu đổi màu theo pH đất, thỏ Himalaya lông đen ở vùng lạnh).',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Đếm tổng số tổ hợp giao tử để nhận diện tương tác gene',
          instruction: 'Khi đề cho 1 tính trạng nhưng đời con có tổng tổ hợp là $16$ ($9:7, 9:6:1, 15:1, 13:3, 12:3:1$) hoặc $8$ ($3:5, 3:4:1, 7:1$) hoặc $4$ ($1:3$ lai phân tích) → Kết luận ngay 1 tính trạng do 2 cặp gene không allele phân li độc lập tương tác quy định!',
        },
        {
          step: 2,
          title: 'Giải nhanh bài toán tương tác cộng gộp với $n$ cặp gene dị hợp',
          instruction: 'Mỗi allele trội đóng góp thêm lượng $d$ vào kiểu hình. Khi tự thụ phấn cá thể dị hợp $n$ cặp gene ($AaBb\\dots$): số loại kiểu hình $= 2n + 1$; tỉ lệ kiểu hình có đúng $k$ allele trội là $\\frac{C_{2n}^k}{4^n}$.',
        },
      ],
      formulas: [
        {
          label: 'Nhận diện tỉ lệ kinh điển của Tương tác gene ($AaBb \\times AaBb$)',
          formula: '9:7 \\text{ (bổ sung)} \\; | \\; 9:6:1 \\text{ (bổ sung)} \\; | \\; 15:1 \\text{ / } 1:4:6:4:1 \\text{ (cộng gộp)} \\; | \\; 12:3:1 \\text{ / } 13:3 \\text{ (át chế)}',
          displayLatex: '\\text{Tổng } 16 \\text{ tổ hợp (1 tính trạng)} \\implies 2 \\text{ cặp gene phân li độc lập } (AaBb \\times AaBb)',
          notes: 'Nếu lai phân tích $AaBb \\times aabb$: $9:7 \\to 1:3$; $9:6:1 \\to 1:2:1$; $15:1 \\to 3:1$.',
        },
        {
          label: 'Tỉ lệ cá thể có đúng $k$ allele trội (Tương tác cộng gộp)',
          formula: 'P(k\\text{ allele trội}) = \\frac{C_{2n}^k}{4^n} \\quad (n\\text{ cặp gene dị hợp tự thụ})',
          displayLatex: 'P(k) = \\frac{C_{2n}^k}{4^n}; \\quad \\text{Số kiểu hình} = 2n + 1',
          notes: 'Với 3 cặp gene dị hợp ($AaBbDd \\times AaBbDd$): $2n+1 = 7$ kiểu hình, tổng tổ hợp $4^3 = 64$.',
        },
      ],
      traps: [
        {
          trap: 'Thấy tỉ lệ $3:1$ trong lai phân tích rồi vội kết luận quy luật phân li 1 cặp gene',
          avoid: 'Lai phân tích $AaBb \\times aabb$ cho $1:3$ (bổ sung $9:7$) hoặc $3:1$ (cộng gộp $15:1$ / át chế $13:3$)! Phải đọc kỹ đề xem là tự thụ hay lai phân tích.',
        },
        {
          trap: 'Cho rằng thường biến làm thay đổi kiểu gene và di truyền cho đời sau',
          avoid: 'Thường biến KHÔNG làm thay đổi kiểu gene nên KHÔNG di truyền; chỉ có MỨC PHẢN ỨNG (do kiểu gene quy định) mới di truyền.',
        },
      ],
      flashcards: [
        {
          id: 'fc-sinh12-int-1',
          front: 'Muốn xác định mức phản ứng của một kiểu gene ở thực vật, người ta làm thí nghiệm như thế nào?',
          back: 'Tạo nhiều cá thể có CÙNG KIỂU GENE (bằng giâm cành, chiết cành, nuôi cấy mô hoặc dòng thuần chủng) rồi trồng ở nhiều điều kiện môi trường khác nhau.',
        },
        {
          id: 'fc-sinh12-int-2',
          front: 'Vì sao hoa cẩm tú cầu trồng trên đất chua có màu xanh còn đất kiềm có màu hồng?',
          back: 'Đó là ví dụ kinh điển về thường biến (sự mềm dẻo kiểu hình) do pH đất ảnh hưởng đến sự biểu hiện kiểu gene sắc tố hoa.',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-sinh12-int-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Ở một loài thực vật, chiều cao cây do 3 cặp gene không allele ($Aa, Bb, Dd$) phân li độc lập tương tác cộng gộp quy định. Cứ có thêm 1 allele trội cây cao thêm $10\\text{ cm}$; cây thấp nhất ($aabbdd$) cao $100\\text{ cm}$. Cho cây dị hợp 3 cặp gene ($AaBbDd$) tự thụ phấn. Tỉ lệ cây cao $130\\text{ cm}$ ở đời $F_1$ là:',
          options: ['20/64 (5/16)', '15/64', '6/64', '1/64'],
          correct: 0,
          solution: 'Cây cao $130\\text{ cm}$ có số allele trội là $k = (130 - 100)/10 = 3$. Tỉ lệ cây mang đúng 3 allele trội là $\\frac{C_6^3}{4^3} = \\frac{20}{64} = \\frac{5}{16}$.',
          trapAlert: 'Dùng nhầm $C_3^3$ thay vì $C_{2n}^k = C_6^3 = 20$.',
          fastTip: '3 cặp dị hợp tự thụ → tổng 6 vị trí allele → $P(k) = C_6^k / 64$.',
        },
      ],
    },
  ],

  'sinh-c3-lienket': [
    {
      id: 'sinh12-hoan-vi-gioi-tinh-ngoai-nhan',
      title: 'Tần số hoán vị gene (f ≤ 50%), Di truyền liên kết giới tính & Di truyền ngoài nhân',
      questionsCount: 50,
      durationMinutes: 35,
      grade: 12,
      subjectKey: 'sinh',
      concepts: [
        {
          title: 'Xác định tần số hoán vị gene ($f$) & Bản đồ di truyền (cM)',
          desc: 'Tần số hoán vị $f$ tỉ lệ thuận với khoảng cách giữa 2 gene trên cùng 1 NST ($1\\% \\text{ hoán vị} = 1\\text{ cM}$) và KHÔNG vượt quá $50\\%$. Với kiểu gene dị hợp đều $\\frac{AB}{ab}$: giao tử liên kết $\\underline{AB} = \\underline{ab} = \\frac{1-f}{2}$, giao tử hoán vị $\\underline{Ab} = \\underline{aB} = \\frac{f}{2}$. Với dị hợp chéo $\\frac{Ab}{aB}$ thì ngược lại.',
        },
        {
          title: 'Di truyền liên kết giới tính (NST X, Y) ở các nhóm động vật',
          desc: 'Người, động vật có vú, ruồi giấm: đực XY, cái XX (lưu ý: ở ruồi giấm, con ĐỰC không xảy ra hoán vị gene!). Chim, bướm, bò sát: đực ZZ (XX), cái ZW (XY). Đặc trưng gene trên vùng không tương đồng của X: phép lai thuận nghịch cho kết quả KHÁC nhau và phân bố kiểu hình không đều ở hai giới (di truyền chéo: mẹ truyền cho con trai, bố truyền cho con gái). Gene trên vùng không tương đồng của Y: di truyền thẳng 100% ở giới dị giao tử.',
        },
        {
          title: 'Di truyền ngoài nhân (Gene trong Ti thể & Lục lạp — Correns)',
          desc: 'Khi thụ tinh, hợp tử nhận gần như toàn bộ tế bào chất từ trứng (mẹ), nên tính trạng do gene ngoài nhân quy định di truyền theo dòng MẸ: phép lai thuận nghịch cho kết quả khác nhau, đời con luôn có kiểu hình giống mẹ (100% hoặc phân li khảm không theo tỉ lệ Mendel).',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Áp dụng công thức vàng Hoán vị gene cho phép lai 2 cá thể dị hợp 2 cặp',
          instruction: 'Khi $P$ dị hợp 2 cặp $(A,a; B,b)$ cùng nằm trên 1 NST (trội hoàn toàn), gọi tỉ lệ đồng hợp lặn $x = \\frac{ab}{ab}$ ở $F_1$. Luôn có hệ thức bất biến: $[A\\text{-}B\\text{-}] = 0{,}5 + x$; $[A\\text{-}bb] = [aaB\\text{-}] = 0{,}25 - x$!',
        },
        {
          step: 2,
          title: 'Nhận diện vị trí gene (Thường vs X vs Ngoài nhân) từ phép lai thuận – nghịch',
          instruction: 'Thuận = Nghịch → Gene trên NST thường. Thuận ≠ Nghịch và con luôn giống mẹ ở cả 2 giới → Gene ngoài nhân (tế bào chất). Thuận ≠ Nghịch và tỉ lệ KH khác nhau giữa đực và cái → Gene trên NST giới tính X.',
        },
      ],
      formulas: [
        {
          label: 'Hệ thức vàng bài toán Hoán vị gene ($P$ dị hợp 2 cặp)',
          formula: 'A\\text{-}B\\text{-} = 0{,}5 + \\frac{ab}{ab}; \\quad A\\text{-}bb = aaB\\text{-} = 0{,}25 - \\frac{ab}{ab}',
          displayLatex: '[A\\text{-}B\\text{-}] = 0{,}5 + x; \\quad [A\\text{-}bb] = [aaB\\text{-}] = 0{,}25 - x \\quad \\left(x = \\frac{ab}{ab}\\right)',
          notes: 'Cực mạnh cho mọi câu vận dụng/VDC! Nếu hoán vị ở cả 2 giới với tần số $f$: $\\underline{ab} = \\sqrt{x}$ (nếu $\\sqrt{x} > 0{,}25$ là giao tử liên kết $\\frac{1-f}{2}$; nếu $\\sqrt{x} < 0{,}25$ là giao tử hoán vị $\\frac{f}{2}$).',
        },
        {
          label: 'Công thức liên hệ tỉ lệ tế bào xảy ra trao đổi chéo và $f$',
          formula: 'f = \\frac{1}{2} \\times (\\%\\text{ tế bào giảm phân có trao đổi chéo})',
          displayLatex: 'f = \\frac{\\text{Số TB có TĐC}}{2 \\times \\text{Tổng số TB giảm phân}} \\le 50\\%',
          notes: 'Vì trong 1 tế bào có trao đổi chéo chỉ có 2/4 chromatid tham gia trao đổi chéo nên $f \\le 50\\%$.',
        },
      ],
      traps: [
        {
          trap: 'Quên mất con ĐỰC ruồi giấm KHÔNG có hoán vị gene (chỉ liên kết hoàn toàn)',
          avoid: 'Ở ruồi giấm (hoặc tằm cái), 1 giới không có hoán vị nên khi lai $\\frac{AB}{ab} \\times \\frac{AB}{ab}$, đực chỉ cho $0{,}5\\underline{AB} : 0{,}5\\underline{ab}$!',
        },
        {
          trap: 'Nhầm $x = \\frac{ab}{ab} = 0{,}04$ thì $\\underline{ab} = 0{,}2 \\implies f = 20\\%$',
          avoid: '$\\underline{ab} = 0{,}2 < 0{,}25$ là giao tử hoán vị $\\implies \\frac{f}{2} = 0{,}2 \\implies f = 40\\%$ (KHÔNG phải 20%)!',
        },
      ],
      flashcards: [
        {
          id: 'fc-sinh12-lnk-1',
          front: 'Ở phép lai $\\frac{Ab}{aB} \\times \\frac{Ab}{aB}$ có hoán vị hai bên tần số $f = 20\\%$, tỉ lệ kiểu hình trội cả 2 tính trạng ($A\\text{-}B\\text{-}$) là bao nhiêu?',
          back: 'Giao tử $\\underline{ab} = f/2 = 0{,}1 \\implies x = 0{,}1^2 = 0{,}01 \\implies [A\\text{-}B\\text{-}] = 0{,}5 + 0{,}01 = 51\\%$.',
        },
        {
          id: 'fc-sinh12-lnk-2',
          front: 'Vì sao hai gene nằm gần nhau trên cùng một NST có tần số hoán vị nhỏ?',
          back: 'Vì khoảng cách vật lí nhỏ nên xác suất xảy ra trao đổi chéo giữa hai locus đó trong kì đầu I thấp.',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-sinh12-lnk-1',
          type: 'mcq',
          level: 'Vận dụng cao',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Cho phép lai $P$: $\\frac{AB}{ab} \\times \\frac{AB}{ab}$ (hoán vị gene xảy ra ở cả hai giới với tần số $f = 40\\%$, trội hoàn toàn). Tỉ lệ kiểu hình mang 1 tính trạng trội và 1 tính trạng lặn ở $F_1$ là:',
          options: ['32%', '16%', '59%', '9%'],
          correct: 0,
          solution: 'Giao tử liên kết $\\underline{ab} = \\frac{1 - 0{,}4}{2} = 0{,}3 \\implies x = \\frac{ab}{ab} = 0{,}3^2 = 0{,}09$. Suy ra $[A\\text{-}bb] = [aaB\\text{-}] = 0{,}25 - 0{,}09 = 0{,}16$. Tổng tỉ lệ mang 1 trội 1 lặn $= 0{,}16 + 0{,}16 = 0{,}32 = 32\\%$.',
          trapAlert: 'Chỉ lấy $16\\%$ (quên cộng cả 2 loại $A\\text{-}bb$ và $aaB\\text{-}$).',
          fastTip: '1 trội 1 lặn $= 2(0{,}25 - x) = 0{,}5 - 2x$.',
        },
      ],
    },
  ],

  'sinh-c4-quanthe': [
    {
      id: 'sinh12-tu-thu-hardy-weinberg-nang-cao',
      title: 'Quần thể Tự thụ phấn, Cân bằng Hardy–Weinberg (Nhóm máu ABO & Gene trên NST X)',
      questionsCount: 50,
      durationMinutes: 32,
      grade: 12,
      subjectKey: 'sinh',
      concepts: [
        {
          title: 'Biến đổi cấu trúc di truyền của quần thể Tự thụ phấn (hoặc giao phối gần)',
          desc: 'Qua các thế hệ tự thụ phấn, tần số allele $p(A), q(a)$ KHÔNG ĐỔI, nhưng tần số kiểu gene dị hợp $Aa$ giảm một nửa sau mỗi thế hệ ($h_n = h_0 / 2^n$) và tần số kiểu gene đồng hợp $AA, aa$ tăng đều → làm giảm đa dạng di truyền, tăng nguy cơ biểu hiện allele lặn có hại (thoái hóa giống).',
        },
        {
          title: 'Định luật Hardy–Weinberg & 5 điều kiện nghiệm đúng',
          desc: 'Quần thể ngẫu phối lớn, không đột biến, không chọn lọc tự nhiên, không di nhập gene, không yếu tố ngẫu nhiên sẽ đạt cân bằng sau 1 thế hệ ngẫu phối: $p^2 AA + 2pq Aa + q^2 aa = 1$ (với $p + q = 1$). Mở rộng cho 3 allele (nhóm máu ABO với $p(I^A) + q(I^B) + r(I^O) = 1$): $(p + q + r)^2 = 1$.',
        },
        {
          title: 'Cân bằng Hardy–Weinberg với gene nằm trên NST giới tính X',
          desc: 'Ở quần thể cân bằng (tỉ lệ đực : cái $= 1:1$): giới cái XX có cấu trúc $p^2 X^A X^A + 2pq X^A X^a + q^2 X^a X^a = 1$; giới đực XY chỉ có 1 allele nên có cấu trúc $p X^A Y + q X^a Y = 1$. Khi tần số allele ở 2 giới ban đầu khác nhau, quần thể KHÔNG cân bằng ngay sau 1 thế hệ mà tiến dần tới cân bằng qua nhiều thế hệ với $p_{\\text{cb}} = \\frac{2p_{\\text{cái}} + p_{\\text{đực}}}{3}$.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Kiểm tra nhanh quần thể đã cân bằng Hardy–Weinberg hay chưa',
          instruction: 'Với cấu trúc $d\\,AA + h\\,Aa + r\\,aa = 1$: Quần thể cân bằng khi và chỉ khi $\\sqrt{d} + \\sqrt{r} = 1$ (tương đương $h = 2\\sqrt{d \\cdot r}$).',
        },
        {
          step: 2,
          title: 'Tính nhanh tần số allele nhóm máu ABO từ tỉ lệ kiểu hình quần thể cân bằng',
          instruction: 'Từ tỉ lệ máu O $= r^2 \\implies r = \\sqrt{\\text{máu O}}$. Từ tỉ lệ (máu A + máu O) $= (p + r)^2 \\implies p = \\sqrt{\\text{A} + \\text{O}} - r$. Cuối cùng $q = 1 - p - r$.',
        },
      ],
      formulas: [
        {
          label: 'Cấu trúc quần thể tự thụ phấn sau $n$ thế hệ',
          formula: 'h_n = \\frac{h_0}{2^n}; \\quad d_n = d_0 + \\frac{h_0(1 - 1/2^n)}{2}; \\quad r_n = r_0 + \\frac{h_0(1 - 1/2^n)}{2}',
          displayLatex: 'Aa_n = \\frac{h_0}{2^n}; \\quad AA_n = d_0 + \\frac{h_0 - Aa_n}{2}; \\quad aa_n = r_0 + \\frac{h_0 - Aa_n}{2}',
          notes: 'Nếu đề cho cá thể đồng hợp lặn $aa$ không sinh sản thì phải tính lại tỉ lệ các cá thể tham gia sinh sản ở mỗi thế hệ!',
        },
        {
          label: 'Tần số allele cân bằng cho gene trên NST X',
          formula: 'p_{\\text{cb}} = \\frac{2p_{\\text{XX}} + p_{\\text{XY}}}{3}; \\quad \\text{Nữ: } p^2 : 2pq : q^2; \\quad \\text{Nam: } p : q',
          displayLatex: 'p_{\\text{cb}} = \\frac{2p_{\\text{cái}} + p_{\\text{đực}}}{3}',
          notes: 'Ở quần thể cân bằng, tỉ lệ nam mắc bệnh lặn trên X là $q$, còn nữ mắc bệnh là $q^2$ (nam bị nhiều hơn nữ rất nhiều khi $q$ nhỏ!).',
        },
      ],
      traps: [
        {
          trap: 'Cho rằng tự thụ phấn làm thay đổi tần số allele của quần thể',
          avoid: 'Tự thụ phấn (và giao phối không ngẫu nhiên) KHÔNG làm thay đổi tần số allele, chỉ làm thay đổi thành phần kiểu gene (giảm dị hợp, tăng đồng hợp).',
        },
        {
          trap: 'Áp dụng $q = \\sqrt{\\text{tỉ lệ bệnh}}$ cho gene lặn trên X ở giới NAM',
          avoid: 'Giới nam chỉ có 1 NST X ($X^a Y$), nên tỉ lệ nam mắc bệnh bằng CHÍNH $q$ (KHÔNG lấy căn bậc hai!).',
        },
      ],
      flashcards: [
        {
          id: 'fc-sinh12-pop-1',
          front: 'Ở một quần thể người cân bằng, tần số nam bị mù màu đỏ–lục ($X^a Y$) là $4\\%$. Tỉ lệ nữ bị mù màu ($X^a X^a$) là bao nhiêu?',
          back: 'Ta có $q(X^a) = 0{,}04 \\implies$ tỉ lệ nữ bị mù màu là $q^2 = 0{,}04^2 = 0{,}0016 = 0{,}16\\%$.',
        },
        {
          id: 'fc-sinh12-pop-2',
          front: 'Quần thể $0{,}25\\,AA + 0{,}50\\,Aa + 0{,}25\\,aa = 1$ có đang ở trạng thái cân bằng Hardy–Weinberg không?',
          back: 'CÓ! Vì $\\sqrt{0{,}25} + \\sqrt{0{,}25} = 0{,}5 + 0{,}5 = 1$.',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-sinh12-pop-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Một quần thể thực vật tự thụ phấn ở thế hệ xuất phát $P$ có cấu trúc $0{,}2\\,AA + 0{,}6\\,Aa + 0{,}2\\,aa = 1$. Sau 2 thế hệ tự thụ phấn liên tiếp, tỉ lệ kiểu gene đồng hợp trội $AA$ ở $F_2$ là:',
          options: ['0,425 (42,5%)', '0,15 (15%)', '0,50 (50%)', '0,35 (35%)'],
          correct: 0,
          solution: 'Sau $n = 2$ thế hệ: $Aa_2 = 0{,}6 / 2^2 = 0{,}15$. Tỉ lệ $AA_2 = 0{,}2 + \\frac{0{,}6 - 0{,}15}{2} = 0{,}2 + 0{,}225 = 0{,}425$.',
          trapAlert: 'Quên cộng $d_0 = 0{,}2$ hoặc quên chia đôi phần dị hợp giảm đi.',
          fastTip: 'Dị hợp giảm bao nhiêu thì chia ĐỀU một nửa cho $AA$, một nửa cho $aa$.',
        },
      ],
    },
  ],

  'sinh-c6-ditruyen-nguoi': [
    {
      id: 'sinh12-xac-suat-pha-he-tu-van-y-hoc',
      title: 'Chiến thuật tính Xác suất Phả hệ nâng cao, Bệnh di truyền & Y học tư vấn',
      questionsCount: 50,
      durationMinutes: 35,
      grade: 12,
      subjectKey: 'sinh',
      concepts: [
        {
          title: 'Quy trình 2 bước giải Phả hệ (Bất bại Phần III THPT 2026)',
          desc: 'Bước 1 (Trội hay Lặn): Bố mẹ bình thường sinh con bị bệnh → Bệnh do allele LẶN quy định. Bố mẹ bị bệnh sinh con bình thường → Bệnh do allele TRỘI quy định. Bước 2 (Thường hay X): Với bệnh lặn: nếu MẸ bệnh sinh con TRAI bình thường, hoặc BỐ bình thường sinh con GÁI bệnh → chắc chắn NST THƯỜNG. Với bệnh trội: nếu BỐ bệnh sinh con GÁI bình thường, hoặc MẸ bình thường sinh con TRAI bệnh → chắc chắn NST THƯỜNG.',
        },
        {
          title: 'Tính xác suất kiểu gene có điều kiện ở người bình thường trong phả hệ',
          desc: 'Nếu bố mẹ đều dị hợp ($Aa \\times Aa$) và sinh ra một người con BÌNH THƯỜNG (không bị bệnh $aa$), thì KHÔNG được lấy xác suất $Aa = 1/2$ mà phải loại bỏ trường hợp $aa$: xác suất kiểu gene của người con bình thường đó là $\\frac{1}{3}AA : \\frac{2}{3}Aa$!',
        },
        {
          title: 'Y học di truyền tư vấn, Sàng lọc trước sinh & Liệu pháp gene (GDPT 2018)',
          desc: 'Chẩn đoán trước sinh bằng chọc dò dịch ối, sinh thiết tua nhau thai hoặc xét nghiệm DNA tự do của thai nhi trong máu mẹ (NIPT) để phát hiện sớm hội chứng Down ($2n+1$ NST 21), bệnh phenylketonuria (PKU — điều trị sớm bằng chế độ ăn ít phenylalanine). Liệu pháp gene là đưa gene lành vào tế bào bệnh nhân để thay thế hoặc bù đắp chức năng gene đột biến.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Loại trừ quy luật nhanh trong 15 giây',
          instruction: 'Ghi nhớ cặp phản ví dụ loại NST X: Lặn + (Bố thường → Gái bệnh) ⇒ NST thường; Lặn + (Mẹ bệnh → Trai thường) ⇒ NST thường; Trội + (Bố bệnh → Gái thường) ⇒ NST thường.',
        },
        {
          step: 2,
          title: 'Kết hợp dữ kiện quần thể cân bằng với phả hệ',
          instruction: 'Khi một người bên ngoài cưới vào gia đình phả hệ và thuộc quần thể cân bằng có tần số allele lặn $q$: xác suất người bình thường đó mang kiểu gene dị hợp $Aa$ là $\\frac{2pq}{p^2 + 2pq} = \\frac{2q}{1 + q}$.',
        },
      ],
      formulas: [
        {
          label: 'Xác suất dị hợp $Aa$ của người bình thường từ bố mẹ $Aa \\times Aa$',
          formula: 'P(Aa \\mid \\text{Bình thường}) = \\frac{2}{3}; \\quad P(AA \\mid \\text{Bình thường}) = \\frac{1}{3}',
          displayLatex: 'P(Aa \\mid A\\text{-}) = \\frac{2}{3} \\quad (\\text{từ } Aa \\times Aa)',
          notes: 'Nếu hai người bình thường đều có bố mẹ $Aa \\times Aa$ kết hôn: xác suất sinh con bệnh $aa = \\frac{2}{3} \\cdot \\frac{2}{3} \\cdot \\frac{1}{4} = \\frac{1}{9}$.',
        },
        {
          label: 'Xác suất dị hợp $Aa$ của người bình thường trong quần thể cân bằng',
          formula: 'P(Aa \\mid A\\text{-}) = \\frac{2pq}{p^2 + 2pq} = \\frac{2q}{1 + q}',
          displayLatex: 'P(Aa \\mid A\\text{-}) = \\frac{2q}{1 + q} \\quad (p + q = 1)',
          notes: 'Công thức siêu tốc cho câu Phả hệ kết hợp Quần thể Phần III điền số!',
        },
      ],
      traps: [
        {
          trap: 'Lấy xác suất kiểu gene dị hợp của người bình thường sinh ra từ $Aa \\times Aa$ là $1/2$ thay vì $2/3$',
          avoid: 'Đề đã cho người đó BÌNH THƯỜNG (tức thuộc tập $\{AA, Aa, Aa\}$ gồm 3 phần), nên $Aa$ chiếm $2/3$!',
        },
        {
          trap: 'Quên nhân thêm xác suất giới tính ($1/2$ trai hoặc $1/2$ gái) khi đề hỏi "sinh 1 con trai bình thường"',
          avoid: 'Với bệnh trên NST thường, xác suất sinh con trai bình thường $= \\frac{1}{2} \\times P(\\text{bình thường})$.',
        },
      ],
      flashcards: [
        {
          id: 'fc-sinh12-ped-1',
          front: 'Bệnh phenylketonuria (PKU) ở người có thể phòng ngừa hậu quả trí tuệ chậm phát triển bằng cách nào?',
          back: 'Sàng lọc sơ sinh sớm và áp dụng chế độ ăn kiêng giảm tối đa amino acid phenylalanine.',
        },
        {
          id: 'fc-sinh12-ped-2',
          front: 'Hai vợ chồng bình thường đều mang kiểu gene dị hợp về bệnh bạch tạng ($Aa \\times Aa$). Xác suất sinh 1 con gái bình thường không mang allele bệnh ($AA$) là bao nhiêu?',
          back: '$P(\\text{gái}) \\times P(AA) = \\frac{1}{2} \\times \\frac{1}{4} = \\frac{1}{8} = 12{,}5\\%$.',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-sinh12-ped-1',
          type: 'mcq',
          level: 'Vận dụng cao',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Bệnh bạch tạng ở người do allele lặn $a$ trên NST thường quy định. Một cặp vợ chồng đều bình thường nhưng cả bên vợ và bên chồng đều có bố mẹ bình thường sinh ra em ruột bị bạch tạng. Xác suất để cặp vợ chồng này sinh con đầu lòng bị bạch tạng là:',
          options: ['1/9', '1/4', '1/16', '1/6'],
          correct: 0,
          solution: 'Bố mẹ hai bên đều là $Aa \\times Aa$, nên xác suất vợ có kiểu gene $Aa$ là $2/3$, chồng có kiểu gene $Aa$ là $2/3$. Xác suất sinh con bị bệnh $aa$ là $\\frac{2}{3} \\cdot \\frac{2}{3} \\cdot \\frac{1}{4} = \\frac{1}{9}$.',
          trapAlert: 'Lấy nhầm $1/2 \\cdot 1/2 \\cdot 1/4 = 1/16$.',
          fastTip: 'Con bình thường của cặp $Aa \\times Aa$ luôn có xác suất dị hợp bằng $2/3$.',
        },
      ],
    },
  ],

  'sinh-c5-tienhoa': [
    {
      id: 'sinh12-bang-chung-5-nhan-to-hinh-thanh-loai',
      title: 'Bằng chứng tiến hóa, Học thuyết tổng hợp hiện đại (5 nhân tố) & Hình thành loài',
      questionsCount: 50,
      durationMinutes: 35,
      grade: 12,
      subjectKey: 'sinh',
      concepts: [
        {
          title: 'Bằng chứng tiến hóa trực tiếp & gián tiếp',
          desc: 'Bằng chứng trực tiếp: Hóa thạch (xác định tuổi nhờ đồng vị phóng xạ $^{14}\\text{C}, ^{238}\\text{U}$). Bằng chứng gián tiếp: Giải phẫu so sánh — Cơ quan tương đồng (cùng nguồn gốc, khác chức năng: chi trước người, cánh dơi, vây cá voi → tiến hóa phân li), Cơ quan thoái hóa (ruột thừa, xương cụt), Cơ quan tương tự (khác nguồn gốc, cùng chức năng: cánh chim & cánh côn trùng → tiến hóa đồng quy); Bằng chứng sinh học phân tử (DNA, mã di truyền phổ biến, trình tự amino acid) có độ chính xác cao nhất.',
        },
        {
          title: '5 Nhân tố tiến hóa trong Thuyết tiến hóa tổng hợp hiện đại',
          desc: '(1) Đột biến: tạo allele mới (nguyên liệu sơ cấp), thay đổi tần số allele rất chậm, vô hướng; (2) Di – nhập gene (dòng gene): có thể làm tăng hoặc giảm đa dạng, mang allele mới vào quần thể, vô hướng; (3) Chọn lọc tự nhiên (CLTN): nhân tố DUY NHẤT quy định CHIỀU HƯỚNG tiến hóa, tác động trực tiếp lên kiểu hình qua đó làm thay đổi tần số allele theo hướng thích nghi (chống lại trội nhanh hơn chống lặn); (4) Phiêu bạt di truyền (Yếu tố ngẫu nhiên): làm thay đổi đột ngột tần số allele không theo hướng (tác động mạnh nhất ở quần thể NHỎ, có thể loại bỏ cả allele có lợi, làm nghèo vốn gene); (5) Giao phối không ngẫu nhiên: KHÔNG đổi tần số allele, làm tăng đồng hợp – giảm dị hợp.',
        },
        {
          title: 'Các cơ chế cách li & Hình thành loài mới',
          desc: 'Cách li sinh sản (dấu hiệu quyết định hình thành loài mới) gồm cách li trước hợp tử (nơi ở, tập tính, mùa vụ, cơ học) và sau hợp tử (hợp tử chết, con lai bất thụ như con la). 2 phương thức chính: Hình thành loài khác khu vực địa lí (diễn ra chậm qua nhiều giai đoạn trung gian, hay gặp ở động vật phát tán mạnh) và Cùng khu vực địa lí (cách li sinh thái, tập tính, và đặc biệt là lai xa kèm đa bội hóa diễn ra NHANH nhất ở thực vật).',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Bảng đối chiếu 5 nhân tố tiến hóa cho câu Đúng/Sai',
          instruction: 'Đổi tần số allele: 4 nhân tố (trừ Giao phối không ngẫu nhiên). Có hướng: DUY NHẤT CLTN. Tạo allele mới trực tiếp: Đột biến (và Di nhập gene mang allele mới từ quần thể khác). Làm nghèo vốn gene: CLTN, Phiêu bạt di truyền, Giao phối không ngẫu nhiên.',
        },
        {
          step: 2,
          title: 'Phân biệt vai trò của Đảo địa lí trong hình thành loài',
          instruction: 'Cách li địa lí KHÔNG phải là cách li sinh sản và KHÔNG trực tiếp tạo ra kiểu gene mới — nó chỉ ngăn cản dòng gene (giao phối tự do) giữa các quần thể để các nhân tố tiến hóa tích lũy sự khác biệt đến mức cách li sinh sản.',
        },
      ],
      formulas: [
        {
          label: 'Ma trận so sánh 5 nhân tố tiến hóa (Chuẩn GDPT 2018)',
          formula: '\\text{Có hướng: CLTN} \\; | \\; \\text{Không đổi } p, q\\text{: Giao phối KNG} \\; | \\; \\text{Tạo allele mới: Đột biến}',
          displayLatex: '\\text{Đơn vị tiến hóa cơ sở: Quần thể} \\quad | \\quad \\text{Vật liệu sơ cấp: Đột biến} \\quad | \\quad \\text{Vật liệu thứ cấp: Biến dị tổ hợp}',
          notes: 'CLTN đào thải allele trội hoàn toàn nhanh chóng (chỉ sau 1 thế hệ nếu gây chết), còn allele lặn không bao giờ bị loại bỏ hoàn toàn vì còn ẩn trong thể dị hợp $Aa$.',
        },
        {
          label: 'Cơ quan tương đồng vs Cơ quan tương tự',
          formula: '\\text{Tương đồng: Cùng nguồn} \\to \\text{Phân li} \\quad | \\quad \\text{Tương tự: Khác nguồn} \\to \\text{Đồng quy}',
          displayLatex: '\\text{Cánh dơi – Tay người: Tương đồng} \\quad | \\quad \\text{Cánh dơi – Cánh bướm: Tương tự}',
          notes: 'Cơ quan tương đồng phản ánh nguồn gốc chung; cơ quan tương tự phản ánh sự thích nghi giống nhau với môi trường.',
        },
      ],
      traps: [
        {
          trap: 'Cho rằng chọn lọc tự nhiên tạo ra các đột biến thích nghi cho sinh vật',
          avoid: 'Đột biến phát sinh ngẫu nhiên, vô hướng từ trước; CLTN CHỈ sàng lọc và giữ lại các kiểu hình thích nghi có sẵn!',
        },
        {
          trap: 'Cho rằng giao phối không ngẫu nhiên làm thay đổi tần số allele',
          avoid: 'Giao phối không ngẫu nhiên CHỈ thay đổi thành phần kiểu gene (giảm dị hợp, tăng đồng hợp), KHÔNG làm thay đổi tần số allele.',
        },
      ],
      flashcards: [
        {
          id: 'fc-sinh12-evo-1',
          front: 'Nhân tố tiến hóa nào có thể loại bỏ hoàn toàn một allele có lợi ra khỏi quần thể chỉ trong 1 thế hệ?',
          back: 'Phiêu bạt di truyền (các yếu tố ngẫu nhiên như thiên tai, dịch bệnh, hiệu ứng thắt cổ chai) — đặc biệt mạnh ở quần thể kích thước nhỏ.',
        },
        {
          id: 'fc-sinh12-evo-2',
          front: 'Con đường hình thành loài nào diễn ra nhanh nhất trong tự nhiên và phổ biến ở thực vật?',
          back: 'Hình thành loài bằng lai xa kèm đa bội hóa (tạo thể song nhị bội hữu thụ cách li sinh sản ngay với hai loài bố mẹ).',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-sinh12-evo-1',
          type: 'mcq',
          level: 'Thông hiểu',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Theo thuyết tiến hóa tổng hợp hiện đại, nhân tố nào sau đây KHÔNG làm thay đổi tần số allele nhưng làm thay đổi thành phần kiểu gene của quần thể theo hướng tăng đồng hợp, giảm dị hợp?',
          options: [
            'Giao phối không ngẫu nhiên',
            'Chọn lọc tự nhiên',
            'Phiêu bạt di truyền (yếu tố ngẫu nhiên)',
            'Dòng gene (di – nhập gene)',
          ],
          correct: 0,
          solution: 'Giao phối không ngẫu nhiên (tự thụ phấn, giao phối gần, giao phối có chọn lọc) giữ nguyên tần số allele nhưng làm giảm dần tỉ lệ dị hợp và tăng tỉ lệ đồng hợp.',
          trapAlert: 'Hay nhầm với phiêu bạt di truyền vì cả hai đều làm giảm đa dạng di truyền.',
          fastTip: '4 nhân tố đổi tần số allele; duy nhất Giao phối không ngẫu nhiên giữ nguyên $p, q$.',
        },
      ],
    },
  ],

  'sinh-c9-sinhthai': [
    {
      id: 'sinh12-quan-xa-dien-the-hieu-suat-sinh-thai',
      title: 'Quần xã sinh vật, Diễn thế sinh thái, Chu trình sinh địa hóa & Hiệu suất sinh thái',
      questionsCount: 50,
      durationMinutes: 35,
      grade: 12,
      subjectKey: 'sinh',
      concepts: [
        {
          title: 'Các mối quan hệ sinh thái trong Quần xã (Hỗ trợ vs Đối kháng)',
          desc: 'Hỗ trợ: Cộng sinh ($+/+$, bắt buộc: vi khuẩn *Rhizobium* – cây họ Đậu, địa y), Hợp tác ($+/+$, không bắt buộc: chim sáo – trâu rừng), Hội sinh ($+/0$: cá ép bám cá lớn, phong lan bám thân cây gỗ). Đối kháng: Cạnh tranh ($-/-$, động lực tiến hóa & phân li ổ sinh thái), Kí sinh ($+/-$, vật chủ thường không chết ngay), Ức chế – cảm nhiễm ($0/-$: tảo nở hoa tiết độc hại cá), Sinh vật ăn sinh vật ($+/-$).',
        },
        {
          title: 'Diễn thế sinh thái (Nguyên sinh vs Thứ sinh)',
          desc: 'Diễn thế nguyên sinh khởi đầu từ môi trường TRỐNG TRƠN (đảo mới, dung nham) → kết quả hình thành quần xã đỉnh cực ổn định. Diễn thế thứ sinh khởi đầu trên môi trường ĐÃ TỪNG CÓ quần xã nhưng bị hủy diệt (rừng bị chặt phá, cháy rừng) → có thể phục hồi thành quần xã tương đối ổn định hoặc bị suy thoái tùy điều kiện.',
        },
        {
          title: 'Dòng năng lượng trong Hệ sinh thái & Hiệu suất sinh thái (~10%)',
          desc: 'Năng lượng đi qua hệ sinh thái theo 1 CHIỀU (Mặt Trời → Sinh vật sản xuất → Sinh vật tiêu thụ bậc 1, 2, 3... → mất dần dưới dạng nhiệt hô hấp, ~90% thất thoát qua mỗi bậc dinh dưỡng), KHÔNG tuần hoàn (khác với vật chất tuần hoàn trong chu trình sinh địa hóa C, N, nước!). Do đó chuỗi thức ăn trên cạn hiếm khi vượt quá 5–6 mắt xích.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Tính nhanh Hiệu suất sinh thái ($H$) giữa hai bậc dinh dưỡng',
          instruction: 'Hiệu suất sinh thái giữa bậc dinh dưỡng $n+1$ so với bậc $n$: $H = \\frac{E_{n+1}}{E_n} \\times 100\\%$. Lưu ý: Sinh vật tiêu thụ bậc 1 thuộc bậc dinh dưỡng cấp 2 (sau Sinh vật sản xuất cấp 1)!',
        },
        {
          step: 2,
          title: 'Phân tích bài toán Lưới thức ăn (Đếm số chuỗi & bậc dinh dưỡng)',
          instruction: 'Mỗi chuỗi thức ăn bắt đầu từ Sinh vật sản xuất (cỏ, tảo, cây xanh) và kết thúc ở động vật ăn thịt đầu bảng. Một loài có thể tham gia nhiều bậc dinh dưỡng khác nhau trong lưới thức ăn.',
        },
      ],
      formulas: [
        {
          label: 'Công thức Hiệu suất sinh thái giữa hai bậc dinh dưỡng',
          formula: 'H = \\frac{E_{\\text{bậc sau}}}{E_{\\text{bậc trước}}} \\times 100\\% \\approx 10\\%',
          displayLatex: 'H = \\frac{E_{n+1}}{E_n} \\times 100\\%',
          notes: 'Phần năng lượng thất thoát (~90%) chủ yếu do hô hấp tỏa nhiệt (~70%), chất thải bài tiết (~10%) và phần rơi rụng/không sử dụng (~10%).',
        },
        {
          label: 'Phân biệt Bậc dinh dưỡng và Sinh vật tiêu thụ',
          formula: '\\text{Bậc 1: SV sản xuất} \\to \\text{Bậc 2: SV tiêu thụ bậc 1} \\to \\text{Bậc 3: SV tiêu thụ bậc 2} \\to \\text{Bậc 4: SV tiêu thụ bậc 3}',
          displayLatex: '\\text{Bậc dinh dưỡng cấp } k = \\text{Sinh vật tiêu thụ bậc } (k - 1)',
          notes: 'Bẫy đọc đề siêu hay gặp: Sinh vật tiêu thụ bậc 2 là Bậc dinh dưỡng cấp 3!',
        },
      ],
      traps: [
        {
          trap: 'Nhầm lẫn giữa "Bậc dinh dưỡng cấp 2" và "Sinh vật tiêu thụ bậc 2"',
          avoid: 'Bậc dinh dưỡng cấp 1 là Sinh vật sản xuất, nên Sinh vật tiêu thụ bậc 1 là Bậc dinh dưỡng cấp 2; Sinh vật tiêu thụ bậc 2 là Bậc dinh dưỡng cấp 3!',
        },
        {
          trap: 'Cho rằng năng lượng cũng tuần hoàn khép kín trong hệ sinh thái giống vật chất',
          avoid: 'Vật chất tuần hoàn qua chu trình sinh địa hóa, còn NĂNG LƯỢNG truyền một chiều và thất thoát dần ra môi trường dưới dạng nhiệt.',
        },
      ],
      flashcards: [
        {
          id: 'fc-sinh12-eco-1',
          front: 'Mối quan hệ giữa cây phong lan sống bám trên thân cây gỗ lớn trong rừng là gì?',
          back: 'Hội sinh ($+/0$): phong lan có chỗ bám cao đón ánh sáng (có lợi), cây gỗ lớn không có lợi cũng không bị hại.',
        },
        {
          id: 'fc-sinh12-eco-2',
          front: 'Trong một hệ sinh thái, nhóm sinh vật nào đóng vai trò khép kín chu trình vật chất?',
          back: 'Sinh vật phân giải (vi khuẩn hoại sinh, nấm) — phân giải xác hữu cơ thành chất vô cơ trả lại cho môi trường.',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-sinh12-eco-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Trong một hệ sinh thái đồng cỏ, năng lượng tích lũy ở sinh vật sản xuất là $2{,}5\\cdot 10^6\\text{ kcal}$, ở sinh vật tiêu thụ bậc 1 là $2{,}0\\cdot 10^5\\text{ kcal}$, ở sinh vật tiêu thụ bậc 2 là $2{,}4\\cdot 10^4\\text{ kcal}$. Hiệu suất sinh thái giữa bậc dinh dưỡng cấp 3 so với bậc dinh dưỡng cấp 2 là:',
          options: ['12%', '8%', '0,96%', '10%'],
          correct: 0,
          solution: 'Bậc dinh dưỡng cấp 2 là SV tiêu thụ bậc 1 ($2{,}0\\cdot 10^5$), bậc dinh dưỡng cấp 3 là SV tiêu thụ bậc 2 ($2{,}4\\cdot 10^4$). Hiệu suất $H = \\frac{2{,}4\\cdot 10^4}{2{,}0\\cdot 10^5} \\times 100\\% = 12\\%$.',
          trapAlert: 'Chia nhầm $2{,}0\\cdot 10^5 / 2{,}5\\cdot 10^6 = 8\\%$ (đó là bậc 2 so với bậc 1).',
          fastTip: 'Đánh số rõ: SV sản xuất = Bậc 1; Tiêu thụ 1 = Bậc 2; Tiêu thụ 2 = Bậc 3.',
        },
      ],
    },
  ],
};

/* Bổ sung công thức, bẫy phòng thi và flashcard cho các bài học gốc còn mỏng (T=1 hoặc FC=1) */
export const THIN_LESSON_PATCHES = {
  'ly10-dong-luong-va-cham': {
    traps: [
      {
        trap: 'Quên xét dấu đại số của vận tốc trước và sau va chạm khi vật bật ngược trở lại',
        avoid: 'Khi bóng đập tường bật ngược lại với tốc độ $v$, độ biến thiên động lượng có độ lớn $\\Delta p = |m(-v) - mv| = 2mv$ (KHÔNG phải 0!).',
      },
    ],
    flashcards: [
      {
        id: 'fc-ly10-mom-extra',
        front: 'Xung lượng của lực liên hệ với động lượng như thế nào?',
        back: '$\\vec{F}\\cdot\\Delta t = \\Delta\\vec{p} = \\vec{p}_2 - \\vec{p}_1$. Tăng thời gian va chạm $\\Delta t$ (như túi khí ô tô, đệm nhảy cao) giúp giảm mạnh lực va chạm $F$.',
      },
    ],
  },
  'ly10-chuyen-dong-tron-deu': {
    traps: [
      {
        trap: 'Nghĩ rằng chuyển động tròn đều có gia tốc bằng 0 vì tốc độ không đổi',
        avoid: 'Vận tốc luôn đổi HƯỚNG nên luôn tồn tại gia tốc hướng tâm $a_{\\text{ht}} = v^2/r = \\omega^2 r \\ne 0$.',
      },
    ],
    flashcards: [
      {
        id: 'fc-ly10-cir-extra',
        front: 'Liên hệ giữa tốc độ dài $v$, tốc độ góc $\\omega$, chu kì $T$ và tần số $f$?',
        back: '$v = \\omega r = \\frac{2\\pi r}{T} = 2\\pi f r$.',
      },
    ],
  },
  'ly10-hooke-ap-suat': {
    traps: [
      {
        trap: 'Thay độ dài toàn phần $l$ của lò xo vào công thức $F_{\\text{đh}} = k|\\Delta l|$ thay vì độ biến dạng $|l - l_0|$',
        avoid: 'Luôn lấy độ biến dạng $\\Delta l = |l - l_0|$ tính bằng mét (m).',
      },
    ],
    flashcards: [
      {
        id: 'fc-ly10-hooke-extra',
        front: 'Khi treo thẳng đứng vật nặng $m$ vào lò xo độ cứng $k$, độ dãn cân bằng $\\Delta l_0$ bằng bao nhiêu?',
        back: '$\\Delta l_0 = \\frac{mg}{k}$ (lực đàn hồi cân bằng với trọng lực $P = mg$).',
      },
    ],
  },
  'ly11-ohm-nguon-dien': {
    traps: [
      {
        trap: 'Bỏ quên điện trở trong $r$ của nguồn khi tính cường độ dòng điện toàn mạch',
        avoid: 'Định luật Ohm toàn mạch: $I = \\frac{\\mathcal{E}}{R_N + r}$ (mẫu số luôn cộng thêm $r$).',
      },
    ],
    flashcards: [
      {
        id: 'fc-ly11-ohm-extra',
        front: 'Suất điện động $\\mathcal{E}$ của nguồn điện đặc trưng cho đại lượng nào?',
        back: 'Đặc trưng cho khả năng thực hiện công của lực lạ dịch chuyển điện tích dương ngược chiều điện trường bên trong nguồn: $\\mathcal{E} = A_{\\text{lạ}} / q$.',
      },
    ],
  },
  'sinh10-nguyen-phan-giam-phan': {
    traps: [
      {
        trap: 'Nhầm nguyên phân chỉ xảy ra ở tế bào sinh dưỡng, không xảy ra ở tế bào sinh dục sơ khai',
        avoid: 'Tế bào sinh dục sơ khai vẫn nguyên phân nhiều lần ở vùng sinh sản trước khi bước vào giảm phân!',
      },
    ],
    flashcards: [
      {
        id: 'fc-sinh10-np-extra',
        front: 'Kết quả từ 1 tế bào $2n$ qua 1 lần nguyên phân vs 1 lần giảm phân?',
        back: 'Nguyên phân tạo 2 tế bào con $2n$ giống hệt mẹ; Giảm phân tạo 4 tế bào con đơn bội $n$ đa dạng về tổ hợp NST.',
      },
    ],
  },
  'sinh10-te-bao-ho-hap-vsv-virus': {
    formulas: [
      {
        label: 'Số lượng tế bào vi sinh vật ở pha lũy thừa',
        formula: 'N_t = N_0 \\cdot 2^{t/g}',
        displayLatex: 'N_t = N_0 \\cdot 2^{t/g}',
        notes: '$g$ là thời gian thế hệ (thời gian cần để số lượng tế bào tăng gấp đôi).',
      },
    ],
    traps: [
      {
        trap: 'Nhầm virus là một nhóm vi khuẩn siêu nhỏ có thể tự sinh sản ngoài tế bào',
        avoid: 'Virus chưa có cấu tạo tế bào, sống kí sinh nội bào bắt buộc và phải mượn bộ máy của tế bào chủ để nhân lên.',
      },
    ],
    flashcards: [
      {
        id: 'fc-sinh10-vsv-extra',
        front: '4 pha sinh trưởng của quần thể vi khuẩn trong nuôi cấy không liên tục theo đúng thứ tự?',
        back: 'Tiềm phát (Lag) → Lũy thừa (Log) → Cân bằng → Suy vong.',
      },
    ],
  },
  'sinh11-quang-hop-tuan-hoan-noi-moi': {
    formulas: [
      {
        label: 'Phương trình tổng quát Quang hợp & Hô hấp thực vật',
        formula: '6\\text{CO}_2 + 12\\text{H}_2\\text{O} \\xleftrightarrow[\\text{Hô hấp}]{\\text{Quang hợp}} \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2 + 6\\text{H}_2\\text{O}',
        displayLatex: '6\\text{CO}_2 + 12\\text{H}_2\\text{O} \\xrightarrow{\\text{Ánh sáng, diệp lục}} \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2 + 6\\text{H}_2\\text{O}',
        notes: 'Quang hợp tích lũy năng lượng ở lục lạp; Hô hấp giải phóng năng lượng ATP ở ti thể.',
      },
    ],
    traps: [
      {
        trap: 'Cho rằng thực vật ban ngày chỉ quang hợp, không hô hấp',
        avoid: 'Thực vật hô hấp LIÊN TỤC cả ngày lẫn đêm; ban ngày cường độ quang hợp lớn hơn hô hấp nên cây thải $O_2$.',
      },
    ],
    flashcards: [
      {
        id: 'fc-sinh11-qh-extra',
        front: 'Khí $O_2$ thải ra trong quang hợp đến từ phân tử nào?',
        back: 'Từ quá trình quang phân li nước ($H_2O$) ở pha sáng tại màng thylakoid.',
      },
    ],
  },
  'sinh11-tuan-hoan-mien-dich': {
    traps: [
      {
        trap: 'Nhầm kháng nguyên (tác nhân lạ) với kháng thể (protein miễn dịch do tế bào B tạo ra)',
        avoid: 'Kháng nguyên là phân tử lạ kích thích miễn dịch; Kháng thể (Ig) do tương bào (biệt hóa từ lympho B) tiết ra để trung hòa kháng nguyên.',
      },
    ],
    flashcards: [
      {
        id: 'fc-sinh11-md-extra',
        front: 'Ba cơ quan chính tham gia điều hòa cân bằng nội môi (áp suất thẩm thấu, đường huyết, pH) ở người?',
        back: 'Thận (điều hòa nước, muối khoáng, pH), Gan (điều hòa glucose máu) và Phổi (điều hòa $CO_2$ / pH máu).',
      },
    ],
  },
  'sinh12-dot-bien-nst': {
    traps: [
      {
        trap: 'Nhầm thể tam bội ($3n$) với thể ba nhiễm ($2n+1$)',
        avoid: 'Thể tam bội ($3n$) tăng ở TẤT CẢ các cặp NST (đa bội); Thể ba ($2n+1$) chỉ thừa 1 chiếc ở MỘT cặp NST (lệch bội).',
      },
    ],
    flashcards: [
      {
        id: 'fc-sinh12-nst-extra',
        front: 'Hội chứng Down, Turner và Klinefelter có bộ NST tương ứng là gì?',
        back: 'Down: $2n+1 = 47$ (3 NST số 21); Turner: $2n-1 = 45$ (XO); Klinefelter: $2n+1 = 47$ (XXY).',
      },
    ],
  },
  'sinh-pha-he-benh-di-truyen': {
    formulas: [
      {
        label: 'Xác suất dị hợp $Aa$ từ cặp bố mẹ $Aa \\times Aa$',
        formula: 'P(Aa \\mid \\text{Bình thường}) = \\frac{2}{3}',
        displayLatex: 'P(Aa \\mid A\\text{-}) = \\frac{2}{3}',
        notes: 'Luôn loại trừ khả năng $aa$ khi biết cá thể đó có kiểu hình bình thường.',
      },
    ],
    traps: [
      {
        trap: 'Thấy chỉ có con trai bị bệnh trong một phả hệ nhỏ liền vội kết luận bệnh trên NST Y',
        avoid: 'Gene lặn trên NST X (mẹ mang gene $X^A X^a$ truyền cho con trai $X^a Y$) cũng rất hay chỉ biểu hiện ở nam trong phả hệ nhỏ!',
      },
    ],
  },
  'sinh12-sinh-thai-he-sinh-thai': {
    flashcards: [
      {
        id: 'fc-sinh12-eco-extra',
        front: 'Ba kiểu phân bố cá thể trong quần thể và ý nghĩa sinh thái của từng kiểu?',
        back: 'Theo nhóm (phổ biến nhất, hỗ trợ nhau), Đồng đều (giảm cạnh tranh gay gắt), Ngẫu nhiên (môi trường đồng nhất, ít cạnh tranh).',
      },
    ],
  },
};
