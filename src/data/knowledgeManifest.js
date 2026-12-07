/* ============================================================
   knowledgeManifest.js — CƠ SỞ TRI THỨC HỌC LIỆU SỐ HÓA ELEC AI
   ------------------------------------------------------------
   Quản lý danh mục các tài nguyên Infographic, Sơ đồ tư duy,
   Cheatsheet và tài liệu chuyên sâu chuẩn CT GDPT 2018 (Lý, Hóa).
   Tất cả tài nguyên nằm trong thư mục: public/img/knowledge/
   ============================================================ */

export const KNOWLEDGE_INFOGRAPHICS = {
  /* ============================================================
     1. HÓA HỌC LỚP 10 (7 CHƯƠNG TOÀN DIỆN - 19 TỆP GIF SƠ ĐỒ)
     ============================================================ */
  'c10-atom': [
    {
      id: 'hoa10-c1-1',
      title: 'Thành phần cấu tạo nguyên tử & Các loại hạt p, n, e',
      url: '/img/knowledge/hoa/10/hoa10-ch1-1.gif',
      desc: 'Bản chất hạt proton, electron, neutron; khối lượng, điện tích và bán kính nguyên tử.',
      grade: 10,
      subject: 'hoa',
      tags: ['Nguyên tử', 'Hạt cơ bản', 'Điện tích hạt nhân'],
    },
    {
      id: 'hoa10-c1-2',
      title: 'Hạt nhân nguyên tử, Điện tích hạt nhân & Số khối',
      url: '/img/knowledge/hoa/10/hoa10-ch1-2.gif',
      desc: 'Công thức tính số khối A = Z + N, mối quan hệ giữa Z và số đơn vị điện tích hạt nhân.',
      grade: 10,
      subject: 'hoa',
      tags: ['Số khối', 'Đồng vị', 'Nguyên tử khối'],
    },
    {
      id: 'hoa10-c1-3',
      title: 'Orbital nguyên tử (AO) & Cấu hình electron nguyên tử',
      url: '/img/knowledge/hoa/10/hoa10-ch1-3.gif',
      desc: 'Nguyên lí Pauli, quy tắc Hund, trật tự mức năng lượng Klechkowski và phân bố e theo lớp/phân lớp.',
      grade: 10,
      subject: 'hoa',
      tags: ['Cấu hình e', 'Orbital', 'Lớp ngoài cùng'],
    },
  ],

  'c10-periodic': [
    {
      id: 'hoa10-c2-1',
      title: 'Cấu trúc Bảng tuần hoàn các nguyên tố hóa học',
      url: '/img/knowledge/hoa/10/hoa10-ch2-1.gif',
      desc: 'Nguyên tắc sắp xếp, cấu tạo ô nguyên tố, 7 chu kì và 8 nhóm A, 8 nhóm B.',
      grade: 10,
      subject: 'hoa',
      tags: ['Bảng tuần hoàn', 'Chu kì', 'Nhóm A - B'],
    },
    {
      id: 'hoa10-c2-2',
      title: 'Quy luật biến đổi tuần hoàn tính chất các nguyên tố',
      url: '/img/knowledge/hoa/10/hoa10-ch2-2.gif',
      desc: 'Sự biến đổi bán kính nguyên tử, độ âm điện, năng lượng ion hóa thứ nhất trong chu kì và phân nhóm.',
      grade: 10,
      subject: 'hoa',
      tags: ['Bán kính', 'Độ âm điện', 'Năng lượng ion hóa'],
    },
    {
      id: 'hoa10-c2-3',
      title: 'Quy luật biến đổi tính kim loại - phi kim, acid - base',
      url: '/img/knowledge/hoa/10/hoa10-ch2-3.gif',
      desc: 'Biến đổi tính acid - base của oxide và hydroxide cao nhất; quy luật đường chéo trong bảng tuần hoàn.',
      grade: 10,
      subject: 'hoa',
      tags: ['Kim loại - Phi kim', 'Oxide', 'Hydroxide'],
    },
  ],

  'c10-bonding': [
    {
      id: 'hoa10-c3-1',
      title: 'Quy tắc Octet & Bản chất Liên kết Ion',
      url: '/img/knowledge/hoa/10/hoa10-ch3-1.gif',
      desc: 'Sự hình thành ion dương (cation), ion âm (anion), tương tác tĩnh điện và tinh thể ion.',
      grade: 10,
      subject: 'hoa',
      tags: ['Octet', 'Liên kết ion', 'Tinh thể'],
    },
    {
      id: 'hoa10-c3-2',
      title: 'Liên kết cộng hóa trị, Liên kết Hydrogen & Van der Waals',
      url: '/img/knowledge/hoa/10/hoa10-ch3-2.gif',
      desc: 'Cặp electron dùng chung, độ âm điện chênh lệch, liên kết liên phân tử hydrogen và ảnh hưởng nhiệt độ sôi.',
      grade: 10,
      subject: 'hoa',
      tags: ['Cộng hóa trị', 'Liên kết hydrogen', 'Nhiệt độ sôi'],
    },
  ],

  'c10-redox': [
    {
      id: 'hoa10-c4-1',
      title: 'Phản ứng Oxi hóa - Khử & Phương pháp Thăng bằng Electron',
      url: '/img/knowledge/hoa/10/hoa10-ch4-1.gif',
      desc: 'Quy tắc gán số oxi hóa, chất khử (cho e), chất oxi hóa (nhận e), 4 bước cân bằng thăng bằng electron.',
      grade: 10,
      subject: 'hoa',
      tags: ['Oxi hóa khử', 'Số oxi hóa', 'Thăng bằng e'],
    },
  ],

  'c10-energy': [
    {
      id: 'hoa10-c5-1',
      title: 'Khái niệm Enthalpy & Phản ứng Tỏa nhiệt - Thu nhiệt',
      url: '/img/knowledge/hoa/10/hoa10-ch5-1.gif',
      desc: 'Biến thiên enthalpy chuẩn ΔrHo298, dấu âm (tỏa nhiệt) và dấu dương (thu nhiệt), sơ đồ năng lượng.',
      grade: 10,
      subject: 'hoa',
      tags: ['Enthalpy', 'Tỏa nhiệt', 'Thu nhiệt'],
    },
    {
      id: 'hoa10-c5-2',
      title: 'Tính biến thiên Enthalpy từ Nhiệt tạo thành chuẩn',
      url: '/img/knowledge/hoa/10/hoa10-ch5-2.gif',
      desc: 'Công thức: ΔrHo298 = Σ ΔfHo298 (sản phẩm) - Σ ΔfHo298 (chất đầu).',
      grade: 10,
      subject: 'hoa',
      tags: ['Nhiệt tạo thành', 'Công thức tính', 'ΔfH'],
    },
    {
      id: 'hoa10-c5-3',
      title: 'Tính biến thiên Enthalpy từ Năng lượng liên kết (Eb)',
      url: '/img/knowledge/hoa/10/hoa10-ch5-3.gif',
      desc: 'Công thức: ΔrHo298 = Σ Eb (chất đầu) - Σ Eb (sản phẩm) cho các chất ở trạng thái khí.',
      grade: 10,
      subject: 'hoa',
      tags: ['Năng lượng liên kết', 'Phản ứng khí', 'Eb'],
    },
  ],

  'c10-rate': [
    {
      id: 'hoa10-c6-1',
      title: 'Khái niệm Tốc độ phản ứng hóa học & Tốc độ trung bình',
      url: '/img/knowledge/hoa/10/hoa10-ch6-1.gif',
      desc: 'Định nghĩa biến thiên nồng độ theo thời gian, định luật tác dụng khối lượng cho phản ứng đơn giản.',
      grade: 10,
      subject: 'hoa',
      tags: ['Tốc độ phản ứng', 'Nồng độ', 'Thời gian'],
    },
    {
      id: 'hoa10-c6-2',
      title: 'Ảnh hưởng của Nồng độ, Áp suất và Diện tích tiếp xúc',
      url: '/img/knowledge/hoa/10/hoa10-ch6-2.gif',
      desc: 'Mô hình va chạm hiệu quả; tăng nồng độ/áp suất làm tăng tần số va chạm giữa các hạt phản ứng.',
      grade: 10,
      subject: 'hoa',
      tags: ['Va chạm hiệu quả', 'Nồng độ', 'Áp suất'],
    },
    {
      id: 'hoa10-c6-3',
      title: 'Ảnh hưởng của Nhiệt độ (Hệ số nhiệt độ Van’t Hoff γ)',
      url: '/img/knowledge/hoa/10/hoa10-ch6-3.gif',
      desc: 'Quy tắc Van’t Hoff: Khi nhiệt độ tăng 10 độ C, tốc độ phản ứng tăng từ 2 đến 4 lần (v2 = v1 * γ^((T2-T1)/10)).',
      grade: 10,
      subject: 'hoa',
      tags: ['Van’t Hoff', 'Nhiệt độ', 'Hệ số γ'],
    },
    {
      id: 'hoa10-c6-4',
      title: 'Vai trò của Chất xúc tác trong Phản ứng hóa học',
      url: '/img/knowledge/hoa/10/hoa10-ch6-4.gif',
      desc: 'Chất xúc tác làm giảm năng lượng hoạt hóa (Ea) của phản ứng, không bị tiêu hao sau phản ứng.',
      grade: 10,
      subject: 'hoa',
      tags: ['Chất xúc tác', 'Năng lượng hoạt hóa', 'Enzyme'],
    },
  ],

  'c10-halogen': [
    {
      id: 'hoa10-c7-1',
      title: 'Đặc điểm chung & Tính chất vật lí nhóm Halogen (Nhóm VIIA)',
      url: '/img/knowledge/hoa/10/hoa10-ch7-1.gif',
      desc: 'Cấu hình ns2 np5, bán kính, trạng thái tập hợp (khí F2, Cl2; lỏng Br2; rắn I2) và màu sắc.',
      grade: 10,
      subject: 'hoa',
      tags: ['Halogen', 'VIIA', 'Tính chất vật lí'],
    },
    {
      id: 'hoa10-c7-2',
      title: 'Tính chất hóa học đặc trưng: Tính Oxi hóa mạnh',
      url: '/img/knowledge/hoa/10/hoa10-ch7-2.gif',
      desc: 'Quy luật tính oxi hóa giảm dần F2 > Cl2 > Br2 > I2; phản ứng với kim loại, H2, nước và muối halogenua.',
      grade: 10,
      subject: 'hoa',
      tags: ['Tính oxi hóa', 'Halogen đẩy nhau', 'Phản ứng'],
    },
    {
      id: 'hoa10-c7-3',
      title: 'Hydrogen Halide & Hydrohalic Acid (Tính acid và tính khử)',
      url: '/img/knowledge/hoa/10/hoa10-ch7-3.gif',
      desc: 'Quy luật độ mạnh acid: HF < HCl < HBr < HI. Tính khử tăng dần: HF < HCl < HBr < HI; nhận biết ion halide bằng AgNO3.',
      grade: 10,
      subject: 'hoa',
      tags: ['Hydrohalic acid', 'AgNO3', 'Kết tủa'],
    },
  ],

  /* ============================================================
     2. HÓA HỌC LỚP 12 (TRỌN BỘ 22 INFOGRAPHIC MAPSTUDY GDPT 2018)
     ============================================================ */
  'c12-ester': [
    {
      id: 'hoa12-b01',
      title: 'Bài 01: Khái niệm, Danh pháp & Tính chất vật lí của Ester',
      url: '/img/knowledge/hoa/12/hoa12-bai01-ester.jpg',
      desc: 'Công thức RCOOR\', danh pháp IUPAC (Tên R\' + tên gốc acid), nhiệt độ sôi, mùi hương đặc trưng.',
      grade: 12,
      subject: 'hoa',
      tags: ['Ester', 'Danh pháp', 'Mùi thơm'],
    },
    {
      id: 'hoa12-b02',
      title: 'Bài 02: Lipid, Chất béo & Acid béo (Fatty Acid) no / không no',
      url: '/img/knowledge/hoa/12/hoa12-bai02-lipid.jpg',
      desc: 'Cấu trúc triglyceride, acid béo (palmitic, stearic, oleic, linoleic), phản ứng xà phòng hóa, chỉ số xà phòng.',
      grade: 12,
      subject: 'hoa',
      tags: ['Lipid', 'Chất béo', 'Triglyceride', 'Xà phòng hóa'],
    },
  ],

  'c12-carbohydrate': [
    {
      id: 'hoa12-b03',
      title: 'Bài 03: Khái quát & Phân loại Carbohydrate',
      url: '/img/knowledge/hoa/12/hoa12-bai03-carbohydrate.jpg',
      desc: 'Phân loại Monosaccharide, Disaccharide, Polysaccharide; công thức chung Cn(H2O)m.',
      grade: 12,
      subject: 'hoa',
      tags: ['Carbohydrate', 'Đường', 'Phân loại'],
    },
    {
      id: 'hoa12-b04',
      title: 'Bài 04: Glucose & Fructose (Cấu tạo & Tính chất)',
      url: '/img/knowledge/hoa/12/hoa12-bai04-glucose-fructose.jpg',
      desc: 'Dạng mạch hở, mạch vòng alpha/beta, phản ứng tráng bạc với thuốc thử Tollens, phản ứng với Cu(OH)2.',
      grade: 12,
      subject: 'hoa',
      tags: ['Glucose', 'Fructose', 'Tráng bạc', 'Cu(OH)2'],
    },
    {
      id: 'hoa12-b05',
      title: 'Bài 05: Saccharose & Maltose (Cấu tạo & Thủy phân)',
      url: '/img/knowledge/hoa/12/hoa12-bai05-saccharose-maltose.jpg',
      desc: 'Liên kết glycoside, phản ứng thủy phân tạo glucose + fructose, vai trò trong công nghiệp mía đường.',
      grade: 12,
      subject: 'hoa',
      tags: ['Saccharose', 'Maltose', 'Glycoside'],
    },
    {
      id: 'hoa12-b06',
      title: 'Bài 06: Tinh bột & Cellulose (Polysaccharide)',
      url: '/img/knowledge/hoa/12/hoa12-bai06-tinhbot-cellulose.jpg',
      desc: 'Amylose, amylopectin, phản ứng màu với I2; cấu trúc sợi cellulose, phản ứng điều chế thuốc súng không khói.',
      grade: 12,
      subject: 'hoa',
      tags: ['Tinh bột', 'Cellulose', 'Iodine'],
    },
  ],

  'c12-amine': [
    {
      id: 'hoa12-b07',
      title: 'Bài 07: Amine (Đồng phân, Danh pháp & Tính base)',
      url: '/img/knowledge/hoa/12/hoa12-bai07-amine.jpg',
      desc: 'Bậc của amine (bậc I, II, III), so sánh tính base với NH3, aniline tác dụng với nước bromine.',
      grade: 12,
      subject: 'hoa',
      tags: ['Amine', 'Bậc amine', 'Aniline'],
    },
    {
      id: 'hoa12-b08',
      title: 'Bài 08: Amino Acid (Cấu tạo ion lưỡng cực & Tính chất)',
      url: '/img/knowledge/hoa/12/hoa12-bai08-amino-acid.jpg',
      desc: 'Hợp chất hữu cơ tạp chức, tính lưỡng tính, điểm đẳng điện, các amino acid thiết yếu (Gly, Ala, Val, Glu, Lys).',
      grade: 12,
      subject: 'hoa',
      tags: ['Amino acid', 'Lưỡng tính', 'Ion lưỡng cực'],
    },
    {
      id: 'hoa12-b09',
      title: 'Bài 09: Peptide & Liên kết Peptide',
      url: '/img/knowledge/hoa/12/hoa12-bai09-peptide.jpg',
      desc: 'Định nghĩa liên kết -CO-NH-, đầu N, đầu C, phản ứng màu biuret nhận biết từ tripeptide trở lên.',
      grade: 12,
      subject: 'hoa',
      tags: ['Peptide', 'Liên kết peptide', 'Biuret'],
    },
    {
      id: 'hoa12-b10',
      title: 'Bài 10 & 11: Protein & Cấu trúc không gian của Protein',
      url: '/img/knowledge/hoa/12/hoa12-bai10-protein.jpg',
      desc: 'Protein hình sợi, hình cầu, 4 bậc cấu trúc không gian, hiện tượng đông tụ bởi nhiệt và acid/kiềm.',
      grade: 12,
      subject: 'hoa',
      tags: ['Protein', 'Đông tụ', 'Cấu trúc 4 bậc'],
    },
  ],

  'c12-polymer': [
    {
      id: 'hoa12-b13',
      title: 'Bài 13: Đại cương về Polymer (Trùng hợp & Trùng ngưng)',
      url: '/img/knowledge/hoa/12/hoa12-bai13-dai-cuong-polymer.jpg',
      desc: 'Khái niệm monomer, mắt xích, độ polymer hóa n, phân biệt phản ứng trùng hợp và trùng ngưng.',
      grade: 12,
      subject: 'hoa',
      tags: ['Polymer', 'Trùng hợp', 'Trùng ngưng'],
    },
    {
      id: 'hoa12-b14',
      title: 'Bài 14, 15, 16: Vật liệu Polymer, Tơ tổng hợp & Cao su',
      url: '/img/knowledge/hoa/12/hoa12-bai14-vat-lieu-polymer.jpg',
      desc: 'Chất dẻo (PE, PP, PVC, PS), Tơ (nilon-6,6, tơ olon, tơ visco), Cao su buna, buna-S, buna-N và keo dán.',
      grade: 12,
      subject: 'hoa',
      tags: ['Chất dẻo', 'Tơ nilon', 'Cao su'],
    },
  ],

  'c12-metal': [
    {
      id: 'hoa12-b17',
      title: 'Bài 17: Tính chất chung của Kim loại & Liên kết kim loại',
      url: '/img/knowledge/hoa/12/hoa12-bai17-kim-loai.jpg',
      desc: 'Tính dẻo, dẫn điện, dẫn nhiệt, ánh kim giải thích bằng electron tự do; tính khử của nguyên tử kim loại.',
      grade: 12,
      subject: 'hoa',
      tags: ['Kim loại', 'Tính dẻo', 'Dẫn điện'],
    },
    {
      id: 'hoa12-b18',
      title: 'Bài 18: Dãy điện hóa kim loại & Quy tắc Alpha',
      url: '/img/knowledge/hoa/12/hoa12-bai18-day-dien-hoa.jpg',
      desc: 'So sánh tính khử của kim loại và tính oxi hóa của cation kim loại; quy tắc alpha dự đoán chiều phản ứng.',
      grade: 12,
      subject: 'hoa',
      tags: ['Dãy điện hóa', 'Quy tắc alpha', 'Thế điện cực'],
    },
    {
      id: 'hoa12-b20',
      title: 'Bài 20 & 20.2: Ăn mòn kim loại & Phương pháp điều chế',
      url: '/img/knowledge/hoa/12/hoa12-bai20-an-mon-kim-loai.jpg',
      desc: 'Ăn mòn hóa học và ăn mòn điện hóa; các phương pháp nhiệt luyện, thủy luyện, điện phân.',
      grade: 12,
      subject: 'hoa',
      tags: ['Ăn mòn điện hóa', 'Nhiệt luyện', 'Thủy luyện'],
    },
  ],

  'c12-electro': [
    {
      id: 'hoa12-b21',
      title: 'Bài 21: Pin điện hóa & Thế điện cực chuẩn',
      url: '/img/knowledge/hoa/12/hoa12-bai21-pin-dien-hoa.jpg',
      desc: 'Cực âm (Anode - oxi hóa), cực dương (Cathode - khử), cầu muối; sức điện động chuẩn E°pin = E°(+) - E°(-).',
      grade: 12,
      subject: 'hoa',
      tags: ['Pin điện hóa', 'Sức điện động', 'Anode', 'Cathode'],
    },
    {
      id: 'hoa12-b22',
      title: 'Bài 22: Điện phân nóng chảy & Điện phân dung dịch',
      url: '/img/knowledge/hoa/12/hoa12-bai22-dien-phan.jpg',
      desc: 'Thứ tự khử tại Cathode và thứ tự oxi hóa tại Anode; công thức Faraday: m = AIt / nF.',
      grade: 12,
      subject: 'hoa',
      tags: ['Điện phân', 'Định luật Faraday', 'Cathode', 'Anode'],
    },
  ],

  'c12-transition': [
    {
      id: 'hoa12-b23',
      title: 'Bài 23: Một số tính chất và ứng dụng của Phức chất (Mới GDPT 2018)',
      url: '/img/knowledge/hoa/12/hoa12-bai23-phuc-chat.jpg',
      desc: 'Nguyên tử trung tâm, ligand, số phối trí, dấu hiệu tạo phức (kết tủa tan, đổi màu), phản ứng của Cu2+, Al3+, Ag+.',
      grade: 12,
      subject: 'hoa',
      tags: ['Phức chất', 'Ligand', 'Số phối trí', 'GDPT 2018'],
    },
  ],

  /* ============================================================
     3. VẬT LÍ LỚP 10 (8 TRANG A4 TỔNG HỢP TOÀN BỘ CÔNG THỨC LÝ THUYẾT)
     ============================================================ */
  'ly-c1-donghoc': [
    {
      id: 'ly10-hk1-1',
      title: 'Sai số phép đo, Tốc độ, Vận tốc & Chuyển động biến đổi đều',
      url: '/img/knowledge/ly/10/ly10-hk1-1.jpg',
      desc: 'Sai số tuyệt đối/tỉ đối; công thức cộng vận tốc v13 = v12 + v23; hệ thức độc lập thời gian v^2 - v0^2 = 2as.',
      grade: 10,
      subject: 'ly',
      tags: ['Sai số', 'Vận tốc', 'Biến đổi đều', 'Gia tốc'],
    },
    {
      id: 'ly10-hk1-2',
      title: 'Rơi tự do, Chuyển động ném ngang & Ném xiên',
      url: '/img/knowledge/ly/10/ly10-hk1-2.jpg',
      desc: 'Phương trình quỹ đạo ném ngang y = (g/(2v0^2)) * x^2; tầm xa L = v0 * sqrt(2H/g); tầm cao ném xiên Hmax.',
      grade: 10,
      subject: 'ly',
      tags: ['Rơi tự do', 'Ném ngang', 'Ném xiên', 'Tầm xa'],
    },
  ],

  'ly-c2-dongluchoc': [
    {
      id: 'ly10-hk1-3',
      title: 'Ba định luật Newton & Các lực cơ học trong tự nhiên',
      url: '/img/knowledge/ly/10/ly10-hk1-3.jpg',
      desc: 'Định luật I (quán tính), Định luật II (F = ma), Định luật III (tương hỗ); trọng lực P = mg, lực ma sát Fms = μN.',
      grade: 10,
      subject: 'ly',
      tags: ['Định luật Newton', 'Lực ma sát', 'Quán tính'],
    },
    {
      id: 'ly10-hk2-1',
      title: 'Cân bằng vật rắn, Moment ngẫu lực, Công cơ học & Công suất',
      url: '/img/knowledge/ly/10/ly10-hk2-1.jpg',
      desc: 'Quy tắc moment M = F * d; công cơ học A = F * s * cos(α); công suất P = A / t = F * v.',
      grade: 10,
      subject: 'ly',
      tags: ['Moment ngẫu lực', 'Công cơ học', 'Công suất'],
    },
    {
      id: 'ly10-hk2-2',
      title: 'Động năng, Thế năng & Định luật bảo toàn cơ năng',
      url: '/img/knowledge/ly/10/ly10-hk2-2.jpg',
      desc: 'Động năng Wd = 1/2 mv^2; thế năng trọng trường Wt = mgz; bảo toàn cơ năng W = Wd + Wt = const trong trọng trường.',
      grade: 10,
      subject: 'ly',
      tags: ['Động năng', 'Thế năng', 'Bảo toàn cơ năng'],
    },
    {
      id: 'ly10-hk2-3',
      title: 'Động lượng & Định luật bảo toàn động lượng, Va chạm',
      url: '/img/knowledge/ly/10/ly10-hk2-3.jpg',
      desc: 'Vector động lượng p = mv; định luật bảo toàn động lượng cho hệ kín; va chạm đàn hồi và va chạm mềm.',
      grade: 10,
      subject: 'ly',
      tags: ['Động lượng', 'Hệ kín', 'Va chạm'],
    },
    {
      id: 'ly10-hk2-4',
      title: 'Chuyển động tròn đều, Gia tốc & Lực hướng tâm',
      url: '/img/knowledge/ly/10/ly10-hk2-4.jpg',
      desc: 'Tốc độ góc ω = 2π / T; gia tốc hướng tâm aht = v^2 / r = ω^2 * r; lực hướng tâm Fht = m * aht.',
      grade: 10,
      subject: 'ly',
      tags: ['Chuyển động tròn', 'Lực hướng tâm', 'Tốc độ góc'],
    },
  ],

  /* ============================================================
     4. VẬT LÍ LỚP 11 (11 TRANG CHUYÊN SÂU MAPSTUDY - DAO ĐỘNG, SÓNG, ĐIỆN)
     ============================================================ */
  'ly-c1-daodong': [
    {
      id: 'ly11-p01',
      title: 'Chuyên đề 1: Mô tả Dao động điều hòa & Phương trình li độ - vận tốc - gia tốc',
      url: '/img/knowledge/ly/11/ly11-chuyensau-trang-01.jpg',
      desc: 'Phương trình x = A cos(ωt + φ), chu kì T, tần số f, vận tốc cực đại vmax = ωA, gia tốc cực đại amax = ω^2 * A.',
      grade: 11,
      subject: 'ly',
      tags: ['Dao động điều hòa', 'Li độ', 'Vận tốc', 'Gia tốc'],
    },
    {
      id: 'ly11-p02',
      title: 'Chuyên đề 1 (tiếp): Mối quan hệ vuông pha & Đồ thị dao động điều hòa',
      url: '/img/knowledge/ly/11/ly11-chuyensau-trang-02.jpg',
      desc: 'v sớm pha π/2 so với x; a ngược pha với x; hệ thức độc lập A^2 = x^2 + (v/ω)^2; đọc đồ thị x(t), v(t).',
      grade: 11,
      subject: 'ly',
      tags: ['Vuông pha', 'Hệ thức độc lập', 'Đồ thị dao động'],
    },
    {
      id: 'ly11-p03',
      title: 'Chuyên đề 1 (tiếp): Con lắc lò xo, Con lắc đơn & Năng lượng dao động',
      url: '/img/knowledge/ly/11/ly11-chuyensau-trang-03.jpg',
      desc: 'Tần số góc con lắc lò xo ω = sqrt(k/m); con lắc đơn ω = sqrt(g/l); cơ năng W = 1/2 kA^2 bảo toàn.',
      grade: 11,
      subject: 'ly',
      tags: ['Con lắc lò xo', 'Con lắc đơn', 'Cơ năng dao động'],
    },
  ],

  'ly-c2-song': [
    {
      id: 'ly11-p04',
      title: 'Chuyên đề 2: Tổng quan về Sóng cơ, Bước sóng & Phương trình sóng',
      url: '/img/knowledge/ly/11/ly11-chuyensau-trang-04.jpg',
      desc: 'Sóng ngang, sóng dọc; bước sóng λ = v * T = v / f; phương trình truyền sóng u(x,t) = A cos(ωt - 2πx/λ).',
      grade: 11,
      subject: 'ly',
      tags: ['Sóng cơ', 'Bước sóng', 'Phương trình sóng'],
    },
    {
      id: 'ly11-p05',
      title: 'Chuyên đề 2 (tiếp): Sóng âm, Cường độ âm & Mức cường độ âm (dB)',
      url: '/img/knowledge/ly/11/ly11-chuyensau-trang-05.jpg',
      desc: 'Sóng âm trong các môi trường; mức cường độ âm L(dB) = 10 * log(I / I0); đặc trưng sinh lí của âm (độ cao, độ to, âm sắc).',
      grade: 11,
      subject: 'ly',
      tags: ['Sóng âm', 'Mức cường độ âm', 'Decibel'],
    },
    {
      id: 'ly11-p06',
      title: 'Chuyên đề 2 (tiếp): Giao thoa sóng cơ & Sóng dừng trên dây',
      url: '/img/knowledge/ly/11/ly11-chuyensau-trang-06.jpg',
      desc: 'Hai nguồn kết hợp; điều kiện cực đại d2 - d1 = kλ; sóng dừng hai đầu cố định l = k * λ/2, một cố định một tự do.',
      grade: 11,
      subject: 'ly',
      tags: ['Giao thoa', 'Cực đại - Cực tiểu', 'Sóng dừng'],
    },
  ],

  'ly-c3-dientruong': [
    {
      id: 'ly11-p07',
      title: 'Chuyên đề 3: Điện tích, Định luật Coulomb & Điện trường đều',
      url: '/img/knowledge/ly/11/ly11-chuyensau-trang-07.jpg',
      desc: 'Lực tương tác F = k |q1 q2| / (ε r^2); cường độ điện trường E = F / q = k |Q| / (ε r^2); đường sức điện.',
      grade: 11,
      subject: 'ly',
      tags: ['Coulomb', 'Điện trường', 'Đường sức điện'],
    },
    {
      id: 'ly11-p08',
      title: 'Chuyên đề 3 (tiếp): Công lực điện, Điện thế & Hiệu điện thế',
      url: '/img/knowledge/ly/11/ly11-chuyensau-trang-08.jpg',
      desc: 'Công không phụ thuộc dạng đường đi: A = qEd; hiệu điện thế U = A / q = Ed; điện thế V.',
      grade: 11,
      subject: 'ly',
      tags: ['Công lực điện', 'Hiệu điện thế', 'U = Ed'],
    },
    {
      id: 'ly11-p09',
      title: 'Chuyên đề 3 (tiếp): Tụ điện, Điện dung & Năng lượng điện trường',
      url: '/img/knowledge/ly/11/ly11-chuyensau-trang-09.jpg',
      desc: 'Điện dung C = Q / U; ghép tụ nối tiếp và song song; năng lượng điện trường trong tụ W = 1/2 CU^2 = 1/2 Q^2 / C.',
      grade: 11,
      subject: 'ly',
      tags: ['Tụ điện', 'Điện dung', 'Năng lượng tụ'],
    },
    {
      id: 'ly11-p10',
      title: 'Chuyên đề 4: Dòng điện không đổi & Định luật Ohm toàn mạch',
      url: '/img/knowledge/ly/11/ly11-chuyensau-trang-10.jpg',
      desc: 'Cường độ dòng điện I = q / t; suất điện động E của nguồn; định luật Ohm toàn mạch I = E / (R_ngoài + r).',
      grade: 11,
      subject: 'ly',
      tags: ['Dòng điện', 'Định luật Ohm', 'Suất điện động'],
    },
    {
      id: 'ly11-p11',
      title: 'Chuyên đề 4 (tiếp): Công & Công suất nguồn điện, Định luật Joule - Lenz',
      url: '/img/knowledge/ly/11/ly11-chuyensau-trang-11.jpg',
      desc: 'Công nguồn Anguon = E * I * t; nhiệt lượng tỏa ra Q = R * I^2 * t; hiệu suất nguồn điện H = U / E.',
      grade: 11,
      subject: 'ly',
      tags: ['Công suất', 'Joule - Lenz', 'Hiệu suất nguồn'],
    },
  ],

  /* ============================================================
     5. VẬT LÍ LỚP 12 (VẬT LÝ NHIỆT GDPT 2018 - 4 TỆP INFOGRAPHIC MÀU)
     ============================================================ */
  'ly-c1-nhiet': [
    {
      id: 'ly12-nhiet-1',
      title: 'Dạng 1: Định luật 1 Nhiệt động lực học & Truyền nhiệt',
      url: '/img/knowledge/ly/12/ly12-vat-ly-nhiet-1.jpg',
      desc: 'Định luật 1: ΔU = A + Q (quy ước dấu); thang Kelvin T(K) = t(°C) + 273; nhiệt lượng Q = mcΔT, nóng chảy Q = λm, hóa hơi Q = Lm.',
      grade: 12,
      subject: 'ly',
      tags: ['Nhiệt động lực học', 'ΔU = A + Q', 'Thang Kelvin', 'Nhiệt dung riêng'],
    },
    {
      id: 'ly12-nhiet-2',
      title: 'Dạng 2: Mô hình Động học phân tử & Cấu trúc chuyển thể của chất',
      url: '/img/knowledge/ly/12/ly12-vat-ly-nhiet-2.jpg',
      desc: 'Chuyển động nhiệt Brown, tương tác phân tử ở thể rắn, lỏng, khí; quá trình nóng chảy, đông đặc, bay hơi, sôi.',
      grade: 12,
      subject: 'ly',
      tags: ['Động học phân tử', 'Thể rắn - lỏng - khí', 'Chuyển thể'],
    },
    {
      id: 'ly12-nhiet-3',
      title: 'Dạng 3: Các Định luật Chất khí lý tưởng & Phương trình Clapeyron - Mendeleev',
      url: '/img/knowledge/ly/12/ly12-vat-ly-nhiet-3.jpg',
      desc: 'Định luật Boyle (đẳng nhiệt pV = const), Charles (đẳng áp V/T = const); phương trình trạng thái khí lý tưởng pV = nRT.',
      grade: 12,
      subject: 'ly',
      tags: ['Khí lý tưởng', 'Boyle', 'Charles', 'pV = nRT'],
    },
    {
      id: 'ly12-nhiet-4',
      title: 'Dạng 4: Nội năng, Nhiệt độ & Cân bằng nhiệt',
      url: '/img/knowledge/ly/12/ly12-vat-ly-nhiet-4.jpg',
      desc: 'Bản chất nội năng U; các cách làm biến đổi nội năng (thực hiện công và truyền nhiệt); nguyên lí truyền nhiệt Q_tỏa = Q_thu.',
      grade: 12,
      subject: 'ly',
      tags: ['Nội năng', 'Cân bằng nhiệt', 'Q_tỏa = Q_thu'],
    },
  ],

  /* ============================================================
     6. HÓA HỌC LỚP 11 & LỚP 12 BỔ SUNG (7 CHƯƠNG — ĐỦ 22/22 CHƯƠNG HÓA)
     ============================================================ */
  'c11-equilibrium': [
    {
      id: 'hoa11-c1-infographic',
      title: 'Cân bằng hóa học, Nguyên lí Le Chatelier & pH – Chuẩn độ',
      url: '/img/knowledge/hoa/11/hoa11-c1-can-bang-ph.svg',
      desc: 'Đồ thị tốc độ thuận – nghịch, hằng số cân bằng Kc, dịch chuyển cân bằng Le Chatelier, thuyết Brønsted–Lowry, tính pH và chuẩn độ acid–base.',
      grade: 11,
      subject: 'hoa',
      tags: ['Cân bằng Kc', 'Le Chatelier', 'pH', 'Chuẩn độ'],
    },
  ],
  'c11-nitrogen': [
    {
      id: 'hoa11-c2-infographic',
      title: 'Nitrogen, Ammonia (Haber), Nitric acid & Sulfur (H₂SO₄)',
      url: '/img/knowledge/hoa/11/hoa11-c2-nitrogen-sulfur.svg',
      desc: 'Sơ đồ chuyển hóa Nitrogen – Sulfur, quy trình Haber tổng hợp NH₃, tính oxi hóa mạnh của HNO₃ & H₂SO₄ đặc, hiện tượng thụ động hóa kim loại.',
      grade: 11,
      subject: 'hoa',
      tags: ['Haber NH₃', 'HNO₃', 'H₂SO₄ đặc', 'Mưa acid'],
    },
  ],
  'c11-organic-gen': [
    {
      id: 'hoa11-c3-infographic',
      title: 'Đại cương Hữu cơ, Tách chất & Đọc phổ IR / Khối phổ MS',
      url: '/img/knowledge/hoa/11/hoa11-c3-dai-cuong-huu-co-ir-ms.svg',
      desc: 'Phương pháp tách chiết – chưng cất – sắc kí, đọc phổ hồng ngoại IR nhóm O–H, C=O và xác định phân tử khối M⁺ từ khối phổ MS.',
      grade: 11,
      subject: 'hoa',
      tags: ['Phổ IR', 'Phổ MS', 'Đồng phân', 'Độ bất bão hòa k'],
    },
  ],
  'c11-hydrocarbon': [
    {
      id: 'hoa11-c4-infographic',
      title: 'Hydrocarbon: Alkane, Alkene, Alkyne & Arene (Benzene)',
      url: '/img/knowledge/hoa/11/hoa11-c4-hydrocarbon.svg',
      desc: 'Quy tắc cộng Markovnikov, đồng phân hình học cis–trans, phản ứng AgNO₃/NH₃ của alk-1-yne và quy luật định hướng thế vòng benzene.',
      grade: 11,
      subject: 'hoa',
      tags: ['Alkane', 'Alkene · Alkyne', 'Markovnikov', 'Arene'],
    },
  ],
  'c11-alcohol': [
    {
      id: 'hoa11-c5-infographic',
      title: 'Dẫn xuất Halogen, Alcohol (Zaitsev) & Phenol',
      url: '/img/knowledge/hoa/11/hoa11-c5-halogen-alcohol-phenol.svg',
      desc: 'Quy tắc tách Zaitsev, bậc alcohol với CuO, phản ứng hòa tan Cu(OH)₂ của polyalcohol và so sánh tính acid của Phenol.',
      grade: 11,
      subject: 'hoa',
      tags: ['Zaitsev', 'Alcohol', 'Polyalcohol', 'Phenol'],
    },
  ],
  'c11-carbonyl': [
    {
      id: 'hoa11-c6-infographic',
      title: 'Hợp chất Carbonyl (Aldehyde · Ketone) & Carboxylic acid',
      url: '/img/knowledge/hoa/11/hoa11-c6-carbonyl-carboxylic.svg',
      desc: 'Phản ứng tráng bạc Tollens (AgNO₃/NH₃), tạo kết tủa vàng iodoform CHI₃ và phản ứng ester hóa thuận nghịch của carboxylic acid.',
      grade: 11,
      subject: 'hoa',
      tags: ['Tollens Ag', 'Iodoform CHI₃', 'Carboxylic acid', 'Ester hóa'],
    },
  ],
  'c12-sustain': [
    {
      id: 'hoa12-c9-infographic',
      title: 'Hóa học xanh, Năng lượng sạch & Phát triển bền vững',
      url: '/img/knowledge/hoa/12/hoa12-c9-hoa-hoc-xanh.svg',
      desc: 'Hiệu suất nguyên tử (Atom Economy), pin nhiên liệu Hydrogen, nhiên liệu sinh học E5/E10 và vật liệu polymer phân hủy sinh học.',
      grade: 12,
      subject: 'hoa',
      tags: ['Hóa học xanh', 'Atom Economy', 'Khí nhà kính', 'Pin nhiên liệu'],
    },
  ],

  /* ============================================================
     7. VẬT LÍ LỚP 10–11–12 BỔ SUNG (8 CHƯƠNG — ĐỦ 14/14 CHƯƠNG VẬT LÍ)
     ============================================================ */
  'ly-c3-nangluong': [
    {
      id: 'ly10-c3-infographic',
      title: 'Công cơ học, Định lí Động năng, Bảo toàn Cơ năng & Hiệu suất',
      url: '/img/knowledge/ly/10/ly10-c3-cong-nang-luong.svg',
      desc: 'Công A = Fs·cosα, công suất P = Fv, định lí động năng, bảo toàn cơ năng khi không ma sát và hiệu suất động cơ.',
      grade: 10,
      subject: 'ly',
      tags: ['Công · Công suất', 'Định lí động năng', 'Cơ năng', 'Hiệu suất'],
    },
  ],
  'ly-c4-dongluong': [
    {
      id: 'ly10-c4-infographic',
      title: 'Động lượng, Xung lượng lực & Các dạng Va chạm',
      url: '/img/knowledge/ly/10/ly10-c4-dong-luong-va-cham.svg',
      desc: 'Động lượng vectơ p = mv, xung lượng F·Δt = Δp, va chạm mềm, va chạm đàn hồi trực diện và chuyển động phản lực.',
      grade: 10,
      subject: 'ly',
      tags: ['Động lượng', 'Xung lượng', 'Va chạm mềm', 'Phản lực'],
    },
  ],
  'ly-c5-chuyendongtron': [
    {
      id: 'ly10-c5-infographic',
      title: 'Chuyển động tròn đều, Gia tốc & Ứng dụng Lực hướng tâm',
      url: '/img/knowledge/ly/10/ly10-c5-chuyen-dong-tron-deu.svg',
      desc: 'Tốc độ góc ω, gia tốc hướng tâm a_ht = v²/r, áp lực xe qua đỉnh cầu vồng / đáy cầu võng, tốc độ an toàn khúc cua và vệ tinh.',
      grade: 10,
      subject: 'ly',
      tags: ['Tốc độ góc ω', 'Lực hướng tâm', 'Cầu vồng', 'Vệ tinh'],
    },
  ],
  'ly-c6-biendang': [
    {
      id: 'ly10-c6-infographic',
      title: 'Biến dạng vật rắn (Hooke), Áp suất thủy tĩnh & Máy ép Pascal',
      url: '/img/knowledge/ly/10/ly10-c6-bien-dang-ap-suat.svg',
      desc: 'Định luật Hooke F_đh = k|Δl|, áp suất chất lỏng p = p_a + ρgh và nguyên lí máy nén thủy lực Pascal.',
      grade: 10,
      subject: 'ly',
      tags: ['Định luật Hooke', 'Áp suất thủy tĩnh', 'Nguyên lí Pascal', 'Khối lượng riêng'],
    },
  ],
  'ly-c4-dongdien': [
    {
      id: 'ly11-c4-infographic',
      title: 'Dòng điện không đổi, Định luật Ohm toàn mạch & Đồ thị U(I)',
      url: '/img/knowledge/ly/11/ly11-c4-dong-dien-mach-dien.svg',
      desc: 'Định luật Ohm toàn mạch I = E/(R_N + r), đặc tuyến nguồn điện U_N = E − Ir, nhiệt điện trở NTC và công suất cực đại khi R_N = r.',
      grade: 11,
      subject: 'ly',
      tags: ['Ohm toàn mạch', 'Đồ thị U(I)', 'Công suất cực đại', 'Nhiệt trở NTC'],
    },
  ],
  'ly-c2-khi': [
    {
      id: 'ly12-c2-infographic',
      title: 'Khí lí tưởng, Các đẳng quá trình & Động năng phân tử khí',
      url: '/img/knowledge/ly/12/ly12-c2-khi-li-tuong.svg',
      desc: 'Đồ thị đường đẳng nhiệt Boyle, đẳng áp Charles, phương trình Clapeyron pV = nRT, động năng trung bình E_đ = (3/2)k_B T và tốc độ v_rms.',
      grade: 12,
      subject: 'ly',
      tags: ['Boyle · Charles', 'pV = nRT', 'Đồ thị p–V–T', 'Động năng phân tử'],
    },
  ],
  'ly-c4-tutruong': [
    {
      id: 'ly12-c4-infographic',
      title: 'Từ trường, Cảm ứng Faraday, Dòng xoay chiều & Máy biến áp',
      url: '/img/knowledge/ly/12/ly12-c4-tu-truong-xoay-chieu.svg',
      desc: 'Lực từ F = BILsinθ, từ thông Φ, suất điện động xoay chiều e trễ pha π/2 so với Φ, máy biến áp và sóng điện từ.',
      grade: 12,
      subject: 'ly',
      tags: ['Lực từ BIL', 'Faraday – Lenz', 'Dòng xoay chiều', 'Máy biến áp'],
    },
  ],
  'ly-c5-hatnhan': [
    {
      id: 'ly12-c5-infographic',
      title: 'Vật lí hạt nhân: Độ hụt khối, Phản ứng & Định luật Phóng xạ',
      url: '/img/knowledge/ly/12/ly12-c5-hat-nhan-phong-xa.svg',
      desc: 'Đường cong phóng xạ N(t) = N₀·2^(−t/T), 4 định luật bảo toàn phản ứng hạt nhân, năng lượng liên kết và tỉ số hạt con/mẹ.',
      grade: 12,
      subject: 'ly',
      tags: ['Độ hụt khối', 'Phản ứng hạt nhân', 'Định luật phóng xạ', 'Độ phóng xạ H'],
    },
  ],

  /* ============================================================
     8. SINH HỌC LỚP 10–11–12 TOÀN DIỆN (13/13 CHƯƠNG SINH HỌC)
     ============================================================ */
  'sinh-c1-tebao': [
    {
      id: 'sinh10-c1-infographic',
      title: 'Tế bào học, Màng sinh chất, Enzyme & Chuyển hóa năng lượng',
      url: '/img/knowledge/sinh/10/sinh10-c1-te-bao-chuyen-hoa.svg',
      desc: 'So sánh tế bào nhân sơ – nhân thực, vận chuyển qua màng, 3 giai đoạn hô hấp tế bào hiếu khí và 2 pha quang hợp.',
      grade: 10,
      subject: 'sinh',
      tags: ['Nhân sơ · Nhân thực', 'Vận chuyển qua màng', 'Hô hấp tế bào', 'Quang hợp'],
    },
  ],
  'sinh-c2-phanbao': [
    {
      id: 'sinh10-c2-infographic',
      title: 'Chu kì tế bào, Nguyên phân, Giảm phân & Công nghệ tế bào',
      url: '/img/knowledge/sinh/10/sinh10-c2-nguyen-phan-giam-phan.svg',
      desc: 'Bảng đếm NST – Chromatid – DNA qua từng kì nguyên phân & giảm phân, trao đổi chéo kì đầu I và ứng dụng công nghệ tế bào.',
      grade: 10,
      subject: 'sinh',
      tags: ['Chu kì tế bào', 'Nguyên phân', 'Giảm phân', 'Đếm NST'],
    },
  ],
  'sinh-c8-sinh10-tebao-virus': [
    {
      id: 'sinh10-c3-infographic',
      title: 'Vi sinh vật (4 pha sinh trưởng) & Virus (5 giai đoạn nhân lên)',
      url: '/img/knowledge/sinh/10/sinh10-c3-vi-sinh-vat-virus.svg',
      desc: 'Đồ thị 4 pha nuôi cấy không liên tục (Lag · Log · Cân bằng · Suy vong), công thức N_t = N₀·2^(t/g) và chu trình nhân lên của virus.',
      grade: 10,
      subject: 'sinh',
      tags: ['4 pha VSV', 'Thời gian thế hệ g', 'Cấu tạo Virus', 'HIV · Sinh tan'],
    },
  ],
  'sinh-c7-sinh11-cothe': [
    {
      id: 'sinh11-c1-infographic',
      title: 'Sinh lí Thực vật: Nước, Nitrogen & Quang hợp C3 – C4 – CAM',
      url: '/img/knowledge/sinh/11/sinh11-c1-sinh-li-thuc-vat.svg',
      desc: 'Mạch gỗ – mạch rây, con đường khử nitrat NO₃⁻ → NH₄⁺ và so sánh chi tiết quang hợp C3, C4, CAM.',
      grade: 11,
      subject: 'sinh',
      tags: ['Mạch gỗ · Mạch rây', 'Nitrogen', 'C3 · C4 · CAM', 'Hô hấp sáng'],
    },
  ],
  'sinh-c7b-dongvat': [
    {
      id: 'sinh11-c2-infographic',
      title: 'Sinh lí Động vật: Tuần hoàn, Hô hấp, Synapse & Miễn dịch',
      url: '/img/knowledge/sinh/11/sinh11-c2-sinh-li-dong-vat.svg',
      desc: 'Chu kì tim 0,8s, biến thiên huyết áp – vận tốc – tiết diện hệ mạch, truyền tin 1 chiều qua synapse hóa học và miễn dịch – đường huyết.',
      grade: 11,
      subject: 'sinh',
      tags: ['Chu kì tim 0,8s', 'Hệ mạch máu', 'Synapse hóa học', 'Insulin · Miễn dịch'],
    },
  ],
  'sinh-c7c-sinhtruong-sinhsan': [
    {
      id: 'sinh11-c3-infographic',
      title: 'Sinh trưởng, Phát triển & Sinh sản ở Sinh vật (Hormone · Thụ tinh kép)',
      url: '/img/knowledge/sinh/11/sinh11-c3-sinh-truong-sinh-san.svg',
      desc: '5 nhóm hormone thực vật, GH – Thyroxine – Ecdysone/Juvenile ở động vật, sinh sản vô tính – nuôi cấy mô và thụ tinh kép 2n/3n.',
      grade: 11,
      subject: 'sinh',
      tags: ['Auxin · Cytokinin', 'GH · Thyroxine', 'Thụ tinh kép', 'GnRH · FSH · LH'],
    },
  ],
  'sinh-c1-phantu': [
    {
      id: 'sinh12-c1-infographic',
      title: 'Di truyền phân tử: DNA, Phiên mã, Dịch mã & Operon Lac',
      url: '/img/knowledge/sinh/12/sinh12-c1-di-truyen-phan-tu-operon.svg',
      desc: 'Sơ đồ cấu trúc & điều hòa Operon Lac (P · O · lacZ · lacY · lacA), nhân đôi – phiên mã – dịch mã chiều 5\'→3\' và đột biến điểm.',
      grade: 12,
      subject: 'sinh',
      tags: ['DNA · mRNA', 'Operon Lac', 'Đột biến điểm', 'DNA tái tổ hợp'],
    },
  ],
  'sinh-c1b-nst': [
    {
      id: 'sinh12-c1b-infographic',
      title: 'Nhiễm sắc thể, Đột biến Cấu trúc & Đột biến Số lượng NST',
      url: '/img/knowledge/sinh/12/sinh12-c1b-dot-bien-nst.svg',
      desc: '4 dạng đột biến cấu trúc NST, hội chứng lệch bội (Down, Turner, Klinefelter), cách viết giao tử thể ba (AAa) và tứ bội (AAaa: 35:1).',
      grade: 12,
      subject: 'sinh',
      tags: ['Cấu trúc NST', 'Lệch bội 2n±1', 'Đa bội 3n · 4n', 'Giao tử AAaa'],
    },
  ],
  'sinh-c2-ditruyen': [
    {
      id: 'sinh12-c2-infographic',
      title: 'Quy luật Mendel, Tương tác gene không allele & Thường biến',
      url: '/img/knowledge/sinh/12/sinh12-c2-mendel-tuong-tac-gene.svg',
      desc: 'Phân li độc lập, nhận diện tỉ lệ tương tác 9:7 · 9:6:1 · 15:1 · 12:3:1, công thức cộng gộp C(2n,k)/4ⁿ và phân biệt mức phản ứng – thường biến.',
      grade: 12,
      subject: 'sinh',
      tags: ['Mendel', 'Tương tác 9:7 · 15:1', 'Cộng gộp', 'Thường biến'],
    },
  ],
  'sinh-c3-lienket': [
    {
      id: 'sinh12-c3-infographic',
      title: 'Liên kết – Hoán vị gene, Liên kết giới tính & Ngoài nhân',
      url: '/img/knowledge/sinh/12/sinh12-c3-hoan-vi-gioi-tinh.svg',
      desc: 'Hệ thức vàng hoán vị [A-B-] = 0,5 + x, nhận diện giao tử liên kết/hoán vị (f ≤ 50%), NST giới tính X/Y và di truyền theo dòng mẹ.',
      grade: 12,
      subject: 'sinh',
      tags: ['Hoán vị f ≤ 50%', 'Hệ thức 0,5 + x', 'NST X/Y', 'Ngoài nhân'],
    },
  ],
  'sinh-c4-quanthe': [
    {
      id: 'sinh12-c4-infographic',
      title: 'Di truyền học Quần thể: Tự thụ phấn & Hardy–Weinberg',
      url: '/img/knowledge/sinh/12/sinh12-c4-di-truyen-quan-the.svg',
      desc: 'Biến đổi cấu trúc quần thể tự thụ phấn, kiểm tra nhanh cân bằng Hardy–Weinberg, nhóm máu ABO và gene trên NST giới tính X.',
      grade: 12,
      subject: 'sinh',
      tags: ['Tự thụ phấn', 'Hardy–Weinberg', 'Nhóm máu ABO', 'Gene trên X'],
    },
  ],
  'sinh-c6-ditruyen-nguoi': [
    {
      id: 'sinh12-c6-infographic',
      title: 'Di truyền học Người, Giải Phả hệ siêu tốc & Y học tư vấn',
      url: '/img/knowledge/sinh/12/sinh12-c6-pha-he-di-truyen-nguoi.svg',
      desc: 'Sơ đồ phả hệ mẫu, quy trình 2 bước loại trừ NST X, xác suất có điều kiện 2/3 & 2q/(1+q) và chẩn đoán trước sinh NIPT · PKU.',
      grade: 12,
      subject: 'sinh',
      tags: ['Phả hệ 2 bước', 'Xác suất 2/3', 'PKU · Down · NIPT', 'Liệu pháp gene'],
    },
  ],
  'sinh-c5-tienhoa': [
    {
      id: 'sinh12-c5-infographic',
      title: 'Tiến hóa tổng hợp hiện đại: Bằng chứng, 5 Nhân tố & Loài mới',
      url: '/img/knowledge/sinh/12/sinh12-c5-tien-hoa-tong-hop.svg',
      desc: 'Phân biệt cơ quan tương đồng – tương tự, ma trận 5 nhân tố tiến hóa, vai trò cách li sinh sản và hình thành loài lai xa + đa bội hóa.',
      grade: 12,
      subject: 'sinh',
      tags: ['Cơ quan tương đồng', '5 Nhân tố tiến hóa', 'CLTN', 'Hình thành loài'],
    },
  ],
  'sinh-c9-sinhthai': [
    {
      id: 'sinh12-c9-infographic',
      title: 'Sinh thái học: Quần thể, Quần xã, Diễn thế & Tháp năng lượng',
      url: '/img/knowledge/sinh/12/sinh12-c9-sinh-thai-he-sinh-thai.svg',
      desc: 'Tháp năng lượng & hiệu suất sinh thái ~10%, mối quan hệ hỗ trợ – đối kháng trong quần xã, diễn thế nguyên sinh/thứ sinh và chu trình vật chất.',
      grade: 12,
      subject: 'sinh',
      tags: ['Quần xã', 'Diễn thế', 'Tháp năng lượng', 'Hiệu suất 10%'],
    },
  ],
};

/* Helper lấy danh sách infographic cho một topic_id */
export function getInfographicsForTopic(topicId) {
  if (!topicId) return [];
  // Tìm chính xác topicId
  if (KNOWLEDGE_INFOGRAPHICS[topicId]) {
    return KNOWLEDGE_INFOGRAPHICS[topicId];
  }
  // Fallback khớp tiền tố hoặc từ khóa
  for (const [key, list] of Object.entries(KNOWLEDGE_INFOGRAPHICS)) {
    if (topicId.includes(key) || key.includes(topicId)) {
      return list;
    }
  }
  return [];
}

/* Helper lấy toàn bộ infographic theo môn và khối lớp */
export function getInfographicsBySubjectGrade(subject, grade) {
  const result = [];
  for (const list of Object.values(KNOWLEDGE_INFOGRAPHICS)) {
    for (const item of list) {
      const matchSubject = !subject || item.subject === subject;
      const matchGrade = !grade || item.grade === Number(grade);
      if (matchSubject && matchGrade) {
        result.push(item);
      }
    }
  }
  return result;
}
