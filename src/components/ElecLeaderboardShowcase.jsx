/* ============================================================================
   ElecLeaderboardShowcase.jsx — BẢNG XẾP HẠNG VINH DANH ELEC AI (V6)
   ----------------------------------------------------------------------------
   - Bục Top 3 Podium nổi bật: Avatar tròn nổi + Vương miện + Huy hiệu hạng + 3 chỉ số
   - Bảng đầy đủ sắc nét: Tìm kiếm, Sắp xếp động (Điểm thành tích / Lực chiến / Chuỗi ngày)
   - Chuẩn đồng hạng Olympic (1, 2, =2, 4), kiểm tra hạn chuỗi thực UTC+7
   - Cache nhẹ không lưu studyState nặng, luôn đảm bảo có bản ghi của chính bạn
   - Hỗ trợ dùng nhúng trên Trang chủ (`embedded`) & toàn trang (`LeaderboardPage`)
   ============================================================================ */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, doc, getDoc, getDocs, limit, query } from 'firebase/firestore';
import { db } from '../lib/firebase.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { useLiveStreak } from '../hooks.js';
import StudentAvatar from './StudentAvatar.jsx';
import VerifiedBadge from './VerifiedBadge.jsx';
import ProfileCard from './social/ProfileCard.jsx';
import { CUTOFF_DATA } from '../data/uniCutoffs.js';
import { getUserAspirationsState } from '../lib/aspirationService.js';
import {
  getStudentCombatPower,
  getStudentElo,
  loadTargetUniversity,
} from '../lib/studentAnalytics.js';
import {
  normalizeUserForLeaderboard,
  rankClassesRealistic,
  rankPersonalStreaksRealistic,
  rankSquadMembersRealistic,
  rankSquadsRealistic,
  rankStudentsRealistic,
} from '../lib/globalLeaderboardEngine.js';
import '../styles/elec-leaderboard-showcase.css';

const LB_CACHE_KEY = 'elec_lb_slim_cache_v2';
const LB_CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_TOP_DISPLAY = 15; // Chỉ hiển thị gọn Top 15 (Top 3 trên Bục + #4–#15 trong bảng), ẩn phần còn lại
let _lbMemCache = null;

/** Rút gọn user doc trước khi cache để không bao giờ tràn 5MB sessionStorage */
function slimUserDoc(uid, d = {}) {
  const study = d.studyState && typeof d.studyState === 'object' ? d.studyState : null;
  const activeAsp =
    study?.aspV2?.aspirations?.find((a) => a?.id === study?.aspV2?.activeAspirationId) ||
    study?.aspV2?.aspirations?.[0] ||
    null;
  return {
    uid,
    displayName: d.displayName || d.name || '',
    photoURL: d.photoURL || null,
    role: d.role || 'student',
    tier: d.tier || '',
    pro: d.pro || false,
    vip: d.vip || false,
    vipUntil: d.vipUntil || d.vipExpiresAt || d.proUntil || null,
    school: d.school || '',
    xp: d.xp,
    level: d.level,
    streak: d.streak,
    accuracy: d.accuracy,
    totalAnswers: d.totalAnswers,
    combatPower: d.combatPower,
    elo: d.elo,
    targetUniCode: d.targetUniCode || d.nv1SchoolCode || '',
    targetUniversity: d.targetUniversity || d.nv1SchoolName || '',
    public: d.public || null,
    focusLive: d.focusLive || null,
    socialProfile: d.socialProfile
      ? { school: d.socialProfile.school || '', targetUni: d.socialProfile.targetUni || '' }
      : null,
    studyState: study
      ? {
          xp: study.xp,
          streak: study.streak
            ? { last: study.streak.last || '', n: study.streak.n || 0 }
            : null,
          quizStats: study.quizStats || null,
          combatPower: study.combatPower ? { power: study.combatPower.power || 0 } : null,
          eloState: study.eloState ? { elo: study.eloState.elo || 0 } : null,
          targetUni: study.targetUni
            ? { code: study.targetUni.code || '', uni: study.targetUni.uni || '' }
            : null,
          aspV2: activeAsp
            ? {
                activeAspirationId: activeAsp.id || 'a1',
                aspirations: [{ id: activeAsp.id || 'a1', school: activeAsp.school || null }],
              }
            : null,
        }
      : null,
  };
}

function slimClassDoc(id, d = {}) {
  return {
    id,
    name: d.name || 'Lớp học',
    teacherName: d.teacherName || '',
    teacherId: d.teacherId || '',
    memberIds: Array.isArray(d.memberIds) ? d.memberIds : [],
    memberCount: Number(d.memberCount) || (Array.isArray(d.members) ? d.members.length : 0),
    streak: d.streak || null,
  };
}

function readLbCache() {
  const now = Date.now();
  if (_lbMemCache && now - _lbMemCache.at < LB_CACHE_TTL_MS) return _lbMemCache;
  try {
    const raw = sessionStorage.getItem(LB_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      now - Number(parsed.at || 0) < LB_CACHE_TTL_MS &&
      Array.isArray(parsed.classes) &&
      Array.isArray(parsed.users)
    ) {
      _lbMemCache = parsed;
      return parsed;
    }
  } catch { /* ignore */ }
  return null;
}

function writeLbCache(classes, users) {
  const entry = { at: Date.now(), classes, users };
  _lbMemCache = entry;
  try {
    sessionStorage.setItem(LB_CACHE_KEY, JSON.stringify(entry));
  } catch { /* ignore */ }
  return entry;
}

/* ── VECTOR SVG ICONS ── */
const IcoCrown = ({ color = '#f59e0b', size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M3 17.5L4.8 7.5L9.5 11.5L12 5.5L14.5 11.5L19.2 7.5L21 17.5H3Z"
      fill={color}
      stroke={color}
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <rect x="4" y="19" width="16" height="2.2" rx="1.1" fill={color} />
  </svg>
);

const IcoFlame = ({ active = true, size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 2.4C14.7 5.5 18.2 8.7 18.2 13.8A6.2 6.2 0 0 1 5.8 13.8C5.8 11.3 7 9.2 8.3 7.8C8.3 9.4 9.2 10.5 10.3 11C9.8 8.2 10.5 5 12 2.4Z"
      fill={active ? '#f97316' : '#94a3b8'}
    />
    <path
      d="M12.2 11.2C13.5 12.5 14.4 13.7 14.4 15.3A2.4 2.4 0 0 1 9.6 15.3C9.6 14 10.4 12.6 12.2 11.2Z"
      fill={active ? '#fde047' : '#cbd5e1'}
    />
  </svg>
);

const IcoBolt = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
  </svg>
);

const IcoStar = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
  </svg>
);

const IcoSearch = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <line x1="20" y1="20" x2="16.2" y2="16.2" />
  </svg>
);

const IcoSort = ({ active = false }) => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ opacity: active ? 1 : 0.42 }}>
    <path d="M8 7l4-4 4 4" />
    <path d="M16 17l-4 4-4-4" />
  </svg>
);

const IcoRefresh = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12a9 9 0 1 1-2.64-6.36" />
    <polyline points="21 3 21 9 15 9" />
  </svg>
);

const IcoInfo = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="16" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12.01" y2="8" />
  </svg>
);

const CLASS_CREST_BG = [
  'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
  'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)',
  'linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)',
  'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
  'linear-gradient(135deg, #d97706 0%, #ea580c 100%)',
];

function ClassCrestCircle({ monogram, seed = '', size = 40 }) {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return (
    <div
      className="elb-class-crest"
      style={{
        width: size,
        height: size,
        minWidth: size,
        minHeight: size,
        fontSize: Math.max(11, Math.round(size * 0.34)),
        background: CLASS_CREST_BG[h % CLASS_CREST_BG.length],
      }}
    >
      {monogram}
    </div>
  );
}

export default function ElecLeaderboardShowcase({
  embedded = false,
  initialTab = 'global', // 'mySquad' | 'global' | 'streaks' | 'classes' | 'squads'
  onOpenDuel = null,
  onOpenSquadRoom = null,
  onOpenShop = null,
  duelTick = 0,
}) {
  const { user } = useAuth();
  const { count: myStreak } = useLiveStreak();
  const uid = user?.uid || 'guest';

  const [tab, setTab] = useState(initialTab);
  const [sortBy, setSortBy] = useState('merit'); // 'merit' | 'power' | 'streak'
  const [classesList, setClassesList] = useState([]);
  const [rawUsersList, setRawUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [liveSyncedAt, setLiveSyncedAt] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [includeStaff, setIncludeStaff] = useState(false);
  const [showFormula, setShowFormula] = useState(false);
  const [profileTarget, setProfileTarget] = useState(null);

  // Thông tin Quân đoàn NV1 cá nhân hiện tại
  const mySquadMetrics = useMemo(() => {
    const eloState = getStudentElo(uid);
    const powerState = getStudentCombatPower(uid);
    const pinned = loadTargetUniversity(uid);
    if (pinned && (pinned.code || pinned.uni)) {
      return {
        code: String(pinned.code || 'NV1').toUpperCase(),
        uni: pinned.uni || 'Trường mục tiêu NV1',
        major: pinned.major || 'Nguyện vọng 1',
        cutoff: pinned.s2025 || pinned.s2024 || null,
        isPinned: true,
        elo: eloState?.elo || 1200,
        power: powerState?.power || 1000,
      };
    }
    const aspState = getUserAspirationsState(uid);
    const activeAsp =
      aspState?.aspirations?.find((a) => a.id === aspState.activeAspirationId) ||
      aspState?.aspirations?.[0];
    if (activeAsp?.school) {
      return {
        code: String(activeAsp.school.code || 'NV1').toUpperCase(),
        uni: activeAsp.school.name || 'Trường mục tiêu NV1',
        major: activeAsp.major?.name || 'Nguyện vọng 1',
        cutoff: activeAsp.cutoffScore || null,
        isPinned: true,
        elo: eloState?.elo || 1200,
        power: powerState?.power || 1000,
      };
    }
    return {
      code: '',
      uni: 'Chưa ghim trường NV1',
      major: 'Chọn mục tiêu để gia nhập quân đoàn',
      cutoff: null,
      isPinned: false,
      elo: eloState?.elo || 1200,
      power: powerState?.power || 1000,
    };
  }, [uid, duelTick]);

  // Tải dữ liệu thật từ Firestore (luôn đảm bảo có chính người dùng hiện tại + slim cache)
  const fetchLeaderboardData = useCallback(async ({ force = false } = {}) => {
    if (!force) {
      const cached = readLbCache();
      if (cached) {
        setClassesList(cached.classes);
        setRawUsersList(cached.users);
        setLiveSyncedAt(cached.at);
        setLoading(false);
        return;
      }
    }
    setLoading(true);
    try {
      const queries = [
        getDocs(query(collection(db, 'classes'), limit(200))).catch(() => null),
        getDocs(query(collection(db, 'users'), limit(450))).catch(() => null),
      ];
      if (user?.uid) {
        queries.push(getDoc(doc(db, 'users', user.uid)).catch(() => null));
      }
      const [clsSnap, usrSnap, meSnap] = await Promise.all(queries);

      const classes = clsSnap ? clsSnap.docs.map((d) => slimClassDoc(d.id, d.data())) : [];
      const userMap = new Map();
      if (usrSnap) {
        usrSnap.docs.forEach((d) => {
          userMap.set(d.id, slimUserDoc(d.id, d.data()));
        });
      }
      if (user?.uid && meSnap?.exists?.()) {
        userMap.set(user.uid, slimUserDoc(user.uid, meSnap.data()));
      } else if (user?.uid && !userMap.has(user.uid)) {
        userMap.set(user.uid, slimUserDoc(user.uid, {
          displayName: user.displayName || 'Bạn',
          photoURL: user.photoURL || null,
          role: 'student',
        }));
      }

      const users = Array.from(userMap.values());
      setClassesList(classes);
      setRawUsersList(users);
      const saved = writeLbCache(classes, users);
      setLiveSyncedAt(saved.at);
    } finally {
      setLoading(false);
    }
  }, [user?.uid, user?.displayName, user?.photoURL]);

  useEffect(() => {
    fetchLeaderboardData({ force: false });
  }, [fetchLeaderboardData]);

  // Chuẩn hóa toàn bộ user (kiểm tra hạn chuỗi UTC+7 nghiêm ngặt!)
  const normalizedUsers = useMemo(
    () =>
      rawUsersList.map((u) =>
        normalizeUserForLeaderboard(u, {
          currentUid: user?.uid || '',
          currentLiveStreak: myStreak || 0,
          currentCombatPower: mySquadMetrics.power,
          currentUniCode: mySquadMetrics.code,
          currentUniName: mySquadMetrics.uni,
        })
      ),
    [rawUsersList, user?.uid, myStreak, mySquadMetrics.power, mySquadMetrics.code, mySquadMetrics.uni]
  );

  // Các danh sách xếp hạng đúng chuẩn Olympic (1, 2, =2, 4)
  const rankedGlobal = useMemo(
    () => rankStudentsRealistic(normalizedUsers, { includeStaff, sortBy }),
    [normalizedUsers, includeStaff, sortBy]
  );

  // Phát thứ hạng toàn hệ thống của chính bạn để ô vuông BXH trên Trang chủ luôn đồng bộ tức thì
  useEffect(() => {
    if (!user?.uid || loading) return;
    const globalStrict = rankStudentsRealistic(normalizedUsers, { includeStaff: false, sortBy: 'merit' });
    const meRow = globalStrict.find((u) => u.uid === user.uid);
    const totalRanked = globalStrict.filter((u) => u.rank !== null).length;
    const payload = {
      uid: user.uid,
      rank: meRow?.rank ?? null,
      total: totalRanked,
      meritScore: meRow?.meritScore ?? 0,
      at: Date.now(),
    };
    try {
      sessionStorage.setItem('elec_my_global_rank_v1', JSON.stringify(payload));
      window.dispatchEvent(new CustomEvent('elec-lb-my-rank', { detail: payload }));
    } catch { /* ignore */ }
  }, [normalizedUsers, user?.uid, loading]);

  const rankedMySquad = useMemo(
    () =>
      rankSquadMembersRealistic(normalizedUsers, mySquadMetrics.code, {
        targetName: mySquadMetrics.uni,
        includeStaff,
        sortBy,
      }),
    [normalizedUsers, mySquadMetrics.code, mySquadMetrics.uni, includeStaff, sortBy]
  );

  const rankedStreaks = useMemo(
    () => rankPersonalStreaksRealistic(normalizedUsers, { includeStaff }),
    [normalizedUsers, includeStaff]
  );

  const rankedClasses = useMemo(
    () => rankClassesRealistic(classesList, normalizedUsers),
    [classesList, normalizedUsers]
  );

  const rankedSquads = useMemo(
    () =>
      rankSquadsRealistic(normalizedUsers, CUTOFF_DATA, {
        currentUid: user?.uid || '',
        mySquadMetrics: mySquadMetrics.isPinned ? mySquadMetrics : null,
        myStreak: myStreak || 0,
      }),
    [normalizedUsers, user?.uid, mySquadMetrics, myStreak]
  );

  const mySquadStanding = useMemo(() => {
    if (!mySquadMetrics.code) return null;
    const found = rankedSquads.find((s) => s.code === mySquadMetrics.code);
    return found ? { rank: found.rank, squad: found } : null;
  }, [rankedSquads, mySquadMetrics.code]);

  const activeList = useMemo(() => {
    if (tab === 'mySquad') return rankedMySquad;
    if (tab === 'streaks') return rankedStreaks;
    if (tab === 'classes') return rankedClasses;
    return rankedGlobal;
  }, [tab, rankedMySquad, rankedStreaks, rankedClasses, rankedGlobal]);

  // Top 3 hợp lệ (chỉ rank !== null mới được lên bục vinh danh!)
  const podiumEntries = useMemo(
    () => activeList.filter((item) => item.rank !== null).slice(0, 3),
    [activeList]
  );
  const podiumIdSet = useMemo(
    () => new Set(podiumEntries.map((item) => item.uid || item.id)),
    [podiumEntries]
  );

  const isSearching = searchQuery.trim().length > 0;
  const displayedRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return activeList
        .filter((item) => {
          const hay = `${item.name || ''} ${item.schoolName || ''} ${item.targetUniCode || ''} ${item.teacherName || ''}`.toLowerCase();
          return hay.includes(q);
        })
        .slice(0, MAX_TOP_DISPLAY);
    }
    // Podium hiển thị Top 1–3, bảng bên dưới chỉ hiển thị gọn #4–#15 (tổng đúng Top 15, ẩn phần còn lại)
    const maxTableRows = Math.max(0, MAX_TOP_DISPLAY - podiumEntries.length);
    const belowPodium = activeList.filter((item) => !podiumIdSet.has(item.uid || item.id));
    if (belowPodium.length > 0) {
      return belowPodium.slice(0, maxTableRows);
    }
    return activeList.slice(0, MAX_TOP_DISPLAY);
  }, [activeList, searchQuery, podiumIdSet, podiumEntries.length]);

  // Thứ hạng hiện tại của chính người dùng
  const myStanding = useMemo(() => {
    if (!user?.uid) return null;
    if (tab === 'squads') {
      return mySquadStanding ? { rank: mySquadStanding.rank, squad: mySquadStanding.squad } : null;
    }
    if (tab === 'classes') {
      const cls = rankedClasses.find(
        (c) => c.teacherId === user.uid || c.memberIds?.includes(user.uid)
      );
      return cls ? { rank: cls.rank, item: cls } : null;
    }
    const found = activeList.find((u) => u.uid === user.uid);
    return found ? { rank: found.rank, item: found } : null;
  }, [tab, activeList, rankedClasses, mySquadStanding, user?.uid]);

  const syncTimeLabel = liveSyncedAt
    ? new Date(liveSyncedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    : '';

  const handleSortClick = (col) => {
    if (tab === 'streaks') {
      setTab('global');
      setSortBy(col);
      return;
    }
    setSortBy(col);
  };

  const renderPodiumSlot = (item, visualSlot) => {
    if (!item) return null;
    const realRank = item.rank || visualSlot;
    const crownColor = realRank === 1 ? '#f59e0b' : realRank === 2 ? '#94a3b8' : '#d97706';
    const isClassTab = tab === 'classes';
    const isMe =
      user?.uid &&
      (isClassTab
        ? item.teacherId === user.uid || item.memberIds?.includes(user.uid)
        : item.uid === user.uid);

    const subtitle = isClassTab
      ? `GV: ${item.teacherName}`
      : item.targetUniCode
        ? `Mục tiêu: ${item.targetUniCode}`
        : item.schoolName
          ? `Trường: ${item.schoolName}`
          : `Cấp độ Lv.${item.level}`;

    return (
      <div
        key={item.uid || item.id}
        className={`elb-podium-card slot-${visualSlot} ${realRank === 1 ? 'is-gold' : ''} ${isMe ? 'is-me' : ''}`}
        onClick={() => !isClassTab && setProfileTarget({ uid: item.uid, name: item.name })}
        style={{ cursor: !isClassTab ? 'pointer' : 'default' }}
      >
        {/* Floating Avatar + Crown + Rank Pill */}
        <div className="elb-podium-avatar-stage">
          <div className={`elb-podium-crown rank-${realRank}`}>
            <IcoCrown color={crownColor} size={visualSlot === 1 ? 24 : 20} />
          </div>
          <div className={`elb-podium-avatar-ring rank-${realRank}`}>
            {isClassTab ? (
              <ClassCrestCircle monogram={item.monogram} seed={item.id} size={visualSlot === 1 ? 62 : 52} />
            ) : (
              <StudentAvatar
                uid={item.uid}
                name={item.name}
                photoURL={item.photoURL}
                size={visualSlot === 1 ? 62 : 52}
              />
            )}
            <span className={`elb-podium-rank-dot rank-${realRank}`}>
              {item.isTied ? `=${realRank}` : realRank}
            </span>
          </div>
        </div>

        <div className="elb-podium-identity">
          <h3 className="elb-podium-name" title={item.name}>
            <span>{item.name}</span>
            {!isClassTab && item.vip && <VerifiedBadge uid={item.uid} size={13} />}
          </h3>
          <p className="elb-podium-sub" title={subtitle}>{subtitle}</p>
        </div>

        {/* 3 ô chỉ số gọn sắc nét (giống mẫu) */}
        <div className="elb-podium-metrics">
          <div className="elb-pm-cell is-blue">
            <div className="elb-pm-val">
              <IcoStar size={11} />
              <span>
                {isClassTab
                  ? item.classScore.toLocaleString('vi-VN')
                  : item.meritScore.toLocaleString('vi-VN')}
              </span>
            </div>
            <span className="elb-pm-lbl">{isClassTab ? 'ĐIỂM LỚP' : 'THÀNH TÍCH'}</span>
          </div>

          <div className="elb-pm-cell is-amber">
            <div className="elb-pm-val">
              <IcoBolt size={11} />
              <span>
                {isClassTab
                  ? `${item.memberCount}`
                  : item.combatPower.toLocaleString('vi-VN')}
              </span>
            </div>
            <span className="elb-pm-lbl">{isClassTab ? 'SĨ SỐ' : 'LỰC CHIẾN'}</span>
          </div>

          <div className="elb-pm-cell is-flame">
            <div className="elb-pm-val">
              <IcoFlame active={item.streak > 0} size={12} />
              <span>{item.streak}</span>
            </div>
            <span className="elb-pm-lbl">CHUỖI NGÀY</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      id={embedded ? 'home-leaderboard-showcase' : undefined}
      className={`elb-wrap ${embedded ? 'is-embedded' : 'is-fullpage'}`}
      aria-label="Bảng Xếp Hạng ELEC AI"
    >
      {/* ── 1. STAGE BỤC VINH DANH TOP 3 (SKY COBALT CERAMIC) ── */}
      <div className="elb-stage">
        {/* Nền hình học nhẹ nhàng sang trọng */}
        <div className="elb-stage-decor" aria-hidden="true">
          <svg className="elb-decor-arrow" viewBox="0 0 180 120" fill="none">
            <path d="M18 102L118 34M118 34H68M118 34V82" stroke="currentColor" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        {/* Top bar: Tiêu đề + tiến độ quân đoàn + nút làm mới */}
        <div className="elb-stage-bar">
          <div className="elb-stage-bar-left">
            <span className="elb-stage-pill">
              <IcoStar size={11} />
              <span>Bảng Vàng ELEC AI</span>
            </span>
            {mySquadMetrics.isPinned && mySquadStanding?.squad ? (
              <div className="elb-stage-campaign">
                <span>
                  Quân đoàn <b>{mySquadMetrics.code}</b> · Hạng <b>#{mySquadStanding.rank || '—'}</b> ({mySquadStanding.squad.members} sĩ tử)
                </span>
                <div className="elb-stage-bar-track">
                  <i style={{ width: `${mySquadStanding.squad.campaignPct}%` }} />
                </div>
              </div>
            ) : (
              <span className="elb-stage-note">
                100% dữ liệu học tập thực · Chuẩn đồng hạng Olympic · Chuỗi theo giờ VN
              </span>
            )}
          </div>

          <div className="elb-stage-bar-right">
            {syncTimeLabel && (
              <button
                type="button"
                className="elb-sync-btn"
                onClick={() => fetchLeaderboardData({ force: true })}
                title="Làm mới bảng xếp hạng ngay"
              >
                <IcoRefresh size={12} />
                <span>{syncTimeLabel}</span>
              </button>
            )}
            {embedded ? (
              <a href="#leaderboard" className="elb-open-full-link">
                Toàn bảng →
              </a>
            ) : (
              <>
                {onOpenSquadRoom && (
                  <button type="button" className="elb-sync-btn" onClick={onOpenSquadRoom}>
                    Phòng tự học
                  </button>
                )}
                {onOpenDuel && (
                  <button type="button" className="elb-sync-btn" onClick={onOpenDuel}>
                    Đấu 1v1
                  </button>
                )}
                {onOpenShop && (
                  <button type="button" className="elb-sync-btn" onClick={onOpenShop}>
                    Cửa hàng
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Bục Top 3 Podium (2 - 1 - 3) */}
        {tab !== 'squads' && (
          <div className="elb-podium-area">
            {loading ? (
              <div className="elb-podium-skeleton">
                <div className="elb-skel-card" />
                <div className="elb-skel-card is-tall" />
                <div className="elb-skel-card" />
              </div>
            ) : podiumEntries.length > 0 ? (
              <div className={`elb-podium ${podiumEntries.length < 3 ? 'is-compact' : ''}`}>
                {renderPodiumSlot(podiumEntries[1], 2)}
                {renderPodiumSlot(podiumEntries[0], 1)}
                {renderPodiumSlot(podiumEntries[2], 3)}
              </div>
            ) : (
              <div className="elb-podium-empty">
                {tab === 'mySquad' && !mySquadMetrics.isPinned ? (
                  <>
                    Chưa ghim trường Nguyện vọng 1 — hãy chọn mục tiêu ở thẻ <b>Lộ trình của em</b> để vào Quân đoàn!
                  </>
                ) : (
                  <>Chưa có thành viên đạt mốc hoạt động trong bảng này. Hãy làm bài tập đầu tiên để lên Top 1!</>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── 2. KHỐI BẢNG XẾP HẠNG CHÍNH (TRẮNG SẠCH, TABS + SEARCH + TABLE) ── */}
      <div className="elb-board-card">
        {/* Thanh Tabs + Tìm kiếm + Lọc */}
        <div className="elb-controls">
          <div className="elb-tabs" role="tablist" aria-label="Chế độ bảng xếp hạng">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'mySquad'}
              className={`elb-tab ${tab === 'mySquad' ? 'is-active' : ''}`}
              onClick={() => setTab('mySquad')}
            >
              {mySquadMetrics.code ? `Quân đoàn ${mySquadMetrics.code}` : 'Quân đoàn của tôi'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'global'}
              className={`elb-tab ${tab === 'global' ? 'is-active' : ''}`}
              onClick={() => setTab('global')}
            >
              Toàn hệ thống ELEC
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'streaks'}
              className={`elb-tab ${tab === 'streaks' ? 'is-active' : ''}`}
              onClick={() => setTab('streaks')}
            >
              Kỷ lục chuỗi
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'classes'}
              className={`elb-tab ${tab === 'classes' ? 'is-active' : ''}`}
              onClick={() => setTab('classes')}
            >
              Chuỗi Lớp Học
            </button>
            {!embedded && (
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'squads'}
                className={`elb-tab ${tab === 'squads' ? 'is-active' : ''}`}
                onClick={() => setTab('squads')}
              >
                BXH Quân đoàn NV1
              </button>
            )}
          </div>

          {tab !== 'squads' && (
            <div className="elb-tools">
              <div className="elb-search">
                <IcoSearch size={14} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tab === 'classes' ? 'Tìm tên lớp, giáo viên…' : 'Tìm thành viên…'}
                />
              </div>
              {tab !== 'classes' && (
                <button
                  type="button"
                  className={`elb-mini-chip ${includeStaff ? 'is-on' : ''}`}
                  onClick={() => setIncludeStaff((v) => !v)}
                  title="Bật để hiện cả tài khoản Giáo viên / Admin"
                >
                  {includeStaff ? 'Gồm GV' : 'Học sinh'}
                </button>
              )}
              <button
                type="button"
                className={`elb-mini-chip icon-only ${showFormula ? 'is-on' : ''}`}
                onClick={() => setShowFormula((v) => !v)}
                title="Cách tính điểm & xếp hạng chuẩn"
                aria-label="Cách tính điểm xếp hạng"
              >
                <IcoInfo size={14} />
              </button>
            </div>
          )}
        </div>

        {/* Ghi chú công thức minh bạch */}
        {showFormula && (
          <div className="elb-formula">
            <b>Công thức chuẩn thực tế:</b>{' '}
            <code>Điểm thành tích = XP + 5 × Phút Focus + 25 × Chuỗi ngày sống + Thưởng độ chính xác (≥ 5 câu)</code>.
            {' '}Chuỗi cá nhân &amp; lớp kiểm tra hạn theo giờ Việt Nam (UTC+7), quá hôm qua tự động về 0 (trừ khi có Khiên Đóng Băng tự cứu 1 ngày). Đồng hạng theo chuẩn Olympic (<code>1, 2, =2, 4</code>).
          </div>
        )}

        {/* Nội dung Bảng */}
        {tab === 'squads' ? (
          <div className="elb-squads-table-wrap">
            {rankedSquads.length === 0 ? (
              <div className="elb-empty">
                Chưa có sĩ tử nào ghim Nguyện vọng 1. Hãy chọn trường mục tiêu để thành lập Quân đoàn đầu tiên!
              </div>
            ) : (
              <table className="elb-table">
                <thead>
                  <tr>
                    <th className="col-rank">#</th>
                    <th>QUÂN ĐOÀN ĐẠI HỌC</th>
                    <th className="col-num">SĨ TỬ THẬT</th>
                    <th className="col-num">TỔNG CHUỖI</th>
                    <th className="col-num">TỔNG LỰC CHIẾN</th>
                  </tr>
                </thead>
                <tbody>
                  {rankedSquads.slice(0, MAX_TOP_DISPLAY).map((sq) => (
                    <tr key={sq.code} className={sq.isMine ? 'is-me' : ''}>
                      <td className="col-rank">
                        <span className={`elb-rank-text ${sq.rank <= 3 ? `top-${sq.rank}` : ''}`}>
                          {sq.isTied ? `=${sq.rank}` : sq.rank}
                        </span>
                      </td>
                      <td>
                        <div className="elb-member-cell">
                          <div className="elb-squad-code-pill">{sq.code}</div>
                          <div className="elb-member-text">
                            <span className="elb-member-name">
                              {sq.uni}
                              {sq.isMine && <span className="elb-me-pill">Của bạn</span>}
                            </span>
                            <small className="elb-member-sub">{sq.group} · {sq.city}</small>
                          </div>
                        </div>
                      </td>
                      <td className="col-num">{sq.members} bạn</td>
                      <td className="col-num">
                        <span className="elb-streak-inline">
                          <IcoFlame active={sq.totalStreak > 0} size={13} />
                          <span>{sq.totalStreak}</span>
                        </span>
                      </td>
                      <td className="col-num col-blue">{sq.totalPower.toLocaleString('vi-VN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : (
          <div className="elb-table-scroll">
            {loading ? (
              <div className="elb-empty">Đang tải dữ liệu bảng xếp hạng thực tế…</div>
            ) : displayedRows.length === 0 ? (
              <div className="elb-empty">
                {!user
                  ? 'Vui lòng đăng nhập để xem Bảng Xếp Hạng toàn hệ thống ELEC AI.'
                  : tab === 'mySquad' && !mySquadMetrics.isPinned
                    ? 'Bạn chưa chọn trường mục tiêu NV1. Hãy chọn trường ở mục Lộ trình hoặc xem tab Toàn hệ thống ELEC.'
                    : isSearching
                      ? 'Không tìm thấy thành viên nào khớp từ khóa.'
                      : 'Hiện chỉ có các thành viên dẫn đầu trên Bục Vinh Danh phía trên.'}
              </div>
            ) : (
              <table className="elb-table">
                <thead>
                  <tr>
                    <th className="col-rank">#</th>
                    <th>{tab === 'classes' ? 'LỚP HỌC' : 'THÀNH VIÊN'}</th>
                    {tab === 'classes' ? (
                      <>
                        <th className="col-target">SĨ SỐ</th>
                        <th className="col-num">ĐIỂM THI ĐUA</th>
                        <th className="col-num">KỶ LỤC</th>
                        <th className="col-num">CHUỖI LỚP</th>
                      </>
                    ) : (
                      <>
                        {tab !== 'mySquad' && <th className="col-target">MỤC TIÊU</th>}
                        <th className="col-num">
                          <button
                            type="button"
                            className={`elb-sort-th ${tab !== 'streaks' && sortBy === 'merit' ? 'is-active' : ''}`}
                            onClick={() => handleSortClick('merit')}
                          >
                            <span>ĐIỂM THÀNH TÍCH</span>
                            <IcoSort active={tab !== 'streaks' && sortBy === 'merit'} />
                          </button>
                        </th>
                        <th className="col-num">
                          <button
                            type="button"
                            className={`elb-sort-th ${tab !== 'streaks' && sortBy === 'power' ? 'is-active' : ''}`}
                            onClick={() => handleSortClick('power')}
                          >
                            <span>LỰC CHIẾN</span>
                            <IcoSort active={tab !== 'streaks' && sortBy === 'power'} />
                          </button>
                        </th>
                        <th className="col-num">
                          <button
                            type="button"
                            className={`elb-sort-th ${tab === 'streaks' || sortBy === 'streak' ? 'is-active' : ''}`}
                            onClick={() => handleSortClick('streak')}
                          >
                            <span>CHUỖI NGÀY</span>
                            <IcoSort active={tab === 'streaks' || sortBy === 'streak'} />
                          </button>
                        </th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {displayedRows.map((item, idx) => {
                    const isClassTab = tab === 'classes';
                    const isMe =
                      user?.uid &&
                      (isClassTab
                        ? item.teacherId === user.uid || item.memberIds?.includes(user.uid)
                        : item.uid === user.uid);
                    const subText = isClassTab
                      ? `GV: ${item.teacherName}${item.sumMemberStreaks > 0 ? ` · Tổng chuỗi TV: ${item.sumMemberStreaks}` : ''}`
                      : item.schoolName
                        ? `Trường: ${item.schoolName}`
                        : `Lv.${item.level} · ${item.xp.toLocaleString('vi-VN')} XP`;

                    return (
                      <tr
                        key={item.uid || item.id || idx}
                        className={[isMe ? 'is-me' : '', item.rank === null ? 'is-unranked' : ''].filter(Boolean).join(' ')}
                      >
                        <td className="col-rank">
                          {item.rank !== null ? (
                            <span className={`elb-rank-text ${item.rank <= 3 ? `top-${item.rank}` : ''}`}>
                              {item.isTied ? `=${item.rank}` : item.rank}
                            </span>
                          ) : (
                            <span className="elb-rank-unranked">—</span>
                          )}
                        </td>

                        <td>
                          <div className="elb-member-cell">
                            {isClassTab ? (
                              <ClassCrestCircle monogram={item.monogram} seed={item.id} size={36} />
                            ) : (
                              <StudentAvatar
                                uid={item.uid}
                                name={item.name}
                                photoURL={item.photoURL}
                                size={36}
                              />
                            )}
                            <div className="elb-member-text">
                              {isClassTab ? (
                                <span className="elb-member-name">
                                  {item.name}
                                  {isMe && <span className="elb-me-pill">Lớp bạn</span>}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  className="elb-member-btn"
                                  onClick={() => setProfileTarget({ uid: item.uid, name: item.name })}
                                >
                                  <span>{item.name}</span>
                                  {item.vip && <VerifiedBadge uid={item.uid} size={13} />}
                                  {isMe && <span className="elb-me-pill">Bạn</span>}
                                </button>
                              )}
                              <small className="elb-member-sub">{subText}</small>
                            </div>
                          </div>
                        </td>

                        {isClassTab ? (
                          <>
                            <td className="col-target">{item.memberCount} bạn</td>
                            <td className="col-num col-blue">{item.classScore.toLocaleString('vi-VN')}</td>
                            <td className="col-num col-muted">{item.record} ngày</td>
                            <td className="col-num">
                              <span className={`elb-streak-inline ${item.streak > 0 ? 'is-lit' : ''}`}>
                                <IcoFlame active={item.streak > 0} size={13} />
                                <span>{item.streak}</span>
                              </span>
                            </td>
                          </>
                        ) : (
                          <>
                            {tab !== 'mySquad' && (
                              <td className="col-target">
                                {item.targetUniCode ? (
                                  <span className="elb-target-code">{item.targetUniCode}</span>
                                ) : (
                                  <span className="elb-target-empty">—</span>
                                )}
                              </td>
                            )}
                            <td className="col-num col-blue">
                              {item.meritScore.toLocaleString('vi-VN')}
                            </td>
                            <td className="col-num col-amber">
                              {item.combatPower.toLocaleString('vi-VN')}
                            </td>
                            <td className="col-num">
                              <span className={`elb-streak-inline ${item.streak > 0 ? 'is-lit' : ''}`}>
                                <IcoFlame active={item.streak > 0} size={13} />
                                <span>{item.streak}</span>
                              </span>
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Thanh vị trí của bạn */}
        {user && (
          <div className="elb-me-bar">
            <div className="elb-me-bar-left">
              <StudentAvatar
                uid={user.uid}
                name={user.displayName || 'Bạn'}
                photoURL={user.photoURL || null}
                size={30}
              />
              <div className="elb-me-bar-copy">
                <span className="elb-me-bar-rank">
                  {myStanding?.rank
                    ? `Hạng của bạn: #${myStanding.rank}`
                    : 'Bạn chưa có hạng trong mục này'}
                </span>
                <small>
                  {tab === 'classes' && myStanding?.item ? (
                    <>
                      Lớp <b>{myStanding.item.name}</b> · {myStanding.item.classScore.toLocaleString('vi-VN')} điểm lớp
                    </>
                  ) : myStanding?.item ? (
                    <>
                      Thành tích <b>{myStanding.item.meritScore.toLocaleString('vi-VN')}</b> · Lực chiến <b>{myStanding.item.combatPower.toLocaleString('vi-VN')}</b> · Chuỗi <b>{myStreak} ngày</b>
                    </>
                  ) : (
                    <>Chuỗi hiện tại: <b>{myStreak} ngày</b> · Hoàn thành bài luyện để ghi danh ngay</>
                  )}
                </small>
              </div>
            </div>

            <a
              href={embedded ? '#leaderboard' : '#roadmap'}
              className="elb-me-bar-cta"
            >
              {embedded ? 'Xem toàn bảng →' : 'Học tiếp tăng hạng →'}
            </a>
          </div>
        )}
      </div>

      {/* Modal xem hồ sơ khi bấm vào thành viên */}
      {profileTarget && (
        <ProfileCard
          targetUid={profileTarget.uid}
          fallbackName={profileTarget.name}
          onClose={() => setProfileTarget(null)}
          onOpenDm={(dmId) => {
            const target = profileTarget;
            setProfileTarget(null);
            window.dispatchEvent(
              new CustomEvent('elec-open-dm', {
                detail: { dmId, peerUid: target.uid, peerName: target.name },
              })
            );
          }}
        />
      )}
    </section>
  );
}
