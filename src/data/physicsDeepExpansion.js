/* ============================================================
   physicsDeepExpansion.js — BỔ SUNG BÀI HỌC CHUYÊN SÂU VẬT LÍ (GDPT 2018)
   ------------------------------------------------------------
   Làm dày toàn bộ các chuyên đề Vật lí Lớp 10–11–12 còn mỏng (1 bài/chương)
   và bổ sung các mảng trọng tâm thi THPT 2025–2026:
     • Lớp 10: Hiệu suất & Định lí động năng · Va chạm đàn hồi/mềm ·
               Ứng dụng Lực hướng tâm · Thủy tĩnh & Pascal
     • Lớp 11: Năng lượng dao động & Cộng hưởng · Sóng dừng & Sóng điện từ ·
               Điện thế & Tụ điện · Mạch điện & Công suất cực đại
     • Lớp 12: Nhiệt dung riêng – Nóng chảy – Hóa hơi · Đẳng quá trình & Đồ thị p-V-T ·
               Dòng điện xoay chiều & Máy biến áp · Phản ứng hạt nhân & Phóng xạ
   ============================================================ */

export const PHYSICS_EXTRA_LESSONS_BY_CHAPTER = {
  'ly-c3-nangluong': [
    {
      id: 'ly10-hieu-suat-dinh-li-dong-nang',
      title: 'Định lí động năng, Công của lực cản & Hiệu suất cơ học',
      questionsCount: 50,
      durationMinutes: 30,
      grade: 10,
      subjectKey: 'ly',
      concepts: [
        {
          title: 'Định lí động năng (Công – Năng lượng)',
          desc: 'Độ biến thiên động năng của vật bằng tổng công của tất cả các lực (kể cả trọng lực và lực ma sát/cản) tác dụng lên vật: $\\Delta W_\\text{đ} = W_{\\text{đ}2} - W_{\\text{đ}1} = \\sum A_{\\text{ngoại lực}}$.',
        },
        {
          title: 'Biến thiên cơ năng khi có lực không thế',
          desc: 'Khi vật chịu thêm lực ma sát hoặc lực cản không khí, cơ năng KHÔNG bảo toàn mà biến thiên đúng bằng công của các lực không thế: $W_2 - W_1 = A_{\\text{ms}} + A_{\\text{cản}} < 0$.',
        },
        {
          title: 'Hiệu suất của động cơ & máy cơ đơn giản',
          desc: 'Hiệu suất $H$ là tỉ số giữa năng lượng có ích và năng lượng toàn phần cung cấp (hoặc công suất có ích trên công suất toàn phần), luôn thỏa mãn $0 < H < 100\\%$.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Kiểm tra sự có mặt của ma sát / lực cản',
          instruction: 'Nếu bỏ qua ma sát → dùng bảo toàn cơ năng $W_1 = W_2$. Nếu có ma sát → dùng $W_2 - W_1 = -F_\\text{ms} \\cdot s$ hoặc định lí động năng.',
        },
        {
          step: 2,
          title: 'Chọn mốc thế năng & xác định công các lực',
          instruction: 'Chọn mốc thế năng tại vị trí thấp nhất để $z \\ge 0$. Tính $F_\\text{ms} = \\mu N = \\mu mg\\cos\\alpha$ trên mặt phẳng nghiêng góc $\\alpha$.',
        },
        {
          step: 3,
          title: 'Tính hiệu suất & năng lượng hao phí',
          instruction: 'Xác định rõ phần có ích (VD: nâng vật lên cao $A_i = mgh$) và phần toàn phần ($A_\\text{tp} = F \\cdot s$ hoặc $P_\\text{tp} \\cdot t$), rồi tính $H = \\frac{A_i}{A_\\text{tp}} \\cdot 100\\%$.',
        },
      ],
      formulas: [
        {
          label: 'Định lí động năng',
          formula: '\\frac{1}{2}mv_2^2 - \\frac{1}{2}mv_1^2 = \\sum A',
          displayLatex: '\\Delta W_{\\text{đ}} = \\frac{1}{2}mv_2^2 - \\frac{1}{2}mv_1^2 = \\sum A_i',
          notes: 'Áp dụng được cho MỌI bài toán chuyển động (cả khi có ma sát, lực kéo, lực cản).',
        },
        {
          label: 'Độ biến thiên cơ năng khi có ma sát',
          formula: 'W_2 - W_1 = A_{\\text{ms}} = -\\mu m g \\cos\\alpha \\cdot s',
          displayLatex: 'W_2 - W_1 = A_{\\text{ms}} = -F_{\\text{ms}} \\cdot s',
          notes: 'Công lực ma sát luôn âm nên cơ năng giảm, chuyển hóa thành nhiệt năng tỏa ra.',
        },
        {
          label: 'Hiệu suất cơ học',
          formula: 'H = \\frac{A_{\\text{ích}}}{A_{\\text{tp}}} \\cdot 100\\% = \\frac{\\mathcal{P}_{\\text{ích}}}{\\mathcal{P}_{\\text{tp}}} \\cdot 100\\%',
          displayLatex: 'H = \\frac{A_{\\text{ích}}}{A_{\\text{tp}}} \\cdot 100\\% = \\frac{\\mathcal{P}_{\\text{ích}}}{\\mathcal{P}_{\\text{tp}}} \\cdot 100\\%',
          notes: 'Phần năng lượng hao phí $Q_{\\text{hp}} = A_{\\text{tp}} - A_{\\text{ích}} = (1 - H) A_{\\text{tp}}$.',
        },
      ],
      traps: [
        {
          trap: 'Áp dụng bảo toàn cơ năng $W_1 = W_2$ cho bài toán có ma sát hoặc có lực kéo ngoài',
          avoid: 'Luôn đọc kỹ đề xem có "bỏ qua ma sát" hay không; nếu có ma sát phải dùng $W_2 - W_1 = A_{\\text{ms}}$.',
        },
        {
          trap: 'Nhầm áp lực $N = mg$ trên mặt phẳng nghiêng khi tính công lực ma sát',
          avoid: 'Trên mặt phẳng nghiêng góc $\\alpha$, áp lực là $N = mg\\cos\\alpha$ nên $F_{\\text{ms}} = \\mu mg\\cos\\alpha$.',
        },
      ],
      flashcards: [
        {
          id: 'fc-ly10-eff-1',
          front: 'Khi có lực ma sát, hiệu cơ năng $W_2 - W_1$ bằng đại lượng nào?',
          back: 'Bằng công của lực ma sát $A_{\\text{ms}} = -F_{\\text{ms}} \\cdot s < 0$ (độ lớn bằng phần nhiệt lượng tỏa ra).',
        },
        {
          id: 'fc-ly10-eff-2',
          front: 'Công thức liên hệ công suất tức thời, lực kéo và vận tốc?',
          back: '$\\mathcal{P} = F \\cdot v \\cdot \\cos\\alpha$ (khi lực cùng chiều chuyển động thì $\\mathcal{P} = F \\cdot v$).',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-ly10-eff-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Một ô tô khối lượng $m = 1000\\text{ kg}$ đang chạy với tốc độ $20\\text{ m/s}$ thì tắt máy, hãm phanh và trượt thêm $40\\text{ m}$ rồi dừng hẳn. Độ lớn lực hãm trung bình tác dụng lên ô tô là:',
          options: ['5000 N', '2500 N', '10000 N', '4000 N'],
          correct: 0,
          solution: 'Áp dụng định lí động năng: $0 - \\frac{1}{2}mv_0^2 = -F_h \\cdot s \\implies F_h = \\frac{1000 \\cdot 20^2}{2 \\cdot 40} = 5000\\text{ N}$.',
          trapAlert: 'Quên bình phương vận tốc $v_0^2$ hoặc quên hệ số $1/2$ của động năng.',
          fastTip: 'Hãm phanh dừng hẳn: $F_h = \\frac{mv_0^2}{2s}$.',
        },
      ],
    },
  ],

  'ly-c4-dongluong': [
    {
      id: 'ly10-va-cham-phan-luc',
      title: 'Va chạm đàn hồi, Va chạm mềm & Chuyển động bằng phản lực',
      questionsCount: 50,
      durationMinutes: 28,
      grade: 10,
      subjectKey: 'ly',
      concepts: [
        {
          title: 'Va chạm mềm (Không đàn hồi hoàn toàn)',
          desc: 'Sau va chạm hai vật dính chặt vào nhau và chuyển động cùng vận tốc $\\vec{v}$. Động lượng hệ bảo toàn ($m_1\\vec{v}_1 + m_2\\vec{v}_2 = (m_1 + m_2)\\vec{v}$), nhưng động năng KHÔNG bảo toàn (một phần biến thành nhiệt năng và biến dạng).',
        },
        {
          title: 'Va chạm đàn hồi trực diện',
          desc: 'Cả tổng động lượng VÀ tổng động năng của hệ hai vật đều được bảo toàn. Đặc biệt nếu hai vật có khối lượng bằng nhau ($m_1 = m_2$), sau va chạm đàn hồi trực diện chúng trao đổi vận tốc cho nhau.',
        },
        {
          title: 'Chuyển động bằng phản lực & Súng giật lùi',
          desc: 'Hệ kín ban đầu đứng yên ($\\vec{p}_\\text{trước} = \\vec{0}$): khi một phần khối lượng $m$ phụt ra với vận tốc $\\vec{v}$, phần còn lại $M$ giật lùi ngược chiều với $\\vec{V} = -\\frac{m}{M}\\vec{v}$.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Chọn chiều dương trục tọa độ Ox',
          instruction: 'Động lượng là đại lượng VECTƠ. Mọi bài toán va chạm thẳng phải chiếu phương trình $m_1\\vec{v}_1 + m_2\\vec{v}_2 = m_1\\vec{v}_1\' + m_2\\vec{v}_2\'$ lên trục Ox để lấy đúng dấu (+ / −).',
        },
        {
          step: 2,
          title: 'Phân loại va chạm để lập hệ phương trình',
          instruction: 'Va chạm mềm: dùng 1 phương trình bảo toàn động lượng tìm $v$, sau đó tính nhiệt lượng tỏa ra $Q = W_\\text{đ,trước} - W_\\text{đ,sau}$. Va chạm đàn hồi: giải đồng thời bảo toàn động lượng và bảo toàn động năng.',
        },
      ],
      formulas: [
        {
          label: 'Vận tốc sau va chạm mềm cùng phương',
          formula: 'v = \\frac{m_1 v_1 + m_2 v_2}{m_1 + m_2}',
          displayLatex: 'v = \\frac{m_1 v_1 + m_2 v_2}{m_1 + m_2} \\quad (v_1, v_2 \\text{ lấy giá trị đại số})',
          notes: 'Nếu hai vật chuyển động ngược chiều nhau thì $v_1$ và $v_2$ trái dấu.',
        },
        {
          label: 'Phần cơ năng chuyển hóa thành nhiệt trong va chạm mềm',
          formula: 'Q = \\frac{1}{2}\\frac{m_1 m_2}{m_1 + m_2}(v_1 - v_2)^2',
          displayLatex: 'Q = W_{\\text{đ,trước}} - W_{\\text{đ,sau}} = \\frac{1}{2}\\frac{m_1 m_2}{m_1 + m_2}(v_1 - v_2)^2',
          notes: 'Công thức tính siêu nhanh phần năng lượng tiêu hao trong va chạm mềm!',
        },
        {
          label: 'Vận tốc giật lùi của súng / tên lửa',
          formula: 'V = -\\frac{m}{M} v',
          displayLatex: 'M\\vec{V} + m\\vec{v} = \\vec{0} \\implies V = -\\frac{m}{M}v',
          notes: 'Dấu trừ chứng tỏ súng/tên lửa chuyển động ngược chiều đạn/khí phụt.',
        },
      ],
      traps: [
        {
          trap: 'Cộng đại số độ lớn động lượng khi hai vật chuyển động vuông góc hoặc ngược chiều',
          avoid: 'Khi $\\vec{p}_1 \\perp \\vec{p}_2$ phải dùng $p = \\sqrt{p_1^2 + p_2^2}$; ngược chiều dùng $p = |p_1 - p_2|$.',
        },
        {
          trap: 'Nhầm lẫn va chạm mềm bảo toàn cơ năng',
          avoid: 'Va chạm mềm CHỈ bảo toàn động lượng, KHÔNG bảo toàn động năng (luôn có nhiệt tỏa ra $Q > 0$).',
        },
      ],
      flashcards: [
        {
          id: 'fc-ly10-col-1',
          front: 'Sự khác nhau cốt lõi giữa va chạm đàn hồi và va chạm mềm?',
          back: 'Cả hai đều bảo toàn động lượng, nhưng chỉ va chạm đàn hồi bảo toàn động năng; va chạm mềm làm giảm động năng (tỏa nhiệt).',
        },
        {
          id: 'fc-ly10-col-2',
          front: 'Hai viên bi cùng khối lượng va chạm đàn hồi trực diện, bi 2 đang đứng yên. Hiện tượng gì xảy ra?',
          back: 'Bi 1 dừng lại hoàn toàn ($v_1\' = 0$), bi 2 chuyển động với đúng vận tốc ban đầu của bi 1 ($v_2\' = v_1$).',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-ly10-col-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Viên đạn khối lượng $m = 20\\text{ g}$ bay ngang với tốc độ $500\\text{ m/s}$ xuyên vào và mắc kẹt trong bao cát khối lượng $M = 1{,}98\\text{ kg}$ đang đứng yên. Tốc độ của hệ ngay sau va chạm là:',
          options: ['5 m/s', '10 m/s', '2,5 m/s', '5,05 m/s'],
          correct: 0,
          solution: 'Đổi $m = 0{,}02\\text{ kg}$. Bảo toàn động lượng: $v = \\frac{m v_0}{m + M} = \\frac{0{,}02 \\cdot 500}{0{,}02 + 1{,}98} = \\frac{10}{2} = 5\\text{ m/s}$.',
          trapAlert: 'Quên đổi $20\\text{ g} = 0{,}02\\text{ kg}$ hoặc chia nhầm cho $M$ thay vì $(m + M)$.',
          fastTip: 'Đạn găm vào bao cát là va chạm mềm: $v = \\frac{mv_0}{m+M}$.',
        },
      ],
    },
  ],

  'ly-c5-chuyendongtron': [
    {
      id: 'ly10-ung-dung-luc-huong-tam',
      title: 'Ứng dụng Lực hướng tâm: Xe qua cầu vồng, Đường vòng nghiêng & Vệ tinh',
      questionsCount: 50,
      durationMinutes: 25,
      grade: 10,
      subjectKey: 'ly',
      concepts: [
        {
          title: 'Bản chất của lực hướng tâm',
          desc: 'Lực hướng tâm KHÔNG phải là một loại lực mới (như trọng lực hay lực ma sát) mà là HỢP LỰC (hoặc thành phần lực) hướng vào tâm quỹ đạo tròn, gây ra gia tốc hướng tâm $a_{\\text{ht}} = \\frac{v^2}{r}$.',
        },
        {
          title: 'Ô tô đi qua cầu vồng lên và cầu võng xuống',
          desc: 'Tại đỉnh cầu vồng lên: $P - N = \\frac{mv^2}{r} \\implies N = mg - \\frac{mv^2}{r} < P$ (áp lực giảm, xe dễ rời cầu nếu $v \\ge \\sqrt{gr}$). Tại đáy cầu võng xuống: $N = mg + \\frac{mv^2}{r} > P$ (áp lực tăng mạnh).',
        },
        {
          title: 'Xe rẽ vào khúc cua ngang & nghiêng',
          desc: 'Trên đường phẳng nằm ngang, lực ma sát nghỉ đóng vai trò lực hướng tâm nên tốc độ an toàn tối đa là $v_{\\max} = \\sqrt{\\mu g r}$. Trên đường nghiêng góc $\\alpha$ không cần ma sát: $v = \\sqrt{gr\\tan\\alpha}$.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Vẽ tất cả các lực thực tác dụng lên vật',
          instruction: 'Xác định đủ trọng lực $\\vec{P}$, phản lực $\\vec{N}$, lực căng dây $\\vec{T}$, lực ma sát $\\vec{F}_{\\text{ms}}$. TUYỆT ĐỐI không vẽ thêm một lực riêng tên là "lực hướng tâm".',
        },
        {
          step: 2,
          title: 'Chiếu phương trình định luật II Newton lên phương hướng tâm',
          instruction: 'Chọn chiều dương hướng vào TÂM quỹ đạo tròn: $\\sum F_{\\text{hướng tâm}} = m\\frac{v^2}{r} = m\\omega^2 r$.',
        },
      ],
      formulas: [
        {
          label: 'Áp lực xe lên đỉnh cầu vồng lên',
          formula: 'N = mg - \\frac{mv^2}{r}, \\quad v_{\\max} = \\sqrt{gr}',
          displayLatex: 'N = m\\left(g - \\frac{v^2}{r}\\right) \\quad (\\text{để không rời cầu: } v < \\sqrt{gr})',
          notes: 'Ở đáy cầu võng xuống thì đổi dấu thành $N = m(g + v^2/r)$.',
        },
        {
          label: 'Tốc độ tối đa khi xe vào cua trên đường ngang',
          formula: 'v_{\\max} = \\sqrt{\\mu g r}',
          displayLatex: 'F_{\\text{msn}} \\le \\mu mg \\implies v_{\\max} = \\sqrt{\\mu g r}',
          notes: 'Đường trơn ($\\mu$ nhỏ) hoặc cua gấp ($r$ nhỏ) bắt buộc phải giảm tốc độ.',
        },
        {
          label: 'Vận tốc vũ trụ cấp I của vệ tinh sát mặt đất',
          formula: 'v_I = \\sqrt{g R_\\text{Đ}} \\approx 7{,}9\\text{ km/s}',
          displayLatex: 'v_I = \\sqrt{g R_\\text{Đ}} \\approx 7{,}9\\text{ km/s}',
          notes: 'Lực hấp dẫn giữa Trái Đất và vệ tinh đóng vai trò lực hướng tâm.',
        },
      ],
      traps: [
        {
          trap: 'Vẽ thêm "lực hướng tâm" thành một lực độc lập bên cạnh trọng lực và phản lực',
          avoid: 'Lực hướng tâm là TỔNG HỢP các lực thực theo phương bán kính hướng vào tâm.',
        },
        {
          trap: 'Nhầm công thức áp lực ở đỉnh cầu vồng ($-$) và đáy cầu võng ($+$)',
          avoid: 'Nhớ trực giác: qua đỉnh cầu vồng cảm giác nhẹ bẫng ($N < P$ → dấu trừ); xuống đáy cầu võng cảm giác bị ép nặng xuống ghế ($N > P$ → dấu cộng).',
        },
      ],
      flashcards: [
        {
          id: 'fc-ly10-circ-1',
          front: 'Tại sao đường đua ô tô tốc độ cao ở khúc cua thường làm nghiêng về phía tâm cua?',
          back: 'Để thành phần nằm ngang của phản lực $N\\sin\\alpha$ hỗ trợ tạo lực hướng tâm, giúp xe cua nhanh mà không bị trượt văng ra ngoài.',
        },
        {
          id: 'fc-ly10-circ-2',
          front: 'Đổi đơn vị giữa rad/s và vòng/phút (rpm) như thế nào?',
          back: '$1\\text{ vòng/phút} = \\frac{2\\pi}{60}\\text{ rad/s} = \\frac{\\pi}{30}\\text{ rad/s}$.',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-ly10-circ-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Một ô tô khối lượng $1{,}2\\text{ tấn}$ qua điểm cao nhất của một chiếc cầu vồng lên có bán kính cong $r = 50\\text{ m}$ với tốc độ $36\\text{ km/h}$. Lấy $g = 10\\text{ m/s}^2$. Áp lực của ô tô nén lên cầu tại đỉnh cầu là:',
          options: ['9600 N', '12000 N', '14400 N', '2400 N'],
          correct: 0,
          solution: 'Đổi $m = 1200\\text{ kg}$, $v = 36\\text{ km/h} = 10\\text{ m/s}$. Tại đỉnh cầu vồng: $N = m(g - v^2/r) = 1200(10 - 10^2/50) = 1200 \\cdot 8 = 9600\\text{ N}$.',
          trapAlert: 'Quên đổi $36\\text{ km/h} = 10\\text{ m/s}$ hoặc nhầm dấu cộng thành 14400 N.',
          fastTip: 'Chia km/h cho 3,6 để ra m/s; đỉnh cầu vồng luôn nhỏ hơn trọng lượng $P = 12000\\text{ N}$.',
        },
      ],
    },
  ],

  'ly-c6-biendang': [
    {
      id: 'ly10-thuy-tinh-pascal-archimedes',
      title: 'Áp suất thủy tĩnh, Nguyên lí Pascal & Máy ép thủy lực',
      questionsCount: 50,
      durationMinutes: 25,
      grade: 10,
      subjectKey: 'ly',
      concepts: [
        {
          title: 'Áp suất tuyệt đối trong chất lỏng đứng yên',
          desc: 'Tại điểm có độ sâu $h$ dưới mặt thoáng chất lỏng khối lượng riêng $\\rho$, áp suất tuyệt đối bằng tổng áp suất khí quyển $p_a$ và áp suất cột chất lỏng: $p = p_a + \\rho g h$.',
        },
        {
          title: 'Nguyên lí bình thông nhau & Nguyên lí Pascal',
          desc: 'Mọi điểm nằm trên cùng một mặt phẳng ngang trong cùng một chất lỏng đứng yên có cùng áp suất. Độ tăng áp suất lên chất lỏng kín được truyền nguyên vẹn theo mọi hướng: $\\frac{F_1}{S_1} = \\frac{F_2}{S_2}$.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Phân biệt áp suất tuyệt đối và độ chênh lệch áp suất',
          instruction: 'Khi đề hỏi "độ chênh lệch áp suất giữa hai độ sâu" dùng $\\Delta p = \\rho g \\Delta h$. Khi đề hỏi "áp suất toàn phần" phải cộng thêm áp suất khí quyển $p_a \\approx 1{,}013 \\cdot 10^5\\text{ Pa}$.',
        },
        {
          step: 2,
          title: 'Giải bài toán máy nén thủy lực',
          instruction: 'Áp dụng $\\frac{F_2}{F_1} = \\frac{S_2}{S_1} = \\left(\\frac{d_2}{d_1}\\right)^2 = \\frac{h_1}{h_2}$ (lợi bao nhiêu lần về lực thì thiệt bấy nhiêu lần về đường đi).',
        },
      ],
      formulas: [
        {
          label: 'Áp suất trong lòng chất lỏng',
          formula: 'p = p_a + \\rho g h',
          displayLatex: 'p = p_a + \\rho g h \\quad (\\text{đơn vị Pa} = \\text{N/m}^2)',
          notes: '$\\rho$ là khối lượng riêng (kg/m³), nước nguyên chất $\\rho = 1000\\text{ kg/m}^3$.',
        },
        {
          label: 'Công thức máy ép thủy lực (Pascal)',
          formula: '\\frac{F_2}{F_1} = \\frac{S_2}{S_1} = \\frac{d_2^2}{d_1^2}',
          displayLatex: '\\frac{F_2}{F_1} = \\frac{S_2}{S_1} = \\left(\\frac{R_2}{R_1}\\right)^2',
          notes: 'Thể tích chất lỏng dịch chuyển hai nhánh bằng nhau: $S_1 h_1 = S_2 h_2$.',
        },
      ],
      traps: [
        {
          trap: 'Dùng tỉ số đường kính $d_2/d_1$ thay vì bình phương $(d_2/d_1)^2$ cho diện tích pít-tông tròn',
          avoid: 'Diện tích hình tròn $S = \\pi R^2 = \\frac{\\pi d^2}{4}$ tỉ lệ với BÌNH PHƯƠNG đường kính.',
        },
        {
          trap: 'Quên đổi đơn vị khối lượng riêng từ $\\text{g/cm}^3$ sang $\\text{kg/m}^3$',
          avoid: '$1\\text{ g/cm}^3 = 1000\\text{ kg/m}^3$.',
        },
      ],
      flashcards: [
        {
          id: 'fc-ly10-hyd-1',
          front: 'Ở độ sâu $10\\text{ m}$ dưới mặt nước ($\\rho = 1000\\text{ kg/m}^3, g = 10\\text{ m/s}^2$), áp suất cột nước tăng thêm bao nhiêu?',
          back: '$\\Delta p = \\rho g h = 1000 \\cdot 10 \\cdot 10 = 10^5\\text{ Pa} \\approx 1\\text{ atm}$ (tổng áp suất tuyệt đối xấp xỉ 2 atm).',
        },
        {
          id: 'fc-ly10-hyd-2',
          front: 'Trong giới hạn đàn hồi, độ cứng $k$ của thanh/lò xo liên hệ với lực đàn hồi như thế nào?',
          back: 'Định luật Hooke: $F_{\\text{đh}} = k|\\Delta l|$, đơn vị của $k$ là $\\text{N/m}$.',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-ly10-hyd-1',
          type: 'mcq',
          level: 'Thông hiểu',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Một máy nâng thủy lực có đường kính pít-tông lớn gấp 5 lần đường kính pít-tông nhỏ. Để nâng một ô tô trọng lượng $15\\,000\\text{ N}$ ở pít-tông lớn, lực tối thiểu cần tác dụng lên pít-tông nhỏ là:',
          options: ['600 N', '3000 N', '750 N', '1500 N'],
          correct: 0,
          solution: 'Vì $\\frac{S_2}{S_1} = \\left(\\frac{d_2}{d_1}\\right)^2 = 5^2 = 25$, suy ra $F_1 = \\frac{F_2}{25} = \\frac{15000}{25} = 600\\text{ N}$.',
          trapAlert: 'Chia nhầm cho 5 thay vì $5^2 = 25$ sẽ ra bẫy 3000 N.',
          fastTip: 'Đường kính gấp $n$ lần → diện tích & lực gấp $n^2$ lần.',
        },
      ],
    },
  ],

  'ly-c1-daodong': [
    {
      id: 'ly11-nang-luong-cong-huong',
      title: 'Năng lượng dao động, Dao động tắt dần, Cưỡng bức & Cộng hưởng cơ',
      questionsCount: 50,
      durationMinutes: 30,
      grade: 11,
      subjectKey: 'ly',
      concepts: [
        {
          title: 'Động năng, Thế năng và Cơ năng dao động điều hòa',
          desc: 'Cơ năng $W = W_\\text{đ} + W_t = \\frac{1}{2}m\\omega^2 A^2$ không đổi theo thời gian, tỉ lệ với bình phương biên độ. Động năng và thế năng biến thiên tuần hoàn với tần số $f\' = 2f$ (chu kì $T\' = T/2$).',
        },
        {
          title: 'Dao động tắt dần & Dao động duy trì',
          desc: 'Do ma sát/lực cản môi trường, biên độ và cơ năng dao động tắt dần giảm dần theo thời gian (lực cản càng lớn tắt càng nhanh). Dao động duy trì cấp bù năng lượng đúng bằng phần hao phí sau mỗi chu kì nên tần số bằng tần số riêng $f_0$.',
        },
        {
          title: 'Dao động cưỡng bức & Hiện tượng cộng hưởng',
          desc: 'Dưới ngoại lực tuần hoàn $F = F_0\\cos(2\\pi f t)$, hệ dao động ổn định với tần số BẰNG tần số ngoại lực $f$. Khi $f = f_0$, biên độ đạt cực đại — gọi là cộng hưởng cơ.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Tính nhanh vị trí theo tỉ số $W_\\text{đ} / W_t$',
          instruction: 'Khi $W_\\text{đ} = n W_t \\implies |x| = \\frac{A}{\\sqrt{n+1}}$ và $|v| = v_{\\max}\\sqrt{\\frac{n}{n+1}}$.',
        },
        {
          step: 2,
          title: 'Xử lí bài toán cộng hưởng (tàu hỏa qua khớp ray, người xách nước)',
          instruction: 'Cộng hưởng xảy ra khi thời gian đi hết 1 nhịp $t = s/v$ bằng chu kì dao động riêng $T_0$ của hệ → $v = s/T_0$.',
        },
      ],
      formulas: [
        {
          label: 'Cơ năng dao động điều hòa',
          formula: 'W = \\frac{1}{2}m\\omega^2 A^2 = \\frac{1}{2}kA^2 = W_{\\text{đ}} + W_t',
          displayLatex: 'W = \\frac{1}{2}m\\omega^2 A^2 = \\frac{1}{2}mv^2 + \\frac{1}{2}m\\omega^2 x^2',
          notes: 'Khi $x = \\pm\\frac{A}{\\sqrt{2}}$ thì $W_\\text{đ} = W_t = \\frac{W}{2}$.',
        },
        {
          label: 'Điều kiện cộng hưởng cơ',
          formula: 'f_{\\text{ngoại lực}} = f_0 \\iff T_{\\text{ngoại lực}} = T_0',
          displayLatex: 'f = f_0 \\implies A_{\\text{cưỡng bức}} \\to A_{\\max}',
          notes: 'Đỉnh cộng hưởng càng nhọn và càng cao khi lực cản môi trường càng nhỏ.',
        },
      ],
      traps: [
        {
          trap: 'Cho rằng động năng và thế năng biến thiên cùng chu kì $T$ với li độ $x$',
          avoid: '$W_\\text{đ}$ và $W_t$ biến thiên với chu kì $T/2$ và tần số $2f$ (gấp đôi tần số dao động).',
        },
        {
          trap: 'Nhầm tần số dao động cưỡng bức bằng tần số riêng $f_0$',
          avoid: 'Ở trạng thái ổn định, tần số dao động cưỡng bức LUÔN bằng tần số ngoại lực $f$.',
        },
      ],
      flashcards: [
        {
          id: 'fc-ly11-res-1',
          front: 'Trong một chu kì dao động điều hòa, động năng bằng thế năng mấy lần?',
          back: '4 lần (tại 4 vị trí pha $\\pm\\pi/4, \\pm 3\\pi/4$, ứng với $x = \\pm A\\sqrt{2}/2$, khoảng thời gian liên tiếp là $T/4$).',
        },
        {
          id: 'fc-ly11-res-2',
          front: 'Tần số dao động cưỡng bức phụ thuộc vào đại lượng nào?',
          back: 'Chỉ phụ thuộc vào tần số $f$ của ngoại lực cưỡng bức tuần hoàn.',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-ly11-res-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Một con lắc lò xo dao động điều hòa với biên độ $A = 8\\text{ cm}$. Khi vật ở li độ nào thì động năng bằng 3 lần thế năng?',
          options: ['x = ±4 cm', 'x = ±4√2 cm', 'x = ±2 cm', 'x = ±4√3 cm'],
          correct: 0,
          solution: 'Ta có $W_\\text{đ} = 3W_t \\implies W = 4W_t \\implies x^2 = A^2/4 \\implies x = \\pm A/2 = \\pm 4\\text{ cm}$.',
          trapAlert: 'Nhầm công thức chia cho $\\sqrt{3}$ thay vì $\\sqrt{3+1} = 2$.',
          fastTip: '$W_\\text{đ} = n W_t \\implies |x| = A / \\sqrt{n+1}$.',
        },
      ],
    },
  ],

  'ly-c2-song': [
    {
      id: 'ly11-song-dung-song-dien-tu',
      title: 'Sóng dừng trên dây & Thang sóng điện từ (Chuẩn GDPT 2018)',
      questionsCount: 50,
      durationMinutes: 28,
      grade: 11,
      subjectKey: 'ly',
      concepts: [
        {
          title: 'Sóng dừng: Bụng sóng & Nút sóng',
          desc: 'Sóng dừng là sự giao thoa giữa sóng tới và sóng phản xạ trên cùng phương truyền. Khoảng cách giữa hai nút (hoặc hai bụng) liên tiếp là $\\lambda/2$; giữa một nút và một bụng kề nhau là $\\lambda/4$.',
        },
        {
          title: 'Điều kiện có sóng dừng trên dây chiều dài $L$',
          desc: 'Hai đầu cố định: $L = k\\frac{\\lambda}{2}$ ($k$ bó sóng, $k$ bụng, $k+1$ nút). Một đầu cố định – một đầu tự do: $L = (2k+1)\\frac{\\lambda}{4}$ ($k+1$ bụng, $k+1$ nút).',
        },
        {
          title: 'Thang sóng điện từ (Trong chân không $c = 3\\cdot 10^8\\text{ m/s}$)',
          desc: 'Theo chiều bước sóng GIẢM DẦN (tần số & năng lượng photon tăng dần): Sóng vô tuyến → Hồng ngoại → Ánh sáng nhìn thấy (Đỏ $0{,}76\\,\\mu\\text{m}$ → Tím $0{,}38\\,\\mu\\text{m}$) → Tử ngoại → Tia X → Tia Gamma ($\\gamma$).',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Xác định điều kiện biên của dây sóng dừng',
          instruction: 'Đếm số bó sóng / nút / bụng. Với hai đầu cố định: số nút $= k + 1$, số bụng $= k$, tần số $f = k\\frac{v}{2L}$.',
        },
        {
          step: 2,
          title: 'Nhận diện tính chất & ứng dụng thang sóng điện từ',
          instruction: 'Dùng $\\lambda = c/f$ trong chân không. Nhớ bản chất chung: tất cả đều là sóng ngang, truyền được trong chân không với tốc độ $c = 3\\cdot 10^8\\text{ m/s}$.',
        },
      ],
      formulas: [
        {
          label: 'Sóng dừng hai đầu cố định',
          formula: 'L = k\\frac{\\lambda}{2} \\implies f_k = k\\frac{v}{2L} \\quad (k = 1, 2, 3, \\dots)',
          displayLatex: 'L = k\\frac{\\lambda}{2} \\implies f_k = k\\frac{v}{2L}',
          notes: 'Hai tần số liên tiếp cho sóng dừng lệch nhau đúng bằng tần số cơ bản $f_1 = \\frac{v}{2L}$.',
        },
        {
          label: 'Sóng dừng một đầu cố định – một đầu tự do',
          formula: 'L = (2k+1)\\frac{\\lambda}{4} \\implies f = (2k+1)\\frac{v}{4L}',
          displayLatex: 'L = (2k+1)\\frac{\\lambda}{4} \\quad (k = 0, 1, 2, \\dots)',
          notes: 'Tỉ số các tần số cho sóng dừng là các số lẻ liên tiếp $1 : 3 : 5 : \\dots$',
        },
        {
          label: 'Bước sóng điện từ trong chân không',
          formula: '\\lambda = \\frac{c}{f} = c \\cdot T \\quad (c = 3\\cdot 10^8\\text{ m/s})',
          displayLatex: '\\lambda = \\frac{c}{f} \\quad (c = 3\\cdot 10^8\\text{ m/s})',
          notes: 'Ánh sáng khả kiến: $380\\text{ nm}$ (tím) đến $760\\text{ nm}$ (đỏ).',
        },
      ],
      traps: [
        {
          trap: 'Nhầm khoảng cách hai nút sóng liên tiếp là $\\lambda$ thay vì $\\lambda/2$',
          avoid: 'Hai nút liên tiếp cách nhau $\\lambda/2$; ba nút liên tiếp mới cách nhau $2(\\lambda/2) = \\lambda$.',
        },
        {
          trap: 'Xếp ngược thứ tự bước sóng của tia hồng ngoại và tia tử ngoại',
          avoid: 'Hồng ngoại có bước sóng LỚN hơn ánh sáng đỏ ($> 760\\text{ nm}$); Tử ngoại có bước sóng NHỎ hơn ánh sáng tím ($< 380\\text{ nm}$).',
        },
      ],
      flashcards: [
        {
          id: 'fc-ly11-sw-1',
          front: 'Trên dây có sóng dừng, hai điểm nằm trong cùng một bó sóng dao động cùng pha hay ngược pha?',
          back: 'Dao động CÙNG PHA; hai điểm thuộc hai bó sóng kề nhau dao động NGƯỢC PHA.',
        },
        {
          id: 'fc-ly11-sw-2',
          front: 'Trong thang sóng điện từ, tia nào có bước sóng ngắn nhất và khả năng đâm xuyên mạnh nhất?',
          back: 'Tia Gamma ($\\gamma$), phát ra từ phản ứng hạt nhân / phóng xạ.',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-ly11-sw-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Một sợi dây đàn hồi dài $1{,}2\\text{ m}$ hai đầu cố định đang có sóng dừng với 4 bụng sóng, tần số rung $f = 50\\text{ Hz}$. Tốc độ truyền sóng trên dây là:',
          options: ['30 m/s', '60 m/s', '15 m/s', '40 m/s'],
          correct: 0,
          solution: 'Hai đầu cố định có 4 bụng sóng $\\implies k = 4$. Ta có $L = 4\\frac{\\lambda}{2} = 2\\lambda \\implies \\lambda = 0{,}6\\text{ m}$. Tốc độ $v = \\lambda f = 0{,}6 \\cdot 50 = 30\\text{ m/s}$.',
          trapAlert: 'Nhầm $L = 4\\lambda$ sẽ ra sai 15 m/s.',
          fastTip: 'Mỗi bụng sóng ứng với 1 bó dài $\\lambda/2$.',
        },
      ],
    },
  ],

  'ly-c3-dientruong': [
    {
      id: 'ly11-dien-the-tu-dien',
      title: 'Công lực điện, Điện thế – Hiệu điện thế & Tụ điện (Năng lượng điện trường)',
      questionsCount: 50,
      durationMinutes: 30,
      grade: 11,
      subjectKey: 'ly',
      concepts: [
        {
          title: 'Công của lực điện trường đều',
          desc: 'Công của lực điện làm dịch chuyển điện tích $q$ từ M đến N trong điện trường đều KHÔNG phụ thuộc hình dạng đường đi mà chỉ phụ thuộc vị trí điểm đầu và cuối: $A_{MN} = q E d = q U_{MN} = q(V_M - V_N)$.',
        },
        {
          title: 'Điện dung tụ điện & Ghép tụ điện',
          desc: 'Điện dung đặc trưng khả năng tích điện: $C = Q/U$ (đơn vị Fara, $1\\,\\mu\\text{F} = 10^{-6}\\text{ F}$). Ghép song song: $C_b = C_1 + C_2$. Ghép nối tiếp: $\\frac{1}{C_b} = \\frac{1}{C_1} + \\frac{1}{C_2}$ (ngược quy tắc điện trở!).',
        },
        {
          title: 'Năng lượng của tụ điện tích điện',
          desc: 'Năng lượng điện trường tích trữ trong tụ là $W = \\frac{1}{2}QU = \\frac{1}{2}CU^2 = \\frac{Q^2}{2C}$.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Xác định đúng dấu của hình chiếu $d$ và điện tích $q$',
          instruction: 'Trong $A_{MN} = qEd$: $d$ dương nếu hướng $\\overrightarrow{MN}$ cùng chiều đường sức $\\vec{E}$, âm nếu ngược chiều; giữ nguyên dấu âm của electron ($q = -1{,}6\\cdot 10^{-19}\\text{ C}$).',
        },
        {
          step: 2,
          title: 'Giải bài toán chuyển động của hạt mang điện trong tụ phẳng',
          instruction: 'Tương tự chuyển động ném ngang: phương vuông góc với $\\vec{E}$ chuyển động thẳng đều, phương song song $\\vec{E}$ chuyển động biến đổi đều với gia tốc $a = \\frac{|q|E}{m} = \\frac{|q|U}{md}$.',
        },
      ],
      formulas: [
        {
          label: 'Công lực điện & Liên hệ E – U',
          formula: 'A_{MN} = qEd = qU_{MN}, \\quad E = \\frac{U}{d}',
          displayLatex: 'A_{MN} = qEd = qU_{MN} = q(V_M - V_N)',
          notes: 'Đơn vị của $E$ là $\\text{V/m}$; dọc theo chiều đường sức điện, điện thế giảm dần.',
        },
        {
          label: 'Điện dung & Năng lượng tụ điện',
          formula: 'Q = C U, \\quad W = \\frac{1}{2}CU^2 = \\frac{1}{2}QU = \\frac{Q^2}{2C}',
          displayLatex: 'C = \\frac{Q}{U}; \\quad W = \\frac{1}{2}CU^2 = \\frac{Q^2}{2C}',
          notes: 'Khi ngắt tụ khỏi nguồn: $Q$ không đổi. Khi giữ tụ nối nguồn: $U$ không đổi.',
        },
        {
          label: 'Ghép tụ điện (Song song & Nối tiếp)',
          formula: 'C_{\\parallel} = C_1 + C_2; \\quad C_{\\text{nt}} = \\frac{C_1 C_2}{C_1 + C_2}',
          displayLatex: 'C_{\\parallel} = C_1 + C_2; \\quad \\frac{1}{C_{\\text{nt}}} = \\frac{1}{C_1} + \\frac{1}{C_2}',
          notes: 'Quy tắc ghép tụ NGƯỢC với quy tắc ghép điện trở!',
        },
      ],
      traps: [
        {
          trap: 'Nhầm công thức ghép tụ nối tiếp giống ghép điện trở nối tiếp ($C_1 + C_2$)',
          avoid: 'Tụ ghép song song mới cộng trực tiếp ($C_1 + C_2$); tụ ghép nối tiếp dùng tổng nghịch đảo.',
        },
        {
          trap: 'Quên đổi đơn vị $1\\,\\mu\\text{F} = 10^{-6}\\text{ F}$, $1\\text{ nF} = 10^{-9}\\text{ F}$, $1\\text{ pF} = 10^{-12}\\text{ F}$',
          avoid: 'Luôn đổi $C$ về Fara (F) trước khi tính năng lượng $W$ ra Jun (J).',
        },
      ],
      flashcards: [
        {
          id: 'fc-ly11-cap-1',
          front: 'Công của lực điện khi điện tích dịch chuyển theo một đường cong kín bằng bao nhiêu?',
          back: 'Bằng 0 (vì trường tĩnh điện là trường thế, điểm đầu trùng điểm cuối nên $d = 0$).',
        },
        {
          id: 'fc-ly11-cap-2',
          front: 'Trên vỏ tụ điện ghi $20\\,\\mu\\text{F} - 250\\text{ V}$, hai thông số đó có ý nghĩa gì?',
          back: 'Điện dung $C = 20\\,\\mu\\text{F}$ và hiệu điện thế tối đa (giới hạn đánh thủng) được phép đặt vào hai bản tụ là $250\\text{ V}$.',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-ly11-cap-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Tụ điện có điện dung $C = 50\\,\\mu\\text{F}$ được tích điện ở hiệu điện thế $U = 200\\text{ V}$. Năng lượng điện trường tích trữ trong tụ là:',
          options: ['1,0 J', '0,5 J', '2,0 J', '10 mJ'],
          correct: 0,
          solution: 'Áp dụng $W = \\frac{1}{2}CU^2 = \\frac{1}{2} \\cdot 50\\cdot 10^{-6} \\cdot 200^2 = 1{,}0\\text{ J}$.',
          trapAlert: 'Quên hệ số $1/2$ sẽ ra 2,0 J.',
          fastTip: '$50\\cdot 10^{-6} \\cdot 4\\cdot 10^4 = 2$, chia 2 được ngay $1{,}0\\text{ J}$.',
        },
      ],
    },
  ],

  'ly-c4-dongdien': [
    {
      id: 'ly11-mach-dien-cong-suat-cuc-dai',
      title: 'Đặc tuyến Vôn–Ampe, Điện trở nhiệt, Công suất mạch ngoài & Hiệu suất nguồn',
      questionsCount: 50,
      durationMinutes: 28,
      grade: 11,
      subjectKey: 'ly',
      concepts: [
        {
          title: 'Điện trở kim loại, Nhiệt điện trở (NTC) & Quang điện trở (LDR)',
          desc: 'Với kim loại, điện trở tăng khi nhiệt độ tăng (đường đặc tuyến I–U của dây tóc bóng đèn cong xuống khi U lớn). Ngược lại, nhiệt điện trở bán dẫn NTC có điện trở GIẢM mạnh khi nhiệt độ tăng; quang điện trở giảm điện trở khi được chiếu sáng.',
        },
        {
          title: 'Công suất mạch ngoài & Cực đại công suất (Bất đẳng thức Cauchy)',
          desc: 'Công suất tỏa nhiệt mạch ngoài $\\mathcal{P}_N = I^2 R = \\frac{\\mathcal{E}^2 R}{(R + r)^2}$. Công suất mạch ngoài đạt cực đại $\\mathcal{P}_{\\max} = \\frac{\\mathcal{E}^2}{4r}$ khi và chỉ khi $R = r$.',
        },
        {
          title: 'Hiệu suất của nguồn điện & Ghép nguồn nối tiếp',
          desc: 'Hiệu suất nguồn $H = \\frac{U_N}{\\mathcal{E}} = \\frac{R}{R + r}$. Khi công suất mạch ngoài đạt cực đại ($R = r$), hiệu suất nguồn đúng bằng $50\\%$.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Đọc đồ thị $U_N$ theo $I$ của nguồn điện',
          instruction: 'Từ phương trình $U_N = \\mathcal{E} - I r$: giao điểm trục tung ($I = 0$) chính là suất điện động $\\mathcal{E}$, độ dốc âm $|\\Delta U / \\Delta I|$ chính là điện trở trong $r$.',
        },
        {
          step: 2,
          title: 'Tính điện năng & tiền điện sinh hoạt',
          instruction: 'Đổi công suất sang kW, thời gian sang giờ để ra số điện: $1\\text{ kWh} = 3{,}6\\cdot 10^6\\text{ J}$.',
        },
      ],
      formulas: [
        {
          label: 'Hiệu điện thế hai cực nguồn điện',
          formula: 'U_N = \\mathcal{E} - I r = I R_N',
          displayLatex: 'U_N = \\mathcal{E} - I r \\quad (I = \\frac{\\mathcal{E}}{R_N + r})',
          notes: 'Khi đoản mạch ($R_N \\to 0$), dòng ngắn mạch $I_{\\text{nm}} = \\mathcal{E}/r$ rất lớn gây cháy nổ.',
        },
        {
          label: 'Công suất mạch ngoài cực đại & Hiệu suất nguồn',
          formula: '\\mathcal{P}_{N\\max} = \\frac{\\mathcal{E}^2}{4r} \\text{ khi } R_N = r; \\quad H = \\frac{R_N}{R_N + r}',
          displayLatex: '\\mathcal{P}_{N\\max} = \\frac{\\mathcal{E}^2}{4r} \\; (R_N = r); \\quad H = \\frac{U_N}{\\mathcal{E}} = \\frac{R_N}{R_N + r}',
          notes: 'Nếu hai giá trị $R_1, R_2$ cho cùng công suất mạch ngoài thì $R_1 R_2 = r^2$.',
        },
        {
          label: 'Tốc độ dịch chuyển có hướng của electron (GDPT 2018)',
          formula: 'I = S \\cdot n \\cdot |e| \\cdot v',
          displayLatex: 'I = S \\cdot n \\cdot |e| \\cdot v',
          notes: '$n$ là mật độ hạt tải điện (hạt/m³), $S$ tiết diện dây (m²), $v$ tốc độ trôi (m/s).',
        },
      ],
      traps: [
        {
          trap: 'Nhầm $U_N = \\mathcal{E}$ ngay cả khi nguồn đang phát dòng ($I > 0$) và có $r > 0$',
          avoid: 'Luôn trừ độ giảm thế bên trong nguồn: $U_N = \\mathcal{E} - Ir < \\mathcal{E}$.',
        },
        {
          trap: 'Nghĩ rằng nhiệt điện trở NTC tăng điện trở khi nóng lên giống dây đồng',
          avoid: 'NTC (Negative Temperature Coefficient) là bán dẫn nên nóng lên điện trở GIẢM mạnh.',
        },
      ],
      flashcards: [
        {
          id: 'fc-ly11-cir-1',
          front: 'Trên đồ thị $U_N(I)$ của nguồn điện, giao điểm với trục tung $U$ và trục hoành $I$ biểu diễn gì?',
          back: 'Giao trục tung là suất điện động $\\mathcal{E}$; giao trục hoành là cường độ dòng đoản mạch $I_{\\text{nm}} = \\mathcal{E}/r$.',
        },
        {
          id: 'fc-ly11-cir-2',
          front: 'Khi công suất tiêu thụ mạch ngoài đạt cực đại, hiệu suất nguồn điện bằng bao nhiêu?',
          back: 'Đúng bằng $50\\%$ (vì $R_N = r \\implies H = \\frac{r}{r+r} = 0{,}5$).',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-ly11-cir-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Một nguồn điện có suất điện động $\\mathcal{E} = 12\\text{ V}$, điện trở trong $r = 2\\,\\Omega$ mắc với biến trở $R$. Điều chỉnh $R$ để công suất tỏa nhiệt trên $R$ đạt cực đại. Giá trị cực đại đó là:',
          options: ['18 W', '36 W', '72 W', '9 W'],
          correct: 0,
          solution: 'Công suất mạch ngoài cực đại khi $R = r = 2\\,\\Omega$: $\\mathcal{P}_{\\max} = \\frac{\\mathcal{E}^2}{4r} = \\frac{12^2}{4 \\cdot 2} = 18\\text{ W}$.',
          trapAlert: 'Quên hệ số 4 ở mẫu số hoặc nhầm công suất toàn phần của nguồn (36 W).',
          fastTip: '$\\mathcal{P}_{N\\max} = \\mathcal{E}^2 / (4r)$.',
        },
      ],
    },
  ],

  'ly-c1-nhiet': [
    {
      id: 'ly12-nhiet-dung-nong-chay-hoa-hoi',
      title: 'Nhiệt dung riêng, Nhiệt nóng chảy riêng, Nhiệt hóa hơi riêng & Thí nghiệm nhiệt lượng kế',
      questionsCount: 50,
      durationMinutes: 35,
      grade: 12,
      subjectKey: 'ly',
      concepts: [
        {
          title: 'Nhiệt dung riêng $c$ và Phương trình cân bằng nhiệt',
          desc: 'Nhiệt lượng cần để tăng nhiệt độ khối chất không chuyển thể: $Q = m c \\Delta T$. Trong hệ cô lập, tổng nhiệt lượng tỏa ra bằng tổng nhiệt lượng thu vào: $\\sum Q_{\\text{tỏa}} = \\sum Q_{\\text{thu}}$.',
        },
        {
          title: 'Nhiệt nóng chảy riêng $\\lambda$ & Nhiệt hóa hơi riêng $L$',
          desc: 'Trong suốt quá trình nóng chảy (ở $T_{\\text{nc}}$) hoặc sôi (ở $T_{\\text{sôi}}$) của chất kết tinh nguyên chất, nhiệt độ KHÔNG ĐỔI dù vẫn nhận nhiệt lượng để phá vỡ liên kết: $Q_{\\text{nc}} = \\lambda m$, $Q_{\\text{hh}} = L m$.',
        },
        {
          title: 'Đọc đồ thị Nhiệt độ – Thời gian $T(t)$ trong thí nghiệm THPT 2025–2026',
          desc: 'Đoạn nằm ngang biểu thị quá trình chuyển thể (nhiệt độ không đổi). Đoạn xiên góc biểu thị quá trình tăng nhiệt độ; với cùng công suất đun $\\mathcal{P}$, độ dốc $\\frac{\\Delta T}{\\Delta t} = \\frac{\\mathcal{P}}{mc}$ càng nhỏ khi nhiệt dung riêng $c$ càng lớn.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Tách từng giai đoạn nhiệt độ & chuyển thể',
          instruction: 'VD đun nước đá từ $-10^\\circ\\text{C}$ thành hơi ở $100^\\circ\\text{C}$ gồm 4 chặng: (1) Đá $-10 \\to 0^\\circ\\text{C}$ ($mc_{\\text{đá}}\\Delta t$), (2) Nóng chảy ở $0^\\circ\\text{C}$ ($\\lambda m$), (3) Nước $0 \\to 100^\\circ\\text{C}$ ($mc_{\\text{nước}}\\Delta t$), (4) Hóa hơi ở $100^\\circ\\text{C}$ ($Lm$).',
        },
        {
          step: 2,
          title: 'Tính các đại lượng từ thí nghiệm đo điện công suất $\\mathcal{P}$',
          instruction: 'Khi dùng dây đun điện công suất $\\mathcal{P}$ có hiệu suất $H$: $H \\cdot \\mathcal{P} \\cdot \\Delta t = m c \\Delta T$ hoặc $= \\lambda m$ hoặc $= L \\Delta m$ (với $\\Delta m$ là khối lượng nước bay hơi đọc từ cân điện tử).',
        },
      ],
      formulas: [
        {
          label: 'Ba công thức tính nhiệt lượng cốt lõi',
          formula: 'Q = mc\\Delta T; \\quad Q_{\\text{nc}} = \\lambda m; \\quad Q_{\\text{hh}} = L m',
          displayLatex: 'Q = mc\\Delta T; \\quad Q_{\\text{nc}} = \\lambda m; \\quad Q_{\\text{hh}} = L m',
          notes: 'Nhớ nhanh: $c_{\\text{nước}} \\approx 4200\\text{ J/(kg·K)}$; $\\lambda_{\\text{nước đá}} \\approx 3{,}34\\cdot 10^5\\text{ J/kg}$; $L_{\\text{nước}} \\approx 2{,}26\\cdot 10^6\\text{ J/kg}$.',
        },
        {
          label: 'Thang nhiệt độ Kelvin & Celsius',
          formula: 'T(\\text{K}) = t(^\\circ\\text{C}) + 273{,}15; \\quad \\Delta T(\\text{K}) = \\Delta t(^\\circ\\text{C})',
          displayLatex: 'T(\\text{K}) = t(^\\circ\\text{C}) + 273{,}15; \\quad \\Delta T = \\Delta t',
          notes: 'Độ biến thiên 1 K đúng bằng độ biến thiên 1 °C (KHÔNG cộng 273 vào $\\Delta t$!).',
        },
        {
          label: 'Đo nhiệt hóa hơi riêng bằng cân điện tử & oát kế',
          formula: 'L = \\frac{H \\cdot \\mathcal{P} \\cdot \\Delta t}{m_1 - m_2}',
          displayLatex: 'L = \\frac{H \\cdot \\mathcal{P} \\cdot (t_2 - t_1)}{m_1 - m_2}',
          notes: 'Dạng bài thí nghiệm cực hay xuất hiện ở Phần II Đúng/Sai & Phần III Điền số đề 2025–2026.',
        },
      ],
      traps: [
        {
          trap: 'Cộng thêm 273 vào ĐỘ CHÊNH LỆCH nhiệt độ $\\Delta t$',
          avoid: '$T_2 - T_1 = (t_2 + 273) - (t_1 + 273) = t_2 - t_1$, không bao giờ cộng 273 vào hiệu nhiệt độ!',
        },
        {
          trap: 'Quên kiểm tra xem đá có tan hết hay không trong bài toán trộn nước đá với nước nóng',
          avoid: 'Luôn so sánh $Q_{\\text{tỏa max}}$ của nước nóng về $0^\\circ\\text{C}$ với $Q_{\\text{tan hết}} = \\lambda m_{\\text{đá}}$ trước khi giải nhiệt độ cân bằng $t$.',
        },
      ],
      flashcards: [
        {
          id: 'fc-ly12-th-1',
          front: 'Trong quá trình nước đang sôi ở $100^\\circ\\text{C}$, nội năng của nước tăng hay không đổi?',
          back: 'Nội năng TĂNG (vì thế năng tương tác phân tử tăng khi chuyển sang hơi), còn động năng trung bình (nhiệt độ) không đổi.',
        },
        {
          id: 'fc-ly12-th-2',
          front: 'Tại sao bỏng hơi nước ở $100^\\circ\\text{C}$ nguy hiểm hơn bỏng nước sôi ở $100^\\circ\\text{C}$?',
          back: 'Vì khi ngưng tụ thành nước ở $100^\\circ\\text{C}$, hơi nước tỏa thêm một lượng nhiệt hóa hơi khổng lồ ($L \\approx 2{,}26\\cdot 10^6\\text{ J/kg}$).',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-ly12-th-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Dùng ấm điện công suất $1000\\text{ W}$ hiệu suất $90\\%$ để đun sôi nước ở $100^\\circ\\text{C}$. Sau $5\\text{ phút}$ kể từ lúc sôi, khối lượng nước trong ấm giảm đi $120\\text{ g}$. Nhiệt hóa hơi riêng của nước đo được trong thí nghiệm là:',
          options: ['2,25·10⁶ J/kg', '2,50·10⁶ J/kg', '2,25·10³ J/kg', '1,80·10⁶ J/kg'],
          correct: 0,
          solution: 'Nhiệt lượng có ích: $Q = H \\cdot \\mathcal{P} \\cdot t = 0{,}9 \\cdot 1000 \\cdot (5 \\cdot 60) = 270\\,000\\text{ J}$. Đổi $\\Delta m = 0{,}12\\text{ kg}$. Vậy $L = Q/\\Delta m = 270\\,000 / 0{,}12 = 2{,}25\\cdot 10^6\\text{ J/kg}$.',
          trapAlert: 'Quên nhân hiệu suất $90\\%$ sẽ ra bẫy $2{,}50\\cdot 10^6\\text{ J/kg}$.',
          fastTip: 'Đổi phút → giây, gam → kg; luôn kiểm tra xem đề có cho hiệu suất $H$ không.',
        },
      ],
    },
  ],

  'ly-c2-khi': [
    {
      id: 'ly12-dang-qua-trinh-do-thi-dong-nang',
      title: 'Các đẳng quá trình (Boyle · Charles), Đồ thị p–V–T & Động năng phân tử khí',
      questionsCount: 50,
      durationMinutes: 35,
      grade: 12,
      subjectKey: 'ly',
      concepts: [
        {
          title: 'Định luật Boyle (Đẳng nhiệt) & Định luật Charles (Đẳng áp)',
          desc: 'Với một lượng khí lí tưởng xác định: Đẳng nhiệt ($T = \\text{const}$): $p_1 V_1 = p_2 V_2$ (đồ thị $p-V$ là nhánh hyperbol, đường ở trên có $T$ cao hơn). Đẳng áp ($p = \\text{const}$): $\\frac{V_1}{T_1} = \\frac{V_2}{T_2}$ (đồ thị $V-T$ là đường thẳng đi qua gốc tọa độ $T = 0\\text{ K}$).',
        },
        {
          title: 'Áp suất khí theo mô hình động học phân tử & Động năng tịnh tiến trung bình',
          desc: 'Áp suất khí tỉ lệ thuận với mật độ phân tử $\\mu = N/V$ và động năng tịnh tiến trung bình $\\bar{E}_\\text{đ}$: $p = \\frac{1}{3}\\mu m \\overline{v^2} = \\frac{2}{3}\\mu \\bar{E}_\\text{đ}$. Động năng trung bình CHỈ phụ thuộc nhiệt độ tuyệt đối $T$: $\\bar{E}_\\text{đ} = \\frac{3}{2} k_B T$.',
        },
        {
          title: 'Tốc độ căn quân phương (RMS) & Công chất khí',
          desc: 'Tốc độ căn quân phương $v_{\\text{rms}} = \\sqrt{\\overline{v^2}} = \\sqrt{\\frac{3RT}{M}}$ (với $M$ tính bằng $\\text{kg/mol}$!). Trong quá trình đẳng áp, công chất khí thực hiện (hoặc nhận) có độ lớn $|A| = p |\\Delta V|$.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Bắt buộc đổi nhiệt độ về Kelvin ($T = t + 273$)',
          instruction: 'MỌI công thức chất khí đều dùng nhiệt độ tuyệt đối Kelvin ($K$). Kiểm tra đơn vị hằng số khí $R = 8{,}31\\text{ J/(mol·K)}$ đi với $p\\,(\\text{Pa})$, $V\\,(\\text{m}^3)$, hay $R = 0{,}082\\text{ atm·L/(mol·K)}$.',
        },
        {
          step: 2,
          title: 'Đọc & chuyển đổi hệ trục đồ thị $(p, V) \\leftrightarrow (V, T) \\leftrightarrow (p, T)$',
          instruction: 'Trong hệ $(p, T)$: đường đẳng tích đi qua gốc O, đường nào DỐC hơn thì $V$ NHỎ hơn ($p = \\frac{nR}{V}T$). Trong hệ $(V, T)$: đường đẳng áp đi qua gốc O, đường nào DỐC hơn thì $p$ NHỎ hơn.',
        },
      ],
      formulas: [
        {
          label: 'Phương trình trạng thái & Phương trình Clapeyron',
          formula: '\\frac{p_1 V_1}{T_1} = \\frac{p_2 V_2}{T_2}; \\quad pV = nRT = \\frac{m}{M}RT',
          displayLatex: '\\frac{p_1 V_1}{T_1} = \\frac{p_2 V_2}{T_2}; \\quad pV = nRT',
          notes: '$R = 8{,}31\\text{ J/(mol·K)}$; $1\\text{ atm} = 1{,}013\\cdot 10^5\\text{ Pa}$; $1\\text{ L} = 10^{-3}\\text{ m}^3$.',
        },
        {
          label: 'Động năng tịnh tiến trung bình & Hằng số Boltzmann',
          formula: '\\bar{E}_{\\text{đ}} = \\frac{3}{2} k_B T \\quad (k_B = 1{,}38\\cdot 10^{-23}\\text{ J/K})',
          displayLatex: '\\bar{E}_{\\text{đ}} = \\frac{3}{2} k_B T; \\quad p = \\frac{2}{3} \\mu \\bar{E}_{\\text{đ}} = \\mu k_B T',
          notes: 'Ở cùng nhiệt độ $T$, mọi phân tử khí lí tưởng (H₂, O₂, N₂...) đều có CÙNG động năng trung bình $\\bar{E}_\\text{đ}$.',
        },
        {
          label: 'Tốc độ căn quân phương phân tử khí',
          formula: 'v_{\\text{rms}} = \\sqrt{\\overline{v^2}} = \\sqrt{\\frac{3RT}{M}}',
          displayLatex: 'v_{\\text{rms}} = \\sqrt{\\frac{3RT}{M}} \\quad (M \\text{ đơn vị kg/mol})',
          notes: 'VD với $O_2$: $M = 32\\text{ g/mol} = 0{,}032\\text{ kg/mol}$.',
        },
      ],
      traps: [
        {
          trap: 'Thay trực tiếp nhiệt độ $^\\circ\\text{C}$ vào phương trình trạng thái hoặc công thức $\\bar{E}_\\text{đ} = \\frac{3}{2}k_B T$',
          avoid: 'Luôn cộng 273 để đổi sang Kelvin ($K$). Tăng từ $27^\\circ\\text{C}$ lên $54^\\circ\\text{C}$ KHÔNG phải tăng gấp đôi nhiệt độ tuyệt đối!',
        },
        {
          trap: 'Thay $M = 32\\text{ g/mol}$ thay vì $0{,}032\\text{ kg/mol}$ vào công thức $v_{\\text{rms}} = \\sqrt{3RT/M}$',
          avoid: 'Trong hệ SI ($R = 8{,}31$), khối lượng mol $M$ bắt buộc đổi sang $\\text{kg/mol}$ (nhân $10^{-3}$).',
        },
      ],
      flashcards: [
        {
          id: 'fc-ly12-gas-1',
          front: 'Ở cùng nhiệt độ, phân tử $H_2$ và $O_2$ có động năng trung bình và tốc độ căn quân phương khác nhau thế nào?',
          back: 'Động năng trung bình BẰNG NHAU ($\\frac{3}{2}k_B T$), nhưng tốc độ $v_{\\text{rms}}$ của $H_2$ lớn gấp $\\sqrt{32/2} = 4$ lần $O_2$.',
        },
        {
          id: 'fc-ly12-gas-2',
          front: 'Nội năng của $n$ mol khí lí tưởng đơn nguyên tử phụ thuộc vào đại lượng nào?',
          back: 'Chỉ phụ thuộc vào nhiệt độ tuyệt đối $T$: $U = \\frac{3}{2}nRT$ (nên trong quá trình đẳng nhiệt, $\\Delta U = 0$).',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-ly12-gas-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Động năng tịnh tiến trung bình của một phân tử khí lí tưởng ở nhiệt độ $27^\\circ\\text{C}$ xấp xỉ bằng bao nhiêu? (Biết $k_B = 1{,}38\\cdot 10^{-23}\\text{ J/K}$)',
          options: ['6,21·10⁻²¹ J', '5,59·10⁻²² J', '4,14·10⁻²¹ J', '2,07·10⁻²¹ J'],
          correct: 0,
          solution: 'Đổi $T = 27 + 273 = 300\\text{ K}$. Động năng trung bình: $\\bar{E}_\\text{đ} = \\frac{3}{2}k_B T = 1{,}5 \\cdot 1{,}38\\cdot 10^{-23} \\cdot 300 = 6{,}21\\cdot 10^{-21}\\text{ J}$.',
          trapAlert: 'Quên đổi $27^\\circ\\text{C} \\to 300\\text{ K}$ sẽ ra bẫy $5{,}59\\cdot 10^{-22}\\text{ J}$.',
          fastTip: 'Nhớ mốc quen thuộc: ở $300\\text{ K}$ ($27^\\circ\\text{C}$), $\\bar{E}_\\text{đ} \\approx 6{,}21\\cdot 10^{-21}\\text{ J}$.',
        },
      ],
    },
  ],

  'ly-c4-tutruong': [
    {
      id: 'ly12-dong-dien-xoay-chieu-may-bien-ap',
      title: 'Đại cương Dòng điện xoay chiều, Máy phát điện XC, Máy biến áp & Điện từ trường (GDPT 2018)',
      questionsCount: 50,
      durationMinutes: 35,
      grade: 12,
      subjectKey: 'ly',
      concepts: [
        {
          title: 'Suất điện động & Giá trị hiệu dụng của dòng điện xoay chiều',
          desc: 'Khung dây $N$ vòng diện tích $S$ quay đều tốc độ góc $\\omega$ trong từ trường đều $B$: từ thông $\\Phi = NBS\\cos(\\omega t + \\varphi_0)$ tạo ra suất điện động xoay chiều $e = \\omega NBS \\sin(\\omega t + \\varphi_0)$ trễ pha $\\pi/2$ so với từ thông. Giá trị hiệu dụng: $I = I_0/\\sqrt{2}$, $U = U_0/\\sqrt{2}$, $E = E_0/\\sqrt{2}$.',
        },
        {
          title: 'Máy biến áp lí tưởng & Truyền tải điện năng đi xa',
          desc: 'Máy biến áp hoạt động dựa trên hiện tượng cảm ứng điện từ (CHỈ dùng cho dòng xoay chiều): $\\frac{U_1}{U_2} = \\frac{N_1}{N_2} = \\frac{I_2}{I_1}$. Công suất hao phí trên đường dây: $\\Delta\\mathcal{P} = \\frac{\\mathcal{P}^2 R}{U^2}$ — tăng điện áp truyền tải $k$ lần giúp giảm hao phí $k^2$ lần.',
        },
        {
          title: 'Mô hình sóng điện từ (Maxwell)',
          desc: 'Tại mọi điểm trên phương truyền sóng điện từ, ba vectơ $(\\vec{E}, \\vec{B}, \\vec{v})$ đôi một vuông góc tạo thành tam diện thuận, trong đó $\\vec{E}$ và $\\vec{B}$ luôn dao động CÙNG PHA với nhau.',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Đọc nhanh thông số từ biểu thức tức thời $u, i, e$',
          instruction: 'Từ $i = I_0\\cos(\\omega t + \\varphi_i)$ suy ra tần số $f = \\omega/(2\\pi)$, giá trị hiệu dụng $I = I_0/\\sqrt{2}$, số lần đổi chiều trong 1 giây $= 2f$ (trừ trường hợp pha ban đầu đặc biệt).',
        },
        {
          step: 2,
          title: 'Giải bài toán máy phát điện & máy biến áp',
          instruction: 'Tần số dòng do máy phát $p$ cặp cực quay $n$ vòng/giây: $f = n \\cdot p$ (nếu vòng/phút thì $f = np/60$). Với máy biến áp: $N_2 > N_1$ là máy tăng áp, $N_2 < N_1$ là máy hạ áp.',
        },
      ],
      formulas: [
        {
          label: 'Suất điện động cực đại & hiệu dụng khung dây quay',
          formula: 'E_0 = N B S \\omega = \\omega \\Phi_0; \\quad E = \\frac{E_0}{\\sqrt{2}}',
          displayLatex: 'E_0 = N B S \\omega; \\quad E = \\frac{E_0}{\\sqrt{2}}; \\quad I = \\frac{I_0}{\\sqrt{2}}',
          notes: 'Tại thời điểm từ thông $\\Phi = 0$ thì suất điện động $|e| = E_0$ đạt cực đại (vuông pha!).',
        },
        {
          label: 'Công thức máy biến áp lí tưởng',
          formula: '\\frac{U_1}{U_2} = \\frac{N_1}{N_2} = \\frac{I_2}{I_1}',
          displayLatex: '\\frac{U_1}{U_2} = \\frac{N_1}{N_2} = \\frac{I_2}{I_1}',
          notes: 'Máy biến áp KHÔNG làm thay đổi tần số $f$ của dòng điện xoay chiều.',
        },
        {
          label: 'Công suất hao phí truyền tải điện',
          formula: '\\Delta\\mathcal{P} = I^2 R = \\frac{\\mathcal{P}^2 R}{U^2 \\cos^2\\varphi}',
          displayLatex: '\\Delta\\mathcal{P} = \\frac{\\mathcal{P}^2 R}{U^2 \\cos^2\\varphi}',
          notes: 'Ở lưới điện Việt Nam, tần số chuẩn là $f = 50\\text{ Hz}$, điện áp hiệu dụng dân dụng $220\\text{ V}$ ($U_0 \\approx 311\\text{ V}$).',
        },
      ],
      traps: [
        {
          trap: 'Cho rằng $\\vec{E}$ và $\\vec{B}$ trong sóng điện từ vuông pha với nhau',
          avoid: '$\\vec{E}$ và $\\vec{B}$ VUÔNG PHƯƠNG trong không gian nhưng luôn CÙNG PHA theo thời gian!',
        },
        {
          trap: 'Dùng giá trị cực đại $I_0$ thay vì hiệu dụng $I$ khi tính công suất tỏa nhiệt $\\mathcal{P} = I^2 R$',
          avoid: 'Công suất tỏa nhiệt trên điện trở thuần là $\\mathcal{P} = I^2 R = \\frac{I_0^2 R}{2}$.',
        },
      ],
      flashcards: [
        {
          id: 'fc-ly12-ac-1',
          front: 'Mạng điện xoay chiều dân dụng Việt Nam $220\\text{ V} - 50\\text{ Hz}$ có điện áp cực đại bằng bao nhiêu?',
          back: '$U_0 = 220\\sqrt{2} \\approx 311\\text{ V}$, tần số góc $\\omega = 100\\pi\\text{ rad/s}$, đổi chiều 100 lần/giây.',
        },
        {
          id: 'fc-ly12-ac-2',
          front: 'Đưa dòng điện một chiều không đổi vào cuộn sơ cấp máy biến áp thì điện áp thứ cấp bằng bao nhiêu?',
          back: 'Bằng 0 (vì từ thông không biến thiên nên không xuất hiện suất điện động cảm ứng).',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-ly12-ac-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Một máy biến áp lí tưởng có cuộn sơ cấp 1000 vòng, cuộn thứ cấp 200 vòng. Đặt vào cuộn sơ cấp điện áp xoay chiều $u_1 = 220\\sqrt{2}\\cos(100\\pi t)\\text{ (V)}$. Điện áp hiệu dụng hai đầu cuộn thứ cấp để hở là:',
          options: ['44 V', '44√2 V', '1100 V', '22 V'],
          correct: 0,
          solution: 'Điện áp hiệu dụng sơ cấp $U_1 = 220\\text{ V}$. Suy ra $U_2 = U_1 \\cdot \\frac{N_2}{N_1} = 220 \\cdot \\frac{200}{1000} = 44\\text{ V}$.',
          trapAlert: 'Nhầm giá trị cực đại $220\\sqrt{2}$ thành giá trị hiệu dụng sẽ ra bẫy $44\\sqrt{2}\\text{ V}$.',
          fastTip: 'Đề hỏi hiệu dụng thì bỏ $\\sqrt{2}$ ngay từ đầu biểu thức $U_0$.',
        },
      ],
    },
  ],

  'ly-c5-hatnhan': [
    {
      id: 'ly12-phan-ung-hat-nhan-phong-xa',
      title: 'Phản ứng hạt nhân (Phân hạch · Nhiệt hạch), Tia phóng xạ & Định luật phóng xạ',
      questionsCount: 50,
      durationMinutes: 35,
      grade: 12,
      subjectKey: 'ly',
      concepts: [
        {
          title: '4 Định luật bảo toàn trong phản ứng hạt nhân',
          desc: 'Mọi phản ứng hạt nhân đều bảo toàn: (1) Số nucleon (số khối $A$), (2) Điện tích ($Z$), (3) Năng lượng toàn phần, (4) Động lượng. Lưu ý: KHÔNG bảo toàn khối lượng nghỉ, KHÔNG bảo toàn số proton/neutron riêng lẻ!',
        },
        {
          title: 'Phản ứng phân hạch, Phản ứng nhiệt hạch & Bản chất tia phóng xạ',
          desc: 'Phân hạch là hạt nhân nặng ($^{235}\\text{U}, ^{239}\\text{Pu}$) hấp thụ neutron chậm tách thành hai hạt nhân trung bình. Nhiệt hạch là tổng hợp hai hạt nhân nhẹ ($^2\\text{H}, ^3\\text{H}$) ở nhiệt độ cực cao. Tia $\\alpha$ là hạt nhân $^4_2\\text{He}$, $\\beta^-$ là electron $^0_{-1}e$, $\\beta^+$ là positron $^0_{+1}e$, $\\gamma$ là sóng điện từ không lệch trong điện/từ trường.',
        },
        {
          title: 'Định luật phóng xạ & Độ phóng xạ $H$',
          desc: 'Số hạt nhân còn lại giảm theo hàm mũ: $N(t) = N_0 2^{-t/T} = N_0 e^{-\\lambda t}$ với hằng số phóng xạ $\\lambda = \\frac{\\ln 2}{T}$. Độ phóng xạ $H(t) = \\lambda N(t) = H_0 2^{-t/T}$ (đơn vị Becquerel: $1\\text{ Bq} = 1\\text{ phân rã/s}$, $1\\text{ Ci} = 3{,}7\\cdot 10^{10}\\text{ Bq}$).',
        },
      ],
      algorithms: [
        {
          step: 1,
          title: 'Cân bằng phương trình hạt nhân & tính năng lượng tỏa/thu',
          instruction: 'Cân bằng tổng chỉ số trên ($A$) và chỉ số dưới ($Z$). Tính $\\Delta E = (m_{\\text{trước}} - m_{\\text{sau}})c^2 = \\sum W_{\\text{lk sau}} - \\sum W_{\\text{lk trước}}$ (lưu ý ngược thứ tự giữa khối lượng và năng lượng liên kết!).',
        },
        {
          step: 2,
          title: 'Giải bài toán tỉ số hạt nhân con / hạt nhân mẹ ($N_{\\text{con}} / N_{\\text{mẹ}}$)',
          instruction: 'Mỗi hạt mẹ phân rã tạo 1 hạt con nên $N_{\\text{con}} = \\Delta N = N_0(1 - 2^{-t/T})$. Tỉ số hạt: $\\frac{N_{\\text{con}}}{N_{\\text{mẹ}}} = 2^{t/T} - 1$. Tỉ số khối lượng: $\\frac{m_{\\text{con}}}{m_{\\text{mẹ}}} = \\frac{A_{\\text{con}}}{A_{\\text{mẹ}}}(2^{t/T} - 1)$.',
        },
      ],
      formulas: [
        {
          label: 'Năng lượng phản ứng hạt nhân',
          formula: '\\Delta E = (m_{\\text{trước}} - m_{\\text{sau}})c^2 = W_{\\text{lk sau}} - W_{\\text{lk trước}}',
          displayLatex: '\\Delta E = (m_{\\text{trước}} - m_{\\text{sau}})c^2 = \\Delta W_{\\text{lk}}',
          notes: '$1\\text{ amu}\\cdot c^2 = 931{,}5\\text{ MeV}$; $\\Delta E > 0$ là phản ứng tỏa năng lượng.',
        },
        {
          label: 'Định luật phóng xạ & Độ phóng xạ',
          formula: 'N(t) = N_0 2^{-t/T} = N_0 e^{-\\lambda t}; \\quad H = \\lambda N = \\frac{\\ln 2}{T} N',
          displayLatex: 'N = N_0 2^{-t/T}; \\quad \\Delta N = N_0(1 - 2^{-t/T}); \\quad H = \\frac{\\ln 2}{T}N',
          notes: 'Khi tính độ phóng xạ $H$ theo Bq, chu kì bán rã $T$ BẮT BUỘC đổi ra GIÂY (s)!',
        },
        {
          label: 'Tỉ số hạt nhân con và hạt nhân mẹ (Định tuổi cổ vật / đá)',
          formula: '\\frac{N_{\\text{con}}}{N_{\\text{mẹ}}} = 2^{t/T} - 1; \\quad \\frac{m_{\\text{con}}}{m_{\\text{mẹ}}} = \\frac{A_{\\text{con}}}{A_{\\text{mẹ}}}(2^{t/T} - 1)',
          displayLatex: '\\frac{N_{\\text{con}}}{N_{\\text{mẹ}}} = 2^{t/T} - 1',
          notes: 'Cực hay gặp ở Phần III điền số về đồng vị $^{14}\\text{C}$, $^{238}\\text{U} \\to ^{206}\\text{Pb}$, $^{210}\\text{Po} \\to ^{206}\\text{Pb}$.',
        },
      ],
      traps: [
        {
          trap: 'Lấy $m_{\\text{sau}} - m_{\\text{trước}}$ khi tính năng lượng tỏa ra, hoặc lấy $W_{\\text{lk trước}} - W_{\\text{lk sau}}$',
          avoid: 'Nhớ mẹo: Khối lượng "Trước trừ Sau"; Năng lượng liên kết & Động năng "Sau trừ Trước"!',
        },
        {
          trap: 'Quên đổi chu kì bán rã $T$ sang giây khi tính độ phóng xạ $H = \\frac{\\ln 2}{T} N$ (Bq)',
          avoid: '1 Bq = 1 phân rã/giây, nên $T$ luôn phải đổi về giây ($1\\text{ ngày} = 86400\\text{ s}$).',
        },
      ],
      flashcards: [
        {
          id: 'fc-ly12-nuc-1',
          front: 'Trong điện trường và từ trường, các tia phóng xạ $\\alpha, \\beta^-, \\beta^+, \\gamma$ bị lệch như thế nào?',
          back: 'Tia $\\alpha$ ($+$) và $\\beta^+$ ($+$) lệch về bản âm; tia $\\beta^-$ ($-$) lệch mạnh hơn về bản dương; tia $\\gamma$ KHÔNG bị lệch.',
        },
        {
          id: 'fc-ly12-nuc-2',
          front: 'Chu kì bán rã $T$ của một chất phóng xạ có thay đổi khi tăng nhiệt độ hay áp suất không?',
          back: 'KHÔNG! Quá trình phóng xạ hoàn toàn tự phát, không phụ thuộc nhiệt độ, áp suất hay tác động hóa học bên ngoài.',
        },
      ],
      sampleQuestions: [
        {
          id: 'q-ly12-nuc-1',
          type: 'mcq',
          level: 'Vận dụng',
          targetExam: 'Chuẩn GDPT 2026',
          prompt: 'Chất phóng xạ $^{210}\\text{Po}$ có chu kì bán rã $T = 138\\text{ ngày}$ phân rã $\\alpha$ thành hạt nhân bền $^{206}\\text{Pb}$. Ban đầu mẫu Po nguyên chất. Sau bao lâu tỉ số số hạt nhân $^{206}\\text{Pb}$ tạo thành và số hạt nhân $^{210}\\text{Po}$ còn lại bằng 7?',
          options: ['414 ngày', '276 ngày', '552 ngày', '138 ngày'],
          correct: 0,
          solution: 'Ta có $\\frac{N_{\\text{Pb}}}{N_{\\text{Po}}} = 2^{t/T} - 1 = 7 \\implies 2^{t/T} = 8 = 2^3 \\implies t = 3T = 3 \\cdot 138 = 414\\text{ ngày}$.',
          trapAlert: 'Nhầm $2^{t/T} = 7$ thay vì $2^{t/T} - 1 = 7$.',
          fastTip: 'Tỉ số con/mẹ $= 2^{t/T} - 1$. Các mốc đẹp: $1 \\to 1T$, $3 \\to 2T$, $7 \\to 3T$, $15 \\to 4T$.',
        },
      ],
    },
  ],
};
