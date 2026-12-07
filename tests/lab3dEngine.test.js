import { describe, it, expect } from 'vitest';
import {
  createContainer,
  addChemical,
  transferLiquid,
  applyHeatReactions,
  volumeOf,
  solidMassOf,
  computePH,
  dominantColor,
  suggestReactionsFor,
  FLAME_IONS,
  ELECTROLYTES,
  MOLECULES_3D,
} from '../src/features/lab3d/engine.js';

describe('Lab3D Chemistry Engine v3 Pro', () => {
  it('cho phép thả chất rắn vào cốc trống trước rồi mới rót axit để phản ứng', () => {
    const beaker = createContainer('beaker1', 250);
    const r1 = addChemical(beaker, 'CaCO3', 5);
    expect(r1.ok).toBe(true);
    expect(volumeOf(beaker)).toBe(0);
    expect(solidMassOf(beaker)).toBeGreaterThan(0);

    const r2 = addChemical(beaker, 'HCl', 30);
    expect(r2.ok).toBe(true);
    expect(r2.events.some((e) => e.eq?.includes('CaCO3 + 2HCl'))).toBe(true);
    expect(beaker.gas?.gas).toBe('CO2');
  });

  it('mô phỏng đúng tính lưỡng tính 2 chiều của Al(OH)3: tan trong cả NaOH dư và HCl', () => {
    const b1 = createContainer('beaker1', 250);
    addChemical(b1, 'AlCl3', 20);
    const rPrecip = addChemical(b1, 'NaOH', 15);
    expect(rPrecip.events.some((e) => e.eq?.includes('AlCl3 + 3NaOH'))).toBe(true);
    expect(b1.precipitates.some((p) => p.formula === 'Al(OH)3')).toBe(true);

    const rDissolveBase = addChemical(b1, 'NaOH', 35);
    expect(rDissolveBase.events.some((e) => e.type === 'hoa-tan-kettua')).toBe(true);
    expect(b1.precipitates.some((p) => p.formula === 'Al(OH)3')).toBe(false);

    // Chiều hòa tan trong axit mạnh HCl
    const b2 = createContainer('beaker2', 250);
    addChemical(b2, 'AlCl3', 20);
    addChemical(b2, 'NaOH', 15);
    expect(b2.precipitates.some((p) => p.formula === 'Al(OH)3')).toBe(true);
    const rDissolveAcid = addChemical(b2, 'HCl', 20);
    expect(rDissolveAcid.events.some((e) => e.type === 'hoa-tan-kettua')).toBe(true);
    expect(b2.precipitates.some((p) => p.formula === 'Al(OH)3')).toBe(false);
  });

  it('mô phỏng tạo phức đồng [Cu(NH3)4](OH)2 khi rót NH3 dư vào CuSO4', () => {
    const tube = createContainer('tube1', 100);
    addChemical(tube, 'CuSO4', 15);
    const r1 = addChemical(tube, 'NH3', 10);
    expect(r1.events.some((e) => e.eq?.includes('CuSO4 + 2NH3'))).toBe(true);

    const r2 = addChemical(tube, 'NH3', 30);
    expect(r2.events.some((e) => e.type === 'tao-phuc')).toBe(true);
    expect(tube.precipitates.length).toBe(0);
  });

  it('nhiệt phân kết tủa xanh Cu(OH)2 thành CuO đen khi đun nóng >= 65°C', () => {
    const beaker = createContainer('beaker1', 250);
    addChemical(beaker, 'CuSO4', 20);
    addChemical(beaker, 'NaOH', 20);
    expect(beaker.precipitates.some((p) => p.formula === 'Cu(OH)2')).toBe(true);

    beaker.temp = 72;
    const evs = applyHeatReactions(beaker);
    expect(evs.some((e) => e.type === 'nhiet-phan')).toBe(true);
    expect(beaker.precipitates.some((p) => p.formula === 'CuO')).toBe(true);
  });

  it('bảo toàn thể tích & không tiêu hao xúc tác MnO2 trong phản ứng 2H2O2 -> 2H2O + O2', () => {
    const beaker = createContainer('beaker1', 250);
    addChemical(beaker, 'H2O2', 65);
    const r = addChemical(beaker, 'MnO2', 2);
    expect(r.events.some((e) => e.eq?.includes('2H2O2'))).toBe(true);
    expect(beaker.gas?.gas).toBe('O2');
    // Không bị nhân đôi thể tích (vẫn xấp xỉ 65 mL, không phải 130 mL!)
    expect(volumeOf(beaker)).toBeCloseTo(65, 0);
    // Xúc tác MnO2 vẫn còn nguyên 2g ở dạng rắn
    const mno2 = beaker.contents.find((c) => c.id === 'MnO2');
    expect(mno2?.gram).toBeCloseTo(2, 1);
    expect(mno2?.mL || 0).toBe(0);
  });

  it('không lặp phản ứng giả với AgNO3 + NaCl dư hoặc BaCl2 + CuSO4 dư', () => {
    const b1 = createContainer('b1', 250);
    addChemical(b1, 'AgNO3', 40);
    const r1 = addChemical(b1, 'NaCl', 10);
    expect(r1.events.filter((e) => e.eq?.includes('AgCl')).length).toBe(1);
    expect(volumeOf(b1)).toBeCloseTo(50, 0);

    const b2 = createContainer('b2', 250);
    addChemical(b2, 'BaCl2', 30);
    const r2 = addChemical(b2, 'CuSO4', 10);
    expect(r2.events.filter((e) => e.eq?.includes('BaSO4')).length).toBe(1);
    expect(volumeOf(b2)).toBeCloseTo(40, 0);

    // AgNO3 dư + KI chỉ tạo AgI, KHÔNG tạo thêm AgCl giả
    const b3 = createContainer('b3', 250);
    addChemical(b3, 'AgNO3', 40);
    const r3 = addChemical(b3, 'KI', 10);
    expect(r3.events.some((e) => e.eq?.includes('AgI'))).toBe(true);
    expect(r3.events.some((e) => e.eq?.includes('AgCl'))).toBe(false);
  });

  it('mô phỏng phức đỏ máu Fe(SCN)3 và cân bằng đảo chiều K2Cr2O7 <-> K2CrO4', () => {
    const b1 = createContainer('b1', 250);
    addChemical(b1, 'FeCl3', 20);
    const r1 = addChemical(b1, 'KSCN', 20);
    expect(r1.events.some((e) => e.eq?.includes('Fe(SCN)3'))).toBe(true);

    const b2 = createContainer('b2', 250);
    addChemical(b2, 'K2Cr2O7', 25);
    const rToYellow = addChemical(b2, 'NaOH', 20);
    expect(rToYellow.events.some((e) => e.eq?.includes('K2CrO4'))).toBe(true);
    const rBackOrange = addChemical(b2, 'H2SO4', 20);
    expect(rBackOrange.events.some((e) => e.eq?.includes('K2Cr2O7'))).toBe(true);
  });

  it('mô phỏng Hóa Hữu cơ: Tráng bạc Tollens, Glucozơ + Cu(OH)2 -> Cu2O đỏ gạch, Rắn đen Cacbon & Este hóa', () => {
    // 1. Tráng bạc
    const bSilver = createContainer('bSilver', 250);
    addChemical(bSilver, 'AgNO3', 20);
    addChemical(bSilver, 'NH3', 30);
    addChemical(bSilver, 'Glucose', 20);
    bSilver.temp = 65;
    const evSilver = applyHeatReactions(bSilver);
    expect(evSilver.some((e) => e.type === 'trang-bac')).toBe(true);
    expect(bSilver.silverMirror).toBe(true);

    // 2. Glucozơ hòa tan Cu(OH)2 rồi đun -> Cu2O đỏ gạch
    const bCu2O = createContainer('bCu2O', 250);
    addChemical(bCu2O, 'CuSO4', 20);
    addChemical(bCu2O, 'NaOH', 20);
    const rComplex = addChemical(bCu2O, 'Glucose', 20);
    expect(rComplex.events.some((e) => e.type === 'tao-phuc')).toBe(true);
    bCu2O.temp = 75;
    const evRed = applyHeatReactions(bCu2O);
    expect(evRed.some((e) => e.eq?.includes('Cu2O'))).toBe(true);
    expect(bCu2O.precipitates.some((p) => p.formula === 'Cu2O')).toBe(true);

    // 3. Rắn đen Cacbon
    const bCarbon = createContainer('bCarbon', 250);
    addChemical(bCarbon, 'Sucrose', 6);
    const rCarb = addChemical(bCarbon, 'H2SO4_conc', 30);
    expect(rCarb.events.some((e) => e.type === 'than-hoa')).toBe(true);
    expect(bCarbon.carbonSnake).toBeTruthy();

    // 4. Este hóa tạo lớp nổi
    const bEster = createContainer('bEster', 250);
    addChemical(bEster, 'C2H5OH', 20);
    addChemical(bEster, 'CH3COOH', 20);
    addChemical(bEster, 'H2SO4_conc', 10);
    bEster.temp = 70;
    const evEster = applyHeatReactions(bEster);
    expect(evEster.some((e) => e.type === 'este-hoa')).toBe(true);
    expect(bEster.topLayer?.formula).toBe('CH3COOC2H5');
  });

  it('chặn Natri mặc định nhưng cho phép chạy trong Chế độ Tủ hút an toàn', () => {
    const b = createContainer('bNa', 250);
    addChemical(b, 'H2O', 60);
    addChemical(b, 'PPT', 1);

    const blocked = addChemical(b, 'Na', 1.5);
    expect(blocked.ok).toBe(false);
    expect(blocked.blocked).toBe(true);

    const allowed = addChemical(b, 'Na', 1.5, { safeMode: true });
    expect(allowed.ok).toBe(true);
    expect(allowed.events.some((e) => e.type === 'natri-nuoc')).toBe(true);
    expect(computePH(b)).toBeGreaterThan(10);
    expect(dominantColor(b)).toBe('#ec4899');
  });

  it('san dung dịch giữa 2 dụng cụ (transferLiquid) và kích hoạt phản ứng ở dụng cụ đích', () => {
    const beaker = createContainer('beaker1', 250);
    const flask = { ...createContainer('erlenmeyer1', 250), name: 'Bình tam giác' };

    addChemical(beaker, 'BaCl2', 30);
    addChemical(flask, 'H2SO4', 20);

    const res = transferLiquid(beaker, flask, 20);
    expect(res.ok).toBe(true);
    expect(res.movedMl).toBe(20);
    expect(volumeOf(beaker)).toBeCloseTo(10, 0);
    expect(res.events.some((e) => e.eq?.includes('BaCl2 + H2SO4'))).toBe(true);
    expect(flask.precipitates.some((p) => p.formula === 'BaSO4')).toBe(true);
  });

  it('hỗ trợ đầy đủ chỉ thị vạn năng (Universal), Metyl da cam (MO) và gợi ý thông minh', () => {
    const cAcid = createContainer('c1', 250);
    addChemical(cAcid, 'HCl', 20);
    const rMO = addChemical(cAcid, 'MO', 1);
    expect(rMO.events[0].text).toContain('ĐỎ');

    const cUni = createContainer('c2', 250);
    addChemical(cUni, 'H2O', 30);
    addChemical(cUni, 'Universal', 1);
    expect(dominantColor(cUni)).toBe('#22c55e');

    const bAg = createContainer('bAg', 250);
    addChemical(bAg, 'AgNO3', 20);
    const suggestions = suggestReactionsFor(bAg);
    expect(suggestions.length).toBeGreaterThan(0);
  });

  it('cung cấp đầy đủ dữ liệu Đa trạm 3D (Flame Test, Điện phân, Phân tử nối ba C2H2 & DNA)', () => {
    expect(FLAME_IONS.length).toBeGreaterThanOrEqual(8);
    expect(Object.keys(ELECTROLYTES)).toEqual(expect.arrayContaining(['CuSO4', 'H2O', 'NaCl']));
    expect(MOLECULES_3D.some((m) => m.isDNA)).toBe(true);
    expect(MOLECULES_3D.some((m) => m.id === 'C2H2' && m.bonds.some((b) => b[2] === 3))).toBe(true);
  });
});
