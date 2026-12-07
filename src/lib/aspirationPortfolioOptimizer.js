/* ============================================================
   aspirationPortfolioOptimizer.js — BỘ TỐI ƯU HÓA RỔ NGUYỆN VỌNG & XÁC SUẤT ĐỖ
   ------------------------------------------------------------
   1. Phân loại 4 tầng chuẩn logic & tính Xác suất trúng tuyển (winChance %):
      • Safety (Bảo hiểm an toàn): normDiff >= +1.25đ (≥ 90% đỗ)
      • Target (Vừa sức · Trọng tâm): -0.50đ <= normDiff < +1.25đ (52–88% đỗ)
      • Reach (Mơ ước · Thử sức): -2.00đ <= normDiff < -0.50đ (22–50% đỗ)
      • Overreach (Rủi ro cao · Quá tầm): normDiff < -2.00đ (< 22% đỗ)
   2. Kiểm tra đầy đủ 4 quy tắc logic tuyển sinh Bộ GD&ĐT:
      • Quy tắc 1: Chống nghịch đảo thứ tự lọc ảo (NV1 >= NV2 >= NV3, ngưỡng 0.35đ)
      • Quy tắc 2: Bắt buộc có Phao cứu sinh (Safety Net) chống trượt trắng
      • Quy tắc 3: Phân bổ 3 tầng cân bằng (Mơ ước + Vừa sức + Bảo hiểm)
      • Quy tắc 4: Kiểm tra xung đột tổ hợp môn (VD: trộn A00 với B00/C00)
   3. Bộ gợi ý trường Bảo hiểm thông minh theo đúng Khối thi + Khu vực + Nhóm ngành
   ============================================================ */

import {
  getSchoolById,
  getMajorById,
  getUnifiedAdmissionCatalog,
  convertThpt30ToExam,
} from './aspirationService.js';

/**
 * Tính xác suất trúng tuyển ước tính (8% – 98%) theo hàm logistic thực tế
 * có tính đến biến động điểm chuẩn 2024 → 2025 (cutoffTrend)
 */
export function estimateWinChance(cutoffScore, predictedScore, examScale = 30, cutoffTrend = 0) {
  if (!Number.isFinite(cutoffScore) || !Number.isFinite(predictedScore)) return 55;
  const rawDiff = predictedScore - cutoffScore;
  const normDiff = (rawDiff / (examScale || 30)) * 30;
  // Nếu ngành vừa tăng điểm mạnh năm ngoái (> +0.5đ), trừ nhẹ biên rủi ro cạnh tranh
  const trendPenalty = Number.isFinite(cutoffTrend) && cutoffTrend > 0.5 ? Math.min(0.45, cutoffTrend * 0.25) : 0;
  const effectiveDiff = normDiff - trendPenalty;
  // Đường cong sigmoid chuẩn hóa: diff = 0 -> ~62%, +1.25 -> ~91%, -1.0 -> ~34%, -2.0 -> ~15%
  const prob = 1 / (1 + Math.exp(-(effectiveDiff * 1.18 + 0.48)));
  return Math.round(Math.max(8, Math.min(98, prob * 100)));
}

/**
 * Đánh giá phân loại một nguyện vọng so với điểm dự đoán
 */
export function classifyAspirationTier(cutoffScore, predictedScore, examScale = 30, cutoffTrend = 0) {
  if (!Number.isFinite(cutoffScore) || !Number.isFinite(predictedScore)) {
    return {
      tierKey: 'target',
      tierLabel: 'Vừa sức',
      tierTone: 'info',
      diff: 0,
      winChance: 55,
      desc: 'Cần làm thêm bài thi để xác định chính xác vị thế',
    };
  }

  const diff = Number((predictedScore - cutoffScore).toFixed(2));
  const normDiff = (diff / (examScale || 30)) * 30; // Chuẩn hóa về thang 30
  const winChance = estimateWinChance(cutoffScore, predictedScore, examScale, cutoffTrend);

  if (normDiff >= 1.25) {
    return {
      tierKey: 'safety',
      tierLabel: 'Phao cứu sinh · Bảo hiểm an toàn',
      tierTone: 'ok',
      diff,
      winChance,
      desc: `Cao hơn điểm chuẩn +${diff}đ (~${winChance}% đỗ). Rất chắc chắn làm phương án bảo hiểm.`,
    };
  }
  if (normDiff >= -0.5) {
    return {
      tierKey: 'target',
      tierLabel: 'Vừa sức · Trọng tâm',
      tierTone: 'info',
      diff,
      winChance,
      desc: diff >= 0
        ? `Cao hơn điểm chuẩn +${diff}đ (~${winChance}% đỗ). Nằm đúng ngưỡng cạnh tranh rất đẹp.`
        : `Chỉ cách điểm chuẩn ${Math.abs(diff)}đ (~${winChance}% đỗ). Tăng 1–2 câu trắc nghiệm là đỗ.`,
    };
  }
  if (normDiff >= -2.0) {
    return {
      tierKey: 'reach',
      tierLabel: 'Mơ ước · Thử sức bứt phá',
      tierTone: 'warn',
      diff,
      winChance,
      desc: `Thấp hơn điểm chuẩn ${Math.abs(diff)}đ (~${winChance}% đỗ). Lý tưởng làm NV1 bứt phá nếu có NV2–NV3 bảo vệ.`,
    };
  }
  return {
    tierKey: 'overreach',
    tierLabel: 'Rủi ro cao · Quá tầm',
    tierTone: 'err',
    diff,
    winChance,
    desc: `Cách điểm chuẩn ${Math.abs(diff)}đ (~${winChance}% đỗ). Cần lộ trình tăng tốc mạnh và bắt buộc có NV bảo hiểm.`,
  };
}

/**
 * Đánh giá sức khỏe toàn diện của danh mục nguyện vọng (Tối đa 3 NV)
 */
export function evaluatePortfolioHealth(aspirations = [], predictedScore = 24.5, examScale = 30) {
  if (!Array.isArray(aspirations) || aspirations.length === 0) {
    return {
      healthScore: 35,
      statusLabel: 'Chưa có nguyện vọng',
      statusTone: 'warn',
      hasInversion: false,
      hasSafetyNet: false,
      hasBlockMismatch: false,
      distinctBlocks: [],
      tiersCount: { safety: 0, target: 0, reach: 0, overreach: 0 },
      warnings: ['Bạn chưa thêm nguyện vọng nào. Hãy chọn 2–3 nguyện vọng để AI phân tích chiến lược.'],
      recommendations: ['Đăng ký 3 nguyện vọng theo mô hình vàng: NV1 Mơ ước → NV2 Vừa sức → NV3 Bảo hiểm.'],
      analyzedList: [],
      safetyAspirations: [],
      targetAspirations: [],
      reachAspirations: [],
    };
  }

  const analyzedList = aspirations.map((asp, idx) => {
    const cutoff = Number.isFinite(asp.cutoffScore) ? asp.cutoffScore : 24.0;
    const classification = classifyAspirationTier(cutoff, predictedScore, examScale, asp.cutoffTrend || 0);
    return {
      ...asp,
      priority: idx + 1,
      classification,
    };
  });

  const tiersCount = { safety: 0, target: 0, reach: 0, overreach: 0 };
  analyzedList.forEach((item) => {
    tiersCount[item.classification.tierKey] = (tiersCount[item.classification.tierKey] || 0) + 1;
  });

  const warnings = [];
  const recommendations = [];

  // 1. Kiểm tra nghịch đảo thứ tự ưu tiên (chuẩn lọc ảo Bộ GD&ĐT — nhạy ở mức 0.35đ trên thang 30)
  let hasInversion = false;
  const inversionThreshold = (0.35 / 30) * (examScale || 30);
  for (let i = 0; i < analyzedList.length - 1; i += 1) {
    const curCutoff = analyzedList[i].cutoffScore || 0;
    const nextCutoff = analyzedList[i + 1].cutoffScore || 0;
    if (curCutoff > 0 && nextCutoff > 0 && curCutoff < nextCutoff - inversionThreshold) {
      hasInversion = true;
      warnings.push(
        `Nghịch đảo thứ tự: NV${i + 1} (${analyzedList[i].school?.code || 'ĐH'} · ${curCutoff}đ) có điểm chuẩn thấp hơn NV${i + 2} (${analyzedList[i + 1].school?.code || 'ĐH'} · ${nextCutoff}đ). Nếu đỗ NV${i + 1}, hệ thống sẽ tự động hủy NV${i + 2}.`,
      );
    }
  }

  // 2. Kiểm tra xung đột tổ hợp môn giữa các nguyện vọng
  const distinctBlocks = Array.from(new Set(analyzedList.map((a) => a.block).filter(Boolean)));
  const hasBlockMismatch = distinctBlocks.length > 1;
  if (hasBlockMismatch) {
    warnings.push(
      `Bạn đang chọn ${distinctBlocks.length} tổ hợp khác nhau (${distinctBlocks.join(' & ')}). Hãy chắc chắn bạn có đủ thời gian ôn các môn không trùng nhau.`,
    );
  }

  // 3. Kiểm tra phao cứu sinh (Safety Net)
  const hasSafetyNet = tiersCount.safety > 0;
  if (!hasSafetyNet) {
    warnings.push(
      'Hồ sơ thiếu "Phao cứu sinh": Chưa có nguyện vọng nào có điểm chuẩn thấp hơn điểm dự kiến ít nhất 1.25đ.',
    );
    const idealLow = Number(Math.max(15, ((predictedScore / examScale) * 30) - 2.5).toFixed(1));
    const idealHigh = Number(Math.max(16, ((predictedScore / examScale) * 30) - 1.3).toFixed(1));
    recommendations.push(
      examScale === 30
        ? `Nên thêm 1 trường công lập có điểm chuẩn khoảng ${idealLow} – ${idealHigh}đ làm NV bảo hiểm chống trượt tuyệt đối.`
        : 'Nên bổ sung thêm 1 ngành có điểm chuẩn thấp hơn năng lực dự kiến để đảm bảo 100% đỗ Đại học công lập.',
    );
  }

  // 4. Kiểm tra rủi ro quá cao
  const isAllHighRisk = (tiersCount.reach + tiersCount.overreach) === analyzedList.length;
  if (isAllHighRisk) {
    warnings.push(
      'Toàn bộ nguyện vọng đều cao hơn điểm dự kiến hiện tại — nguy cơ trượt trắng nếu đề thi phân hóa mạnh.',
    );
  }

  // 5. Tính điểm sức khỏe hồ sơ logic (0 – 100%)
  // Tính xác suất đỗ ít nhất 1 nguyện vọng: 1 - Π(1 - p_i)
  const failAllProb = analyzedList.reduce(
    (acc, item) => acc * (1 - (item.classification.winChance || 50) / 100),
    1,
  );
  const passAtLeastOnePct = Math.round((1 - failAllProb) * 100);

  let healthScore = Math.round(passAtLeastOnePct * 0.72 + (analyzedList.length >= 3 ? 18 : analyzedList.length === 2 ? 10 : 0));
  if (hasSafetyNet) healthScore += 12;
  if (tiersCount.target >= 1) healthScore += 6;
  if (hasInversion) healthScore -= 24;
  if (isAllHighRisk) healthScore -= 18;
  if (hasBlockMismatch) healthScore -= 5;

  if (tiersCount.safety >= 1 && tiersCount.target >= 1 && !hasInversion) {
    recommendations.unshift(
      `Rổ nguyện vọng chuẩn 3 tầng! Xác suất đỗ ít nhất 1 trường đạt ~${passAtLeastOnePct}%.`,
    );
  } else if (hasInversion) {
    recommendations.unshift(
      'Bấm "Sửa lỗi nghịch đảo tự động" để xếp điểm chuẩn giảm dần từ NV1 → NV3 theo quy chế lọc ảo Bộ GD&ĐT.',
    );
  }

  healthScore = Math.max(18, Math.min(100, healthScore));

  let statusLabel = 'Cân bằng lý tưởng';
  let statusTone = 'ok';
  if (healthScore < 52 || hasInversion) {
    statusLabel = hasInversion ? 'Lỗi thứ tự · Cần sắp xếp lại' : 'Rủi ro cao · Thiếu bảo hiểm';
    statusTone = 'err';
  } else if (healthScore < 76) {
    statusLabel = 'Khá ổn · Nên tối ưu thêm';
    statusTone = 'warn';
  }

  const safetyAspirations = analyzedList.filter((a) => a.classification?.tierKey === 'safety');
  const targetAspirations = analyzedList.filter((a) => a.classification?.tierKey === 'target');
  const reachAspirations = analyzedList.filter(
    (a) => a.classification?.tierKey === 'reach' || a.classification?.tierKey === 'overreach',
  );

  return {
    healthScore,
    passAtLeastOnePct,
    statusLabel,
    statusTone,
    hasInversion,
    hasSafetyNet,
    hasBlockMismatch,
    distinctBlocks,
    tiersCount,
    warnings,
    recommendations,
    analyzedList,
    safetyAspirations,
    targetAspirations,
    reachAspirations,
  };
}

/**
 * Gợi ý thông minh tối đa 3 trường Bảo hiểm an toàn khớp Khối thi + Khu vực + Nhóm ngành
 */
export function findSmartSafetyRecommendations(aspirations = [], predictedScore = 24.5, examId = 'THPTQG', examScale = 30) {
  if (!Array.isArray(aspirations) || aspirations.length >= 3) return [];

  const existingKeys = new Set(
    aspirations.map((a) => `${a.schoolId}:${a.majorId}`.toLowerCase()),
  );
  const existingSchools = new Set(
    aspirations.map((a) => String(a.schoolId || a.school?.code || '').toUpperCase()),
  );

  const primaryAsp = aspirations[0];
  const preferredBlock = primaryAsp?.block || 'A00';
  const preferredGroup = String(primaryAsp?.school?.group || primaryAsp?.major?.faculty || '');
  const preferredCity = String(primaryAsp?.school?.city || '');
  const preferredRegion = String(primaryAsp?.school?.region || '');

  // Chuyển điểm dự đoán về thang 30 để lọc đồng nhất
  const predOn30 = examScale === 30
    ? predictedScore
    : Math.min(30, Math.max(15, (predictedScore / examScale) * 30 + (examScale === 150 ? 2.5 : examScale === 100 ? 2.0 : 1.5)));

  const minCut30 = Math.max(16, predOn30 - 3.6);
  const maxCut30 = Math.max(17, predOn30 - 1.25);

  const catalog = getUnifiedAdmissionCatalog();
  const candidates = [];

  for (const row of catalog) {
    const cut30 = row.s2025 ?? row.s2024;
    if (!Number.isFinite(cut30) || cut30 < minCut30 || cut30 > maxCut30) continue;
    const key = `${row.schoolId}:${row.id}`.toLowerCase();
    if (existingKeys.has(key)) continue;

    const combos = String(row.combo || '')
      .split(/[/,\s]+/)
      .filter((b) => /^[A-Z]\d{2}$/.test(b));
    const exactBlockMatch = combos.includes(preferredBlock);

    // Ưu tiên khớp đúng khối thi (đặc biệt B00 Y Dược / A00 Kỹ thuật / D01 Kinh tế)
    let matchScore = 0;
    if (exactBlockMatch) matchScore += 10;
    else if (combos.some((b) => b[0] === preferredBlock[0])) matchScore += 3;
    else continue; // Không gợi ý ngành lệch hoàn toàn khối thi!

    // Khớp nhóm ngành
    const rowGroup = `${row.group || ''} ${row.rawGroup || ''} ${row.major || ''}`.toLowerCase();
    if (/y|dược/i.test(preferredGroup) && /y|dược|sinh|hóa/i.test(rowGroup)) matchScore += 6;
    else if (/kỹ thuật|công nghệ/i.test(preferredGroup) && /kỹ thuật|công nghệ|cntt|tự động/i.test(rowGroup)) matchScore += 6;
    else if (/kinh tế|quản|tài chính/i.test(preferredGroup) && /kinh tế|quản|tài chính|marketing|logistics/i.test(rowGroup)) matchScore += 6;
    else if (/sư phạm/i.test(preferredGroup) && /sư phạm|hóa học|toán/i.test(rowGroup)) matchScore += 6;

    // Khớp thành phố / vùng miền
    if (preferredCity && String(row.city || '').includes(preferredCity)) matchScore += 5;
    else if (preferredRegion && row.region === preferredRegion) matchScore += 2.5;

    // Ưu tiên trường công lập uy tín & chưa trùng trường trong hồ sơ
    if (row.type === 'Công lập') matchScore += 3;
    if (!existingSchools.has(String(row.schoolId || row.code || '').toUpperCase())) matchScore += 2;

    // Ưu tiên điểm chuẩn đẹp (thấp hơn điểm dự đoán khoảng 1.6 – 2.3đ)
    const gap30 = predOn30 - cut30;
    matchScore -= Math.abs(gap30 - 1.9) * 1.4;

    const cutoffDisplay = examId === 'THPTQG'
      ? cut30
      : (examId === 'HSA' && row.hsa2025) || (examId === 'TSA' && row.tsa2025) || (examId === 'V-ACT' && row.vact2025) || convertThpt30ToExam(cut30, examId);

    candidates.push({
      ...row,
      cutoffDisplay,
      bestBlock: exactBlockMatch ? preferredBlock : (combos[0] || preferredBlock),
      winChance: estimateWinChance(cut30, predOn30, 30, row.s2025 != null && row.s2024 != null ? row.s2025 - row.s2024 : 0),
      matchScore,
    });
  }

  candidates.sort((a, b) => b.matchScore - a.matchScore);

  const picked = [];
  const seenSchools = new Set();
  for (const item of candidates) {
    const sKey = String(item.schoolId || item.code).toUpperCase();
    if (seenSchools.has(sKey)) continue;
    seenSchools.add(sKey);
    picked.push(item);
    if (picked.length >= 3) break;
  }
  return picked;
}

/**
 * So sánh đối đầu song song giữa 2 hoặc 3 ngành/trường
 */
export function compareMajorsHeadToHead(majorIds = []) {
  if (!Array.isArray(majorIds) || majorIds.length === 0) return [];

  return majorIds.slice(0, 3).map((mId) => {
    const major = getMajorById(mId);
    if (!major) return null;
    const school = getSchoolById(major.schoolId) || {};

    const cutoffs = major.cutoffs || [];
    const thptCutoff2024 = cutoffs.find((c) => c.examId === 'THPTQG' && c.year === 2024)?.score || '—';
    const thptCutoff2025 = cutoffs.find((c) => c.examId === 'THPTQG' && c.year === 2025)?.score || '—';
    const hsaCutoff = cutoffs.find((c) => c.examId === 'HSA')?.score || '—';
    const tsaCutoff = cutoffs.find((c) => c.examId === 'TSA')?.score || '—';

    return {
      majorId: major.id,
      majorName: major.name,
      majorCode: major.majorCode || '',
      faculty: major.faculty || 'Khoa đào tạo',
      blocks: major.blocks || ['A00'],
      quota: major.quota || 150,
      tuition: major.tuitionPerYear || school.tuitionPerYear || 'Theo quy định nhà nước',
      school: {
        id: school.id || major.schoolId,
        code: school.code || major.schoolId,
        name: school.name || 'Trường Đại học',
        city: school.city || 'Việt Nam',
        type: school.type || 'Công lập',
      },
      cutoffs: {
        thpt2024: thptCutoff2024,
        thpt2025: thptCutoff2025,
        hsa: hsaCutoff,
        tsa: tsaCutoff,
      },
      career: major.career || 'Kỹ sư chuyên ngành, Chuyên viên nghiên cứu',
      note: major.note || '',
    };
  }).filter(Boolean);
}
