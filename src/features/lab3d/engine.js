/* ============================================================
   engine.js — ENGINE MÔ PHỎNG HÓA HỌC CHUẨN GDPT 2018 (v3 Pro)
   ------------------------------------------------------------
   - ChemicalCatalog: đầy đủ hóa chất vô cơ + hữu cơ THPT Việt Nam
     (axit loãng/đặc, bazơ, muối, kim loại, chỉ thị vạn năng,
      KSCN, K2Cr2O7, Na2S, Na2S2O3, Glucose, Sucrose, Etanol, Br2, Phenol)
   - ReactionRule: phương trình cân bằng chính xác, phân biệt xúc tác
     (catalyst), không tái map sản phẩm về chất tham gia (tránh vòng lặp)
   - Hỗ trợ đầy đủ: trung hòa, kết tủa + vẩn đục, sủi khí, lưỡng tính 2 chiều
     (tan trong cả axit & kiềm dư), tạo phức, cân bằng chuyển màu đảo chiều,
     nhiệt phân, tráng bạc (Silver Mirror), rắn đen Cacbon, este hóa tách lớp,
     và mô phỏng an toàn Natri + Nước trong tủ hút.
   ============================================================ */

/* ================= CHEMICAL CATALOG ================= */
export const CHEMS = {
  // — Dung môi & Oxi hóa —
  H2O: { id: 'H2O', vi: 'Nước cất', en: 'Distilled water', formula: 'H2O', M: 18, state: 'solution', conc: 0, color: '#eef6fc', cat: 'dung-moi', hazard: [] },
  H2O2: { id: 'H2O2', vi: 'Oxy già (H2O2)', en: 'Hydrogen peroxide', formula: 'H2O2', M: 34, state: 'solution', conc: 1.5, color: '#eef7ff', cat: 'dung-moi', hazard: ['ăn mòn'] },

  // — Kim loại & chất rắn —
  Na: { id: 'Na', vi: 'Natri kim loại', en: 'Sodium', formula: 'Na', M: 23, state: 'solid', color: '#cfd7e3', cat: 'kim-loai', hazard: ['nước'], lab: 'Rất phản ứng với nước — bật "Chế độ Tủ hút an toàn" trong kho hóa chất để mô phỏng an toàn.', solidGram: 1.5, shape: 'granule' },
  Mg_ribbon: { id: 'Mg_ribbon', vi: 'Băng magie', en: 'Magnesium ribbon', formula: 'Mg', M: 24.3, state: 'solid', color: '#cfd6de', cat: 'kim-loai', hazard: [], solidGram: 2, shape: 'strip' },
  Al_foil: { id: 'Al_foil', vi: 'Lá nhôm sạch', en: 'Aluminium foil', formula: 'Al', M: 27, state: 'solid', color: '#d4d9df', cat: 'kim-loai', hazard: [], solidGram: 2, shape: 'strip' },
  Zn_gran: { id: 'Zn_gran', vi: 'Kẽm hạt', en: 'Zinc granule', formula: 'Zn', M: 65.4, state: 'solid', color: '#b6bec8', cat: 'kim-loai', hazard: [], solidGram: 3, shape: 'granule' },
  Fe_nail: { id: 'Fe_nail', vi: 'Đinh sắt sạch', en: 'Iron nail', formula: 'Fe', M: 55.8, state: 'solid', color: '#9aa3ad', cat: 'kim-loai', hazard: [], solidGram: 3, shape: 'nail' },
  Cu_wire: { id: 'Cu_wire', vi: 'Dây đồng đỏ', en: 'Copper wire', formula: 'Cu', M: 63.5, state: 'solid', color: '#c77b48', cat: 'kim-loai', hazard: [], solidGram: 3, shape: 'nail' },
  CaCO3: { id: 'CaCO3', vi: 'Đá vôi (CaCO3)', en: 'Calcium carbonate', formula: 'CaCO3', M: 100, state: 'solid', color: '#e8e6df', cat: 'phi-kim', hazard: [], solidGram: 5, shape: 'granule' },
  MnO2: { id: 'MnO2', vi: 'Mangan đioxit (xúc tác)', en: 'Manganese(IV) oxide', formula: 'MnO2', M: 86.9, state: 'solid', color: '#27272a', cat: 'phi-kim', hazard: [], solidGram: 2, shape: 'granule' },
  Sucrose: { id: 'Sucrose', vi: 'Đường ăn (Saccarozơ)', en: 'Sucrose', formula: 'C12H22O11', M: 342, state: 'solid', color: '#f8fafc', cat: 'huu-co', hazard: [], solidGram: 6, shape: 'granule' },

  // Tương thích ngược mã rắn cũ
  Mg: { id: 'Mg', vi: 'Magie', en: 'Magnesium', formula: 'Mg', M: 24.3, state: 'solid', color: '#cfd6de', cat: 'kim-loai', hazard: [], solidGram: 2, shape: 'strip', hiddenInList: true },
  Al: { id: 'Al', vi: 'Nhôm', en: 'Aluminium', formula: 'Al', M: 27, state: 'solid', color: '#d4d9df', cat: 'kim-loai', hazard: [], solidGram: 2, shape: 'strip', hiddenInList: true },
  Zn: { id: 'Zn', vi: 'Kẽm', en: 'Zinc', formula: 'Zn', M: 65.4, state: 'solid', color: '#b6bec8', cat: 'kim-loai', hazard: [], solidGram: 3, shape: 'granule', hiddenInList: true },
  Fe: { id: 'Fe', vi: 'Sắt', en: 'Iron', formula: 'Fe', M: 55.8, state: 'solid', color: '#9aa3ad', cat: 'kim-loai', hazard: [], solidGram: 3, shape: 'nail', hiddenInList: true },
  Cu: { id: 'Cu', vi: 'Đồng', en: 'Copper', formula: 'Cu', M: 63.5, state: 'solid', color: '#c77b48', cat: 'kim-loai', hazard: [], solidGram: 3, shape: 'nail', hiddenInList: true },

  // — Dung dịch axit —
  HCl: { id: 'HCl', vi: 'Axit clohidric', en: 'Hydrochloric acid', formula: 'HCl', M: 36.5, state: 'solution', conc: 1, color: '#eef4fa', cat: 'axit', hazard: ['ăn mòn'], H: 1 },
  H2SO4: { id: 'H2SO4', vi: 'Axit sulfuric loãng', en: 'Dilute sulfuric acid', formula: 'H2SO4', M: 98, state: 'solution', conc: 0.5, color: '#f2f6fb', cat: 'axit', hazard: ['ăn mòn'], H: 2 },
  H2SO4_conc: { id: 'H2SO4_conc', vi: 'Axit sulfuric đặc', en: 'Concentrated sulfuric acid', formula: 'H2SO4 đặc', M: 98, state: 'solution', conc: 2.0, color: '#edf2f7', cat: 'axit', hazard: ['ăn mòn'], H: 2 },
  HNO3: { id: 'HNO3', vi: 'Axit nitric loãng', en: 'Dilute nitric acid', formula: 'HNO3', M: 63, state: 'solution', conc: 1, color: '#eef4fa', cat: 'axit', hazard: ['ăn mòn'], H: 1 },
  HNO3_conc: { id: 'HNO3_conc', vi: 'Axit nitric đặc', en: 'Concentrated nitric acid', formula: 'HNO3 đặc', M: 63, state: 'solution', conc: 2.0, color: '#fef9c3', cat: 'axit', hazard: ['ăn mòn'], H: 1 },
  CH3COOH: { id: 'CH3COOH', vi: 'Axit axetic (Giấm)', en: 'Acetic acid', formula: 'CH3COOH', M: 60, state: 'solution', conc: 1, color: '#f6f8f4', cat: 'axit', weak: true, pKa: 4.76, hazard: [], H: 1 },

  // — Dung dịch bazơ —
  NaOH: { id: 'NaOH', vi: 'Natri hidroxit', en: 'Sodium hydroxide', formula: 'NaOH', M: 40, state: 'solution', conc: 1, color: '#f4f7fa', cat: 'bazơ', hazard: ['ăn mòn'], OH: 1 },
  KOH: { id: 'KOH', vi: 'Kali hidroxit', en: 'Potassium hydroxide', formula: 'KOH', M: 56, state: 'solution', conc: 1, color: '#f4f7fa', cat: 'bazơ', hazard: ['ăn mòn'], OH: 1 },
  BaOH2: { id: 'BaOH2', vi: 'Bari hidroxit', en: 'Barium hydroxide', formula: 'Ba(OH)2', M: 171, state: 'solution', conc: 0.5, color: '#f4f7fa', cat: 'bazơ', hazard: ['độc'], OH: 2 },
  CaOH2: { id: 'CaOH2', vi: 'Nước vôi trong', en: 'Limewater', formula: 'Ca(OH)2', M: 74, state: 'solution', conc: 0.4, color: '#f1f5f9', cat: 'bazơ', hazard: [], OH: 2 },
  NH3: { id: 'NH3', vi: 'Dung dịch Amoniac', en: 'Ammonia solution', formula: 'NH3', M: 17, state: 'solution', conc: 1, color: '#f2f7fb', cat: 'bazơ', weakBase: true, pKb: 4.75, hazard: [], OH: 1 },

  // — Dung dịch muối vô cơ —
  NaCl: { id: 'NaCl', vi: 'Natri clorua', en: 'Sodium chloride', formula: 'NaCl', M: 58.5, state: 'solution', conc: 1, color: '#f3f7fb', cat: 'muối', hazard: [] },
  NaBr: { id: 'NaBr', vi: 'Natri bromua', en: 'Sodium bromide', formula: 'NaBr', M: 102.9, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [] },
  KI: { id: 'KI', vi: 'Kali iotua', en: 'Potassium iodide', formula: 'KI', M: 166, state: 'solution', conc: 0.5, color: '#f5f8fb', cat: 'muối', hazard: [] },
  CuSO4: { id: 'CuSO4', vi: 'Đồng(II) sunfat', en: 'Copper(II) sulfate', formula: 'CuSO4', M: 159.6, state: 'solution', conc: 0.5, color: '#3b8fe0', cat: 'muối', hazard: ['độc'] },
  FeCl3: { id: 'FeCl3', vi: 'Sắt(III) clorua', en: 'Iron(III) chloride', formula: 'FeCl3', M: 162.2, state: 'solution', conc: 0.5, color: '#c98a3d', cat: 'muối', hazard: ['ăn mòn'] },
  FeSO4: { id: 'FeSO4', vi: 'Sắt(II) sunfat', en: 'Iron(II) sulfate', formula: 'FeSO4', M: 151.9, state: 'solution', conc: 0.5, color: '#bfe0c8', cat: 'muối', hazard: [] },
  AlCl3: { id: 'AlCl3', vi: 'Nhôm clorua', en: 'Aluminium chloride', formula: 'AlCl3', M: 133.5, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [] },
  AgNO3: { id: 'AgNO3', vi: 'Bạc nitrat', en: 'Silver nitrate', formula: 'AgNO3', M: 169.9, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: ['ăn mòn'] },
  BaCl2: { id: 'BaCl2', vi: 'Bari clorua', en: 'Barium chloride', formula: 'BaCl2', M: 208.2, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: ['độc'] },
  Na2CO3: { id: 'Na2CO3', vi: 'Natri cacbonat', en: 'Sodium carbonate', formula: 'Na2CO3', M: 106, state: 'solution', conc: 1, color: '#f4f8fa', cat: 'muối', hazard: [] },
  NaHCO3: { id: 'NaHCO3', vi: 'Natri hiđrocacbonat', en: 'Baking soda', formula: 'NaHCO3', M: 84, state: 'solution', conc: 1, color: '#f5f8fa', cat: 'muối', hazard: [] },
  PbNO32: { id: 'PbNO32', vi: 'Chì(II) nitrat', en: 'Lead(II) nitrate', formula: 'Pb(NO3)2', M: 331.2, state: 'solution', conc: 0.5, color: '#f4f8fc', cat: 'muối', hazard: ['độc'] },
  KMnO4: { id: 'KMnO4', vi: 'Thuốc tím (KMnO4)', en: 'Potassium permanganate', formula: 'KMnO4', M: 158, state: 'solution', conc: 0.2, color: '#9333ea', cat: 'muối', hazard: ['ăn mòn'] },
  KSCN: { id: 'KSCN', vi: 'Kali thioxianat', en: 'Potassium thiocyanate', formula: 'KSCN', M: 97.2, state: 'solution', conc: 0.5, color: '#f5f8fb', cat: 'muối', hazard: [] },
  K2Cr2O7: { id: 'K2Cr2O7', vi: 'Kali đicromat', en: 'Potassium dichromate', formula: 'K2Cr2O7', M: 294.2, state: 'solution', conc: 0.3, color: '#f97316', cat: 'muối', hazard: ['độc'] },
  Na2S: { id: 'Na2S', vi: 'Natri sunfua', en: 'Sodium sulfide', formula: 'Na2S', M: 78, state: 'solution', conc: 0.5, color: '#f8fafc', cat: 'muối', hazard: ['độc'] },
  Na2S2O3: { id: 'Na2S2O3', vi: 'Natri thiosunfat', en: 'Sodium thiosulfate', formula: 'Na2S2O3', M: 158.1, state: 'solution', conc: 0.5, color: '#f5f8fb', cat: 'muối', hazard: [] },
  Br2: { id: 'Br2', vi: 'Nước Brom', en: 'Bromine water', formula: 'Br2', M: 159.8, state: 'solution', conc: 0.3, color: '#c2410c', cat: 'muối', hazard: ['độc'] },

  // — Hóa chất Hữu cơ THPT —
  Glucose: { id: 'Glucose', vi: 'Dung dịch Glucozơ', en: 'Glucose solution', formula: 'C6H12O6', M: 180, state: 'solution', conc: 0.5, color: '#f8fafc', cat: 'huu-co', hazard: [] },
  C2H5OH: { id: 'C2H5OH', vi: 'Etanol (Ancol etylic)', en: 'Ethanol', formula: 'C2H5OH', M: 46, state: 'solution', conc: 1.5, color: '#f1f7fc', cat: 'huu-co', hazard: [] },
  Phenol: { id: 'Phenol', vi: 'Dung dịch Phenol', en: 'Phenol solution', formula: 'C6H5OH', M: 94.1, state: 'solution', conc: 0.4, color: '#fdf2f8', cat: 'huu-co', hazard: ['độc'] },
  Starch: { id: 'Starch', vi: 'Hồ tinh bột', en: 'Starch solution', formula: '(C6H10O5)n', M: 162, state: 'solution', conc: 0.5, color: '#f8fafc', cat: 'huu-co', hazard: [] },
  I2: { id: 'I2', vi: 'Dung dịch Iot', en: 'Iodine solution', formula: 'I2', M: 253.8, state: 'solution', conc: 0.2, color: '#b45309', cat: 'chi-thi', hazard: [] },

  // — Chỉ thị pH —
  Universal: { id: 'Universal', vi: 'Chỉ thị vạn năng (pH 1–14)', en: 'Universal indicator', formula: 'pH 1–14', M: 0, state: 'indicator', color: '#22c55e', cat: 'chi-thi', hazard: [] },
  Quy: { id: 'Quy', vi: 'Quỳ tím', en: 'Litmus indicator', formula: 'Chỉ thị', M: 0, state: 'indicator', color: '#8b5cf6', cat: 'chi-thi', hazard: [] },
  PPT: { id: 'PPT', vi: 'Phenolphthalein', en: 'Phenolphthalein', formula: 'Chỉ thị', M: 0, state: 'indicator', color: '#f3f7fb', cat: 'chi-thi', hazard: [] },
  MO: { id: 'MO', vi: 'Metyl da cam', en: 'Methyl orange', formula: 'Chỉ thị', M: 0, state: 'indicator', color: '#f59e0b', cat: 'chi-thi', hazard: [] },

  // — Sản phẩm dung dịch nội bộ (tránh tái phản ứng giả & pha màu chuẩn khoa học) —
  KCl: { id: 'KCl', vi: 'Kali clorua', en: 'Potassium chloride', formula: 'KCl', M: 74.5, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  Na2SO4: { id: 'Na2SO4', vi: 'Natri sunfat', en: 'Sodium sulfate', formula: 'Na2SO4', M: 142, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  K2SO4: { id: 'K2SO4', vi: 'Kali sunfat', en: 'Potassium sulfate', formula: 'K2SO4', M: 174, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  NaNO3: { id: 'NaNO3', vi: 'Natri nitrat', en: 'Sodium nitrate', formula: 'NaNO3', M: 85, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  KNO3: { id: 'KNO3', vi: 'Kali nitrat', en: 'Potassium nitrate', formula: 'KNO3', M: 101, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  CuCl2: { id: 'CuCl2', vi: 'Đồng(II) clorua', en: 'Copper(II) chloride', formula: 'CuCl2', M: 134.5, state: 'solution', conc: 0.5, color: '#0ea5e9', cat: 'muối', hazard: [], hiddenInList: true },
  CuNO32: { id: 'CuNO32', vi: 'Đồng(II) nitrat', en: 'Copper(II) nitrate', formula: 'Cu(NO3)2', M: 187.5, state: 'solution', conc: 0.5, color: '#2563eb', cat: 'muối', hazard: [], hiddenInList: true },
  FeCl2: { id: 'FeCl2', vi: 'Sắt(II) clorua', en: 'Iron(II) chloride', formula: 'FeCl2', M: 126.8, state: 'solution', conc: 0.5, color: '#bbf7d0', cat: 'muối', hazard: [], hiddenInList: true },
  ZnCl2: { id: 'ZnCl2', vi: 'Kẽm clorua', en: 'Zinc chloride', formula: 'ZnCl2', M: 136.3, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  ZnSO4: { id: 'ZnSO4', vi: 'Kẽm sunfat', en: 'Zinc sulfate', formula: 'ZnSO4', M: 161.5, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  MgCl2: { id: 'MgCl2', vi: 'Magie clorua', en: 'Magnesium chloride', formula: 'MgCl2', M: 95.2, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  MgSO4: { id: 'MgSO4', vi: 'Magie sunfat', en: 'Magnesium sulfate', formula: 'MgSO4', M: 120.4, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  CaCl2: { id: 'CaCl2', vi: 'Canxi clorua', en: 'Calcium chloride', formula: 'CaCl2', M: 111, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  NH4Cl: { id: 'NH4Cl', vi: 'Amoni clorua', en: 'Ammonium chloride', formula: 'NH4Cl', M: 53.5, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  NH42SO4: { id: 'NH42SO4', vi: 'Amoni sunfat', en: 'Ammonium sulfate', formula: '(NH4)2SO4', M: 132, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  NH4NO3: { id: 'NH4NO3', vi: 'Amoni nitrat', en: 'Ammonium nitrate', formula: 'NH4NO3', M: 80, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  CH3COONa: { id: 'CH3COONa', vi: 'Natri axetat', en: 'Sodium acetate', formula: 'CH3COONa', M: 82, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  BaNO32: { id: 'BaNO32', vi: 'Bari nitrat', en: 'Barium nitrate', formula: 'Ba(NO3)2', M: 261, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  Cu_NH3_4: { id: 'Cu_NH3_4', vi: 'Phức đồng–amoniac', en: 'Tetraamminecopper(II)', formula: '[Cu(NH3)4](OH)2', M: 169.6, state: 'solution', conc: 0.5, color: '#1d4ed8', cat: 'muối', hazard: [], hiddenInList: true },
  Cu_Glucose: { id: 'Cu_Glucose', vi: 'Phức đồng–glucozơ', en: 'Copper(II)-Glucose complex', formula: '[Cu(C6H11O6)2]', M: 421, state: 'solution', conc: 0.4, color: '#1d4ed8', cat: 'huu-co', hazard: [], hiddenInList: true },
  AgNH32OH: { id: 'AgNH32OH', vi: 'Thuốc thử Tollens', en: 'Tollens reagent', formula: '[Ag(NH3)2]OH', M: 158.9, state: 'solution', conc: 0.4, color: '#f1f5f9', cat: 'muối', hazard: [], hiddenInList: true },
  NaAlO2: { id: 'NaAlO2', vi: 'Natri aluminat', en: 'Sodium aluminate', formula: 'Na[Al(OH)4]', M: 118, state: 'solution', conc: 0.5, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  Na2PbO2: { id: 'Na2PbO2', vi: 'Natri plumbit', en: 'Sodium plumbite', formula: 'Na2[Pb(OH)4]', M: 321, state: 'solution', conc: 0.4, color: '#f3f7fb', cat: 'muối', hazard: [], hiddenInList: true },
  Fe2SO43: { id: 'Fe2SO43', vi: 'Sắt(III) sunfat', en: 'Iron(III) sulfate', formula: 'Fe2(SO4)3', M: 400, state: 'solution', conc: 0.3, color: '#eab308', cat: 'muối', hazard: [], hiddenInList: true },
  FeSCN3: { id: 'FeSCN3', vi: 'Phức Sắt(III) thioxianat', en: 'Iron(III) thiocyanate', formula: 'Fe(SCN)3', M: 230, state: 'solution', conc: 0.3, color: '#991b1b', cat: 'muối', hazard: [], hiddenInList: true },
  K2CrO4: { id: 'K2CrO4', vi: 'Kali cromat', en: 'Potassium chromate', formula: 'K2CrO4', M: 194.2, state: 'solution', conc: 0.4, color: '#facc15', cat: 'muối', hazard: [], hiddenInList: true },
  I2_Starch: { id: 'I2_Starch', vi: 'Phức Iot–Tinh bột', en: 'Iodine-Starch complex', formula: 'I2·Tinh bột', M: 415, state: 'solution', conc: 0.3, color: '#1e1b4b', cat: 'huu-co', hazard: [], hiddenInList: true },
  MnSO4: { id: 'MnSO4', vi: 'Mangan(II) sunfat', en: 'Manganese(II) sulfate', formula: 'MnSO4', M: 151, state: 'solution', conc: 0.3, color: '#f8fafc', cat: 'muối', hazard: [], hiddenInList: true },
};

/* ================= REACTION RULES ================= */
const eq = (s) => s;
export const REACTIONS = [
  // ---------- 1. TRUNG HÒA AXIT – BAZƠ (ưu tiên đầu để pH và cân bằng luôn chuẩn) ----------
  {
    id: 'hcl-naoh',
    eqStr: eq('HCl + NaOH → NaCl + H2O'),
    reactants: [{ id: 'HCl', n: 1 }, { id: 'NaOH', n: 1 }],
    products: [{ id: 'NaCl' }],
    obs: { type: 'trung-hoa', text: 'Phản ứng trung hòa tỏa nhiệt nhẹ — dung dịch ấm lên.', tempDelta: 3 },
  },
  {
    id: 'hcl-koh',
    eqStr: eq('HCl + KOH → KCl + H2O'),
    reactants: [{ id: 'HCl', n: 1 }, { id: 'KOH', n: 1 }],
    products: [{ id: 'KCl' }],
    obs: { type: 'trung-hoa', text: 'Trung hòa axit mạnh và bazơ mạnh, tỏa nhiệt nhẹ.', tempDelta: 3 },
  },
  {
    id: 'hcl-baoh2',
    eqStr: eq('2HCl + Ba(OH)2 → BaCl2 + 2H2O'),
    reactants: [{ id: 'HCl', n: 2 }, { id: 'BaOH2', n: 1 }],
    products: [{ id: 'BaCl2' }],
    obs: { type: 'trung-hoa', text: 'Trung hòa HCl bằng Ba(OH)2, tỏa nhiệt nhẹ.', tempDelta: 3 },
  },
  {
    id: 'hcl-caoh2',
    eqStr: eq('2HCl + Ca(OH)2 → CaCl2 + 2H2O'),
    reactants: [{ id: 'HCl', n: 2 }, { id: 'CaOH2', n: 1 }],
    products: [{ id: 'CaCl2' }],
    obs: { type: 'trung-hoa', text: 'Trung hòa HCl bằng nước vôi trong Ca(OH)2.', tempDelta: 3 },
  },
  {
    id: 'hcl-nh3',
    eqStr: eq('HCl + NH3 → NH4Cl'),
    reactants: [{ id: 'HCl', n: 1 }, { id: 'NH3', n: 1 }],
    products: [{ id: 'NH4Cl' }],
    obs: { type: 'trung-hoa', text: 'Trung hòa axit mạnh HCl với bazơ yếu NH3 tạo muối NH4Cl.', tempDelta: 2 },
  },
  {
    id: 'h2so4-naoh',
    eqStr: eq('H2SO4 + 2NaOH → Na2SO4 + 2H2O'),
    reactants: [{ id: 'H2SO4', n: 1 }, { id: 'NaOH', n: 2 }],
    products: [{ id: 'Na2SO4' }],
    obs: { type: 'trung-hoa', text: 'Trung hòa hoàn toàn H2SO4 bằng NaOH, dung dịch nóng lên.', tempDelta: 4 },
  },
  {
    id: 'h2so4-koh',
    eqStr: eq('H2SO4 + 2KOH → K2SO4 + 2H2O'),
    reactants: [{ id: 'H2SO4', n: 1 }, { id: 'KOH', n: 2 }],
    products: [{ id: 'K2SO4' }],
    obs: { type: 'trung-hoa', text: 'Trung hòa hoàn toàn H2SO4 bằng KOH, tỏa nhiệt.', tempDelta: 4 },
  },
  {
    id: 'h2so4-nh3',
    eqStr: eq('H2SO4 + 2NH3 → (NH4)2SO4'),
    reactants: [{ id: 'H2SO4', n: 1 }, { id: 'NH3', n: 2 }],
    products: [{ id: 'NH42SO4' }],
    obs: { type: 'trung-hoa', text: 'Trung hòa H2SO4 bằng dung dịch NH3 tạo muối (NH4)2SO4.', tempDelta: 3 },
  },
  {
    id: 'h2so4-baoh2',
    eqStr: eq('H2SO4 + Ba(OH)2 → BaSO4↓ + 2H2O'),
    reactants: [{ id: 'H2SO4', n: 1 }, { id: 'BaOH2', n: 1 }],
    products: [{ id: 'H2O' }],
    obs: { type: 'kettua', precip: '#f5f7fa', precipFormula: 'BaSO4', turbid: true, text: 'Xuất hiện kết tủa trắng BaSO4 bền trong axit.' },
  },
  {
    id: 'hno3-naoh',
    eqStr: eq('HNO3 + NaOH → NaNO3 + H2O'),
    reactants: [{ id: 'HNO3', n: 1 }, { id: 'NaOH', n: 1 }],
    products: [{ id: 'NaNO3' }],
    obs: { type: 'trung-hoa', text: 'Trung hòa HNO3 bằng NaOH tạo NaNO3, tỏa nhiệt nhẹ.', tempDelta: 3 },
  },
  {
    id: 'hno3-koh',
    eqStr: eq('HNO3 + KOH → KNO3 + H2O'),
    reactants: [{ id: 'HNO3', n: 1 }, { id: 'KOH', n: 1 }],
    products: [{ id: 'KNO3' }],
    obs: { type: 'trung-hoa', text: 'Trung hòa HNO3 bằng KOH tạo KNO3.', tempDelta: 3 },
  },
  {
    id: 'hno3-baoh2',
    eqStr: eq('2HNO3 + Ba(OH)2 → Ba(NO3)2 + 2H2O'),
    reactants: [{ id: 'HNO3', n: 2 }, { id: 'BaOH2', n: 1 }],
    products: [{ id: 'BaNO32' }],
    obs: { type: 'trung-hoa', text: 'Trung hòa HNO3 bằng Ba(OH)2.', tempDelta: 3 },
  },
  {
    id: 'hno3-nh3',
    eqStr: eq('HNO3 + NH3 → NH4NO3'),
    reactants: [{ id: 'HNO3', n: 1 }, { id: 'NH3', n: 1 }],
    products: [{ id: 'NH4NO3' }],
    obs: { type: 'trung-hoa', text: 'Trung hòa HNO3 bằng NH3 tạo NH4NO3.', tempDelta: 2 },
  },
  {
    id: 'ch3cooh-naoh',
    eqStr: eq('CH3COOH + NaOH → CH3COONa + H2O'),
    reactants: [{ id: 'CH3COOH', n: 1 }, { id: 'NaOH', n: 1 }],
    products: [{ id: 'CH3COONa' }],
    obs: { type: 'trung-hoa', text: 'Axit axetic bị trung hòa bởi NaOH tạo muối natri axetat.', tempDelta: 2 },
  },
  {
    id: 'ch3cooh-koh',
    eqStr: eq('CH3COOH + KOH → CH3COOK + H2O'),
    reactants: [{ id: 'CH3COOH', n: 1 }, { id: 'KOH', n: 1 }],
    products: [{ id: 'CH3COONa' }],
    obs: { type: 'trung-hoa', text: 'Axit axetic bị trung hòa bởi KOH.', tempDelta: 2 },
  },

  // ---------- 2. CÂN BẰNG CHUYỂN MÀU ĐẢO CHIỀU Cr2O7²⁻ ⇌ CrO4²⁻ & PHỨC ĐỎ MÁU Fe(SCN)3 ----------
  {
    id: 'fecl3-kscn',
    eqStr: eq('FeCl3 + 3KSCN ⇌ Fe(SCN)3 + 3KCl'),
    reactants: [{ id: 'FeCl3', n: 1 }, { id: 'KSCN', n: 3 }],
    products: [{ id: 'FeSCN3' }],
    obs: { type: 'tao-phuc', text: 'Phản ứng đặc trưng nhận biết Fe³⁺: dung dịch chuyển sang màu ĐỎ MÁU đậm Fe(SCN)3!' },
  },
  {
    id: 'fe2so43-kscn',
    eqStr: eq('Fe2(SO4)3 + 6KSCN ⇌ 2Fe(SCN)3 + 3K2SO4'),
    reactants: [{ id: 'Fe2SO43', n: 1 }, { id: 'KSCN', n: 6 }],
    products: [{ id: 'FeSCN3' }],
    obs: { type: 'tao-phuc', text: 'Ion Fe³⁺ kết hợp SCN⁻ tạo phức đỏ máu Fe(SCN)3 cực nhạy!' },
  },
  {
    id: 'k2cr2o7-naoh',
    eqStr: eq('K2Cr2O7 + 2NaOH → K2CrO4 + Na2CrO4 + H2O'),
    reactants: [{ id: 'K2Cr2O7', n: 1 }, { id: 'NaOH', n: 2 }],
    products: [{ id: 'K2CrO4' }],
    obs: { type: 'chuyen-mau', text: 'Chuyển dịch cân bằng trong kiềm: dung dịch màu DA CAM (Cr2O7²⁻) chuyển sang VÀNG CHANH (CrO4²⁻)!' },
  },
  {
    id: 'k2cr2o7-koh',
    eqStr: eq('K2Cr2O7 + 2KOH → 2K2CrO4 + H2O'),
    reactants: [{ id: 'K2Cr2O7', n: 1 }, { id: 'KOH', n: 2 }],
    products: [{ id: 'K2CrO4' }],
    obs: { type: 'chuyen-mau', text: 'Dung dịch đicromat màu DA CAM chuyển sang cromat màu VÀNG CHANH!' },
  },
  {
    id: 'k2cro4-h2so4',
    eqStr: eq('2K2CrO4 + H2SO4 → K2Cr2O7 + K2SO4 + H2O'),
    reactants: [{ id: 'K2CrO4', n: 2 }, { id: 'H2SO4', n: 1 }],
    products: [{ id: 'K2Cr2O7' }],
    obs: { type: 'chuyen-mau', text: 'Chuyển dịch cân bằng trong axit: dung dịch VÀNG CHANH (CrO4²⁻) chuyển ngược về DA CAM (Cr2O7²⁻)!' },
  },
  {
    id: 'k2cro4-hcl',
    eqStr: eq('2K2CrO4 + 2HCl → K2Cr2O7 + 2KCl + H2O'),
    reactants: [{ id: 'K2CrO4', n: 2 }, { id: 'HCl', n: 2 }],
    products: [{ id: 'K2Cr2O7' }],
    obs: { type: 'chuyen-mau', text: 'Trong môi trường HCl, ion CrO4²⁻ (vàng) chuyển ngược về Cr2O7²⁻ (da cam)!' },
  },

  // ---------- 3. PHẢN ỨNG KẾT TỦA HIĐROXIT, SUNFAT, HALOGENUA, SUNFUA, CACBONAT ----------
  {
    id: 'cuso4-naoh',
    eqStr: eq('CuSO4 + 2NaOH → Cu(OH)2↓ + Na2SO4'),
    reactants: [{ id: 'CuSO4', n: 1 }, { id: 'NaOH', n: 2 }],
    products: [{ id: 'Na2SO4' }],
    obs: { type: 'kettua', precip: '#38a3f1', precipFormula: 'Cu(OH)2', text: 'Xuất hiện kết tủa xanh lam Cu(OH)2.' },
  },
  {
    id: 'cuso4-koh',
    eqStr: eq('CuSO4 + 2KOH → Cu(OH)2↓ + K2SO4'),
    reactants: [{ id: 'CuSO4', n: 1 }, { id: 'KOH', n: 2 }],
    products: [{ id: 'K2SO4' }],
    obs: { type: 'kettua', precip: '#38a3f1', precipFormula: 'Cu(OH)2', text: 'Xuất hiện kết tủa xanh lam Cu(OH)2.' },
  },
  {
    id: 'cuso4-baoh2',
    eqStr: eq('CuSO4 + Ba(OH)2 → BaSO4↓ + Cu(OH)2↓'),
    reactants: [{ id: 'CuSO4', n: 1 }, { id: 'BaOH2', n: 1 }],
    products: [{ id: 'H2O' }],
    obs: { type: 'kettua', precip: '#60a5fa', precipFormula: 'Cu(OH)2', turbid: true, extraPrecip: { color: '#f5f7fa', formula: 'BaSO4' }, text: 'Tạo đồng thời 2 kết tủa: trắng BaSO4 và xanh lam Cu(OH)2!' },
  },
  {
    id: 'cuso4-nh3',
    eqStr: eq('CuSO4 + 2NH3 + 2H2O → Cu(OH)2↓ + (NH4)2SO4'),
    reactants: [{ id: 'CuSO4', n: 1 }, { id: 'NH3', n: 2 }],
    products: [{ id: 'NH42SO4' }],
    obs: { type: 'kettua', precip: '#38a3f1', precipFormula: 'Cu(OH)2', text: 'Tạo kết tủa xanh lam Cu(OH)2 (sẽ tan thành phức xanh thẫm nếu thêm NH3 dư).' },
  },
  {
    id: 'alcl3-naoh',
    eqStr: eq('AlCl3 + 3NaOH → Al(OH)3↓ + 3NaCl'),
    reactants: [{ id: 'AlCl3', n: 1 }, { id: 'NaOH', n: 3 }],
    products: [{ id: 'NaCl' }],
    obs: { type: 'kettua', precip: '#e2e8f0', precipFormula: 'Al(OH)3', turbid: true, text: 'Xuất hiện kết tủa keo trắng Al(OH)3 (lưỡng tính — tan trong cả kiềm dư và axit).' },
  },
  {
    id: 'alcl3-koh',
    eqStr: eq('AlCl3 + 3KOH → Al(OH)3↓ + 3KCl'),
    reactants: [{ id: 'AlCl3', n: 1 }, { id: 'KOH', n: 3 }],
    products: [{ id: 'KCl' }],
    obs: { type: 'kettua', precip: '#e2e8f0', precipFormula: 'Al(OH)3', turbid: true, text: 'Xuất hiện kết tủa keo trắng Al(OH)3.' },
  },
  {
    id: 'alcl3-nh3',
    eqStr: eq('AlCl3 + 3NH3 + 3H2O → Al(OH)3↓ + 3NH4Cl'),
    reactants: [{ id: 'AlCl3', n: 1 }, { id: 'NH3', n: 3 }],
    products: [{ id: 'NH4Cl' }],
    obs: { type: 'kettua', precip: '#e2e8f0', precipFormula: 'Al(OH)3', turbid: true, text: 'Kết tủa keo trắng Al(OH)3 bền, không tan trong NH3 dư.' },
  },
  {
    id: 'fecl3-naoh',
    eqStr: eq('FeCl3 + 3NaOH → Fe(OH)3↓ + 3NaCl'),
    reactants: [{ id: 'FeCl3', n: 1 }, { id: 'NaOH', n: 3 }],
    products: [{ id: 'NaCl' }],
    obs: { type: 'kettua', precip: '#a0522d', precipFormula: 'Fe(OH)3', text: 'Xuất hiện kết tủa nâu đỏ Fe(OH)3.' },
  },
  {
    id: 'fecl3-koh',
    eqStr: eq('FeCl3 + 3KOH → Fe(OH)3↓ + 3KCl'),
    reactants: [{ id: 'FeCl3', n: 1 }, { id: 'KOH', n: 3 }],
    products: [{ id: 'KCl' }],
    obs: { type: 'kettua', precip: '#a0522d', precipFormula: 'Fe(OH)3', text: 'Xuất hiện kết tủa nâu đỏ Fe(OH)3.' },
  },
  {
    id: 'fecl3-nh3',
    eqStr: eq('FeCl3 + 3NH3 + 3H2O → Fe(OH)3↓ + 3NH4Cl'),
    reactants: [{ id: 'FeCl3', n: 1 }, { id: 'NH3', n: 3 }],
    products: [{ id: 'NH4Cl' }],
    obs: { type: 'kettua', precip: '#a0522d', precipFormula: 'Fe(OH)3', text: 'Xuất hiện kết tủa nâu đỏ Fe(OH)3.' },
  },
  {
    id: 'feso4-naoh',
    eqStr: eq('FeSO4 + 2NaOH → Fe(OH)2↓ + Na2SO4'),
    reactants: [{ id: 'FeSO4', n: 1 }, { id: 'NaOH', n: 2 }],
    products: [{ id: 'Na2SO4' }],
    obs: { type: 'kettua', precip: '#bbf7d0', precipFormula: 'Fe(OH)2', text: 'Xuất hiện kết tủa trắng xanh Fe(OH)2 (thêm H2O2 sẽ bị oxi hóa sang Fe(OH)3 nâu đỏ).' },
  },
  {
    id: 'feso4-koh',
    eqStr: eq('FeSO4 + 2KOH → Fe(OH)2↓ + K2SO4'),
    reactants: [{ id: 'FeSO4', n: 1 }, { id: 'KOH', n: 2 }],
    products: [{ id: 'K2SO4' }],
    obs: { type: 'kettua', precip: '#bbf7d0', precipFormula: 'Fe(OH)2', text: 'Xuất hiện kết tủa trắng xanh Fe(OH)2.' },
  },
  {
    id: 'feso4-nh3',
    eqStr: eq('FeSO4 + 2NH3 + 2H2O → Fe(OH)2↓ + (NH4)2SO4'),
    reactants: [{ id: 'FeSO4', n: 1 }, { id: 'NH3', n: 2 }],
    products: [{ id: 'NH42SO4' }],
    obs: { type: 'kettua', precip: '#bbf7d0', precipFormula: 'Fe(OH)2', text: 'Xuất hiện kết tủa trắng xanh Fe(OH)2.' },
  },
  {
    id: 'bacl2-h2so4',
    eqStr: eq('BaCl2 + H2SO4 → BaSO4↓ + 2HCl'),
    reactants: [{ id: 'BaCl2', n: 1 }, { id: 'H2SO4', n: 1 }],
    products: [{ id: 'HCl' }],
    obs: { type: 'kettua', precip: '#f5f7fa', precipFormula: 'BaSO4', turbid: true, text: 'Xuất hiện kết tủa trắng đục BaSO4 — không tan trong axit.' },
  },
  {
    id: 'bacl2-cuso4',
    eqStr: eq('BaCl2 + CuSO4 → BaSO4↓ + CuCl2'),
    reactants: [{ id: 'BaCl2', n: 1 }, { id: 'CuSO4', n: 1 }],
    products: [{ id: 'CuCl2' }],
    obs: { type: 'kettua', precip: '#f5f7fa', precipFormula: 'BaSO4', turbid: true, text: 'Kết tủa trắng BaSO4; dung dịch vẫn có màu xanh của ion Cu²⁺ (CuCl2).' },
  },
  {
    id: 'bacl2-feso4',
    eqStr: eq('BaCl2 + FeSO4 → BaSO4↓ + FeCl2'),
    reactants: [{ id: 'BaCl2', n: 1 }, { id: 'FeSO4', n: 1 }],
    products: [{ id: 'FeCl2' }],
    obs: { type: 'kettua', precip: '#f5f7fa', precipFormula: 'BaSO4', turbid: true, text: 'Xuất hiện kết tủa trắng BaSO4 bền.' },
  },
  {
    id: 'bacl2-na2co3',
    eqStr: eq('BaCl2 + Na2CO3 → BaCO3↓ + 2NaCl'),
    reactants: [{ id: 'BaCl2', n: 1 }, { id: 'Na2CO3', n: 1 }],
    products: [{ id: 'NaCl' }],
    obs: { type: 'kettua', precip: '#f8fafc', precipFormula: 'BaCO3', turbid: true, text: 'Xuất hiện kết tủa trắng BaCO3 (tan trong axit giải phóng CO2).' },
  },
  {
    id: 'caoh2-na2co3',
    eqStr: eq('Ca(OH)2 + Na2CO3 → CaCO3↓ + 2NaOH'),
    reactants: [{ id: 'CaOH2', n: 1 }, { id: 'Na2CO3', n: 1 }],
    products: [{ id: 'NaOH' }],
    obs: { type: 'kettua', precip: '#f8fafc', precipFormula: 'CaCO3', turbid: true, text: 'Nước vôi trong hóa đục trắng do xuất hiện kết tủa CaCO3↓.' },
  },
  {
    id: 'baoh2-na2co3',
    eqStr: eq('Ba(OH)2 + Na2CO3 → BaCO3↓ + 2NaOH'),
    reactants: [{ id: 'BaOH2', n: 1 }, { id: 'Na2CO3', n: 1 }],
    products: [{ id: 'NaOH' }],
    obs: { type: 'kettua', precip: '#f8fafc', precipFormula: 'BaCO3', turbid: true, text: 'Xuất hiện kết tủa trắng đục BaCO3↓.' },
  },

  // — Bộ nhận biết ion halogenua (Cl⁻ trắng, Br⁻ vàng nhạt, I⁻ vàng đậm) —
  {
    id: 'agno3-nacl',
    eqStr: eq('AgNO3 + NaCl → AgCl↓ + NaNO3'),
    reactants: [{ id: 'AgNO3', n: 1 }, { id: 'NaCl', n: 1 }],
    products: [{ id: 'NaNO3' }],
    obs: { type: 'kettua', precip: '#f8fafc', precipFormula: 'AgCl', turbid: true, text: 'Kết tủa trắng AgCl — dùng nhận diện ion Cl⁻.' },
  },
  {
    id: 'agno3-hcl',
    eqStr: eq('AgNO3 + HCl → AgCl↓ + HNO3'),
    reactants: [{ id: 'AgNO3', n: 1 }, { id: 'HCl', n: 1 }],
    products: [{ id: 'HNO3' }],
    obs: { type: 'kettua', precip: '#f8fafc', precipFormula: 'AgCl', turbid: true, text: 'Xuất hiện kết tủa trắng AgCl bền trong axit.' },
  },
  {
    id: 'agno3-bacl2',
    eqStr: eq('2AgNO3 + BaCl2 → 2AgCl↓ + Ba(NO3)2'),
    reactants: [{ id: 'AgNO3', n: 2 }, { id: 'BaCl2', n: 1 }],
    products: [{ id: 'BaNO32' }],
    obs: { type: 'kettua', precip: '#f8fafc', precipFormula: 'AgCl', turbid: true, text: 'Xuất hiện kết tủa trắng AgCl.' },
  },
  {
    id: 'agno3-fecl3',
    eqStr: eq('3AgNO3 + FeCl3 → 3AgCl↓ + Fe(NO3)3'),
    reactants: [{ id: 'AgNO3', n: 3 }, { id: 'FeCl3', n: 1 }],
    products: [{ id: 'Fe2SO43' }],
    obs: { type: 'kettua', precip: '#f8fafc', precipFormula: 'AgCl', turbid: true, text: 'Xuất hiện kết tủa trắng AgCl.' },
  },
  {
    id: 'agno3-alcl3',
    eqStr: eq('3AgNO3 + AlCl3 → 3AgCl↓ + Al(NO3)3'),
    reactants: [{ id: 'AgNO3', n: 3 }, { id: 'AlCl3', n: 1 }],
    products: [{ id: 'NaNO3' }],
    obs: { type: 'kettua', precip: '#f8fafc', precipFormula: 'AgCl', turbid: true, text: 'Xuất hiện kết tủa trắng AgCl.' },
  },
  {
    id: 'agno3-nabr',
    eqStr: eq('AgNO3 + NaBr → AgBr↓ + NaNO3'),
    reactants: [{ id: 'AgNO3', n: 1 }, { id: 'NaBr', n: 1 }],
    products: [{ id: 'NaNO3' }],
    obs: { type: 'kettua', precip: '#fef08a', precipFormula: 'AgBr', turbid: true, text: 'Xuất hiện kết tủa VÀNG NHẠT AgBr — nhận biết ion Br⁻.' },
  },
  {
    id: 'agno3-ki',
    eqStr: eq('AgNO3 + KI → AgI↓ + KNO3'),
    reactants: [{ id: 'AgNO3', n: 1 }, { id: 'KI', n: 1 }],
    products: [{ id: 'KNO3' }],
    obs: { type: 'kettua', precip: '#facc15', precipFormula: 'AgI', turbid: true, text: 'Xuất hiện kết tủa VÀNG ĐẬM AgI — nhận biết ion I⁻.' },
  },

  // — Phản ứng của Pb(NO3)2 & Na2S & Na2S2O3 —
  {
    id: 'pbno32-ki',
    eqStr: eq('Pb(NO3)2 + 2KI → PbI2↓ + 2KNO3'),
    reactants: [{ id: 'PbNO32', n: 1 }, { id: 'KI', n: 2 }],
    products: [{ id: 'KNO3' }],
    obs: { type: 'kettua', precip: '#eab308', precipFormula: 'PbI2', text: 'Hiệu ứng Mưa Vàng: tinh thể lục giác vàng lấp lánh PbI2 xuất hiện ngay lập tức!' },
  },
  {
    id: 'pbno32-hcl',
    eqStr: eq('Pb(NO3)2 + 2HCl → PbCl2↓ + 2HNO3'),
    reactants: [{ id: 'PbNO32', n: 1 }, { id: 'HCl', n: 2 }],
    products: [{ id: 'HNO3' }],
    obs: { type: 'kettua', precip: '#f8fafc', precipFormula: 'PbCl2', turbid: true, text: 'Xuất hiện kết tủa trắng PbCl2.' },
  },
  {
    id: 'pbno32-h2so4',
    eqStr: eq('Pb(NO3)2 + H2SO4 → PbSO4↓ + 2HNO3'),
    reactants: [{ id: 'PbNO32', n: 1 }, { id: 'H2SO4', n: 1 }],
    products: [{ id: 'HNO3' }],
    obs: { type: 'kettua', precip: '#f5f7fa', precipFormula: 'PbSO4', turbid: true, text: 'Xuất hiện kết tủa trắng bền PbSO4.' },
  },
  {
    id: 'pbno32-naoh',
    eqStr: eq('Pb(NO3)2 + 2NaOH → Pb(OH)2↓ + 2NaNO3'),
    reactants: [{ id: 'PbNO32', n: 1 }, { id: 'NaOH', n: 2 }],
    products: [{ id: 'NaNO3' }],
    obs: { type: 'kettua', precip: '#f1f5f9', precipFormula: 'Pb(OH)2', turbid: true, text: 'Xuất hiện kết tủa trắng Pb(OH)2 (lưỡng tính — tan trong NaOH dư).' },
  },
  {
    id: 'cuso4-na2s',
    eqStr: eq('CuSO4 + Na2S → CuS↓ + Na2SO4'),
    reactants: [{ id: 'CuSO4', n: 1 }, { id: 'Na2S', n: 1 }],
    products: [{ id: 'Na2SO4' }],
    obs: { type: 'kettua', precip: '#18181b', precipFormula: 'CuS', text: 'Xuất hiện kết tủa ĐEN TUYỀN CuS không tan trong axit loãng!' },
  },
  {
    id: 'pbno32-na2s',
    eqStr: eq('Pb(NO3)2 + Na2S → PbS↓ + 2NaNO3'),
    reactants: [{ id: 'PbNO32', n: 1 }, { id: 'Na2S', n: 1 }],
    products: [{ id: 'NaNO3' }],
    obs: { type: 'kettua', precip: '#18181b', precipFormula: 'PbS', text: 'Xuất hiện kết tủa ĐEN TUYỀN PbS rất bền.' },
  },
  {
    id: 'agno3-na2s',
    eqStr: eq('2AgNO3 + Na2S → Ag2S↓ + 2NaNO3'),
    reactants: [{ id: 'AgNO3', n: 2 }, { id: 'Na2S', n: 1 }],
    products: [{ id: 'NaNO3' }],
    obs: { type: 'kettua', precip: '#18181b', precipFormula: 'Ag2S', text: 'Xuất hiện kết tủa đen Ag2S.' },
  },
  {
    id: 'na2s-hcl',
    eqStr: eq('Na2S + 2HCl → 2NaCl + H2S↑'),
    reactants: [{ id: 'Na2S', n: 1 }, { id: 'HCl', n: 2 }],
    products: [{ id: 'NaCl' }],
    obs: { type: 'khi', gas: 'H2S', text: 'Thoát khí H2S không màu (mùi trứng thối đặc trưng — làm việc dưới tủ hút!).' },
  },
  {
    id: 'na2s2o3-hcl',
    eqStr: eq('Na2S2O3 + 2HCl → 2NaCl + S↓ + SO2↑ + H2O'),
    reactants: [{ id: 'Na2S2O3', n: 1 }, { id: 'HCl', n: 2 }],
    products: [{ id: 'NaCl' }],
    obs: { type: 'kettua', precip: '#fef08a', precipFormula: 'S', turbid: true, gas: 'SO2', text: 'Thí nghiệm tốc độ phản ứng: dung dịch vẩn đục vàng nhạt do kết tủa lưu huỳnh S↓ và có mùi hắc SO2↑.' },
  },

  // ---------- 4. OXI HÓA – KHỬ & XÚC TÁC ----------
  {
    id: 'kmno4-feso4',
    eqStr: eq('10FeSO4 + 2KMnO4 + 8H2SO4 → 5Fe2(SO4)3 + 2MnSO4 + K2SO4 + 8H2O'),
    reactants: [{ id: 'FeSO4', n: 5 }, { id: 'KMnO4', n: 1 }, { id: 'H2SO4', n: 4 }],
    products: [{ id: 'Fe2SO43' }],
    obs: { type: 'oxi-hoa', text: 'Dung dịch thuốc tím KMnO4 mất màu tím, chuyển sang vàng nhạt của Fe³⁺.', tempDelta: 3 },
  },
  {
    id: 'kmno4-h2o2-h2so4',
    eqStr: eq('2KMnO4 + 5H2O2 + 3H2SO4 → 2MnSO4 + K2SO4 + 5O2↑ + 8H2O'),
    reactants: [{ id: 'KMnO4', n: 2 }, { id: 'H2O2', n: 5 }, { id: 'H2SO4', n: 3 }],
    products: [{ id: 'MnSO4' }],
    obs: { type: 'khi', gas: 'O2', text: 'Thuốc tím KMnO4 mất màu hoàn toàn đồng thời sủi bọt khí O2 dữ dội!', tempDelta: 6 },
  },
  {
    id: 'fecl3-ki',
    eqStr: eq('2FeCl3 + 2KI → 2FeCl2 + I2 + 2KCl'),
    reactants: [{ id: 'FeCl3', n: 2 }, { id: 'KI', n: 2 }],
    products: [{ id: 'I2' }, { id: 'FeCl2' }],
    obs: { type: 'oxi-hoa', text: 'Fe³⁺ oxi hóa I⁻ thành I2 làm dung dịch chuyển màu nâu cam đậm (thêm hồ tinh bột sẽ hóa xanh tím!).' },
  },
  {
    id: 'h2o2-mno2',
    eqStr: eq('2H2O2 →(MnO2) 2H2O + O2↑'),
    reactants: [{ id: 'H2O2', n: 2 }, { id: 'MnO2', n: 1, catalyst: true }],
    products: [{ id: 'H2O' }],
    obs: { type: 'khi', gas: 'O2', text: 'MnO2 xúc tác (không bị tiêu hao) phân hủy H2O2 giải phóng dòng khí O2 sủi bọt dữ dội, tỏa nhiệt mạnh.', tempDelta: 12 },
  },

  // ---------- 5. MUỐI CACBONAT + AXIT (SỦI KHÍ CO2) ----------
  {
    id: 'na2co3-hcl',
    eqStr: eq('Na2CO3 + 2HCl → 2NaCl + H2O + CO2↑'),
    reactants: [{ id: 'Na2CO3', n: 1 }, { id: 'HCl', n: 2 }],
    products: [{ id: 'NaCl' }],
    obs: { type: 'khi', gas: 'CO2', text: 'Sủi bọt khí CO2 không màu.' },
  },
  {
    id: 'na2co3-h2so4',
    eqStr: eq('Na2CO3 + H2SO4 → Na2SO4 + H2O + CO2↑'),
    reactants: [{ id: 'Na2CO3', n: 1 }, { id: 'H2SO4', n: 1 }],
    products: [{ id: 'Na2SO4' }],
    obs: { type: 'khi', gas: 'CO2', text: 'Sủi bọt khí CO2 mạnh.' },
  },
  {
    id: 'na2co3-hno3',
    eqStr: eq('Na2CO3 + 2HNO3 → 2NaNO3 + H2O + CO2↑'),
    reactants: [{ id: 'Na2CO3', n: 1 }, { id: 'HNO3', n: 2 }],
    products: [{ id: 'NaNO3' }],
    obs: { type: 'khi', gas: 'CO2', text: 'Sủi bọt khí CO2 không màu.' },
  },
  {
    id: 'na2co3-ch3cooh',
    eqStr: eq('Na2CO3 + 2CH3COOH → 2CH3COONa + H2O + CO2↑'),
    reactants: [{ id: 'Na2CO3', n: 1 }, { id: 'CH3COOH', n: 2 }],
    products: [{ id: 'CH3COONa' }],
    obs: { type: 'khi', gas: 'CO2', text: 'Giấm ăn phản ứng với Na2CO3 sủi bọt khí CO2.' },
  },
  {
    id: 'nahco3-hcl',
    eqStr: eq('NaHCO3 + HCl → NaCl + H2O + CO2↑'),
    reactants: [{ id: 'NaHCO3', n: 1 }, { id: 'HCl', n: 1 }],
    products: [{ id: 'NaCl' }],
    obs: { type: 'khi', gas: 'CO2', text: 'Sủi bọt khí CO2 mạnh mẽ (phản ứng axit – muối hiđrocacbonat).' },
  },
  {
    id: 'nahco3-h2so4',
    eqStr: eq('2NaHCO3 + H2SO4 → Na2SO4 + 2H2O + 2CO2↑'),
    reactants: [{ id: 'NaHCO3', n: 2 }, { id: 'H2SO4', n: 1 }],
    products: [{ id: 'Na2SO4' }],
    obs: { type: 'khi', gas: 'CO2', text: 'Sủi bọt khí CO2 mạnh.' },
  },
  {
    id: 'nahco3-ch3cooh',
    eqStr: eq('NaHCO3 + CH3COOH → CH3COONa + H2O + CO2↑'),
    reactants: [{ id: 'NaHCO3', n: 1 }, { id: 'CH3COOH', n: 1 }],
    products: [{ id: 'CH3COONa' }],
    obs: { type: 'khi', gas: 'CO2', text: 'Hiệu ứng Núi Lửa: giấm ăn phản ứng với baking soda giải phóng khí CO2 dồi dào.' },
  },
  {
    id: 'caco3-hcl',
    eqStr: eq('CaCO3 + 2HCl → CaCl2 + H2O + CO2↑'),
    reactants: [{ id: 'CaCO3', n: 1 }, { id: 'HCl', n: 2 }],
    products: [{ id: 'CaCl2' }],
    obs: { type: 'khi', gas: 'CO2', text: 'Đá vôi tan dần, sủi bọt khí CO2.' },
  },
  {
    id: 'caco3-hno3',
    eqStr: eq('CaCO3 + 2HNO3 → Ca(NO3)2 + H2O + CO2↑'),
    reactants: [{ id: 'CaCO3', n: 1 }, { id: 'HNO3', n: 2 }],
    products: [{ id: 'CaCl2' }],
    obs: { type: 'khi', gas: 'CO2', text: 'Đá vôi tan dần trong HNO3, sủi bọt khí CO2.' },
  },
  {
    id: 'caco3-ch3cooh',
    eqStr: eq('CaCO3 + 2CH3COOH → (CH3COO)2Ca + H2O + CO2↑'),
    reactants: [{ id: 'CaCO3', n: 1 }, { id: 'CH3COOH', n: 2 }],
    products: [{ id: 'CH3COONa' }],
    obs: { type: 'khi', gas: 'CO2', text: 'Đá vôi tan chậm trong giấm ăn, sủi bọt khí CO2.' },
  },

  // ---------- 6. KIM LOẠI + NƯỚC / AXIT / KIỀM / MUỐI ----------
  {
    id: 'na-h2o',
    eqStr: eq('2Na + 2H2O → 2NaOH + H2↑'),
    reactants: [{ id: 'Na', n: 1 }, { id: 'H2O', n: 1 }],
    products: [{ id: 'NaOH' }],
    obs: { type: 'natri-nuoc', gas: 'H2', tempDelta: 18, text: 'Mẩu Natri nóng chảy thành giọt cầu chạy nhanh trên mặt nước, bốc khói, tóe tia lửa và tạo dung dịch kiềm NaOH!' },
  },
  {
    id: 'mg-hcl',
    eqStr: eq('Mg + 2HCl → MgCl2 + H2↑'),
    reactants: [{ id: 'Mg_ribbon', n: 1 }, { id: 'HCl', n: 2 }],
    products: [{ id: 'MgCl2' }],
    obs: { type: 'khi', gas: 'H2', text: 'Băng magie tan rất nhanh, sủi bọt khí H2 mạnh, tỏa nhiệt.', tempDelta: 6 },
  },
  {
    id: 'mg-h2so4',
    eqStr: eq('Mg + H2SO4 → MgSO4 + H2↑'),
    reactants: [{ id: 'Mg_ribbon', n: 1 }, { id: 'H2SO4', n: 1 }],
    products: [{ id: 'MgSO4' }],
    obs: { type: 'khi', gas: 'H2', text: 'Băng magie tan nhanh trong H2SO4 loãng, sủi bọt khí H2 mạnh.', tempDelta: 6 },
  },
  {
    id: 'al-hcl',
    eqStr: eq('2Al + 6HCl → 2AlCl3 + 3H2↑'),
    reactants: [{ id: 'Al_foil', n: 2 }, { id: 'HCl', n: 6 }],
    products: [{ id: 'AlCl3' }],
    obs: { type: 'khi', gas: 'H2', text: 'Lá nhôm tan dần trong HCl, giải phóng khí H2 và tỏa nhiệt.', tempDelta: 5 },
  },
  {
    id: 'al-h2so4',
    eqStr: eq('2Al + 3H2SO4 → Al2(SO4)3 + 3H2↑'),
    reactants: [{ id: 'Al_foil', n: 2 }, { id: 'H2SO4', n: 3 }],
    products: [{ id: 'AlCl3' }],
    obs: { type: 'khi', gas: 'H2', text: 'Lá nhôm tan trong H2SO4 loãng, sủi bọt khí H2.', tempDelta: 5 },
  },
  {
    id: 'al-naoh',
    eqStr: eq('2Al + 2NaOH + 2H2O → 2NaAlO2 + 3H2↑'),
    reactants: [{ id: 'Al_foil', n: 1 }, { id: 'NaOH', n: 1 }],
    products: [{ id: 'NaAlO2' }],
    obs: { type: 'khi', gas: 'H2', text: 'Lá nhôm tan dần trong dung dịch kiềm NaOH, sủi bọt khí H2.', tempDelta: 4 },
  },
  {
    id: 'al-koh',
    eqStr: eq('2Al + 2KOH + 2H2O → 2KAlO2 + 3H2↑'),
    reactants: [{ id: 'Al_foil', n: 1 }, { id: 'KOH', n: 1 }],
    products: [{ id: 'NaAlO2' }],
    obs: { type: 'khi', gas: 'H2', text: 'Lá nhôm tan dần trong dung dịch kiềm KOH, sủi bọt khí H2.', tempDelta: 4 },
  },
  {
    id: 'zn-hcl',
    eqStr: eq('Zn + 2HCl → ZnCl2 + H2↑'),
    reactants: [{ id: 'Zn_gran', n: 1 }, { id: 'HCl', n: 2 }],
    products: [{ id: 'ZnCl2' }],
    obs: { type: 'khi', gas: 'H2', text: 'Kẽm tan dần, sủi bọt khí H2 không màu.', tempDelta: 3 },
  },
  {
    id: 'zn-h2so4',
    eqStr: eq('Zn + H2SO4 → ZnSO4 + H2↑'),
    reactants: [{ id: 'Zn_gran', n: 1 }, { id: 'H2SO4', n: 1 }],
    products: [{ id: 'ZnSO4' }],
    obs: { type: 'khi', gas: 'H2', text: 'Kẽm tan trong H2SO4 loãng, sủi bọt khí H2 đều đặn.', tempDelta: 3 },
  },
  {
    id: 'fe-hcl',
    eqStr: eq('Fe + 2HCl → FeCl2 + H2↑'),
    reactants: [{ id: 'Fe_nail', n: 1 }, { id: 'HCl', n: 2 }],
    products: [{ id: 'FeCl2' }],
    obs: { type: 'khi', gas: 'H2', text: 'Đinh sắt tan chậm, sủi bọt khí H2, dung dịch chuyển lục nhạt FeCl2.', tempDelta: 2 },
  },
  {
    id: 'fe-h2so4',
    eqStr: eq('Fe + H2SO4 → FeSO4 + H2↑'),
    reactants: [{ id: 'Fe_nail', n: 1 }, { id: 'H2SO4', n: 1 }],
    products: [{ id: 'FeSO4' }],
    obs: { type: 'khi', gas: 'H2', text: 'Sắt tan trong H2SO4 loãng tạo dung dịch FeSO4 lục nhạt và khí H2↑.', tempDelta: 2 },
  },
  {
    id: 'fe-cuso4',
    eqStr: eq('Fe + CuSO4 → FeSO4 + Cu↓'),
    reactants: [{ id: 'Fe_nail', n: 1 }, { id: 'CuSO4', n: 1 }],
    products: [{ id: 'FeSO4' }],
    obs: { type: 'ket-bam', precip: '#a3552f', precipFormula: 'Cu', text: 'Lớp đồng đỏ nâu bám vào đinh sắt; màu xanh của dung dịch nhạt dần.' },
  },
  {
    id: 'zn-cuso4',
    eqStr: eq('Zn + CuSO4 → ZnSO4 + Cu↓'),
    reactants: [{ id: 'Zn_gran', n: 1 }, { id: 'CuSO4', n: 1 }],
    products: [{ id: 'ZnSO4' }],
    obs: { type: 'ket-bam', precip: '#a3552f', precipFormula: 'Cu', text: 'Lớp đồng đỏ nâu bám vào kẽm; màu xanh của dung dịch nhạt dần.' },
  },
  {
    id: 'fe-agno3',
    eqStr: eq('Fe + 2AgNO3 → Fe(NO3)2 + 2Ag↓'),
    reactants: [{ id: 'Fe_nail', n: 1 }, { id: 'AgNO3', n: 2 }],
    products: [{ id: 'FeCl2' }],
    obs: { type: 'ket-bam', precip: '#cbd5e1', precipFormula: 'Ag', text: 'Tinh thể bạc trắng sáng bám lên đinh sắt.' },
  },
  {
    id: 'zn-agno3',
    eqStr: eq('Zn + 2AgNO3 → Zn(NO3)2 + 2Ag↓'),
    reactants: [{ id: 'Zn_gran', n: 1 }, { id: 'AgNO3', n: 2 }],
    products: [{ id: 'ZnCl2' }],
    obs: { type: 'ket-bam', precip: '#cbd5e1', precipFormula: 'Ag', text: 'Tinh thể bạc trắng lấp lánh bám lên hạt kẽm.' },
  },
  {
    id: 'cu-agno3',
    eqStr: eq('Cu + 2AgNO3 → Cu(NO3)2 + 2Ag↓'),
    reactants: [{ id: 'Cu_wire', n: 1 }, { id: 'AgNO3', n: 2 }],
    products: [{ id: 'CuNO32' }],
    obs: { type: 'ket-bam', precip: '#cbd5e1', precipFormula: 'Ag', text: 'Tinh thể bạc trắng sáng bám lên dây đồng; dung dịch chuyển dần sang màu xanh lam Cu²⁺.' },
  },
  {
    id: 'cu-hno3-conc',
    eqStr: eq('Cu + 4HNO3(đặc) → Cu(NO3)2 + 2NO2↑ + 2H2O'),
    reactants: [{ id: 'Cu_wire', n: 1 }, { id: 'HNO3_conc', n: 4 }],
    products: [{ id: 'CuNO32' }],
    obs: { type: 'khi', gas: 'NO2', text: 'Đồng tan mạnh trong HNO3 đặc tạo dung dịch xanh lam Cu(NO3)2 và luồng khí NO2 màu NÂU ĐỎ đặc trưng!', tempDelta: 8 },
  },
  {
    id: 'cu-hno3',
    eqStr: eq('3Cu + 8HNO3(loãng) → 3Cu(NO3)2 + 2NO↑ + 4H2O (NO + O2 → NO2 nâu)'),
    reactants: [{ id: 'Cu_wire', n: 3 }, { id: 'HNO3', n: 8 }],
    products: [{ id: 'CuNO32' }],
    obs: { type: 'khi', gas: 'NO2', text: 'Đồng tan trong HNO3 loãng tạo dung dịch xanh lam và khí NO không màu hóa nâu đỏ (NO2) khi gặp không khí ở miệng cốc!', tempDelta: 4 },
  },

  // ---------- 7. HÓA HỮU CƠ THPT (TINH BỘT, PHENOL, RẮN ĐEN CACBON, TOLLENS) ----------
  {
    id: 'i2-starch',
    eqStr: eq('I2 + (C6H10O5)n → Phức xanh tím đậm'),
    reactants: [{ id: 'I2', n: 1 }, { id: 'Starch', n: 1 }],
    products: [{ id: 'I2_Starch' }],
    obs: { type: 'tao-phuc', text: 'Hồ tinh bột hấp phụ phân tử I2 tạo phức màu XANH TÍM ĐẬM đặc trưng.' },
  },
  {
    id: 'phenol-br2',
    eqStr: eq('C6H5OH + 3Br2 → C6H2Br3OH↓ + 3HBr'),
    reactants: [{ id: 'Phenol', n: 1 }, { id: 'Br2', n: 3 }],
    products: [{ id: 'HCl' }],
    obs: { type: 'kettua', precip: '#f8fafc', precipFormula: 'C6H2Br3OH', turbid: true, text: 'Phenol làm mất màu nước Brom ngay lập tức và tạo kết tủa trắng 2,4,6-tribromophenol↓!' },
  },
  {
    id: 'sucrose-h2so4-conc',
    eqStr: eq('C12H22O11 →(H2SO4 đặc) 12C↓ + 11H2O (+ CO2↑, SO2↑)'),
    reactants: [{ id: 'Sucrose', n: 1 }, { id: 'H2SO4_conc', n: 2 }],
    products: [{ id: 'H2O' }],
    obs: { type: 'than-hoa', precip: '#111827', precipFormula: 'C', gas: 'SO2', tempDelta: 36, text: 'Hiệu ứng Rắn Đen Cacbon: H2SO4 đặc hút nước than hóa đường ăn thành cột than đen xốp dâng trào, tỏa nhiệt rất mạnh!' },
  },
  {
    id: 'agno3-nh3-tollens',
    eqStr: eq('AgNO3 + 3NH3 + H2O → [Ag(NH3)2]OH + NH4NO3'),
    reactants: [{ id: 'AgNO3', n: 1 }, { id: 'NH3', n: 2 }],
    products: [{ id: 'AgNH32OH' }],
    obs: { type: 'tao-phuc', text: 'Đã pha chế thuốc thử Tollens [Ag(NH3)2]OH trong suốt — hãy thêm Glucozơ rồi đun nóng để tráng bạc!' },
  },
];

/* Cặp KHÔNG phản ứng nhưng người học hay thử — trả lời đúng khoa học */
export const NO_REACTIONS = [
  { ids: ['Cu', 'HCl'], text: 'Cu đứng sau H trong dãy hoạt động hóa học → KHÔNG phản ứng với dung dịch HCl loãng.' },
  { ids: ['Cu_wire', 'HCl'], text: 'Cu đứng sau H trong dãy hoạt động hóa học → KHÔNG phản ứng với dung dịch HCl loãng.' },
  { ids: ['Cu', 'H2SO4'], text: 'Cu không phản ứng với H2SO4 loãng (chỉ phản ứng với H2SO4 đặc, nóng).' },
  { ids: ['Cu_wire', 'H2SO4'], text: 'Cu không phản ứng với H2SO4 loãng (chỉ phản ứng với H2SO4 đặc, nóng).' },
  { ids: ['Fe_nail', 'NaOH'], text: 'Sắt (Fe) không phản ứng với dung dịch kiềm NaOH.' },
  { ids: ['AgNO3', 'HNO3'], text: 'Cùng gốc nitrat (NO3⁻) → không xảy ra phản ứng trao đổi ion.' },
  { ids: ['AgNO3', 'HNO3_conc'], text: 'Cùng gốc nitrat (NO3⁻) → không xảy ra phản ứng trao đổi ion.' },
  { ids: ['BaCl2', 'NaCl'], text: 'Cùng gốc clorua (Cl⁻) → không có phản ứng trao đổi ion.' },
];

/* Chặn mặc định vì an toàn (mở khóa khi bật Chế độ Tủ hút an toàn) */
export const BLOCKED = ['Na', 'K', 'Ca'];

export const molOf = (chemId, amount) => {
  const c = CHEMS[chemId];
  if (!c) return 0;
  if (c.state === 'solution') return (amount / 1000) * (c.conc || 0);
  if (c.state === 'solid') return (amount || c.solidGram || 1) / c.M;
  return amount / (c.M || 1);
};

export const chemLabel = (c) => (c ? `${c.vi} (${c.formula})` : '—');

/* ================= SIMULATION ================= */
export function createContainer(id, maxMl = 250) {
  return {
    id,
    contents: [],
    precipitates: [],
    indicators: [],
    temp: 25,
    gas: null,
    maxMl,
    silverMirror: false,
    carbonSnake: null,
    topLayer: null,
    sodiumFizz: null,
    turbidity: null,
  };
}

export function volumeOf(container) {
  if (!container?.contents) return 0;
  return container.contents.reduce((s, c) => {
    const chem = CHEMS[c.id];
    if (chem?.state === 'solid') return s;
    return s + (c.mL || 0);
  }, 0);
}

export function solidMassOf(container) {
  if (!container) return 0;
  const solidGrams = (container.contents || []).reduce((s, c) => s + (c.gram || 0), 0);
  const precipGrams = (container.precipitates || []).reduce((s, p) => s + (p.amount || 0) * 1.2, 0);
  return Math.round((solidGrams + precipGrams) * 100) / 100;
}

export function totalMassOf(container) {
  if (!container) return 0;
  const liqMass = volumeOf(container) * 1.01;
  return Math.round((liqMass + solidMassOf(container)) * 10) / 10;
}

/* Pha màu dung dịch theo TỶ LỆ THỂ TÍCH */
function mixHex(colors) {
  if (!colors.length) return '#dfe9f3';
  if (colors.length === 1) return colors[0].color;
  let r = 0, g = 0, b = 0, w = 0;
  for (const { color, weight } of colors) {
    if (!color || weight <= 0) continue;
    const h = color.replace('#', '');
    r += parseInt(h.slice(0, 2), 16) * weight;
    g += parseInt(h.slice(2, 4), 16) * weight;
    b += parseInt(h.slice(4, 6), 16) * weight;
    w += weight;
  }
  if (w <= 0) return '#dfe9f3';
  const to2 = (v) => Math.round(v / w).toString(16).padStart(2, '0');
  return '#' + to2(r) + to2(g) + to2(b);
}

function universalColorForPH(pH) {
  if (pH < 2.5) return '#dc2626';
  if (pH < 4.5) return '#f97316';
  if (pH < 6.2) return '#facc15';
  if (pH <= 7.8) return '#22c55e';
  if (pH < 9.5) return '#06b6d4';
  if (pH < 11.5) return '#2563eb';
  return '#7c3aed';
}

const VIVID_CHEMS = new Set([
  'KMnO4', 'Cu_NH3_4', 'Cu_Glucose', 'CuSO4', 'CuCl2', 'CuNO32',
  'FeCl3', 'Fe2SO43', 'FeSCN3', 'I2_Starch', 'I2', 'Br2', 'K2Cr2O7', 'K2CrO4',
]);

export function dominantColor(container) {
  const parts = [];
  for (const c of container.contents || []) {
    const chem = CHEMS[c.id];
    if (!chem || chem.state !== 'solution' || (c.mL || 0) <= 0) continue;
    const vividBoost = c.id === 'FeSCN3' || c.id === 'I2_Starch' ? 5.5 : VIVID_CHEMS.has(c.id) ? 3.8 : 1;
    parts.push({ color: chem.color, weight: c.mL * vividBoost });
  }
  let color = mixHex(parts);
  /* Chỉ thị đổi màu theo pH */
  const pH = computePH(container);
  for (const ind of container.indicators || []) {
    if (ind === 'Universal') color = universalColorForPH(pH);
    if (ind === 'Quy') color = pH < 6.2 ? '#e05555' : pH > 7.8 ? '#3b82f6' : '#8b5cf6';
    if (ind === 'PPT') color = pH > 8.3 ? '#ec4899' : color;
    if (ind === 'MO') color = pH < 3.2 ? '#ef4444' : pH > 4.4 ? '#facc15' : '#f97316';
  }
  return color;
}

export function computePH(container) {
  let nH = 0, nOH = 0, weakAcidMol = 0, weakBaseMol = 0;
  let volume = 0;
  for (const c of container.contents || []) {
    const chem = CHEMS[c.id];
    if (!chem || chem.state !== 'solution') continue;
    volume += c.mL || 0;
    const mol = molOf(c.id, c.mL || 0);
    if (chem.weak && chem.H) weakAcidMol += mol;
    else if (chem.H) nH += mol * chem.H;
    if (chem.weakBase && chem.OH) weakBaseMol += mol;
    else if (chem.OH) nOH += mol * chem.OH;
  }
  if (volume <= 0) return 7;
  const volL = volume / 1000;
  if (weakAcidMol > 0 && nH === 0 && nOH === 0 && weakBaseMol === 0) {
    const Cw = weakAcidMol / volL;
    const hConc = Math.sqrt(1.74e-5 * Cw);
    return Math.max(0.5, Math.min(14, -Math.log10(hConc)));
  }
  if (weakBaseMol > 0 && nH === 0 && nOH === 0 && weakAcidMol === 0) {
    const Cb = weakBaseMol / volL;
    const ohConc = Math.sqrt(1.78e-5 * Cb);
    return Math.max(0.5, Math.min(14, 14 + Math.log10(ohConc)));
  }
  const extraH = weakAcidMol > 0 ? Math.sqrt(1.74e-5 * (weakAcidMol / volL)) * volL : 0;
  const extraOH = weakBaseMol > 0 ? Math.sqrt(1.78e-5 * (weakBaseMol / volL)) * volL : 0;
  const net = (nH + extraH) - (nOH + extraOH);
  if (Math.abs(net) < 1e-6) return 7;
  if (net > 0) return Math.max(0.5, Math.min(14, -Math.log10(net / volL)));
  return Math.max(0.5, Math.min(14, 14 + Math.log10(-net / volL)));
}

/* Thêm chất vào dụng cụ → chạy engine phản ứng → trả về events */
export function addChemical(container, chemId, amount, options = {}) {
  const chem = CHEMS[chemId];
  if (!chem) return { ok: false, reason: 'Chất không tồn tại' };
  const allowBlocked = Boolean(options?.safeMode && chemId === 'Na');
  if (BLOCKED.includes(chemId) && !allowBlocked) {
    return { ok: false, reason: chem.lab || 'Chất này quá nguy hiểm — hệ thống chặn thao tác.', blocked: true };
  }

  if (chem.state === 'indicator') {
    if (!container.indicators.includes(chemId)) container.indicators.push(chemId);
    const pH = computePH(container);
    let indObs = `Đã nhỏ vài giọt ${chem.vi}.`;
    if (chemId === 'PPT') {
      indObs = pH > 8.3
        ? 'Phenolphthalein chuyển sang màu hồng cánh sen (môi trường kiềm, pH > 8.3).'
        : 'Phenolphthalein không màu trong môi trường axit / trung tính (pH ≤ 8.3).';
    } else if (chemId === 'Quy') {
      indObs = pH < 6.2 ? 'Quỳ tím hóa đỏ (môi trường axit).' : pH > 7.8 ? 'Quỳ tím hóa xanh (môi trường bazơ).' : 'Quỳ tím giữ màu tím (trung tính).';
    } else if (chemId === 'MO') {
      indObs = pH < 3.2 ? 'Metyl da cam hóa ĐỎ (môi trường axit mạnh, pH < 3.2).' : pH > 4.4 ? 'Metyl da cam chuyển VÀNG (pH > 4.4).' : 'Metyl da cam giữ màu CAM (3.2 ≤ pH ≤ 4.4).';
    } else if (chemId === 'Universal') {
      indObs = `Chỉ thị vạn năng đổi màu theo pH ≈ ${pH.toFixed(1)} (${pH < 6.2 ? 'môi trường axit' : pH > 7.8 ? 'môi trường kiềm' : 'trung tính xanh lá'}).`;
    }
    return { ok: true, events: [{ type: 'indicator', text: indObs }] };
  }

  if (chem.state === 'solid') {
    const gramToAdd = Number(amount) > 0 && Number(amount) <= 20 ? Number(amount) : (chem.solidGram || 3);
    const existing = container.contents.find((c) => c.id === chemId);
    if (existing) existing.gram = (existing.gram || 0) + gramToAdd;
    else container.contents.push({ id: chemId, mL: 0, gram: gramToAdd });
    const events = runReactions(container);
    if (!events.length && volumeOf(container) === 0) {
      events.push({ type: 'solid-added', text: `Đã cho ${gramToAdd}g ${chem.vi} vào dụng cụ. Hãy rót thêm dung dịch để quan sát phản ứng.` });
    }
    return { ok: true, events };
  }

  const addMl = Number(amount) || 20;
  if (volumeOf(container) + addMl > container.maxMl) {
    return { ok: false, reason: `Dụng cụ chỉ chứa tối đa ${container.maxMl} mL (hiện có ${volumeOf(container).toFixed(0)} mL).` };
  }

  const existing = container.contents.find((c) => c.id === chemId);
  if (existing) existing.mL = (existing.mL || 0) + addMl;
  else container.contents.push({ id: chemId, mL: addMl });

  const events = runReactions(container);
  return { ok: true, events };
}

/* Chuyển dung dịch từ dụng cụ source sang target */
export function transferLiquid(source, target, transferMl = 20) {
  const srcVol = volumeOf(source);
  if (srcVol <= 0) return { ok: false, reason: 'Dụng cụ nguồn đang trống — không có dung dịch để rót.' };
  const actualMl = Math.min(srcVol, Number(transferMl) || 20);
  if (volumeOf(target) + actualMl > target.maxMl) {
    return { ok: false, reason: `${target.name} chỉ chứa tối đa ${target.maxMl} mL.` };
  }
  const ratio = actualMl / srcVol;
  for (const item of source.contents) {
    const chem = CHEMS[item.id];
    if (chem?.state === 'solid') continue;
    if ((item.mL || 0) > 0) {
      const moved = item.mL * ratio;
      item.mL = Math.max(0, item.mL - moved);
      const ex = target.contents.find((c) => c.id === item.id);
      if (ex) ex.mL += moved;
      else target.contents.push({ id: item.id, mL: moved });
    }
  }
  source.contents = source.contents.filter((c) => (c.mL || 0) > 0.05 || (c.gram || 0) > 0.01);
  for (const ind of source.indicators || []) {
    if (!target.indicators.includes(ind)) target.indicators.push(ind);
  }
  const events = runReactions(target);
  return { ok: true, movedMl: Math.round(actualMl), events };
}

/* Phản ứng cần gia nhiệt (đèn Bunsen): nhiệt phân, tráng bạc, Cu2O đỏ gạch, este hóa */
export function applyHeatReactions(container) {
  const events = [];
  if (!container) return events;
  const T = container.temp || 25;
  if (T < 60) return events;

  const has = (id) => (container.contents || []).some((c) => c.id === id && ((c.mL || 0) > 0.5 || (c.gram || 0) > 0.05));

  // 1. Phản ứng Tráng Bạc (Tollens: [Ag(NH3)2]OH + Glucozơ, t° >= 60°C)
  if (!container.silverMirror && has('Glucose') && (has('AgNH32OH') || (has('AgNO3') && has('NH3')))) {
    container.silverMirror = true;
    const hasAg = (container.precipitates || []).find((p) => p.formula === 'Ag');
    if (hasAg) hasAg.amount += 1;
    else container.precipitates.push({ color: '#e2e8f0', formula: 'Ag', amount: 1 });
    events.push({
      type: 'trang-bac',
      eq: 'C6H12O6 + 2[Ag(NH3)2]OH →(t°) C6H11O7NH4 + 2Ag↓ + 3NH3 + H2O',
      text: 'Phản ứng Tráng Bạc: lớp gương bạc kim loại sáng loáng phủ kín mặt trong thành dụng cụ!',
    });
  }

  // 2. Glucozơ + Cu(OH)2 / Phức đồng-glucozơ đun nóng >= 70°C -> Cu2O đỏ gạch
  if (T >= 70) {
    const cuGluIdx = (container.contents || []).findIndex((c) => c.id === 'Cu_Glucose' && (c.mL || 0) > 0.5);
    const cuoh2Idx = (container.precipitates || []).findIndex((p) => p.formula === 'Cu(OH)2');
    if (cuGluIdx !== -1 || (has('Glucose') && cuoh2Idx !== -1)) {
      if (cuGluIdx !== -1) {
        const vol = container.contents[cuGluIdx].mL;
        container.contents.splice(cuGluIdx, 1);
        container.contents.push({ id: 'H2O', mL: vol });
      }
      if (cuoh2Idx !== -1) container.precipitates.splice(cuoh2Idx, 1);
      const hasCu2O = container.precipitates.find((p) => p.formula === 'Cu2O');
      if (hasCu2O) hasCu2O.amount += 1;
      else container.precipitates.push({ color: '#c2410c', formula: 'Cu2O', amount: 1.5 });
      events.push({
        type: 'nhiet-phan',
        eq: 'C6H12O6 + 2Cu(OH)2 + NaOH →(t°) C6H11O7Na + Cu2O↓(đỏ gạch) + 3H2O',
        text: 'Đun nóng phức đồng–glucozơ xuất hiện kết tủa ĐỎ GẠCH Cu2O đặc trưng của nhóm –CHO!',
      });
    }
  }

  // 3. Nhiệt phân Cu(OH)2 -> CuO màu đen (T >= 65°C)
  if (T >= 65) {
    const cuoh2 = (container.precipitates || []).find((p) => p.formula === 'Cu(OH)2' || p.color === '#4aa3e8' || p.color === '#38a3f1');
    if (cuoh2 && !has('Glucose')) {
      cuoh2.color = '#1e293b';
      cuoh2.formula = 'CuO';
      events.push({
        type: 'nhiet-phan',
        eq: 'Cu(OH)2 →(t°) CuO↓ + H2O',
        text: 'Đun nóng: kết tủa xanh lam Cu(OH)2 bị nhiệt phân thành CuO màu đen.',
      });
    }
  }

  // 4. Phản ứng Este hóa (CH3COOH + C2H5OH + H2SO4 đặc, T >= 65°C) -> lớp Etyl axetat nổi trên mặt nước
  if (T >= 65 && !container.topLayer && has('C2H5OH') && has('CH3COOH') && (has('H2SO4_conc') || has('H2SO4'))) {
    container.topLayer = { color: '#fef08a', formula: 'CH3COOC2H5', label: 'Etyl axetat' };
    events.push({
      type: 'este-hoa',
      eq: 'CH3COOH + C2H5OH ⇌(H2SO4 đặc, t°) CH3COOC2H5 + H2O',
      text: 'Phản ứng Este hóa: xuất hiện lớp chất lỏng Etyl axetat màu vàng nhạt nhẹ hơn nước nổi tách lớp ở bề mặt!',
    });
  }

  // 5. Nhiệt phân NaHCO3 (T >= 78°C) -> Na2CO3 + CO2↑
  if (T >= 78 && has('NaHCO3')) {
    const item = container.contents.find((c) => c.id === 'NaHCO3');
    if (item && item.mL > 1) {
      const vol = item.mL;
      item.mL = 0;
      container.contents = container.contents.filter((c) => (c.mL || 0) > 0.02 || (c.gram || 0) > 0.02);
      const ex = container.contents.find((c) => c.id === 'Na2CO3');
      if (ex) ex.mL += vol;
      else container.contents.push({ id: 'Na2CO3', mL: vol });
      container.gas = { color: 'rgba(255,255,255,0.75)', gas: 'CO2', startedAt: Date.now(), until: Date.now() + 7000 };
      events.push({
        type: 'nhiet-phan',
        eq: '2NaHCO3 →(t°) Na2CO3 + H2O + CO2↑',
        text: 'Đun nóng: dung dịch NaHCO3 bị nhiệt phân sủi bọt khí CO2.',
      });
    }
  }

  return events;
}

/* Thêm kết tủa an toàn không trùng */
function pushPrecipitate(container, color, formula, turbid = false) {
  const existing = container.precipitates.find((p) => (formula && p.formula === formula) || p.color === color);
  if (existing) existing.amount += 1;
  else container.precipitates.push({ color, formula: formula || '', amount: 1 });
  if (turbid) {
    container.turbidity = { color, startedAt: Date.now() };
  }
}

/* Quét quy tắc phản ứng trên các chất đang có trong dụng cụ */
export function runReactions(container) {
  const events = [];
  let changed = true;
  let guard = 0;

  while (changed && guard++ < 10) {
    changed = false;

    // A. Phản ứng Na với bất kỳ dung dịch nước nào (nếu Na đã được cho phép qua safeMode)
    const naItem = container.contents.find((c) => c.id === 'Na' && (c.gram || 0) > 0.02);
    const aqVol = volumeOf(container);
    if (naItem && aqVol >= 5) {
      const gram = naItem.gram;
      naItem.gram = 0;
      container.contents = container.contents.filter((c) => {
        const ch = CHEMS[c.id];
        return ch?.state === 'solid' ? (c.gram || 0) > 0.02 : (c.mL || 0) > 0.02;
      });
      const addedNaOH = Math.min(25, Math.max(8, Math.round(gram * 10)));
      const exNaOH = container.contents.find((c) => c.id === 'NaOH');
      if (exNaOH) exNaOH.mL += addedNaOH;
      else container.contents.push({ id: 'NaOH', mL: addedNaOH });
      // Giảm bớt nước nếu có để tổng thể tích gần như không đổi
      const h2o = container.contents.find((c) => c.id === 'H2O');
      if (h2o && h2o.mL > addedNaOH) h2o.mL -= addedNaOH;
      container.gas = { color: 'rgba(255,255,255,0.85)', gas: 'H2', startedAt: Date.now(), until: Date.now() + 7500 };
      container.sodiumFizz = { startedAt: Date.now(), until: Date.now() + 5500 };
      container.temp = Math.min(96, (container.temp || 25) + 18);
      events.push({
        type: 'natri-nuoc',
        eq: '2Na + 2H2O → 2NaOH + H2↑',
        text: 'Mẩu Natri chạy vo tròn trên mặt nước, tóe tia lửa, giải phóng khí H2 và tạo dung dịch kiềm NaOH!',
      });
      changed = true;
      continue;
    }

    // B. Quét bảng REACTIONS chuẩn
    outer:
    for (const rule of REACTIONS) {
      if (rule.id === 'na-h2o') continue; // đã xử lý ở mục A cho mọi dung dịch nước
      const present = container.contents.map((c) => c.id);
      const need = rule.reactants.map((r) => r.id);
      if (!need.every((id) => present.includes(id))) continue;

      const molAvail = {};
      for (const c of container.contents) {
        const chem = CHEMS[c.id];
        if (!chem) continue;
        molAvail[c.id] = (molAvail[c.id] || 0) + (
          chem.state === 'solid'
            ? (c.gram || 0) / chem.M
            : ((c.mL || 0) / 1000) * (chem.conc || 0.5)
        );
      }

      // Xúc tác chỉ cần hiện diện, không giới hạn số mol phản ứng
      const catalystMissing = rule.reactants.some((r) => r.catalyst && (molAvail[r.id] || 0) <= 0.0001);
      if (catalystMissing) continue;

      const activeReactants = rule.reactants.filter((r) => !r.catalyst);
      const needMol = activeReactants.map((r) => (molAvail[r.id] || 0) / r.n);
      const limiting = Math.min(...needMol);
      if (limiting <= 0.0001) continue;

      /* Tiêu thụ chất tham gia theo tỷ lệ mol (bỏ qua xúc tác) */
      let totalUsedMl = 0;
      for (const r of activeReactants) {
        const chem = CHEMS[r.id];
        for (const c of container.contents) {
          if (c.id !== r.id) continue;
          const molToUse = limiting * r.n;
          if (chem.state === 'solid') {
            const gramToUse = molToUse * chem.M;
            const currentGram = c.gram ?? 0;
            c.gram = Math.max(0, currentGram - gramToUse);
          } else {
            const mlToUse = (molToUse / (chem.conc || 0.5)) * 1000;
            const actualUsed = Math.min(c.mL || 0, mlToUse);
            c.mL = Math.max(0, (c.mL || 0) - actualUsed);
            totalUsedMl += actualUsed;
          }
        }
      }

      container.contents = container.contents.filter((c) => {
        const chem = CHEMS[c.id];
        if (chem?.state === 'solid') return (c.gram || 0) > 0.02;
        return (c.mL || 0) > 0.02;
      });

      /* Bảo toàn thể tích: chia đều tổng thể tích dung dịch đã phản ứng cho các sản phẩm lỏng */
      const solProducts = rule.products.filter((p) => CHEMS[p.remap || p.id]?.state === 'solution');
      if (solProducts.length > 0 && totalUsedMl > 0) {
        const mlPerProd = totalUsedMl / solProducts.length;
        for (const p of solProducts) {
          const prodId = p.remap || p.id;
          const existing = container.contents.find((c) => c.id === prodId);
          if (existing) existing.mL = (existing.mL || 0) + mlPerProd;
          else container.contents.push({ id: prodId, mL: mlPerProd });
        }
      }

      /* Hiện tượng vật lý & hóa học */
      if (rule.obs.precip) {
        pushPrecipitate(container, rule.obs.precip, rule.obs.precipFormula || '', Boolean(rule.obs.turbid));
      }
      if (rule.obs.extraPrecip) {
        pushPrecipitate(container, rule.obs.extraPrecip.color, rule.obs.extraPrecip.formula, true);
      }
      if (rule.obs.gas) {
        container.gas = {
          color: rule.obs.gas === 'NO2' ? 'rgba(180,83,9,0.75)' : 'rgba(255,255,255,0.75)',
          gas: rule.obs.gas,
          startedAt: Date.now(),
          until: Date.now() + Math.min(14000, 5500 + limiting * 6000),
        };
      }
      if (rule.obs.type === 'than-hoa') {
        container.carbonSnake = { startedAt: Date.now(), height: 1 };
      }
      if (rule.obs.tempDelta) {
        container.temp = Math.min(100, (container.temp || 25) + rule.obs.tempDelta);
      }

      events.push({ type: rule.obs.type, text: rule.obs.text, eq: rule.eqStr });
      changed = true;
      break outer;
    }

    // C. Phản ứng nối tiếp của KẾT TỦA (Lưỡng tính 2 chiều, Tạo phức NH3 / Glucozơ, Oxi hóa Fe(OH)2, Hòa tan bằng axit)
    if (changed) continue;

    // C1. Al(OH)3 + kiềm dư -> Na[Al(OH)4]
    const alPrecipIdx = container.precipitates.findIndex((p) => p.formula === 'Al(OH)3');
    const excessBase = container.contents.find((c) => (c.id === 'NaOH' || c.id === 'KOH' || c.id === 'BaOH2') && (c.mL || 0) >= 3);
    if (alPrecipIdx !== -1 && excessBase) {
      container.precipitates.splice(alPrecipIdx, 1);
      const used = Math.min(excessBase.mL, 12);
      excessBase.mL -= used;
      const exAl = container.contents.find((c) => c.id === 'NaAlO2');
      if (exAl) exAl.mL += used;
      else container.contents.push({ id: 'NaAlO2', mL: used });
      container.contents = container.contents.filter((c) => (c.mL || 0) > 0.02 || (c.gram || 0) > 0.02);
      events.push({
        type: 'hoa-tan-kettua',
        eq: 'Al(OH)3 + NaOH → Na[Al(OH)4]',
        text: 'Tính lưỡng tính: kết tủa keo trắng Al(OH)3 tan hoàn toàn trong kiềm dư tạo dung dịch trong suốt.',
      });
      changed = true;
      continue;
    }

    // C2. Pb(OH)2 + kiềm dư -> Na2[Pb(OH)4]
    const pbPrecipIdx = container.precipitates.findIndex((p) => p.formula === 'Pb(OH)2');
    if (pbPrecipIdx !== -1 && excessBase) {
      container.precipitates.splice(pbPrecipIdx, 1);
      const used = Math.min(excessBase.mL, 12);
      excessBase.mL -= used;
      const exPb = container.contents.find((c) => c.id === 'Na2PbO2');
      if (exPb) exPb.mL += used;
      else container.contents.push({ id: 'Na2PbO2', mL: used });
      container.contents = container.contents.filter((c) => (c.mL || 0) > 0.02 || (c.gram || 0) > 0.02);
      events.push({
        type: 'hoa-tan-kettua',
        eq: 'Pb(OH)2 + 2NaOH → Na2[Pb(OH)4]',
        text: 'Tính lưỡng tính: kết tủa trắng Pb(OH)2 tan trong kiềm dư.',
      });
      changed = true;
      continue;
    }

    // C3. Cu(OH)2 + NH3 dư -> phức xanh lam thẫm [Cu(NH3)4](OH)2
    const cuPrecipIdx = container.precipitates.findIndex((p) => p.formula === 'Cu(OH)2');
    const excessNH3 = container.contents.find((c) => c.id === 'NH3' && (c.mL || 0) >= 5);
    if (cuPrecipIdx !== -1 && excessNH3) {
      container.precipitates.splice(cuPrecipIdx, 1);
      const used = Math.min(excessNH3.mL, 15);
      excessNH3.mL -= used;
      const exComplex = container.contents.find((c) => c.id === 'Cu_NH3_4');
      if (exComplex) exComplex.mL += used;
      else container.contents.push({ id: 'Cu_NH3_4', mL: used });
      container.contents = container.contents.filter((c) => (c.mL || 0) > 0.02 || (c.gram || 0) > 0.02);
      events.push({
        type: 'tao-phuc',
        eq: 'Cu(OH)2 + 4NH3 → [Cu(NH3)4](OH)2',
        text: 'Tạo phức: kết tủa Cu(OH)2 tan trong NH3 dư tạo dung dịch phức đồng màu xanh lam thẫm đặc trưng.',
      });
      changed = true;
      continue;
    }

    // C4. Cu(OH)2 + Glucozơ -> phức đồng-glucozơ xanh lam thẫm (nhận biết ancol đa chức)
    const glucoseItem = container.contents.find((c) => c.id === 'Glucose' && (c.mL || 0) >= 4);
    if (cuPrecipIdx !== -1 && glucoseItem) {
      container.precipitates.splice(cuPrecipIdx, 1);
      const used = Math.min(glucoseItem.mL, 12);
      glucoseItem.mL -= used;
      const exG = container.contents.find((c) => c.id === 'Cu_Glucose');
      if (exG) exG.mL += used;
      else container.contents.push({ id: 'Cu_Glucose', mL: used });
      container.contents = container.contents.filter((c) => (c.mL || 0) > 0.02 || (c.gram || 0) > 0.02);
      events.push({
        type: 'tao-phuc',
        eq: '2C6H12O6 + Cu(OH)2 → (C6H11O6)2Cu + 2H2O',
        text: 'Glucozơ hòa tan kết tủa Cu(OH)2 tạo phức màu XANH LAM THẪM (đun nóng sẽ tạo kết tủa Cu2O đỏ gạch!).',
      });
      changed = true;
      continue;
    }

    // C5. Fe(OH)2 + H2O2 -> oxi hóa thành Fe(OH)3 nâu đỏ
    const feoh2Idx = container.precipitates.findIndex((p) => p.formula === 'Fe(OH)2');
    const h2o2Item = container.contents.find((c) => c.id === 'H2O2' && (c.mL || 0) >= 3);
    if (feoh2Idx !== -1 && h2o2Item) {
      container.precipitates[feoh2Idx].formula = 'Fe(OH)3';
      container.precipitates[feoh2Idx].color = '#a0522d';
      const used = Math.min(h2o2Item.mL, 8);
      h2o2Item.mL -= used;
      const exW = container.contents.find((c) => c.id === 'H2O');
      if (exW) exW.mL += used;
      else container.contents.push({ id: 'H2O', mL: used });
      container.contents = container.contents.filter((c) => (c.mL || 0) > 0.02 || (c.gram || 0) > 0.02);
      events.push({
        type: 'oxi-hoa',
        eq: '2Fe(OH)2 + H2O2 → 2Fe(OH)3↓',
        text: 'Kết tủa trắng xanh Fe(OH)2 bị oxi hóa nhanh thành kết tủa NÂU ĐỎ Fe(OH)3!',
      });
      changed = true;
      continue;
    }

    // C6. Hòa tan kết tủa hiđroxit & cacbonat bằng axit mạnh (HCl / HNO3 / H2SO4)
    const strongAcid = container.contents.find((c) => ['HCl', 'HNO3', 'HNO3_conc', 'H2SO4'].includes(c.id) && (c.mL || 0) >= 4);
    if (strongAcid && container.precipitates.length > 0) {
      const dissolveMap = {
        'Al(OH)3': { prod: 'AlCl3', eq: 'Al(OH)3 + 3H⁺ → Al³⁺ + 3H2O', text: 'Tính lưỡng tính: kết tủa keo trắng Al(OH)3 tan hoàn toàn trong axit!' },
        'Cu(OH)2': { prod: 'CuCl2', eq: 'Cu(OH)2 + 2H⁺ → Cu²⁺ + 2H2O', text: 'Kết tủa xanh lam Cu(OH)2 tan trong axit tạo lại dung dịch xanh Cu²⁺.' },
        'Fe(OH)3': { prod: 'FeCl3', eq: 'Fe(OH)3 + 3H⁺ → Fe³⁺ + 3H2O', text: 'Kết tủa nâu đỏ Fe(OH)3 tan trong axit tạo dung dịch vàng nâu Fe³⁺.' },
        'Fe(OH)2': { prod: 'FeCl2', eq: 'Fe(OH)2 + 2H⁺ → Fe²⁺ + 2H2O', text: 'Kết tủa trắng xanh Fe(OH)2 tan trong axit.' },
        'Pb(OH)2': { prod: 'PbNO32', eq: 'Pb(OH)2 + 2H⁺ → Pb²⁺ + 2H2O', text: 'Kết tủa lưỡng tính Pb(OH)2 tan trong axit.' },
        'BaCO3': { prod: 'BaCl2', gas: 'CO2', eq: 'BaCO3 + 2H⁺ → Ba²⁺ + H2O + CO2↑', text: 'Kết tủa trắng BaCO3 tan hoàn toàn trong axit và sủi bọt khí CO2!' },
        'CaCO3': { prod: 'CaCl2', gas: 'CO2', eq: 'CaCO3 + 2H⁺ → Ca²⁺ + H2O + CO2↑', text: 'Kết tủa trắng CaCO3 tan trong axit, sủi bọt khí CO2!' },
      };
      const idx = container.precipitates.findIndex((p) => Boolean(dissolveMap[p.formula]));
      if (idx !== -1) {
        const info = dissolveMap[container.precipitates[idx].formula];
        container.precipitates.splice(idx, 1);
        const used = Math.min(strongAcid.mL, 12);
        strongAcid.mL -= used;
        const exP = container.contents.find((c) => c.id === info.prod);
        if (exP) exP.mL += used;
        else container.contents.push({ id: info.prod, mL: used });
        container.contents = container.contents.filter((c) => (c.mL || 0) > 0.02 || (c.gram || 0) > 0.02);
        if (info.gas) {
          container.gas = { color: 'rgba(255,255,255,0.75)', gas: info.gas, startedAt: Date.now(), until: Date.now() + 7000 };
        }
        events.push({ type: 'hoa-tan-kettua', eq: info.eq, text: info.text });
        changed = true;
      }
    }
  }

  /* Kiểm tra phản ứng nhiệt nếu đang đun nóng */
  const heatEvents = applyHeatReactions(container);
  events.push(...heatEvents);

  /* Cặp KHÔNG phản ứng — trả lời đúng khoa học */
  if (!events.length && container.contents.length >= 2) {
    const present = new Set(container.contents.map((c) => c.id));
    for (const nr of NO_REACTIONS) {
      if (nr.ids.every((id) => present.has(id))) {
        events.push({ type: 'no-reaction', text: nr.text });
        break;
      }
    }
  }
  return events;
}

/* Gợi ý phản ứng thông minh tiếp theo dựa trên các chất đang có trong dụng cụ */
export function suggestReactionsFor(container) {
  if (!container) return [];
  const present = new Set((container.contents || []).map((c) => c.id));
  const out = [];

  if ((container.precipitates || []).some((p) => p.formula === 'Al(OH)3')) {
    out.push({ chemId: 'NaOH', reason: 'Thêm NaOH dư để hòa tan Al(OH)3 (tính lưỡng tính)' });
    out.push({ chemId: 'HCl', reason: 'Hoặc thêm HCl để hòa tan kết tủa Al(OH)3 theo chiều axit' });
  }
  if ((container.precipitates || []).some((p) => p.formula === 'Cu(OH)2')) {
    out.push({ chemId: 'NH3', reason: 'Thêm NH3 dư tạo phức xanh lam thẫm [Cu(NH3)4]²⁺' });
    out.push({ chemId: 'Glucose', reason: 'Thêm Glucozơ hòa tan Cu(OH)2 (rồi đun → đỏ gạch Cu2O)' });
  }
  if (present.has('AgNH32OH')) {
    out.push({ chemId: 'Glucose', reason: 'Thêm Glucozơ + bật đèn Bunsen để làm phản ứng Tráng bạc!' });
  }
  if (present.has('K2CrO4')) {
    out.push({ chemId: 'H2SO4', reason: 'Thêm H2SO4 để đảo ngược màu vàng chanh về da cam (Cr2O7²⁻)' });
  }

  for (const r of REACTIONS) {
    if (r.id === 'na-h2o') continue;
    const rIds = r.reactants.map((x) => x.id);
    if (!rIds.some((id) => present.has(id))) continue;
    for (const id of rIds) {
      if (!present.has(id) && CHEMS[id] && !CHEMS[id].hiddenInList && !out.some((o) => o.chemId === id)) {
        out.push({
          chemId: id,
          reason: `+ ${CHEMS[id].formula} → ${r.obs.text}`,
          eq: r.eqStr,
        });
      }
    }
  }
  return out.slice(0, 4);
}

/* Log thao tác cho sổ thí nghiệm */
export function logEntry(list, entry) {
  return [...list.slice(-50), { at: new Date().toISOString(), ...entry }];
}

/* ================= DỮ LIỆU ĐA TRẠM LAB 3D PRO ================= */
export const FLAME_IONS = [
  { id: 'default', ion: 'Không có muối', formula: 'C2H5OH', outer: '#fb923c', inner: '#60a5fa', light: '#fb923c', nm: 'Liên tục', note: 'Ngọn lửa đèn Bunsen chuẩn (lõi xanh, vỏ vàng cam).' },
  { id: 'Na', ion: 'Natri (Na⁺)', formula: 'NaCl', outer: '#facc15', inner: '#fef08a', light: '#facc15', nm: '589 nm', note: 'Vàng rực rỡ (vạch D đôi 589 nm) — cực nhạy để nhận biết Na⁺.' },
  { id: 'K', ion: 'Kali (K⁺)', formula: 'KCl', outer: '#c084fc', inner: '#e9d5ff', light: '#a855f7', nm: '766 / 404 nm', note: 'Tím hoa cà nhạt đặc trưng của ion K⁺.' },
  { id: 'Li', ion: 'Liti (Li⁺)', formula: 'LiCl', outer: '#f43f5e', inner: '#fda4af', light: '#f43f5e', nm: '671 nm', note: 'Đỏ son rực (crimson red) của ion Li⁺.' },
  { id: 'Sr', ion: 'Stronti (Sr²⁺)', formula: 'SrCl2', outer: '#dc2626', inner: '#fca5a5', light: '#ef4444', nm: '650 nm', note: 'Đỏ thẫm — thường dùng trong pháo hoa màu đỏ.' },
  { id: 'Ca', ion: 'Canxi (Ca²⁺)', formula: 'CaCl2', outer: '#ea580c', inner: '#fdba74', light: '#f97316', nm: '622 nm', note: 'Đỏ cam / đỏ gạch đặc trưng của Ca²⁺.' },
  { id: 'Cu', ion: 'Đồng (Cu²⁺)', formula: 'CuCl2', outer: '#10b981', inner: '#34d399', light: '#10b981', nm: '515 nm', note: 'Xanh lục ngọc pha lam cực bắt mắt của muối đồng.' },
  { id: 'Ba', ion: 'Bari (Ba²⁺)', formula: 'BaCl2', outer: '#a3e635', inner: '#d9f99d', light: '#84cc16', nm: '524 nm', note: 'Vàng lục táo (apple green) của Ba²⁺.' },
];

export const ELECTROLYTES = {
  CuSO4: {
    id: 'CuSO4',
    name: 'Điện phân dd CuSO4 (điện cực trơ)',
    color: '#2563eb',
    eq: '2CuSO4 + 2H2O →(đpdd) 2Cu↓ + O2↑ + 2H2SO4',
    cathode: 'Cu²⁺ + 2e → Cu↓ (lớp đồng đỏ bám catot −)',
    anode: '2H2O → O2↑ + 4H⁺ + 4e (sủi bọt khí O2 ở anot +)',
    platesCopper: true,
    cathodeGas: null,
    anodeGas: '#e0f2fe',
    cathodeBubbleRatio: 0,
    resistance: 8,
  },
  H2O: {
    id: 'H2O',
    name: 'Điện phân nước (H2SO4 xúc tác)',
    color: '#cfe8fa',
    eq: '2H2O →(đp) 2H2↑ + O2↑ (tỷ lệ thể tích 2 : 1)',
    cathode: '2H⁺ + 2e → H2↑ (sủi bọt H2 gấp đôi ở catot −)',
    anode: '2H2O → O2↑ + 4H⁺ + 4e (sủi bọt khí O2 ở anot +)',
    platesCopper: false,
    cathodeGas: '#f8fafc',
    anodeGas: '#bae6fd',
    cathodeBubbleRatio: 2,
    resistance: 10,
  },
  NaCl: {
    id: 'NaCl',
    name: 'Điện phân dd NaCl bão hòa (có màng ngăn)',
    color: '#e0f2fe',
    eq: '2NaCl + 2H2O →(đpdd, cmn) 2NaOH + H2↑ + Cl2↑',
    cathode: '2H2O + 2e → H2↑ + 2OH⁻ (sủi bọt H2 ở catot −)',
    anode: '2Cl⁻ → Cl2↑ + 2e (thoát khí Cl2 vàng lục ở anot +)',
    platesCopper: false,
    cathodeGas: '#f8fafc',
    anodeGas: '#bef264',
    cathodeBubbleRatio: 1,
    resistance: 6,
  },
};

export const MOLECULES_3D = [
  {
    id: 'H2O', name: 'Nước (H2O)', formula: 'H2O', geometry: 'Chữ V (góc 104.5°)', hybrid: 'sp³',
    atoms: [
      { el: 'O', pos: [0, 0.08, 0], color: '#ef4444', r: 0.24 },
      { el: 'H', pos: [-0.46, -0.26, 0], color: '#f8fafc', r: 0.15 },
      { el: 'H', pos: [0.46, -0.26, 0], color: '#f8fafc', r: 0.15 },
    ],
    bonds: [[0, 1, 1], [0, 2, 1]],
  },
  {
    id: 'CO2', name: 'Cacbon đioxit (CO2)', formula: 'CO2', geometry: 'Thẳng hàng (180°)', hybrid: 'sp',
    atoms: [
      { el: 'C', pos: [0, 0, 0], color: '#334155', r: 0.24 },
      { el: 'O', pos: [-0.68, 0, 0], color: '#ef4444', r: 0.22 },
      { el: 'O', pos: [0.68, 0, 0], color: '#ef4444', r: 0.22 },
    ],
    bonds: [[0, 1, 2], [0, 2, 2]],
  },
  {
    id: 'CH4', name: 'Metan (CH4)', formula: 'CH4', geometry: 'Tứ diện đều (109.5°)', hybrid: 'sp³',
    atoms: [
      { el: 'C', pos: [0, 0, 0], color: '#334155', r: 0.24 },
      { el: 'H', pos: [0.42, 0.42, 0.42], color: '#f8fafc', r: 0.14 },
      { el: 'H', pos: [-0.42, -0.42, 0.42], color: '#f8fafc', r: 0.14 },
      { el: 'H', pos: [-0.42, 0.42, -0.42], color: '#f8fafc', r: 0.14 },
      { el: 'H', pos: [0.42, -0.42, -0.42], color: '#f8fafc', r: 0.14 },
    ],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
  },
  {
    id: 'C2H4', name: 'Etilen (C2H4)', formula: 'CH2=CH2', geometry: 'Phẳng (góc 120°)', hybrid: 'sp² (nối đôi C=C)',
    atoms: [
      { el: 'C', pos: [-0.36, 0, 0], color: '#334155', r: 0.22 },
      { el: 'C', pos: [0.36, 0, 0], color: '#334155', r: 0.22 },
      { el: 'H', pos: [-0.74, 0.44, 0], color: '#f8fafc', r: 0.13 },
      { el: 'H', pos: [-0.74, -0.44, 0], color: '#f8fafc', r: 0.13 },
      { el: 'H', pos: [0.74, 0.44, 0], color: '#f8fafc', r: 0.13 },
      { el: 'H', pos: [0.74, -0.44, 0], color: '#f8fafc', r: 0.13 },
    ],
    bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]],
  },
  {
    id: 'C2H2', name: 'Axetilen (C2H2)', formula: 'HC≡CH', geometry: 'Thẳng hàng (180°)', hybrid: 'sp (nối ba C≡C)',
    atoms: [
      { el: 'C', pos: [-0.34, 0, 0], color: '#334155', r: 0.22 },
      { el: 'C', pos: [0.34, 0, 0], color: '#334155', r: 0.22 },
      { el: 'H', pos: [-0.88, 0, 0], color: '#f8fafc', r: 0.13 },
      { el: 'H', pos: [0.88, 0, 0], color: '#f8fafc', r: 0.13 },
    ],
    bonds: [[0, 1, 3], [0, 2, 1], [1, 3, 1]],
  },
  {
    id: 'NH3', name: 'Amoniac (NH3)', formula: 'NH3', geometry: 'Chóp tam giác (107°)', hybrid: 'sp³',
    atoms: [
      { el: 'N', pos: [0, 0.22, 0], color: '#3b82f6', r: 0.23 },
      { el: 'H', pos: [0.48, -0.18, 0], color: '#f8fafc', r: 0.14 },
      { el: 'H', pos: [-0.24, -0.18, 0.42], color: '#f8fafc', r: 0.14 },
      { el: 'H', pos: [-0.24, -0.18, -0.42], color: '#f8fafc', r: 0.14 },
    ],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]],
  },
  {
    id: 'H2SO4', name: 'Axit sulfuric (H2SO4)', formula: 'H2SO4', geometry: 'Tứ diện quanh S', hybrid: 'sp³',
    atoms: [
      { el: 'S', pos: [0, 0, 0], color: '#eab308', r: 0.28 },
      { el: 'O', pos: [0, 0.56, 0.34], color: '#ef4444', r: 0.2 },
      { el: 'O', pos: [0, 0.56, -0.34], color: '#ef4444', r: 0.2 },
      { el: 'O', pos: [0.54, -0.36, 0], color: '#ef4444', r: 0.2 },
      { el: 'O', pos: [-0.54, -0.36, 0], color: '#ef4444', r: 0.2 },
      { el: 'H', pos: [0.88, -0.16, 0], color: '#f8fafc', r: 0.13 },
      { el: 'H', pos: [-0.88, -0.16, 0], color: '#f8fafc', r: 0.13 },
    ],
    bonds: [[0, 1, 2], [0, 2, 2], [0, 3, 1], [0, 4, 1], [3, 5, 1], [4, 6, 1]],
  },
  {
    id: 'C2H5OH', name: 'Etanol (C2H5OH)', formula: 'C2H5OH', geometry: 'Mạch thẳng 2C + nhóm -OH', hybrid: 'sp³',
    atoms: [
      { el: 'C', pos: [-0.52, -0.05, 0], color: '#334155', r: 0.22 },
      { el: 'C', pos: [0.16, 0.18, 0], color: '#334155', r: 0.22 },
      { el: 'O', pos: [0.76, -0.18, 0], color: '#ef4444', r: 0.2 },
      { el: 'H', pos: [1.08, 0.08, 0], color: '#f8fafc', r: 0.13 },
      { el: 'H', pos: [-0.92, 0.24, 0], color: '#f8fafc', r: 0.13 },
      { el: 'H', pos: [-0.58, -0.38, 0.35], color: '#f8fafc', r: 0.13 },
      { el: 'H', pos: [-0.58, -0.38, -0.35], color: '#f8fafc', r: 0.13 },
      { el: 'H', pos: [0.18, 0.52, 0.34], color: '#f8fafc', r: 0.13 },
      { el: 'H', pos: [0.18, 0.52, -0.34], color: '#f8fafc', r: 0.13 },
    ],
    bonds: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 4, 1], [0, 5, 1], [0, 6, 1], [1, 7, 1], [1, 8, 1]],
  },
  {
    id: 'CH3COOH', name: 'Axit axetic (CH3COOH)', formula: 'CH3COOH', geometry: 'Nhóm cacboxyl -COOH phẳng', hybrid: 'sp³ + sp²',
    atoms: [
      { el: 'C', pos: [-0.55, 0, 0], color: '#334155', r: 0.22 },
      { el: 'C', pos: [0.18, 0.06, 0], color: '#334155', r: 0.22 },
      { el: 'O', pos: [0.46, 0.62, 0], color: '#ef4444', r: 0.2 },
      { el: 'O', pos: [0.68, -0.42, 0], color: '#ef4444', r: 0.2 },
      { el: 'H', pos: [1.08, -0.22, 0], color: '#f8fafc', r: 0.13 },
      { el: 'H', pos: [-0.88, 0.36, 0], color: '#f8fafc', r: 0.13 },
      { el: 'H', pos: [-0.72, -0.32, 0.35], color: '#f8fafc', r: 0.13 },
      { el: 'H', pos: [-0.72, -0.32, -0.35], color: '#f8fafc', r: 0.13 },
    ],
    bonds: [[0, 1, 1], [1, 2, 2], [1, 3, 1], [3, 4, 1], [0, 5, 1], [0, 6, 1], [0, 7, 1]],
  },
  {
    id: 'C6H6', name: 'Benzen (C6H6)', formula: 'C6H6', geometry: 'Lục giác đều phẳng (120°)', hybrid: 'sp² (vòng thơm)',
    atoms: [
      ...Array.from({ length: 6 }, (_, i) => {
        const a = (i * Math.PI) / 3;
        return { el: 'C', pos: [Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0], color: '#334155', r: 0.19 };
      }),
      ...Array.from({ length: 6 }, (_, i) => {
        const a = (i * Math.PI) / 3;
        return { el: 'H', pos: [Math.cos(a) * 0.96, Math.sin(a) * 0.96, 0], color: '#f8fafc', r: 0.12 };
      }),
    ],
    bonds: [[0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 0, 1], [0, 6, 1], [1, 7, 1], [2, 8, 1], [3, 9, 1], [4, 10, 1], [5, 11, 1]],
  },
  {
    id: 'NaCl', name: 'Tinh thể muối ăn (NaCl)', formula: 'NaCl (lập phương)', geometry: 'Mạng lập phương tâm diện', hybrid: 'Liên kết ion',
    atoms: Array.from({ length: 27 }, (_, idx) => {
      const ix = (idx % 3) - 1;
      const iy = (Math.floor(idx / 3) % 3) - 1;
      const iz = Math.floor(idx / 9) - 1;
      const isCl = (ix + iy + iz + 6) % 2 === 0;
      return { el: isCl ? 'Cl' : 'Na', pos: [ix * 0.42, iy * 0.42, iz * 0.42], color: isCl ? '#22c55e' : '#a855f7', r: isCl ? 0.16 : 0.12 };
    }),
    bonds: [],
  },
  {
    id: 'DNA', name: 'Xoắn kép DNA (Sinh học phân tử)', formula: 'A-T · G-C', geometry: 'Xoắn kép phải (B-DNA)', hybrid: 'Liên kết Hiđro',
    isDNA: true,
    atoms: [],
    bonds: [],
  },
];
