/* ============================================================================
   globalLeaderboardEngine.js — Động cơ Xếp Hạng Chuẩn Thực Tế ELEC AI (V2)
   ----------------------------------------------------------------------------
   Nguyên tắc công bằng & minh bạch tuyệt đối:
   1. 100% dữ liệu thật từ Firestore (không hash ảo, không tạo học sinh giả).
   2. Kiểm tra hạn chuỗi thực tế theo giờ Việt Nam (UTC+7):
      - Chuỗi cá nhân hết hạn (quá hôm qua) TỰ ĐỘNG về 0, không giữ chuỗi cũ.
      - Đọc đồng bộ cả `public` lẫn fallback `studyState` để học sinh làm Quiz/Đề/Focus
        đều được ghi nhận đúng XP, Lực chiến, Chuỗi & Nguyện vọng NV1.
   3. Chuẩn xếp hạng đồng hạng Olympic / Standard Competition (1, 2, =2, 4) khi
      chỉ số bằng nhau tuyệt đối; không trao "Quán Quân" cho tài khoản/lớp 0 điểm.
   4. Hỗ trợ sắp xếp động chuẩn theo Điểm thành tích, Lực chiến, Chuỗi ngày &
      lọc Quân đoàn của tôi (cùng NV1) / Toàn hệ thống / Chuỗi Lớp Học.
   ============================================================================ */
import { getClassStreakStatus, getVietnamDateKey } from './chatStreak.js';
import { checkVipFromDoc } from '../services/api.js';

function toNum(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function isDateAliveVn(dateKey, todayKey, yesterdayKey) {
  if (!dateKey || typeof dateKey !== 'string') return false;
  return dateKey === todayKey || dateKey === yesterdayKey;
}

/**
 * Chuẩn hóa 1 bản ghi người dùng từ Firestore `users/{uid}`
 */
export function normalizeUserForLeaderboard(
  raw = {},
  { currentUid = '', currentLiveStreak = 0, currentCombatPower = null, currentUniCode = '', currentUniName = '', nowMs = Date.now() } = {}
) {
  const uid = raw.uid || raw.id || '';
  const pub = raw.public && typeof raw.public === 'object' ? raw.public : {};
  const study = raw.studyState && typeof raw.studyState === 'object' ? raw.studyState : {};
  const focus = raw.focusLive && typeof raw.focusLive === 'object' ? raw.focusLive : {};
  const sp = raw.socialProfile && typeof raw.socialProfile === 'object' ? raw.socialProfile : {};

  const todayKey = getVietnamDateKey(nowMs);
  const yesterdayKey = getVietnamDateKey(nowMs - 864e5);

  const xp = Math.max(
    0,
    Math.round(toNum(pub.xp, 0)),
    Math.round(toNum(raw.xp, 0)),
    Math.round(toNum(study.xp, 0))
  );
  const derivedLevel = xp > 0 ? Math.floor(xp / 100) + 1 : 1;
  const level = Math.max(derivedLevel, Math.round(toNum(pub.level ?? raw.level, derivedLevel)));

  // ── Kiểm tra HẠN CHUỖI NGHIÊM NGẶT (UTC+7) — hết hạn tự về 0, vẫn tương thích doc cũ chưa có ngày ──
  const studyStreakObj = study.streak && typeof study.streak === 'object' ? study.streak : null;
  const hasStudyStreakDate = Boolean(studyStreakObj?.last);
  const studyStreakAlive = studyStreakObj
    ? (hasStudyStreakDate
        ? (isDateAliveVn(studyStreakObj.last, todayKey, yesterdayKey)
            ? Math.max(0, Math.round(toNum(studyStreakObj.n, 0)))
            : 0)
        : Math.max(0, Math.round(toNum(studyStreakObj.n, 0))))
    : 0;
  const studyProvesExpired = hasStudyStreakDate && !isDateAliveVn(studyStreakObj.last, todayKey, yesterdayKey);

  let pubStreakAlive = 0;
  const pubStreakRaw = Math.max(0, Math.round(toNum(pub.streak, 0)));
  if (pubStreakRaw > 0) {
    if (pub.streakLast) {
      pubStreakAlive = isDateAliveVn(pub.streakLast, todayKey, yesterdayKey) ? pubStreakRaw : 0;
    } else if (toNum(pub.syncedAt, 0) > 0) {
      pubStreakAlive = !studyProvesExpired && nowMs - toNum(pub.syncedAt, 0) <= 48 * 3600 * 1000
        ? pubStreakRaw
        : 0;
    } else if (!studyProvesExpired) {
      pubStreakAlive = pubStreakRaw;
    }
  }

  let focusStreakAlive = 0;
  const focusStreakRaw = Math.max(0, Math.round(toNum(focus.streakDays, 0)));
  if (focusStreakRaw > 0) {
    if (focus.todayKey) {
      focusStreakAlive = isDateAliveVn(focus.todayKey, todayKey, yesterdayKey) ? focusStreakRaw : 0;
    } else if (!studyProvesExpired) {
      focusStreakAlive = focusStreakRaw;
    }
  }

  let rawStreakAlive = 0;
  if (typeof raw.streak === 'number') {
    if (!studyProvesExpired) rawStreakAlive = Math.max(0, Math.round(toNum(raw.streak, 0)));
  } else if (typeof raw.streak === 'object' && raw.streak !== null) {
    const dk = raw.streak.last || raw.streak.lastDate || '';
    if (dk) {
      if (isDateAliveVn(dk, todayKey, yesterdayKey)) {
        rawStreakAlive = Math.max(0, Math.round(toNum(raw.streak.count ?? raw.streak.n, 0)));
      }
    } else if (!studyProvesExpired) {
      rawStreakAlive = Math.max(0, Math.round(toNum(raw.streak.count ?? raw.streak.n, 0)));
    }
  }

  let streak = Math.max(studyStreakAlive, pubStreakAlive, focusStreakAlive, rawStreakAlive);

  // Chính người dùng đang đăng nhập luôn dùng ngọn lửa live cục bộ làm chuẩn
  if (currentUid && uid === currentUid) {
    streak = Math.max(0, Math.round(toNum(currentLiveStreak, 0)));
  }

  const focusMins = Math.max(0, Math.round(toNum(focus.totalMins, 0)));

  const qCorrect = Math.max(0, toNum(study.quizStats?.totalCorrect, 0));
  const qWrong = Math.max(0, toNum(study.quizStats?.totalWrong, 0));
  const studyTotalAnswers = qCorrect + qWrong;
  const studyAcc = studyTotalAnswers > 0 ? Math.round((qCorrect / studyTotalAnswers) * 100) : null;

  const rawAcc = pub.accuracy ?? raw.accuracy ?? studyAcc;
  const accuracy =
    rawAcc !== null && rawAcc !== undefined && Number.isFinite(Number(rawAcc))
      ? Math.min(100, Math.max(0, Math.round(Number(rawAcc))))
      : null;
  const totalAnswers = Math.max(
    0,
    Math.round(toNum(pub.totalAnswers ?? raw.totalAnswers, 0)),
    studyTotalAnswers
  );

  // Điểm thành tích thực tế minh bạch:
  // XP + 5 * Phút tập trung + 25 * Chuỗi ngày + thưởng độ chính xác (nếu đã làm >= 5 câu)
  const accBonus = accuracy !== null && totalAnswers >= 5 ? Math.round(accuracy * 2) : 0;
  const meritScore = xp + focusMins * 5 + streak * 25 + accBonus;

  // Lực chiến thực tế (ưu tiên chỉ số đã đồng bộ, fallback meritScore nếu có hoạt động)
  let combatPower = Math.max(
    0,
    Math.round(toNum(pub.combatPower, 0)),
    Math.round(toNum(study.combatPower?.power, 0)),
    Math.round(toNum(raw.combatPower, 0))
  );
  if (currentUid && uid === currentUid && currentCombatPower !== null && Number.isFinite(Number(currentCombatPower))) {
    combatPower = Math.max(combatPower, Math.round(Number(currentCombatPower)));
  }
  const displayPower = combatPower > 0 ? combatPower : meritScore;

  const elo = Math.max(
    0,
    Math.round(toNum(pub.elo ?? study.eloState?.elo ?? raw.elo, 0))
  );

  const role = String(raw.role || 'student').toLowerCase();
  const isStaff = role === 'teacher' || role === 'admin';
  const vip = checkVipFromDoc(raw) || raw.tier === 'vip' || pub.tier === 'vip';
  const name = String(raw.displayName || pub.name || raw.name || 'Học sinh ELEC').trim();
  const schoolName = String(sp.school || raw.school || pub.schoolName || '').trim();

  // Trích xuất mã/tên trường NV1 THẬT (từ public, doc gốc, hoặc studyState)
  const activeStudyAsp =
    study.aspV2?.aspirations?.find((a) => a?.id === study.aspV2?.activeAspirationId) ||
    study.aspV2?.aspirations?.[0] ||
    null;

  let rawUniCode = String(
    raw.targetUniCode ||
      pub.targetUniCode ||
      raw.nv1SchoolCode ||
      study.targetUni?.code ||
      activeStudyAsp?.school?.code ||
      focus.uni ||
      ''
  ).trim().toUpperCase();
  let rawUniName = String(
    sp.targetUni ||
      raw.targetUniversity ||
      pub.targetUniName ||
      raw.nv1SchoolName ||
      study.targetUni?.uni ||
      activeStudyAsp?.school?.name ||
      focus.uniName ||
      ''
  ).trim();

  if (currentUid && uid === currentUid && currentUniCode) {
    rawUniCode = String(currentUniCode).trim().toUpperCase();
    if (currentUniName) rawUniName = String(currentUniName).trim();
  }

  return {
    uid,
    name,
    schoolName,
    photoURL: raw.photoURL || null,
    role,
    isStaff,
    vip,
    xp,
    level,
    streak,
    focusMins,
    accuracy,
    totalAnswers,
    meritScore,
    combatPower: displayPower,
    elo,
    hasActivity: meritScore > 0 || xp > 0 || streak > 0 || focusMins > 0 || totalAnswers > 0 || combatPower > 1000,
    targetUniCode: rawUniCode && rawUniCode !== 'ELEC' ? rawUniCode : '',
    targetUniName: rawUniName,
    focusLastPingAt: toNum(focus.lastPingAt, 0),
    focusTodayKey: String(focus.todayKey || ''),
  };
}

/**
 * Gán hạng chuẩn đồng hạng (Standard Competition Ranking: 1, 2, =2, 4)
 * Các mục có `eligible === false` (0 hoạt động) được gán rank = null ("Chưa xếp hạng").
 */
export function assignCompetitionRanks(sortedItems, keyFn, eligibleFn = () => true) {
  let lastKey = null;
  let lastRank = 0;
  let rankedPos = 0;

  return sortedItems.map((item) => {
    if (!eligibleFn(item)) {
      return { ...item, rank: null, isTied: false };
    }
    rankedPos += 1;
    const key = keyFn(item);
    const sameAsPrev = lastKey !== null && key === lastKey;
    const rank = sameAsPrev ? lastRank : rankedPos;
    lastKey = key;
    lastRank = rank;
    return { ...item, rank, isTied: sameAsPrev };
  });
}

/**
 * Tạo viết tắt biểu tượng lớp (VD: "Lớp 11A5" -> "11A5", "Lớp Duy Tk" -> "DT")
 */
export function getClassMonogram(name = '') {
  const clean = String(name || '').replace(/^\s*lớp\s+/i, '').trim();
  if (!clean) return 'LH';
  if (clean.length <= 4 && /^[a-z0-9]+$/i.test(clean)) return clean.toUpperCase();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return clean.slice(0, 3).toUpperCase();
}

/**
 * Xếp hạng Lớp học chuẩn thực tế (UTC+7 + cộng hưởng thành viên)
 */
export function rankClassesRealistic(classesList = [], normalizedUsers = [], nowMs = Date.now()) {
  const userById = new Map();
  for (const u of normalizedUsers) {
    if (u?.uid) userById.set(u.uid, u);
  }
  const todayKey = getVietnamDateKey(nowMs);

  const enriched = classesList.map((c) => {
    const memberIdSet = new Set();
    if (Array.isArray(c.memberIds)) {
      c.memberIds.forEach((id) => { if (id) memberIdSet.add(String(id)); });
    }
    if (Array.isArray(c.members)) {
      c.members.forEach((m) => {
        const id = typeof m === 'string' ? m : (m?.id || m?.uid);
        if (id) memberIdSet.add(String(id));
      });
    }
    if (c.teacherId) memberIdSet.add(String(c.teacherId));

    const realMemberCount = Math.max(
      memberIdSet.size,
      toNum(c.memberCount, 0),
      Array.isArray(c.members) ? c.members.length : 0,
      1
    );

    const status = getClassStreakStatus(
      { ...c, memberCount: realMemberCount },
      ''
    );

    let sumMemberStreaks = 0;
    let classTotalXp = 0;
    let classFocusMins = 0;
    let activeMembersToday = status.activeCount;

    const countedToday = new Set(status.activeMembers || []);
    memberIdSet.forEach((mid) => {
      const u = userById.get(mid);
      if (!u) return;
      sumMemberStreaks += u.streak;
      classTotalXp += u.xp;
      classFocusMins += u.focusMins;
      if (u.focusTodayKey === todayKey && !countedToday.has(mid)) {
        countedToday.add(mid);
        activeMembersToday += 1;
      }
    });

    const activeStreak = status.count;
    const record = status.record;
    const avgStreak = realMemberCount > 0 ? Math.round((sumMemberStreaks / realMemberCount) * 10) / 10 : 0;

    const classScore =
      activeStreak * 500 +
      record * 120 +
      activeMembersToday * 40 +
      sumMemberStreaks * 15 +
      Math.round(classTotalXp * 0.1) +
      classFocusMins * 2;

    return {
      id: c.id,
      name: String(c.name || 'Lớp học').trim(),
      monogram: getClassMonogram(c.name || 'Lớp học'),
      teacherName: String(c.teacherName || 'Giáo viên bộ môn').trim(),
      teacherId: c.teacherId || '',
      memberIds: [...memberIdSet],
      memberCount: realMemberCount,
      streak: activeStreak,
      record,
      target: status.target,
      activeToday: activeMembersToday,
      completedToday: status.completedToday,
      sumMemberStreaks,
      avgStreak,
      classTotalXp,
      classFocusMins,
      classScore,
      hasActivity: classScore > 0,
    };
  });

  enriched.sort(
    (a, b) =>
      b.streak - a.streak ||
      b.record - a.record ||
      b.classScore - a.classScore ||
      b.memberCount - a.memberCount ||
      a.name.localeCompare(b.name, 'vi')
  );

  return assignCompetitionRanks(
    enriched,
    (c) => `${c.streak}|${c.record}|${c.classScore}|${c.memberCount}`,
    (c) => c.hasActivity || c.memberCount >= 2
  );
}

/**
 * Xếp hạng Học Sinh Xuất Sắc theo tiêu chí sắp xếp chuẩn (merit | power | streak)
 */
export function rankStudentsRealistic(
  normalizedUsers = [],
  { includeStaff = false, sortBy = 'merit' } = {}
) {
  const pool = includeStaff
    ? [...normalizedUsers]
    : normalizedUsers.filter((u) => !u.isStaff);

  if (sortBy === 'power') {
    pool.sort(
      (a, b) =>
        b.combatPower - a.combatPower ||
        b.meritScore - a.meritScore ||
        b.xp - a.xp ||
        b.streak - a.streak ||
        a.name.localeCompare(b.name, 'vi')
    );
    return assignCompetitionRanks(
      pool,
      (u) => `${u.combatPower}|${u.meritScore}|${u.xp}`,
      (u) => u.hasActivity
    );
  }

  if (sortBy === 'streak') {
    pool.sort(
      (a, b) =>
        b.streak - a.streak ||
        b.meritScore - a.meritScore ||
        b.focusMins - a.focusMins ||
        b.xp - a.xp ||
        a.name.localeCompare(b.name, 'vi')
    );
    return assignCompetitionRanks(
      pool,
      (u) => `${u.streak}|${u.meritScore}|${u.focusMins}`,
      (u) => u.streak > 0
    );
  }

  pool.sort(
    (a, b) =>
      b.meritScore - a.meritScore ||
      b.combatPower - a.combatPower ||
      b.xp - a.xp ||
      b.focusMins - a.focusMins ||
      b.streak - a.streak ||
      (b.accuracy ?? -1) - (a.accuracy ?? -1) ||
      a.name.localeCompare(b.name, 'vi')
  );

  return assignCompetitionRanks(
    pool,
    (u) => `${u.meritScore}|${u.combatPower}|${u.xp}|${u.streak}`,
    (u) => u.hasActivity
  );
}

/**
 * Xếp hạng Kỷ Lục Chuỗi Cá Nhân (chỉ vinh danh chuỗi thực >= 1 ngày lên Top)
 */
export function rankPersonalStreaksRealistic(normalizedUsers = [], { includeStaff = false } = {}) {
  return rankStudentsRealistic(normalizedUsers, { includeStaff, sortBy: 'streak' });
}

function normStr(s = '') {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

/**
 * Lọc & xếp hạng thành viên cùng Quân đoàn NV1 (VD: cùng chọn NEU)
 */
export function rankSquadMembersRealistic(
  normalizedUsers = [],
  targetCode = '',
  { targetName = '', includeStaff = false, sortBy = 'merit' } = {}
) {
  const cleanCode = String(targetCode || '').trim().toUpperCase();
  const cleanNormName = normStr(targetName);
  if (!cleanCode && !cleanNormName) return [];

  const matched = normalizedUsers.filter((u) => {
    if (!includeStaff && u.isStaff) return false;
    if (cleanCode && u.targetUniCode && u.targetUniCode === cleanCode) return true;
    if (cleanNormName.length >= 3 && u.targetUniName) {
      const uNorm = normStr(u.targetUniName);
      if (uNorm.includes(cleanNormName) || cleanNormName.includes(uNorm)) return true;
    }
    return false;
  });

  return rankStudentsRealistic(matched, { includeStaff: true, sortBy });
}

/**
 * Xếp hạng Quân đoàn NV1 — 100% TỔNG HỢP TỪ SĨ TỬ THẬT (KHÔNG HASH ẢO)
 */
export function rankSquadsRealistic(
  normalizedUsers = [],
  cutoffData = [],
  { currentUid = '', mySquadMetrics = null, myStreak = 0 } = {}
) {
  const catalogByCode = new Map();
  const codeByNormName = [];

  for (const row of cutoffData) {
    const code = String(row.code || '').trim().toUpperCase();
    if (!code || catalogByCode.has(code)) continue;
    catalogByCode.set(code, {
      code,
      uni: row.uni,
      group: row.group || 'Đại học',
      city: row.city || 'Toàn quốc',
      topMajor: row.major || '',
      cutoff: row.s2025 || row.s2024 || null,
      members: 0,
      totalXp: 0,
      totalFocusMins: 0,
      totalStreak: 0,
      totalPower: 0,
      isMine: false,
    });
    if (row.uni) codeByNormName.push([normStr(row.uni), code]);
  }

  const resolveRealCode = (u) => {
    if (u.targetUniCode && catalogByCode.has(u.targetUniCode)) return u.targetUniCode;
    if (u.targetUniName) {
      const targetNorm = normStr(u.targetUniName);
      if (targetNorm.length >= 3) {
        const hit = codeByNormName.find(
          ([uniNorm]) => uniNorm.includes(targetNorm) || targetNorm.includes(uniNorm)
        );
        if (hit) return hit[1];
      }
    }
    return null;
  };

  for (const u of normalizedUsers) {
    if (currentUid && u.uid === currentUid) continue;
    const code = resolveRealCode(u);
    if (!code) continue;
    const sq = catalogByCode.get(code);
    if (!sq) continue;
    sq.members += 1;
    sq.totalXp += u.xp;
    sq.totalFocusMins += u.focusMins;
    sq.totalStreak += u.streak;
    sq.totalPower += Math.max(u.combatPower, 1000 + u.meritScore);
  }

  if (mySquadMetrics?.code) {
    const myCode = String(mySquadMetrics.code).toUpperCase();
    if (!catalogByCode.has(myCode)) {
      catalogByCode.set(myCode, {
        code: myCode,
        uni: mySquadMetrics.uni || myCode,
        group: 'Mục tiêu cá nhân',
        city: 'Toàn quốc',
        topMajor: mySquadMetrics.major || '',
        cutoff: mySquadMetrics.cutoff || null,
        members: 0,
        totalXp: 0,
        totalFocusMins: 0,
        totalStreak: 0,
        totalPower: 0,
        isMine: false,
      });
    }
    const mine = catalogByCode.get(myCode);
    if (mine) {
      const meUser = normalizedUsers.find((u) => currentUid && u.uid === currentUid);
      mine.members += 1;
      mine.totalXp += meUser?.xp || 0;
      mine.totalFocusMins += meUser?.focusMins || 0;
      mine.totalStreak += Math.max(0, toNum(myStreak, 0));
      mine.totalPower += Math.max(toNum(mySquadMetrics.power, 1000), 1000 + (meUser?.meritScore || 0));
      mine.isMine = true;
    }
  }

  const activeSquads = Array.from(catalogByCode.values())
    .filter((sq) => sq.members > 0)
    .map((sq) => {
      const avgPower = sq.members > 0 ? Math.round(sq.totalPower / sq.members) : 0;
      const campaignGoal = Math.max(5000, Math.ceil((sq.totalPower + 1200) / 5000) * 5000);
      const campaignPct = Math.min(100, Math.round((sq.totalPower / campaignGoal) * 100));
      return { ...sq, avgPower, campaignGoal, campaignPct };
    });

  activeSquads.sort(
    (a, b) =>
      b.totalPower - a.totalPower ||
      b.members - a.members ||
      b.totalStreak - a.totalStreak ||
      a.uni.localeCompare(b.uni, 'vi')
  );

  return assignCompetitionRanks(
    activeSquads,
    (sq) => `${sq.totalPower}|${sq.members}|${sq.totalStreak}`,
    (sq) => sq.members > 0
  );
}
