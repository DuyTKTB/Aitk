/* ============================================================
   homeroomCore.js — Logic thuần cho Giáo viên Chủ nhiệm (GVCN)
   & Phân loại lớp Giảng dạy Bộ môn đa khối (GVBM)
   ------------------------------------------------------------
   Không import Firebase để chạy test đơn vị trực tiếp với Vitest.
   Bao gồm:
     • Điểm danh chuyên cần (Có mặt / Có phép / Không phép / Muộn)
     • Nề nếp & Thi đua theo Tổ (Tổ 1–4, cộng/trừ điểm)
     • Thu tiền & Quỹ lớp (Khoản thu, Trạng thái nộp, Chi quỹ, Tồn quỹ)
     • Lao động & Trực nhật
     • Phong trào Văn hóa – Văn nghệ – Thể thao
     • Tổng hợp Học lực đa môn & Xếp loại Hạnh kiểm / Rèn luyện (TT22)
     • Tạo tin nhắn Zalo / Sổ liên lạc Phụ huynh tổng hợp
     • Nhóm lớp theo Khối → Môn cho GVBM dạy nhiều lớp nhiều khối
   ============================================================ */

export const ATTENDANCE_STATUSES = [
  { key: 'present', label: 'Có mặt', short: 'CM', tone: 'good' },
  { key: 'excused', label: 'Có phép', short: 'P', tone: 'mid' },
  { key: 'unexcused', label: 'Không phép', short: 'KP', tone: 'bad' },
  { key: 'late', label: 'Đi muộn', short: 'M', tone: 'warn' },
];

export const CONDUCT_PRESETS = [
  { id: 'good_work', label: 'Làm việc tốt / Giúp đỡ bạn', points: 3, kind: 'plus' },
  { id: 'active_class', label: 'Tích cực xây dựng bài / Tự quản tốt', points: 2, kind: 'plus' },
  { id: 'clean_duty', label: 'Trực nhật / Lao động xuất sắc', points: 2, kind: 'plus' },
  { id: 'movement_win', label: 'Đạt giải phong trào VH-VN-TT', points: 5, kind: 'plus' },
  { id: 'late_school', label: 'Đi học muộn', points: -2, kind: 'minus' },
  { id: 'uniform_err', label: 'Vi phạm đồng phục / Tác phong', points: -2, kind: 'minus' },
  { id: 'noise_err', label: 'Mất trật tự / Vi phạm nội quy giờ học', points: -3, kind: 'minus' },
  { id: 'unexcused_abs', label: 'Nghỉ học không phép', points: -5, kind: 'minus' },
  { id: 'missing_duty', label: 'Bỏ trực nhật / Không tham gia lao động', points: -3, kind: 'minus' },
];

export const DEFAULT_TEAMS = ['Tổ 1', 'Tổ 2', 'Tổ 3', 'Tổ 4'];

export const DUTY_TYPES = [
  { key: 'daily', label: 'Trực nhật lớp' },
  { key: 'labor', label: 'Lao động vệ sinh' },
  { key: 'green', label: 'Chăm sóc công trình măng non / cây xanh' },
  { key: 'event', label: 'Chuẩn bị cơ sở vật chất / sự kiện' },
];

export const DUTY_STATUSES = [
  { key: 'pending', label: 'Chưa chấm', tone: 'na' },
  { key: 'done', label: 'Hoàn thành', tone: 'good' },
  { key: 'absent', label: 'Vắng / Chưa đạt', tone: 'bad' },
];

export const ACTIVITY_CATEGORIES = [
  { key: 'van_nghe', label: 'Văn nghệ' },
  { key: 'the_thao', label: 'Thể thao' },
  { key: 'van_hoa', label: 'Văn hóa / Học thuật' },
  { key: 'doan_doi', label: 'Đoàn - Đội / Ngoại khóa' },
];

export const FEE_STATUSES = [
  { key: 'unpaid', label: 'Chưa đóng', tone: 'bad' },
  { key: 'paid', label: 'Đã đóng', tone: 'good' },
  { key: 'exempt', label: 'Miễn giảm', tone: 'mid' },
];

export const TT22_CONDUCT_LEVELS = [
  { key: 'tot', label: 'Tốt', tone: 'good' },
  { key: 'kha', label: 'Khá', tone: 'ex' },
  { key: 'dat', label: 'Đạt', tone: 'mid' },
  { key: 'chua_dat', label: 'Chưa đạt', tone: 'bad' },
];

export const TT22_ACADEMIC_LEVELS = [
  { key: 'tot', label: 'Tốt', tone: 'good' },
  { key: 'kha', label: 'Khá', tone: 'ex' },
  { key: 'dat', label: 'Đạt', tone: 'mid' },
  { key: 'chua_dat', label: 'Chưa đạt', tone: 'bad' },
];

export const DEFAULT_TT22_SUBJECTS = [
  'Toán',
  'Ngữ văn',
  'Tiếng Anh',
  'Vật lí',
  'Hóa học',
  'Sinh học',
  'Lịch sử',
  'Địa lí',
  'GDKT&PL',
  'Tin học',
  'Công nghệ',
];

export function todayIsoDate(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function memberIdOf(m, idx = 0) {
  return String(m?.id || m?.uid || m?.studentId || `m_${idx}`);
}

export function memberNameOf(m, idx = 0) {
  return String(m?.name || m?.studentName || `Học sinh ${idx + 1}`).trim();
}

export function formatVnd(amount) {
  const n = Math.round(Number(amount) || 0);
  return `${n.toLocaleString('vi-VN')} đ`;
}

/**
 * Tự động chia đều học sinh vào các tổ (1..teamCount) theo thứ tự danh sách.
 */
export function buildBalancedTeamMap(members = [], teamNames = DEFAULT_TEAMS) {
  const names = teamNames.length ? teamNames : DEFAULT_TEAMS;
  const out = {};
  (members || []).forEach((m, idx) => {
    out[memberIdOf(m, idx)] = names[idx % names.length];
  });
  return out;
}

/**
 * Tổng hợp điểm danh theo học sinh và theo ngày.
 */
export function summarizeAttendance(records = [], members = [], { fromDate = '', toDate = '' } = {}) {
  const filtered = (records || []).filter((rec) => {
    const d = String(rec?.date || '');
    if (!d) return false;
    if (fromDate && d < fromDate) return false;
    if (toDate && d > toDate) return false;
    return true;
  });

  const byStudent = {};
  (members || []).forEach((m, idx) => {
    const sid = memberIdOf(m, idx);
    byStudent[sid] = {
      studentId: sid,
      studentName: memberNameOf(m, idx),
      present: 0,
      excused: 0,
      unexcused: 0,
      late: 0,
      totalDays: 0,
      rate: null,
      warning: false,
    };
  });

  filtered.forEach((rec) => {
    const entries = rec?.entries || {};
    Object.entries(entries).forEach(([sid, entry]) => {
      const status = typeof entry === 'string' ? entry : (entry?.status || 'present');
      if (!byStudent[sid]) {
        byStudent[sid] = {
          studentId: sid,
          studentName: entry?.name || 'Học sinh',
          present: 0,
          excused: 0,
          unexcused: 0,
          late: 0,
          totalDays: 0,
          rate: null,
          warning: false,
        };
      }
      const row = byStudent[sid];
      if (status === 'excused') row.excused += 1;
      else if (status === 'unexcused') row.unexcused += 1;
      else if (status === 'late') row.late += 1;
      else row.present += 1;
      row.totalDays += 1;
    });
  });

  const rows = Object.values(byStudent).map((r) => {
    const attended = r.present + r.late;
    const rate = r.totalDays > 0 ? Math.round((attended / r.totalDays) * 100) : null;
    const warning = r.unexcused >= 2 || r.late >= 3 || (r.totalDays >= 5 && rate !== null && rate < 85);
    const enriched = { ...r, rate, warning };
    byStudent[r.studentId] = enriched;
    return enriched;
  });

  const totalSlots = rows.reduce((a, r) => a + r.totalDays, 0);
  const totalPresent = rows.reduce((a, r) => a + r.present + r.late, 0);
  const totalUnexcused = rows.reduce((a, r) => a + r.unexcused, 0);
  const totalExcused = rows.reduce((a, r) => a + r.excused, 0);
  const totalLate = rows.reduce((a, r) => a + r.late, 0);
  const overallRate = totalSlots > 0 ? Math.round((totalPresent / totalSlots) * 100) : null;

  return {
    daysCount: filtered.length,
    rows,
    byStudent,
    overallRate,
    totalUnexcused,
    totalExcused,
    totalLate,
    warningStudents: rows.filter((r) => r.warning),
  };
}

/**
 * Tổng hợp điểm nề nếp (mốc khởi điểm 100) theo từng học sinh và từng Tổ.
 */
export function summarizeConduct(logs = [], members = [], teamMap = {}, baseScore = 100) {
  const byStudent = {};
  (members || []).forEach((m, idx) => {
    const sid = memberIdOf(m, idx);
    byStudent[sid] = {
      studentId: sid,
      studentName: memberNameOf(m, idx),
      team: teamMap?.[sid] || DEFAULT_TEAMS[idx % DEFAULT_TEAMS.length],
      score: baseScore,
      plusCount: 0,
      minusCount: 0,
      plusPoints: 0,
      minusPoints: 0,
      logs: [],
    };
  });

  (logs || []).forEach((log) => {
    const sid = String(log?.studentId || '');
    if (!sid) return;
    if (!byStudent[sid]) {
      byStudent[sid] = {
        studentId: sid,
        studentName: log.studentName || 'Học sinh',
        team: teamMap?.[sid] || log.team || 'Tổ 1',
        score: baseScore,
        plusCount: 0,
        minusCount: 0,
        plusPoints: 0,
        minusPoints: 0,
        logs: [],
      };
    }
    const pts = Number(log.points) || 0;
    const row = byStudent[sid];
    row.score += pts;
    if (pts >= 0) {
      row.plusCount += 1;
      row.plusPoints += pts;
    } else {
      row.minusCount += 1;
      row.minusPoints += Math.abs(pts);
    }
    row.logs.push(log);
  });

  const rows = Object.values(byStudent).sort((a, b) => b.score - a.score || a.studentName.localeCompare(b.studentName, 'vi'));

  const teamStatsMap = {};
  DEFAULT_TEAMS.forEach((t) => {
    teamStatsMap[t] = { team: t, members: 0, totalScore: 0, avgScore: baseScore, plusCount: 0, minusCount: 0 };
  });
  rows.forEach((r) => {
    const t = r.team || 'Tổ 1';
    if (!teamStatsMap[t]) {
      teamStatsMap[t] = { team: t, members: 0, totalScore: 0, avgScore: baseScore, plusCount: 0, minusCount: 0 };
    }
    teamStatsMap[t].members += 1;
    teamStatsMap[t].totalScore += r.score;
    teamStatsMap[t].plusCount += r.plusCount;
    teamStatsMap[t].minusCount += r.minusCount;
  });

  const teams = Object.values(teamStatsMap)
    .map((t) => ({
      ...t,
      avgScore: t.members > 0 ? Math.round((t.totalScore / t.members) * 10) / 10 : baseScore,
    }))
    .sort((a, b) => b.avgScore - a.avgScore);

  const avgClassScore = rows.length
    ? Math.round((rows.reduce((a, r) => a + r.score, 0) / rows.length) * 10) / 10
    : baseScore;

  return {
    rows,
    byStudent,
    teams,
    avgClassScore,
    attentionStudents: rows.filter((r) => r.score < 90 || r.minusCount >= 2),
  };
}

/**
 * Tổng hợp Thu tiền & Chi quỹ lớp.
 */
export function summarizeFees(campaigns = [], expenses = [], members = []) {
  const memberIds = (members || []).map((m, idx) => memberIdOf(m, idx));
  const studentUnpaidMap = {};
  memberIds.forEach((sid) => { studentUnpaidMap[sid] = []; });

  let totalExpected = 0;
  let totalCollected = 0;

  const campaignSummaries = (campaigns || []).map((c) => {
    const amountPerStudent = Math.max(0, Number(c.amountPerStudent) || 0);
    const payments = c.payments || {};
    let paidCount = 0;
    let exemptCount = 0;
    let unpaidCount = 0;
    let collected = 0;
    let expected = 0;

    (members || []).forEach((m, idx) => {
      const sid = memberIdOf(m, idx);
      const p = payments[sid];
      const st = typeof p === 'string' ? p : (p?.status || 'unpaid');
      if (st === 'paid') {
        paidCount += 1;
        const paidAmt = Number(p?.amount) > 0 ? Number(p.amount) : amountPerStudent;
        collected += paidAmt;
        expected += amountPerStudent;
      } else if (st === 'exempt') {
        exemptCount += 1;
      } else {
        unpaidCount += 1;
        expected += amountPerStudent;
        if (!studentUnpaidMap[sid]) studentUnpaidMap[sid] = [];
        studentUnpaidMap[sid].push({
          campaignId: c.id,
          title: c.title || 'Khoản thu',
          amount: amountPerStudent,
          dueDate: c.dueDate || '',
        });
      }
    });

    totalExpected += expected;
    totalCollected += collected;

    return {
      ...c,
      amountPerStudent,
      paidCount,
      exemptCount,
      unpaidCount,
      collected,
      expected,
      pct: expected > 0 ? Math.min(100, Math.round((collected / expected) * 100)) : 0,
    };
  });

  const totalExpenses = (expenses || []).reduce((sum, ex) => sum + Math.max(0, Number(ex.amount) || 0), 0);
  const balance = totalCollected - totalExpenses;

  return {
    campaigns: campaignSummaries,
    totalExpected,
    totalCollected,
    totalRemaining: Math.max(0, totalExpected - totalCollected),
    totalExpenses,
    balance,
    studentUnpaidMap,
  };
}

/**
 * Tổng hợp Lao động & Trực nhật.
 */
export function summarizeDuties(duties = [], members = []) {
  const byStudent = {};
  (members || []).forEach((m, idx) => {
    const sid = memberIdOf(m, idx);
    byStudent[sid] = { studentId: sid, studentName: memberNameOf(m, idx), assigned: 0, done: 0, absent: 0 };
  });

  let doneSlots = 0;
  let totalSlots = 0;

  (duties || []).forEach((d) => {
    const statuses = d.memberStatuses || {};
    const assignees = Array.isArray(d.studentIds) ? d.studentIds : Object.keys(statuses);
    assignees.forEach((sid) => {
      if (!byStudent[sid]) {
        byStudent[sid] = { studentId: sid, studentName: 'Học sinh', assigned: 0, done: 0, absent: 0 };
      }
      const st = statuses[sid] || 'pending';
      byStudent[sid].assigned += 1;
      totalSlots += 1;
      if (st === 'done') {
        byStudent[sid].done += 1;
        doneSlots += 1;
      } else if (st === 'absent') {
        byStudent[sid].absent += 1;
      }
    });
  });

  return {
    totalDuties: (duties || []).length,
    doneSlots,
    totalSlots,
    completionRate: totalSlots > 0 ? Math.round((doneSlots / totalSlots) * 100) : null,
    byStudent,
  };
}

/**
 * Tổng hợp Phong trào Văn hóa – Văn nghệ – Thể thao.
 */
export function summarizeActivities(activities = [], members = []) {
  const byStudent = {};
  (members || []).forEach((m, idx) => {
    const sid = memberIdOf(m, idx);
    byStudent[sid] = { studentId: sid, studentName: memberNameOf(m, idx), count: 0, bonusPoints: 0, awards: [] };
  });

  (activities || []).forEach((act) => {
    const bonus = Number(act.bonusPoints) || 0;
    (act.participants || []).forEach((sid) => {
      if (!byStudent[sid]) {
        byStudent[sid] = { studentId: sid, studentName: 'Học sinh', count: 0, bonusPoints: 0, awards: [] };
      }
      byStudent[sid].count += 1;
      byStudent[sid].bonusPoints += bonus;
      if (act.award) byStudent[sid].awards.push(`${act.title}: ${act.award}`);
    });
  });

  const totalParticipations = Object.values(byStudent).reduce((a, r) => a + r.count, 0);
  const activeStudents = Object.values(byStudent).filter((r) => r.count > 0).length;

  return {
    totalActivities: (activities || []).length,
    totalParticipations,
    activeStudents,
    byStudent,
  };
}

/**
 * Xếp loại Học lực theo Thông tư 22/2021/TT-BGDĐT (với các môn tính điểm).
 * @param {Record<string, number|string|null>} subjectScores
 */
export function computeTT22AcademicRank(subjectScores = {}) {
  const scores = Object.values(subjectScores || {})
    .map((v) => (v === '' || v === null || v === undefined ? NaN : Number(v)))
    .filter((v) => Number.isFinite(v) && v >= 0 && v <= 10);

  if (scores.length === 0) {
    return { key: '', label: 'Chưa đủ điểm', avg: null, count: 0 };
  }

  const avg = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10;
  const minScore = Math.min(...scores);
  const countGe8 = scores.filter((s) => s >= 8.0).length;
  const countGe65 = scores.filter((s) => s >= 6.5).length;
  const countGe5 = scores.filter((s) => s >= 5.0).length;
  const countLt5 = scores.filter((s) => s < 5.0).length;

  // Chuẩn TT22 khi đủ nhiều môn (>= 6 môn), còn nếu mới nhập ít môn vẫn suy luận hợp lý theo tỷ lệ
  const req6 = scores.length >= 6 ? 6 : Math.max(1, Math.ceil(scores.length * 0.55));

  if (minScore >= 6.5 && countGe8 >= req6) {
    return { key: 'tot', label: 'Tốt', avg, count: scores.length };
  }
  if (minScore >= 5.0 && countGe65 >= req6) {
    return { key: 'kha', label: 'Khá', avg, count: scores.length };
  }
  if (minScore >= 3.5 && countLt5 <= 1 && countGe5 >= req6) {
    return { key: 'dat', label: 'Đạt', avg, count: scores.length };
  }
  return { key: 'chua_dat', label: 'Chưa đạt', avg, count: scores.length };
}

/**
 * Gợi ý xếp loại Hạnh kiểm / Kết quả rèn luyện (TT22) dựa trên dữ liệu thực tế của GVCN.
 */
export function suggestTT22ConductRank({
  unexcusedAbsences = 0,
  lateCount = 0,
  conductScore = 100,
  activityCount = 0,
  dutyAbsent = 0,
} = {}) {
  const reasons = [];
  if (unexcusedAbsences >= 5 || conductScore < 75) {
    if (unexcusedAbsences >= 5) reasons.push(`${unexcusedAbsences} buổi nghỉ không phép`);
    if (conductScore < 75) reasons.push(`điểm nề nếp thấp (${conductScore})`);
    return { key: 'chua_dat', label: 'Chưa đạt', reasons };
  }
  if (unexcusedAbsences >= 2 || conductScore < 88 || dutyAbsent >= 2) {
    if (unexcusedAbsences >= 2) reasons.push(`${unexcusedAbsences} buổi nghỉ không phép`);
    if (conductScore < 88) reasons.push(`điểm nề nếp ${conductScore}`);
    if (dutyAbsent >= 2) reasons.push(`vắng trực nhật/lao động ${dutyAbsent} lần`);
    return { key: 'dat', label: 'Đạt', reasons };
  }
  if (unexcusedAbsences >= 1 || lateCount >= 3 || conductScore < 96) {
    if (unexcusedAbsences >= 1) reasons.push(`${unexcusedAbsences} buổi nghỉ không phép`);
    if (lateCount >= 3) reasons.push(`đi muộn ${lateCount} lần`);
    if (conductScore < 96) reasons.push(`điểm nề nếp ${conductScore}`);
    return { key: 'kha', label: 'Khá', reasons };
  }
  reasons.push(`nề nếp tốt (${conductScore} điểm)`);
  if (activityCount > 0) reasons.push(`tham gia ${activityCount} phong trào`);
  return { key: 'tot', label: 'Tốt', reasons };
}

/**
 * Tạo tin nhắn Zalo / Sổ liên lạc Phụ huynh tổng hợp đầy đủ nghiệp vụ GVCN (3 giọng điệu).
 */
export function buildHomeroomParentMessage({
  studentName = 'Học sinh',
  className = '',
  teacherName = 'GV Chủ nhiệm',
  attendance = null,
  conduct = null,
  unpaidFees = [],
  academic = null,
  conductRankLabel = '',
  activityCount = 0,
  tone = 'gentle',
} = {}) {
  const clsText = className ? ` lớp ${className}` : '';
  const attLine = attendance && attendance.totalDays > 0
    ? `- Chuyên cần: Có mặt ${attendance.present + attendance.late}/${attendance.totalDays} buổi` +
      `${attendance.excused ? `, nghỉ phép ${attendance.excused}` : ''}` +
      `${attendance.unexcused ? `, nghỉ KHÔNG PHÉP ${attendance.unexcused}` : ''}` +
      `${attendance.late ? `, đi muộn ${attendance.late}` : ''}.`
    : '- Chuyên cần: Đi học đầy đủ theo ghi nhận hiện tại.';

  const condLine = conduct
    ? `- Nề nếp thi đua: ${conduct.score} điểm${conduct.minusCount ? ` (${conduct.minusCount} nhắc nhở)` : ' (chấp hành tốt nội quy)'}${activityCount > 0 ? `, tích cực tham gia ${activityCount} phong trào lớp/trường` : ''}.`
    : '- Nề nếp: Ổn định.';

  const acadLine = academic?.avg !== null && academic?.avg !== undefined
    ? `- Học lực & Rèn luyện (TT22): ĐTB các môn ${academic.avg}/10 (${academic.label})${conductRankLabel ? ` · Rèn luyện: ${conductRankLabel}` : ''}.`
    : (conductRankLabel ? `- Rèn luyện (TT22): Mức ${conductRankLabel}.` : '');

  const feeTotal = (unpaidFees || []).reduce((s, f) => s + (Number(f.amount) || 0), 0);
  const feeLine = unpaidFees && unpaidFees.length > 0
    ? `- Khoản thu chưa hoàn thành (${unpaidFees.length} khoản — tổng ${formatVnd(feeTotal)}): ${unpaidFees.map((f) => `${f.title} (${formatVnd(f.amount)})`).join(', ')}.`
    : '';

  const bullets = [attLine, condLine, acadLine, feeLine].filter(Boolean).join('\n');

  if (tone === 'formal') {
    return `Kính gửi Quý Phụ huynh học sinh ${studentName}${clsText},\n\nGVCN xin thông báo tình hình học tập và rèn luyện của em:\n${bullets}\n\nKính mong Quý Phụ huynh phối hợp nhắc nhở và đồng hành cùng em và nhà trường.\n\nTrân trọng,\n${teacherName}`;
  }
  if (tone === 'urgent') {
    return `Kính gửi Quý Phụ huynh em ${studentName}${clsText},\n\nThầy/Cô cần trao đổi gấp với gia đình về một số nội dung của em trong tuần qua:\n${bullets}\n\nRất mong Quý Phụ huynh lưu ý phối hợp đôn đốc em sớm khắc phục (hoặc phản hồi lại thầy/cô trong hôm nay).\n\nTrân trọng,\n${teacherName}`;
  }
  return `Kính gửi Quý Phụ huynh em ${studentName}${clsText},\n\nThầy/Cô gửi gia đình cập nhật tình hình chung của em tại lớp:\n${bullets}\n\nCảm ơn Quý Phụ huynh luôn đồng hành sát sao cùng thầy/cô và tập thể lớp!\n\nTrân trọng,\n${teacherName}`;
}

/**
 * Nhóm tất cả lớp mà 1 GVBM giảng dạy theo Khối → Môn → Danh sách lớp.
 * Giải quyết bài toán "1 GV dạy chuyên môn nhiều lớp nhiều khối khác".
 */
export function groupClassesByGradeAndSubject(linkedItems = [], selfSubjectClasses = []) {
  const combined = [];
  const seen = new Set();

  (linkedItems || []).forEach((item) => {
    const cid = item.classId || item.cls?.id;
    if (!cid || seen.has(`linked:${cid}`)) return;
    seen.add(`linked:${cid}`);
    const cls = item.cls || {};
    combined.push({
      key: `linked:${cid}`,
      classId: cid,
      className: cls.name || item.className || cid,
      grade: cls.grade ? String(cls.grade) : inferGradeDigits(cls.name || item.className),
      subject: item.subject || cls.subject || 'Chuyên môn',
      homeroomTeacher: cls.teacherName || 'GVCN',
      isSelfCreated: false,
      studentsCount: (cls.members || []).length || cls.memberIds?.length || 0,
      examsCount: (item.mine || []).length,
      raw: item,
    });
  });

  (selfSubjectClasses || []).forEach((cls) => {
    if (!cls?.id || seen.has(`self:${cls.id}`)) return;
    seen.add(`self:${cls.id}`);
    combined.push({
      key: `self:${cls.id}`,
      classId: cls.id,
      className: cls.name || cls.id,
      grade: cls.grade ? String(cls.grade) : inferGradeDigits(cls.name),
      subject: cls.subject || 'Chuyên môn',
      homeroomTeacher: 'Tự tạo (Nhóm bộ môn)',
      isSelfCreated: true,
      studentsCount: (cls.members || []).length || cls.memberIds?.length || 0,
      examsCount: 0,
      raw: cls,
    });
  });

  const byGrade = new Map();
  combined.forEach((entry) => {
    const gKey = entry.grade || 'Khác';
    if (!byGrade.has(gKey)) byGrade.set(gKey, []);
    byGrade.get(gKey).push(entry);
  });

  return [...byGrade.entries()]
    .sort((a, b) => {
      const na = Number(a[0]);
      const nb = Number(b[0]);
      if (Number.isFinite(na) && Number.isFinite(nb)) return nb - na;
      return String(a[0]).localeCompare(String(b[0]), 'vi');
    })
    .map(([grade, items]) => ({
      grade,
      label: grade === 'Khác' ? 'Lớp khác' : `Khối ${grade}`,
      items: items.sort((x, y) => String(x.className).localeCompare(String(y.className), 'vi')),
    }));
}

function inferGradeDigits(name = '') {
  const m = String(name || '').trim().match(/^(\d{1,2})\b/);
  if (m && Number(m[1]) >= 1 && Number(m[1]) <= 12) return m[1];
  const m2 = String(name || '').match(/\b(1[0-2]|[6-9])[A-Za-z]/);
  return m2 ? m2[1] : '';
}
