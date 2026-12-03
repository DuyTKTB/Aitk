/* ============================================================
   homeroomService.js — Lưu trữ Firestore + Dự phòng cục bộ cho GVCN
   ------------------------------------------------------------
   Collections:
     • class_homeroom_attendance/{classId_YYYY-MM-DD}
     • class_homeroom_conduct/{autoId}
     • class_homeroom_fees/{autoId}
     • class_homeroom_expenses/{autoId}
     • class_homeroom_duties/{autoId}
     • class_homeroom_activities/{autoId}
     • class_homeroom_evaluations/{classId_termKey}
     • class_homeroom_teams/{classId}
   ============================================================ */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase.js';
import { exportStyledWorkbook } from './excelExport.js';
import {
  ATTENDANCE_STATUSES,
  TT22_ACADEMIC_LEVELS,
  TT22_CONDUCT_LEVELS,
  formatVnd,
  memberIdOf,
  memberNameOf,
  summarizeAttendance,
  summarizeConduct,
  summarizeFees,
  summarizeDuties,
  summarizeActivities,
  computeTT22AcademicRank,
  suggestTT22ConductRank,
} from './homeroomCore.js';

const LS_PREFIX = 'cs-homeroom-v1:';

const EMPTY_BUNDLE = () => ({
  attendance: [],
  conduct: [],
  fees: [],
  expenses: [],
  duties: [],
  activities: [],
  evaluations: {},
  teamMap: {},
});

function isLocalClass(classId) {
  return !classId || /^local-/.test(String(classId));
}

function isRecoverableError(e) {
  const code = e?.code || '';
  const msg = String(e?.message || '');
  return (
    code === 'permission-denied' ||
    code === 'unavailable' ||
    code === 'resource-exhausted' ||
    code === 'failed-precondition' ||
    /insufficient permissions|quota exceeded|offline/i.test(msg)
  );
}

function stripUndefined(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(stripUndefined);
  const out = {};
  Object.keys(obj).forEach((k) => {
    if (obj[k] !== undefined) out[k] = stripUndefined(obj[k]);
  });
  return out;
}

function readLocalBundle(classId) {
  if (!classId || typeof localStorage === 'undefined') return EMPTY_BUNDLE();
  try {
    const raw = localStorage.getItem(`${LS_PREFIX}${classId}`);
    if (!raw) return EMPTY_BUNDLE();
    const parsed = JSON.parse(raw);
    return {
      ...EMPTY_BUNDLE(),
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
    };
  } catch {
    return EMPTY_BUNDLE();
  }
}

function writeLocalBundle(classId, updater) {
  if (!classId || typeof localStorage === 'undefined') return EMPTY_BUNDLE();
  const cur = readLocalBundle(classId);
  const next = typeof updater === 'function' ? updater(cur) : { ...cur, ...updater };
  try {
    localStorage.setItem(`${LS_PREFIX}${classId}`, JSON.stringify(next));
  } catch { /* ignore quota */ }
  return next;
}

function makeId(prefix = 'hr') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/* ============================================================
   LOAD FULL HOMEROOM BUNDLE
   ============================================================ */
export async function loadHomeroomBundle(classId) {
  if (!classId) return EMPTY_BUNDLE();
  const local = readLocalBundle(classId);
  if (isLocalClass(classId)) return local;

  try {
    const [attSnap, condSnap, feeSnap, expSnap, dutySnap, actSnap, evalSnap, teamSnap] = await Promise.all([
      getDocs(query(collection(db, 'class_homeroom_attendance'), where('classId', '==', classId))),
      getDocs(query(collection(db, 'class_homeroom_conduct'), where('classId', '==', classId))),
      getDocs(query(collection(db, 'class_homeroom_fees'), where('classId', '==', classId))),
      getDocs(query(collection(db, 'class_homeroom_expenses'), where('classId', '==', classId))),
      getDocs(query(collection(db, 'class_homeroom_duties'), where('classId', '==', classId))),
      getDocs(query(collection(db, 'class_homeroom_activities'), where('classId', '==', classId))),
      getDocs(query(collection(db, 'class_homeroom_evaluations'), where('classId', '==', classId))),
      getDoc(doc(db, 'class_homeroom_teams', classId)),
    ]);

    const evaluations = {};
    evalSnap.docs.forEach((d) => {
      const data = d.data();
      const termKey = data.termKey || d.id.replace(`${classId}_`, '') || 'hk1';
      evaluations[termKey] = { id: d.id, ...data };
    });

    const bundle = {
      attendance: attSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))),
      conduct: condSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.atMs || 0) - (a.atMs || 0)),
      fees: feeSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)),
      expenses: expSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.atMs || 0) - (a.atMs || 0)),
      duties: dutySnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))),
      activities: actSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))),
      evaluations,
      teamMap: teamSnap.exists() ? (teamSnap.data()?.teamMap || {}) : (local.teamMap || {}),
    };

    writeLocalBundle(classId, bundle);
    return bundle;
  } catch (e) {
    if (isRecoverableError(e)) {
      console.warn('[homeroomService] Dùng dữ liệu lưu cục bộ:', e?.code || e?.message);
      return local;
    }
    throw e;
  }
}

/* ============================================================
   1. ĐIỂM DANH
   ============================================================ */
export async function saveAttendanceDay(classId, dateStr, entries, actor = {}) {
  const docId = `${classId}_${dateStr}`;
  const payload = {
    id: docId,
    classId,
    date: dateStr,
    entries: entries || {},
    updatedBy: actor.uid || '',
    updatedByName: actor.name || '',
    updatedAtMs: Date.now(),
  };

  writeLocalBundle(classId, (cur) => ({
    ...cur,
    attendance: [payload, ...(cur.attendance || []).filter((r) => r.id !== docId && r.date !== dateStr)]
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))),
  }));

  if (!isLocalClass(classId)) {
    try {
      await setDoc(doc(db, 'class_homeroom_attendance', docId), stripUndefined({
        ...payload,
        updatedAt: serverTimestamp(),
      }));
    } catch (e) {
      if (!isRecoverableError(e)) throw e;
    }
  }
  return payload;
}

/* ============================================================
   2. TỔ & NỀ NẾP
   ============================================================ */
export async function saveStudentTeams(classId, teamMap, actor = {}) {
  const payload = {
    classId,
    teamMap: teamMap || {},
    updatedBy: actor.uid || '',
    updatedAtMs: Date.now(),
  };

  writeLocalBundle(classId, (cur) => ({ ...cur, teamMap: payload.teamMap }));

  if (!isLocalClass(classId)) {
    try {
      await setDoc(doc(db, 'class_homeroom_teams', classId), stripUndefined({
        ...payload,
        updatedAt: serverTimestamp(),
      }));
    } catch (e) {
      if (!isRecoverableError(e)) throw e;
    }
  }
  return payload.teamMap;
}

export async function addConductLog(classId, logData, actor = {}) {
  const id = logData.id || makeId('cond');
  const payload = {
    id,
    classId,
    studentId: String(logData.studentId || ''),
    studentName: String(logData.studentName || ''),
    team: String(logData.team || ''),
    title: String(logData.title || '').trim(),
    points: Number(logData.points) || 0,
    date: logData.date || new Date().toISOString().slice(0, 10),
    note: String(logData.note || '').trim(),
    createdBy: actor.uid || '',
    createdByName: actor.name || '',
    atMs: Date.now(),
  };

  writeLocalBundle(classId, (cur) => ({
    ...cur,
    conduct: [payload, ...(cur.conduct || []).filter((x) => x.id !== id)],
  }));

  if (!isLocalClass(classId)) {
    try {
      await setDoc(doc(db, 'class_homeroom_conduct', id), stripUndefined({
        ...payload,
        at: serverTimestamp(),
      }));
    } catch (e) {
      if (!isRecoverableError(e)) throw e;
    }
  }
  return payload;
}

export async function deleteConductLog(classId, logId) {
  writeLocalBundle(classId, (cur) => ({
    ...cur,
    conduct: (cur.conduct || []).filter((x) => x.id !== logId),
  }));
  if (!isLocalClass(classId)) {
    try {
      await deleteDoc(doc(db, 'class_homeroom_conduct', logId));
    } catch (e) {
      if (!isRecoverableError(e)) throw e;
    }
  }
}

/* ============================================================
   3. THU TIỀN & QUỸ LỚP (THU / CHI)
   ============================================================ */
export async function saveFeeCampaign(classId, campaign, actor = {}) {
  const id = campaign.id || makeId('fee');
  const payload = {
    id,
    classId,
    title: String(campaign.title || '').trim(),
    amountPerStudent: Math.max(0, Number(campaign.amountPerStudent) || 0),
    dueDate: campaign.dueDate || '',
    note: String(campaign.note || '').trim(),
    payments: campaign.payments || {},
    createdBy: campaign.createdBy || actor.uid || '',
    createdAtMs: campaign.createdAtMs || Date.now(),
    updatedAtMs: Date.now(),
  };

  writeLocalBundle(classId, (cur) => ({
    ...cur,
    fees: [payload, ...(cur.fees || []).filter((x) => x.id !== id)],
  }));

  if (!isLocalClass(classId)) {
    try {
      await setDoc(doc(db, 'class_homeroom_fees', id), stripUndefined({
        ...payload,
        updatedAt: serverTimestamp(),
      }));
    } catch (e) {
      if (!isRecoverableError(e)) throw e;
    }
  }
  return payload;
}

export async function deleteFeeCampaign(classId, campaignId) {
  writeLocalBundle(classId, (cur) => ({
    ...cur,
    fees: (cur.fees || []).filter((x) => x.id !== campaignId),
  }));
  if (!isLocalClass(classId)) {
    try {
      await deleteDoc(doc(db, 'class_homeroom_fees', campaignId));
    } catch (e) {
      if (!isRecoverableError(e)) throw e;
    }
  }
}

export async function addFundExpense(classId, expense, actor = {}) {
  const id = expense.id || makeId('exp');
  const payload = {
    id,
    classId,
    title: String(expense.title || '').trim(),
    amount: Math.max(0, Number(expense.amount) || 0),
    date: expense.date || new Date().toISOString().slice(0, 10),
    note: String(expense.note || '').trim(),
    createdBy: actor.uid || '',
    createdByName: actor.name || '',
    atMs: Date.now(),
  };

  writeLocalBundle(classId, (cur) => ({
    ...cur,
    expenses: [payload, ...(cur.expenses || []).filter((x) => x.id !== id)],
  }));

  if (!isLocalClass(classId)) {
    try {
      await setDoc(doc(db, 'class_homeroom_expenses', id), stripUndefined({
        ...payload,
        at: serverTimestamp(),
      }));
    } catch (e) {
      if (!isRecoverableError(e)) throw e;
    }
  }
  return payload;
}

export async function deleteFundExpense(classId, expenseId) {
  writeLocalBundle(classId, (cur) => ({
    ...cur,
    expenses: (cur.expenses || []).filter((x) => x.id !== expenseId),
  }));
  if (!isLocalClass(classId)) {
    try {
      await deleteDoc(doc(db, 'class_homeroom_expenses', expenseId));
    } catch (e) {
      if (!isRecoverableError(e)) throw e;
    }
  }
}

/* ============================================================
   4. LAO ĐỘNG & TRỰC NHẬT
   ============================================================ */
export async function saveDutyItem(classId, duty, actor = {}) {
  const id = duty.id || makeId('duty');
  const payload = {
    id,
    classId,
    title: String(duty.title || '').trim(),
    type: duty.type || 'daily',
    date: duty.date || new Date().toISOString().slice(0, 10),
    team: duty.team || '',
    studentIds: Array.isArray(duty.studentIds) ? duty.studentIds : [],
    memberStatuses: duty.memberStatuses || {},
    note: String(duty.note || '').trim(),
    createdBy: duty.createdBy || actor.uid || '',
    updatedAtMs: Date.now(),
  };

  writeLocalBundle(classId, (cur) => ({
    ...cur,
    duties: [payload, ...(cur.duties || []).filter((x) => x.id !== id)]
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))),
  }));

  if (!isLocalClass(classId)) {
    try {
      await setDoc(doc(db, 'class_homeroom_duties', id), stripUndefined({
        ...payload,
        updatedAt: serverTimestamp(),
      }));
    } catch (e) {
      if (!isRecoverableError(e)) throw e;
    }
  }
  return payload;
}

export async function deleteDutyItem(classId, dutyId) {
  writeLocalBundle(classId, (cur) => ({
    ...cur,
    duties: (cur.duties || []).filter((x) => x.id !== dutyId),
  }));
  if (!isLocalClass(classId)) {
    try {
      await deleteDoc(doc(db, 'class_homeroom_duties', dutyId));
    } catch (e) {
      if (!isRecoverableError(e)) throw e;
    }
  }
}

/* ============================================================
   5. PHONG TRÀO VĂN HÓA – VĂN NGHỆ – THỂ THAO
   ============================================================ */
export async function saveActivityItem(classId, activity, actor = {}) {
  const id = activity.id || makeId('act');
  const payload = {
    id,
    classId,
    title: String(activity.title || '').trim(),
    category: activity.category || 'van_nghe',
    date: activity.date || new Date().toISOString().slice(0, 10),
    participants: Array.isArray(activity.participants) ? activity.participants : [],
    award: String(activity.award || '').trim(),
    bonusPoints: Math.max(0, Number(activity.bonusPoints) || 0),
    note: String(activity.note || '').trim(),
    createdBy: activity.createdBy || actor.uid || '',
    updatedAtMs: Date.now(),
  };

  writeLocalBundle(classId, (cur) => ({
    ...cur,
    activities: [payload, ...(cur.activities || []).filter((x) => x.id !== id)]
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))),
  }));

  if (!isLocalClass(classId)) {
    try {
      await setDoc(doc(db, 'class_homeroom_activities', id), stripUndefined({
        ...payload,
        updatedAt: serverTimestamp(),
      }));
    } catch (e) {
      if (!isRecoverableError(e)) throw e;
    }
  }
  return payload;
}

export async function deleteActivityItem(classId, activityId) {
  writeLocalBundle(classId, (cur) => ({
    ...cur,
    activities: (cur.activities || []).filter((x) => x.id !== activityId),
  }));
  if (!isLocalClass(classId)) {
    try {
      await deleteDoc(doc(db, 'class_homeroom_activities', activityId));
    } catch (e) {
      if (!isRecoverableError(e)) throw e;
    }
  }
}

/* ============================================================
   6. ĐÁNH GIÁ HỌC LỰC & HẠNH KIỂM (THÔNG TƯ 22)
   ============================================================ */
export async function saveTermEvaluation(classId, termKey = 'hk1', evaluationData = {}, actor = {}) {
  const docId = `${classId}_${termKey}`;
  const payload = {
    id: docId,
    classId,
    termKey,
    subjects: evaluationData.subjects || [],
    students: evaluationData.students || {},
    updatedBy: actor.uid || '',
    updatedAtMs: Date.now(),
  };

  writeLocalBundle(classId, (cur) => ({
    ...cur,
    evaluations: {
      ...(cur.evaluations || {}),
      [termKey]: payload,
    },
  }));

  if (!isLocalClass(classId)) {
    try {
      await setDoc(doc(db, 'class_homeroom_evaluations', docId), stripUndefined({
        ...payload,
        updatedAt: serverTimestamp(),
      }));
    } catch (e) {
      if (!isRecoverableError(e)) throw e;
    }
  }
  return payload;
}

/* ============================================================
   7. XUẤT SỔ CHỦ NHIỆM EXCEL ĐA SHEET (.xlsx)
   ============================================================ */
export async function exportHomeroomWorkbook({ classInfo, bundle, termKey = 'hk1', termEval = {} }) {
  const members = Array.isArray(classInfo?.members) ? classInfo.members : [];
  const clsName = classInfo?.name || 'Lop-Chu-Nhiem';
  const attSum = summarizeAttendance(bundle?.attendance || [], members);
  const condSum = summarizeConduct(bundle?.conduct || [], members, bundle?.teamMap || {});
  const feeSum = summarizeFees(bundle?.fees || [], bundle?.expenses || [], members);
  const dutySum = summarizeDuties(bundle?.duties || [], members);
  const actSum = summarizeActivities(bundle?.activities || [], members);

  const labelAcademic = (k) => TT22_ACADEMIC_LEVELS.find((x) => x.key === k)?.label || '—';
  const labelConduct = (k) => TT22_CONDUCT_LEVELS.find((x) => x.key === k)?.label || '—';
  const labelAtt = (k) => ATTENDANCE_STATUSES.find((x) => x.key === k)?.label || k;

  const evalStudents = termEval?.students || {};
  const dateStr = new Date().toISOString().slice(0, 10);

  await exportStyledWorkbook({
    filename: `so-chu-nhiem-${clsName.replace(/\s+/g, '-')}-${dateStr}.xlsx`,
    mascot: 'happy',
    sheets: [
      {
        name: 'Tổng hợp TT22',
        mascot: 'happy',
        title: `SỔ CHỦ NHIỆM TỔNG HỢP — ${clsName.toUpperCase()}`,
        subtitle: `GVCN: ${classInfo?.teacherName || 'Giáo viên'} · Học kỳ: ${termKey.toUpperCase()} · Sĩ số: ${members.length} HS`,
        meta: [
          { label: 'Chuyên cần TB', value: attSum.overallRate !== null ? `${attSum.overallRate}%` : 'Chưa có' },
          { label: 'Điểm nề nếp TB', value: `${condSum.avgClassScore} điểm` },
          { label: 'Tồn quỹ lớp', value: formatVnd(feeSum.balance) },
        ],
        columns: [
          { header: 'STT', key: 'stt', align: 'center', width: 6 },
          { header: 'Họ và tên', key: 'name', align: 'left', width: 25 },
          { header: 'Tổ', key: 'team', align: 'center', width: 10 },
          { header: 'Chuyên cần (%)', key: 'attRate', align: 'center', width: 14 },
          { header: 'Nghỉ KP', key: 'unexcused', align: 'center', width: 10 },
          { header: 'Điểm nề nếp', key: 'conductScore', align: 'center', width: 13 },
          { header: 'Phong trào', key: 'activities', align: 'center', width: 12 },
          { header: 'ĐTB các môn', key: 'avgScore', align: 'center', numFmt: '0.0', isScore10: true, width: 13 },
          { header: 'Học lực TT22', key: 'academic', align: 'center', width: 14 },
          { header: 'Rèn luyện TT22', key: 'conductRank', align: 'center', width: 15 },
          { header: 'Khoản chưa đóng', key: 'unpaid', align: 'right', width: 18 },
          { header: 'Nhận xét GVCN', key: 'comment', align: 'left', width: 34 },
        ],
        rows: members.map((m, idx) => {
          const sid = memberIdOf(m, idx);
          const att = attSum.byStudent[sid] || {};
          const cond = condSum.byStudent[sid] || {};
          const act = actSum.byStudent[sid] || {};
          const duty = dutySum.byStudent[sid] || {};
          const stEval = evalStudents[sid] || {};
          const acadAuto = computeTT22AcademicRank(stEval.scores || {});
          const condAuto = suggestTT22ConductRank({
            unexcusedAbsences: att.unexcused || 0,
            lateCount: att.late || 0,
            conductScore: cond.score ?? 100,
            activityCount: act.count || 0,
            dutyAbsent: duty.absent || 0,
          });
          const unpaidAmt = (feeSum.studentUnpaidMap[sid] || []).reduce((s, f) => s + (f.amount || 0), 0);
          return {
            stt: idx + 1,
            name: memberNameOf(m, idx),
            team: cond.team || 'Tổ 1',
            attRate: att.rate !== null && att.rate !== undefined ? `${att.rate}%` : '—',
            unexcused: att.unexcused || 0,
            conductScore: cond.score ?? 100,
            activities: act.count || 0,
            avgScore: acadAuto.avg,
            academic: stEval.academicRank ? labelAcademic(stEval.academicRank) : acadAuto.label,
            conductRank: stEval.conductRank ? labelConduct(stEval.conductRank) : condAuto.label,
            unpaid: unpaidAmt > 0 ? formatVnd(unpaidAmt) : 'Đã đủ',
            comment: stEval.comment || '',
          };
        }),
      },
      {
        name: 'Quỹ lớp Thu Chi',
        mascot: 'cool',
        title: `SỔ THU CHI QUỸ LỚP — ${clsName.toUpperCase()}`,
        subtitle: `Tổng thu: ${formatVnd(feeSum.totalCollected)} · Tổng chi: ${formatVnd(feeSum.totalExpenses)} · Tồn quỹ: ${formatVnd(feeSum.balance)}`,
        columns: [
          { header: 'Loại', key: 'kind', align: 'center', width: 12 },
          { header: 'Ngày', key: 'date', align: 'center', width: 14 },
          { header: 'Nội dung', key: 'title', align: 'left', width: 34 },
          { header: 'Tiến độ / Ghi chú', key: 'note', align: 'left', width: 28 },
          { header: 'Số tiền', key: 'amount', align: 'right', width: 18 },
        ],
        rows: [
          ...feeSum.campaigns.map((c) => ({
            kind: 'KHOẢN THU',
            date: c.dueDate || '—',
            title: c.title,
            note: `Đã đóng ${c.paidCount}/${members.length - c.exemptCount} HS (${c.pct}%)`,
            amount: formatVnd(c.collected),
          })),
          ...(bundle?.expenses || []).map((ex) => ({
            kind: 'CHI QUỸ',
            date: ex.date || '—',
            title: ex.title,
            note: ex.note || '—',
            amount: `- ${formatVnd(ex.amount)}`,
          })),
        ],
      },
      {
        name: 'Điểm danh gần đây',
        mascot: 'default',
        title: `NHẬT KÝ ĐIỂM DANH — ${clsName.toUpperCase()}`,
        subtitle: `Ghi nhận ${attSum.daysCount} ngày điểm danh`,
        columns: [
          { header: 'Ngày', key: 'date', align: 'center', width: 14 },
          { header: 'Học sinh', key: 'name', align: 'left', width: 26 },
          { header: 'Trạng thái', key: 'status', align: 'center', width: 16 },
          { header: 'Ghi chú', key: 'note', align: 'left', width: 32 },
        ],
        rows: (bundle?.attendance || []).slice(0, 30).flatMap((rec) =>
          members.map((m, idx) => {
            const sid = memberIdOf(m, idx);
            const entry = rec.entries?.[sid];
            const st = typeof entry === 'string' ? entry : (entry?.status || 'present');
            return {
              date: rec.date,
              name: memberNameOf(m, idx),
              status: labelAtt(st),
              note: typeof entry === 'object' ? (entry?.note || '') : '',
            };
          })
        ),
      },
    ],
  });
}
