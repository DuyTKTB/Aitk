import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import {
  getUserProfile,
  saveUserProfile,
  GRADES_LIST,
  VIETNAM_PROVINCES,
} from '../lib/userProfileService.js';
import {
  searchSchools,
  getMajorsBySchool,
  getSchoolById,
} from '../lib/aspirationService.js';
import {
  SURVEY_GOALS,
  EXAM_HORIZONS,
  SURVEY_SUBJECTS,
  SURVEY_BLOCKS,
  SURVEY_LEVELS,
  STUDY_BLOCKERS,
  SURVEY_AI_STYLES,
  LEARNING_METHODS,
  STUDY_WINDOWS,
  DAILY_MINUTE_OPTIONS,
  getDynamicWeakTopicOptions,
  subjectIdsToKhtnKeys,
  computeExamDateFromHorizon,
  applyOnboardingProfileToEcosystem,
} from '../lib/learnerIntelligence.js';
import {
  getOnboardingConfig,
  normalizeOnboardingConfig,
  ONBOARDING_CONFIG_EVENT,
} from '../lib/onboardingConfig.js';
import '../styles/onboarding-survey.css';

/* ── Bộ Icon SVG thuần (0 emoji) ── */
const Svg = ({ size = 15, children }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const IcoCheck = ({ size = 13 }) => (
  <Svg size={size}><polyline points="20 6 9 17 4 12" /></Svg>
);
const IcoArrowRight = ({ size = 14 }) => (
  <Svg size={size}><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></Svg>
);
const IcoArrowLeft = ({ size = 14 }) => (
  <Svg size={size}><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></Svg>
);
const IcoSpark = ({ size = 14 }) => (
  <Svg size={size}><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" /></Svg>
);
const IcoSearch = ({ size = 14 }) => (
  <Svg size={size}><circle cx="11" cy="11" r="7.5" /><line x1="20.5" y1="20.5" x2="16.4" y2="16.4" /></Svg>
);
const IcoTarget = ({ size = 14 }) => (
  <Svg size={size}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" /></Svg>
);
const IcoRoute = ({ size = 14 }) => (
  <Svg size={size}><circle cx="6" cy="19" r="3" /><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" /><circle cx="18" cy="5" r="3" /></Svg>
);
const IcoSliders = ({ size = 14 }) => (
  <Svg size={size}><line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" /><line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" /><line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" /><line x1="1" y1="14" x2="7" y2="14" /><line x1="9" y1="8" x2="15" y2="8" /><line x1="17" y1="16" x2="23" y2="16" /></Svg>
);
const IcoChevron = ({ open }) => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.18s ease' }}
    aria-hidden="true"
  >
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const STEP_META = [
  { num: 1, label: 'Mục tiêu' },
  { num: 2, label: 'Môn & Đích' },
  { num: 3, label: 'Chẩn đoán' },
  { num: 4, label: 'Gia sư AI' },
];

const QUICK_SCHOOL_CODES = {
  A00: ['BKA', 'KHTN', 'UIT', 'NEU'],
  B00: ['HMU', 'YDS', 'HUP', 'KHTN'],
  A01: ['BKA', 'FTU', 'NEU', 'UIT'],
  D07: ['FTU', 'NEU', 'BKA', 'HUP'],
  default: ['BKA', 'HMU', 'FTU', 'NEU'],
};

const MASCOT_BY_STEP = {
  1: '/img/elec/elec-hello.png',
  2: '/img/elec/elec-think.png',
  3: '/img/elec/elec-fighting.png',
  4: '/img/elec/elec-cool.png',
  5: '/img/elec/elec-celebrate.png',
};

export default function OnboardingSurveyModal({
  open,
  onClose,
  onCompleted,
  previewMode = false,
  configOverride = null,
}) {
  const { user, sendVerifyEmail } = useAuth();
  const uid = user?.uid || (previewMode ? 'admin-preview' : null);

  const [liveCfg, setLiveCfg] = useState(() => getOnboardingConfig());
  useEffect(() => {
    const onCfg = (e) => setLiveCfg(e?.detail ? normalizeOnboardingConfig(e.detail) : getOnboardingConfig());
    window.addEventListener(ONBOARDING_CONFIG_EVENT, onCfg);
    return () => window.removeEventListener(ONBOARDING_CONFIG_EVENT, onCfg);
  }, []);

  const cfg = useMemo(
    () => (configOverride ? normalizeOnboardingConfig(configOverride) : liveCfg),
    [configOverride, liveCfg]
  );

  const activeGoals = useMemo(() => {
    const list = (cfg.goals || SURVEY_GOALS).filter((g) => g.enabled !== false);
    return list.length ? list : SURVEY_GOALS;
  }, [cfg.goals]);

  const activeBlocks = useMemo(() => {
    const list = (cfg.blocks || SURVEY_BLOCKS).filter((b) => b.enabled !== false);
    return list.length ? list : SURVEY_BLOCKS;
  }, [cfg.blocks]);

  const activeBlockers = useMemo(() => {
    const list = (cfg.studyBlockers || STUDY_BLOCKERS).filter((b) => b.enabled !== false);
    return list.length ? list : STUDY_BLOCKERS;
  }, [cfg.studyBlockers]);

  const activeAiStyles = useMemo(() => {
    const list = (cfg.aiStyles || SURVEY_AI_STYLES).filter((s) => s.enabled !== false);
    return list.length ? list : SURVEY_AI_STYLES;
  }, [cfg.aiStyles]);

  const activeDailyMinutes = useMemo(() => {
    const list = cfg.dailyMinutes || DAILY_MINUTE_OPTIONS;
    return list.length ? list : DAILY_MINUTE_OPTIONS;
  }, [cfg.dailyMinutes]);

  const [step, setStep] = useState(1); // 1..4, 5 = blueprint result
  const [grade, setGrade] = useState('Lớp 12');
  const [province, setProvince] = useState('');
  const [ward, setWard] = useState('');
  const [highSchool, setHighSchool] = useState('');
  const [showSchoolExtra, setShowSchoolExtra] = useState(false);

  const [goal, setGoal] = useState('thptqg');
  const [examHorizon, setExamHorizon] = useState('thptqg');
  const [subjects, setSubjects] = useState(['hoa_hoc', 'vat_ly']);
  const [primarySubject, setPrimarySubject] = useState('hoa');
  const [examBlock, setExamBlock] = useState('A00');
  const [currentLevel, setCurrentLevel] = useState('trung_binh');
  const [currentScore10, setCurrentScore10] = useState(6.5);
  const [targetScore10, setTargetScore10] = useState(8.5);

  const [schoolSearch, setSchoolSearch] = useState('');
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [selectedMajorId, setSelectedMajorId] = useState('');

  const [weakTopicIds, setWeakTopicIds] = useState([]);
  const [weakAreas, setWeakAreas] = useState([]);
  const [studyBlockers, setStudyBlockers] = useState(['sai_bay_ds']);
  const [customNote, setCustomNote] = useState('');

  const [aiStyle, setAiStyle] = useState('step_by_step');
  const [dailyMinutes, setDailyMinutes] = useState(30);
  const [studyWindow, setStudyWindow] = useState('evening');
  const [learningMethod, setLearningMethod] = useState('mixed');

  const [blueprint, setBlueprint] = useState(null);
  const [isReturningUpgrade, setIsReturningUpgrade] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [verifyMsg, setVerifyMsg] = useState('');

  const isPasswordUser = Boolean(
    user?.providerData?.some((p) => p.providerId === 'password')
  );
  const showVerifyReminder = Boolean(isPasswordUser && user && !user.emailVerified);

  useEffect(() => {
    if (!open || !uid) return;
    const prof = getUserProfile(uid, user);
    const s = prof.survey || {};
    const prevVer = Number(s.configVersion) || (s.completed ? 1 : 0);
    setIsReturningUpgrade(Boolean(!previewMode && s.completed && prevVer < (Number(cfg.surveyVersion) || 3)));
    setStep(1);
    setBlueprint(null);
    setGrade(prof.grade || 'Lớp 12');
    setProvince(prof.province || '');
    setWard(prof.ward || '');
    setHighSchool(prof.highSchool || '');
    setShowSchoolExtra(Boolean(prof.province || prof.highSchool));
    setGoal(s.goal || (s.role === 'teacher' ? 'giang_day' : 'thptqg'));
    setExamHorizon(s.examHorizon || 'thptqg');
    const initSubs = s.subjects?.length ? s.subjects : ['hoa_hoc', 'vat_ly'];
    setSubjects(initSubs);
    const khtnInit = subjectIdsToKhtnKeys(initSubs, s.examBlock || 'A00');
    setPrimarySubject(s.primarySubject || khtnInit[0] || 'hoa');
    setExamBlock(s.examBlock || 'A00');
    const initLv = s.currentLevel || 'trung_binh';
    const lvObj = SURVEY_LEVELS.find((l) => l.id === initLv) || SURVEY_LEVELS[1];
    setCurrentLevel(initLv);
    setCurrentScore10(Number(s.currentScore10) || lvObj.defaultCurrent10);
    setTargetScore10(Number(s.targetScore10) || lvObj.defaultTarget10);

    if (s.targetSchoolId || s.targetSchoolCode) {
      const foundSch = getSchoolById(s.targetSchoolId || s.targetSchoolCode);
      setSelectedSchool(foundSch || null);
      setSelectedMajorId(s.targetMajorId || '');
    } else {
      setSelectedSchool(null);
      setSelectedMajorId('');
    }
    setSchoolSearch('');
    setWeakTopicIds(Array.isArray(s.weakTopicIds) ? s.weakTopicIds : []);
    setWeakAreas(Array.isArray(s.weakAreas) ? s.weakAreas : []);
    setStudyBlockers(Array.isArray(s.studyBlockers) && s.studyBlockers.length ? s.studyBlockers : ['sai_bay_ds']);
    setCustomNote(s.customNote || '');
    setAiStyle(s.aiStyle || 'step_by_step');
    setDailyMinutes(Number(s.dailyMinutes) || 30);
    setStudyWindow(s.studyWindow || 'evening');
    setLearningMethod(s.learningMethod || 'mixed');
    setVerifyMsg('');
  }, [open, uid, user]);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const t = setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  const dynamicWeakTopics = useMemo(
    () => getDynamicWeakTopicOptions({ subjects, grade, examBlock }),
    [subjects, grade, examBlock]
  );

  const quickSchools = useMemo(() => {
    const codes = QUICK_SCHOOL_CODES[examBlock] || QUICK_SCHOOL_CODES.default;
    return codes.map((c) => getSchoolById(c)).filter(Boolean);
  }, [examBlock]);

  const searchedSchools = useMemo(() => {
    if (!schoolSearch.trim()) return [];
    return searchSchools(schoolSearch).slice(0, 6);
  }, [schoolSearch]);

  const schoolMajors = useMemo(() => {
    if (!selectedSchool) return [];
    return getMajorsBySchool(selectedSchool.id || selectedSchool.code).slice(0, 12);
  }, [selectedSchool]);

  const selectedMajor = useMemo(
    () => schoolMajors.find((m) => m.id === selectedMajorId) || schoolMajors[0] || null,
    [schoolMajors, selectedMajorId]
  );

  const khtnChosen = useMemo(
    () => subjectIdsToKhtnKeys(subjects, examBlock),
    [subjects, examBlock]
  );

  useEffect(() => {
    if (khtnChosen.length && !khtnChosen.includes(primarySubject)) {
      setPrimarySubject(khtnChosen[0]);
    }
  }, [khtnChosen, primarySubject]);

  if (!open || !uid) return null;

  const displayName = user?.displayName || user?.email?.split('@')[0] || 'bạn';
  const fillName = (tpl = '') => String(tpl || '').replace(/\{name\}/g, displayName);
  const scoreGap = Math.max(0, Number((targetScore10 - currentScore10).toFixed(2)));
  const target30 = Number((targetScore10 * 3).toFixed(1));
  const goalObj = activeGoals.find((g) => g.id === goal) || activeGoals[0] || SURVEY_GOALS[0];
  const aiStyleObj = activeAiStyles.find((s) => s.id === aiStyle) || activeAiStyles[0] || SURVEY_AI_STYLES[0];
  const depthPct = step >= 5 ? 100 : Math.min(95, step * 24);

  const handleSelectBlock = (b) => {
    setExamBlock(b.id);
    if (Array.isArray(b.subjects) && b.subjects.length) {
      setSubjects(b.subjects);
      const nextKhtn = subjectIdsToKhtnKeys(b.subjects, b.id);
      if (nextKhtn[0]) setPrimarySubject(nextKhtn[0]);
    }
  };

  const handleSelectLevel = (lv) => {
    setCurrentLevel(lv.id);
    setCurrentScore10(lv.defaultCurrent10);
    setTargetScore10(Math.max(lv.defaultTarget10, lv.defaultCurrent10 + 0.75));
  };

  const handleToggleSubject = (subId) => {
    setSubjects((prev) => {
      const next = prev.includes(subId)
        ? (prev.length > 1 ? prev.filter((x) => x !== subId) : prev)
        : [...prev, subId];
      return next;
    });
  };

  const handleToggleWeakTopic = (topic) => {
    const exists = weakTopicIds.includes(topic.id);
    if (exists) {
      setWeakTopicIds((prev) => prev.filter((x) => x !== topic.id));
      setWeakAreas((prev) => prev.filter((x) => x !== topic.name));
    } else if (weakTopicIds.length < 5) {
      setWeakTopicIds((prev) => [...prev, topic.id]);
      setWeakAreas((prev) => (prev.includes(topic.name) ? prev : [...prev, topic.name]));
    }
  };

  const handleToggleBlocker = (id) => {
    setStudyBlockers((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : (prev.length < 3 ? [...prev, id] : [...prev.slice(1), id])
    );
  };

  const handlePickSchool = (sch) => {
    setSelectedSchool(sch);
    setSchoolSearch('');
    const majors = getMajorsBySchool(sch.id || sch.code) || [];
    if (majors[0]) {
      setSelectedMajorId(majors[0].id);
      const cut = majors[0]?.cutoffs?.find((c) => c.examId === 'THPTQG')?.score;
      if (Number.isFinite(cut) && cut >= 15 && cut <= 30) {
        const sug10 = Math.min(10, Math.max(6.5, Math.round(((cut + 0.5) / 3) * 4) / 4));
        setTargetScore10(sug10);
      }
    }
  };

  const handleSkip = () => {
    if (previewMode) {
      onClose?.();
      return;
    }
    saveUserProfile(uid, {
      survey: { skippedAt: Date.now(), skippedConfigVersion: cfg.surveyVersion || 2 },
    });
    onClose?.();
  };

  const handleFinish = () => {
    const examDate = computeExamDateFromHorizon(examHorizon);
    if (previewMode) {
      const previewPriority = dynamicWeakTopics
        .filter((tp) => weakTopicIds.includes(tp.id))
        .slice(0, 3)
        .map((tp) => ({
          id: tp.id,
          name: tp.name,
          subjectKey: tp.subjectKey,
          subjectName: tp.subjectShort,
          reason: 'Chuyên đề yếu chọn ở Bước 3 (Xem trước)',
        }));
      if (previewPriority.length < 3) {
        dynamicWeakTopics.forEach((tp) => {
          if (previewPriority.length < 3 && !previewPriority.some((x) => x.id === tp.id)) {
            previewPriority.push({
              id: tp.id,
              name: tp.name,
              subjectKey: tp.subjectKey,
              subjectName: tp.subjectShort,
              reason: `Trọng số cao (${tp.questionsInExam || '3–4 câu'})`,
            });
          }
        });
      }
      const gainPerWeek = Math.max(0.18, (dailyMinutes / 30) * 0.28);
      setBlueprint({
        currentScore10,
        targetScore10,
        targetSchoolCode: selectedSchool?.code || '',
        examType: goalObj.defaultExamType || 'THPTQG',
        dailyMinutes,
        estimatedWeeksToGoal: scoreGap <= 0.25 ? 2 : Math.min(24, Math.max(3, Math.ceil(scoreGap / gainPerWeek))),
        aiStyleTitle: aiStyleObj.title,
        primarySubjectName: SURVEY_SUBJECTS.find((s) => s.key === primarySubject)?.label || 'Hóa học',
        priorityChapters: previewPriority,
        phases: [
          { step: 1, title: 'Vá ngay chuyên đề yếu trọng tâm', range: `${currentScore10} → ${Math.min(targetScore10, Number((currentScore10 + scoreGap * 0.45).toFixed(2)))}đ`, desc: `Ưu tiên xử gọn ${previewPriority[0]?.name || 'chuyên đề trọng tâm'}.` },
          { step: 2, title: 'Bứt phá Đúng/Sai Phần II & Phần III', range: `→ ${Math.min(targetScore10, Number((currentScore10 + scoreGap * 0.8).toFixed(2)))}đ`, desc: 'Luyện câu vận dụng GDPT 2018 & tăng tốc tính toán.' },
          { step: 3, title: 'Luyện đề 50 phút & Khóa điểm', range: `→ Đích ${targetScore10}đ`, desc: `Duy trì ${dailyMinutes}p/ngày & dọn Sổ lỗi sai.` },
        ],
      });
      setStep(5);
      return;
    }

    const intel = applyOnboardingProfileToEcosystem(uid, {
      grade,
      province,
      ward,
      highSchool,
      goal,
      examType: goalObj.defaultExamType || 'THPTQG',
      examHorizon,
      examDate,
      subjects,
      primarySubject,
      examBlock,
      currentLevel,
      currentScore10,
      targetScore10,
      targetScore30: target30,
      targetSchoolId: selectedSchool?.id || '',
      targetSchoolCode: selectedSchool?.code || '',
      targetSchoolName: selectedSchool?.name || '',
      targetMajorId: selectedMajor?.id || '',
      targetMajorName: selectedMajor?.name || '',
      aiStyle,
      weakAreas,
      weakTopicIds,
      studyBlockers,
      learningMethod,
      studyWindow,
      dailyMinutes,
      customNote,
      regenerateWeeklyPlan: true,
    });

    setBlueprint(intel);
    setStep(5);
    onCompleted?.(intel);
  };

  const handleResendVerify = async () => {
    if (resendCooldown > 0) return;
    try {
      await sendVerifyEmail();
      setResendCooldown(60);
      setVerifyMsg('Đã gửi email xác thực mới! Hãy kiểm tra hộp thư (cả mục Spam).');
    } catch (err) {
      setVerifyMsg(err?.message || 'Không gửi lại được email xác thực lúc này.');
    }
  };

  /* Lời thoại sống động của Linh vật ELEC AI theo lựa chọn thực tế */
  const companionSpeech = (() => {
    if (step === 1) {
      if (goal === 'dgnl') return `Ôn ĐGNL / ĐGTD cực cần tư duy xử lý số liệu nhanh. Chọn mốc thời gian để mình chia nhịp luyện đề phù hợp cho ${displayName} nhé!`;
      if (goal === 'hsg') return `Chinh phục đội tuyển HSG cần giải sâu bản chất! Toàn bộ AI trên web sẽ mở khóa chế độ chuyên sâu cho ${displayName}.`;
      if (goal === 'hoc_tot') return `Mình sẽ bám sát chương trình ${grade || 'THPT'} GDPT 2018 để giúp ${displayName} hiểu chắc bài trên lớp và kéo GPA ổn định.`;
      return `Chào ${displayName}! Chỉ 45 giây thiết lập để toàn bộ Gia sư AI, Lộ trình KHTN và Phòng thi ảo hiểu sâu mục tiêu thật của bạn.`;
    }
    if (step === 2) {
      if (selectedSchool) {
        return `Đích đến ${selectedSchool.shortName || selectedSchool.name} rất rõ ràng! Mình sẽ ghim luôn vào NV1 và tự căn điểm 3 môn để tăng +${scoreGap}đ an toàn.`;
      }
      if (scoreGap >= 2) {
        return `Khoảng cách +${scoreGap}đ là thử thách rất đáng chinh phục! Mình sẽ ưu tiên các chương trọng số lớn nhất khối ${examBlock} để kéo điểm nhanh.`;
      }
      return `Tổ hợp ${examBlock === 'other' ? 'tự chọn' : examBlock} với đích ${targetScore10}/10đ — bạn có thể chọn thêm trường ĐH mơ ước bên dưới hoặc bỏ qua để bổ sung sau.`;
    }
    if (step === 3) {
      if (weakTopicIds.length > 0) {
        return `Mình đã ghi nhớ ${weakTopicIds.length} chuyên đề yếu của bạn! Lộ trình sẽ tự đẩy chúng lên đầu danh sách ưu tiên và AI sẽ kèm kỹ hơn hẳn.`;
      }
      return `Đừng ngại chọn đúng phần bạn hay mất điểm nhất — khảo sát càng thật thì AI soi bẫy và lộ trình vá lỗ hổng càng chính xác!`;
    }
    if (step === 4) {
      return `Phong cách "${aiStyleObj.title}" kết hợp ${dailyMinutes} phút/ngày (~${Math.round((dailyMinutes * 7) / 60 * 10) / 10}h/tuần) sẽ được đồng bộ sang AI Chat, Thanh AI bên phải & Kế hoạch 7 ngày!`;
    }
    return `Tuyệt vời ${displayName}! Toàn bộ hệ thống ELEC AI đã đồng bộ theo hồ sơ riêng của bạn. Bắt đầu ngay bước đầu tiên nhé!`;
  })();

  const modal = (
    <div
      className="osv-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="osv-title"
    >
      <div className={`osv-modal ${step === 5 ? 'is-blueprint' : ''}`}>
        {/* ── THANH TRÊN: BRAND + STEPPER + SKIP ── */}
        <div className="osv-top">
          <div className="osv-brand">
            <img
              src="/img/logo.png"
              alt=""
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
            <div>
              <span className="osv-badge">
                {previewMode ? `${cfg.badgeText} · XEM TRƯỚC ADMIN` : cfg.badgeText}
              </span>
            </div>
          </div>

          {step < 5 && (
            <nav className="osv-stepper" aria-label="Tiến trình khảo sát">
              {STEP_META.map((st) => {
                const isDone = st.num < step;
                const isCur = st.num === step;
                return (
                  <button
                    key={st.num}
                    type="button"
                    className={`osv-step-pill ${isCur ? 'is-cur' : ''} ${isDone ? 'is-done' : ''}`}
                    onClick={() => (previewMode || st.num <= step) && setStep(st.num)}
                    disabled={!previewMode && st.num > step}
                  >
                    <span className="osv-step-num">
                      {isDone ? <IcoCheck size={11} /> : st.num}
                    </span>
                    <span className="osv-step-txt">{st.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {step < 5 && (previewMode || cfg.allowSkip) && (
            <button type="button" className="osv-skip-btn" onClick={handleSkip}>
              {previewMode ? 'Đóng xem trước' : 'Để sau'}
            </button>
          )}
        </div>

        {/* ── THANH TIẾN ĐỘ MỎNG ── */}
        {step < 5 && (
          <div className="osv-progress-bar">
            <div className="osv-progress-fill" style={{ width: `${Math.round((step / 4) * 100)}%` }} />
          </div>
        )}

        {isReturningUpgrade && step === 1 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '9px 13px',
              borderRadius: 13,
              background: 'rgba(37, 99, 235, 0.09)',
              border: '1px solid rgba(37, 99, 235, 0.24)',
              fontSize: '0.8rem',
              lineHeight: 1.45,
              flexShrink: 0,
            }}
          >
            <IcoSpark size={15} />
            <span>
              <b>ELEC AI vừa nâng cấp bộ khảo sát & Lộ trình thông minh!</b> Hãy cập nhật nhanh 45 giây để toàn bộ Gia sư AI, Lộ trình KHTN và Kế hoạch 7 ngày bám sát mục tiêu mới nhất của bạn.
            </span>
          </div>
        )}

        {showVerifyReminder && (
          <div className="osv-verify-banner">
            <span>
              {verifyMsg || (
                <>
                  Email <b>{user.email}</b> chưa xác thực. Hãy kiểm tra hộp thư để kích hoạt đầy đủ tài khoản.
                </>
              )}
            </span>
            <button
              type="button"
              className="osv-verify-btn"
              onClick={handleResendVerify}
              disabled={resendCooldown > 0}
            >
              {resendCooldown > 0 ? `Gửi lại (${resendCooldown}s)` : 'Gửi lại email'}
            </button>
          </div>
        )}

        {/* ── BỐ CỤC 2 CỘT: TRÁI (THAO TÁC CHÍNH) · PHẢI (LINH VẬT & HỒ SƠ LIVE) ── */}
        <div className="osv-body-grid">
          <div className="osv-main-col">
            {step === 1 && (
              <div className="osv-step-pane">
                <header className="osv-head">
                  <h2 id="osv-title">{fillName(cfg.step1Title)}</h2>
                  <p>{fillName(cfg.step1Desc)}</p>
                </header>

                <div className="osv-block">
                  <span className="osv-section-label">Bạn đang học lớp / ở vai trò nào?</span>
                  <div className="osv-chips">
                    {GRADES_LIST.map((g) => (
                      <button
                        key={g}
                        type="button"
                        className={`osv-chip ${grade === g ? 'on' : ''}`}
                        onClick={() => {
                          setGrade(g);
                          if (g === 'Lớp 10' || g === 'Lớp 11') setExamHorizon('1y');
                          if (g === 'Lớp 12') setExamHorizon('thptqg');
                        }}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="osv-block">
                  <span className="osv-section-label">Mục tiêu trọng tâm khi vào ELEC AI</span>
                  <div className="osv-grid-2">
                    {activeGoals.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        className={`osv-opt-card ${goal === g.id ? 'on' : ''}`}
                        onClick={() => setGoal(g.id)}
                      >
                        <div className="osv-opt-top">
                          <b>{g.title}</b>
                          {goal === g.id && <span className="osv-check-dot"><IcoCheck size={11} /></span>}
                        </div>
                        <small>{g.desc}</small>
                      </button>
                    ))}
                  </div>
                </div>

                {goal !== 'giang_day' && (
                  <div className="osv-block">
                    <span className="osv-section-label">Kỳ thi / Đợt kiểm tra đích gần nhất</span>
                    <div className="osv-chips">
                      {EXAM_HORIZONS.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          className={`osv-chip ${examHorizon === h.id ? 'on' : ''}`}
                          onClick={() => setExamHorizon(h.id)}
                          title={h.sub}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {cfg.showLocationFields && (
                <div className="osv-collapsible">
                  <button
                    type="button"
                    className="osv-collapsible-btn"
                    onClick={() => setShowSchoolExtra((v) => !v)}
                  >
                    <span>Bổ sung tỉnh/thành & tên trường đang học (tùy chọn)</span>
                    <IcoChevron open={showSchoolExtra} />
                  </button>
                  {showSchoolExtra && (
                    <div className="osv-collapsible-body">
                      <div className="osv-inputs-row">
                        <select
                          className="osv-input"
                          value={province}
                          onChange={(e) => setProvince(e.target.value)}
                          aria-label="Tỉnh / Thành phố"
                        >
                          <option value="">Tỉnh / Thành phố</option>
                          {VIETNAM_PROVINCES.map((p) => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                        <input
                          type="text"
                          className="osv-input"
                          value={ward}
                          onChange={(e) => setWard(e.target.value)}
                          placeholder="Phường / Xã"
                          maxLength={60}
                        />
                      </div>
                      <input
                        type="text"
                        className="osv-input"
                        value={highSchool}
                        onChange={(e) => setHighSchool(e.target.value)}
                        placeholder="Tên trường THPT / Cơ sở công tác"
                        maxLength={80}
                      />
                    </div>
                  )}
                </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="osv-step-pane">
                <header className="osv-head">
                  <h2 id="osv-title">{fillName(cfg.step2Title)}</h2>
                  <p>{fillName(cfg.step2Desc)}</p>
                </header>

                <div className="osv-block">
                  <span className="osv-section-label">Tổ hợp xét tuyển / Hướng học</span>
                  <div className="osv-block-grid">
                    {activeBlocks.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        className={`osv-mini-card ${examBlock === b.id ? 'on' : ''}`}
                        onClick={() => handleSelectBlock(b)}
                      >
                        <b>{b.label}</b>
                        <small>{b.sub}</small>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="osv-block">
                  <div className="osv-label-row">
                    <span className="osv-section-label">Môn học bạn muốn AI kèm</span>
                    {khtnChosen.length > 1 && (
                      <span className="osv-label-hint">Bấm ngôi sao chọn môn ưu tiên số 1</span>
                    )}
                  </div>
                  <div className="osv-chips">
                    {SURVEY_SUBJECTS.map((s) => {
                      const active = subjects.includes(s.id);
                      const isPrimary = s.key === primarySubject;
                      return (
                        <div key={s.id} className={`osv-sub-pill-wrap ${active ? 'on' : ''}`}>
                          <button
                            type="button"
                            className="osv-sub-pill-main"
                            onClick={() => handleToggleSubject(s.id)}
                          >
                            <span className="osv-sub-dot" style={{ background: s.accent }} />
                            <span>{s.label}</span>
                          </button>
                          {active && s.key !== 'toan' && (
                            <button
                              type="button"
                              className={`osv-primary-btn ${isPrimary ? 'is-star' : ''}`}
                              onClick={() => setPrimarySubject(s.key)}
                              title="Đặt làm môn ưu tiên số 1 trên Lộ trình"
                            >
                              {isPrimary ? 'Ưu tiên #1' : 'Đặt #1'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="osv-block">
                  <span className="osv-section-label">Năng lực hiện tại & Khoảng cách tới đích</span>
                  <div className="osv-level-row">
                    {SURVEY_LEVELS.map((lv) => (
                      <button
                        key={lv.id}
                        type="button"
                        className={`osv-level-pill ${currentLevel === lv.id ? 'on' : ''}`}
                        onClick={() => handleSelectLevel(lv)}
                      >
                        <b>{lv.title}</b>
                        <span>{lv.band}</span>
                      </button>
                    ))}
                  </div>

                  <div className="osv-score-box">
                    <div className="osv-slider-col">
                      <div className="osv-slider-head">
                        <span>Mức điểm hiện tại</span>
                        <strong>{currentScore10.toFixed(2)} / 10đ</strong>
                      </div>
                      <input
                        type="range"
                        min="2"
                        max="9.5"
                        step="0.25"
                        value={currentScore10}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setCurrentScore10(v);
                          if (targetScore10 < v + 0.25) setTargetScore10(Math.min(10, Number((v + 0.5).toFixed(2))));
                        }}
                      />
                    </div>
                    <div className="osv-slider-col">
                      <div className="osv-slider-head">
                        <span>Điểm mục tiêu</span>
                        <strong className="is-accent">{targetScore10.toFixed(2)} / 10đ</strong>
                      </div>
                      <input
                        type="range"
                        min="5"
                        max="10"
                        step="0.25"
                        value={targetScore10}
                        onChange={(e) => setTargetScore10(Number(e.target.value))}
                      />
                    </div>
                    <div className="osv-gap-pill">
                      <IcoTarget size={13} />
                      <span>
                        Cần tăng <b>+{scoreGap.toFixed(2)}đ/môn</b> (tương đương ~<b>{target30}/30đ</b> tổ hợp)
                      </span>
                    </div>
                  </div>
                </div>

                {cfg.showSchoolPicker && (
                <div className="osv-block">
                  <span className="osv-section-label">Trường Đại học mơ ước (tùy chọn · ghim thẳng vào NV1)</span>
                  <div className="osv-school-picker">
                    <div className="osv-search-wrap">
                      <IcoSearch size={14} />
                      <input
                        type="text"
                        className="osv-search-input"
                        value={schoolSearch}
                        onChange={(e) => setSchoolSearch(e.target.value)}
                        placeholder="Tìm trong 105 trường ĐH (VD: Bách Khoa, Y Hà Nội, Ngoại Thương, UIT...)"
                      />
                      {selectedSchool && (
                        <button
                          type="button"
                          className="osv-clear-school"
                          onClick={() => { setSelectedSchool(null); setSelectedMajorId(''); }}
                        >
                          Bỏ chọn
                        </button>
                      )}
                    </div>

                    {searchedSchools.length > 0 && (
                      <div className="osv-search-results">
                        {searchedSchools.map((sch) => (
                          <button
                            key={sch.id}
                            type="button"
                            className="osv-school-item"
                            onClick={() => handlePickSchool(sch)}
                          >
                            <span className="osv-sch-code">{sch.code}</span>
                            <span className="osv-sch-name">{sch.name}</span>
                            <small>{sch.city}</small>
                          </button>
                        ))}
                      </div>
                    )}

                    {!selectedSchool ? (
                      <div className="osv-quick-schools">
                        {quickSchools.map((sch) => (
                          <button
                            key={sch.id}
                            type="button"
                            className="osv-quick-sch-chip"
                            onClick={() => handlePickSchool(sch)}
                          >
                            <b>{sch.code}</b>
                            <span>{sch.shortName || sch.name}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="osv-selected-school-card">
                        <div className="osv-sel-sch-head">
                          <span className="osv-sch-code">{selectedSchool.code}</span>
                          <b>{selectedSchool.name}</b>
                        </div>
                        {schoolMajors.length > 0 && (
                          <select
                            className="osv-input"
                            value={selectedMajor?.id || ''}
                            onChange={(e) => setSelectedMajorId(e.target.value)}
                            aria-label="Chọn ngành mơ ước"
                          >
                            {schoolMajors.map((m) => {
                              const c25 = m.cutoffs?.find((c) => c.examId === 'THPTQG')?.score;
                              return (
                                <option key={m.id} value={m.id}>
                                  {m.name}{c25 ? ` (Chuẩn ~${c25}đ)` : ''}
                                </option>
                              );
                            })}
                          </select>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="osv-step-pane">
                <header className="osv-head">
                  <h2 id="osv-title">{fillName(cfg.step3Title)}</h2>
                  <p>{fillName(cfg.step3Desc)}</p>
                </header>

                <div className="osv-block">
                  <div className="osv-label-row">
                    <span className="osv-section-label">Chuyên đề còn vướng (chọn tối đa 5)</span>
                    <span className="osv-label-hint">Đã chọn {weakTopicIds.length}/5</span>
                  </div>
                  <div className="osv-topic-grid">
                    {dynamicWeakTopics.map((tp) => {
                      const on = weakTopicIds.includes(tp.id);
                      return (
                        <button
                          key={tp.id}
                          type="button"
                          className={`osv-topic-chip ${on ? 'on' : ''}`}
                          onClick={() => handleToggleWeakTopic(tp)}
                        >
                          <span className={`osv-topic-tag sub-${tp.subjectKey}`}>
                            {tp.subjectShort} {tp.grade}
                          </span>
                          <span className="osv-topic-name">{tp.name}</span>
                          {tp.questionsInExam && <small>{tp.questionsInExam}</small>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="osv-block">
                  <div className="osv-label-row">
                    <span className="osv-section-label">Rào cản lớn nhất khi tự học (chọn tối đa 3)</span>
                    <span className="osv-label-hint">AI sẽ chủ động sửa từng thói quen này</span>
                  </div>
                  <div className="osv-grid-2">
                    {activeBlockers.map((blk) => {
                      const on = studyBlockers.includes(blk.id);
                      return (
                        <button
                          key={blk.id}
                          type="button"
                          className={`osv-opt-card ${on ? 'on' : ''}`}
                          onClick={() => handleToggleBlocker(blk.id)}
                        >
                          <div className="osv-opt-top">
                            <b>{blk.label}</b>
                            {on && <span className="osv-check-dot"><IcoCheck size={11} /></span>}
                          </div>
                          <small>{blk.hint}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {cfg.showCustomNote && (
                <div className="osv-block">
                  <span className="osv-section-label">Lời nhắn riêng cho Gia sư AI (tùy chọn)</span>
                  <textarea
                    className="osv-textarea"
                    rows={2}
                    maxLength={220}
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder="VD: Tuần sau mình kiểm tra giữa kỳ chương Este & Dao động cơ, mình hay nhầm câu Đúng/Sai lý thuyết và muốn luyện bấm Casio..."
                  />
                </div>
                )}
              </div>
            )}

            {step === 4 && (
              <div className="osv-step-pane">
                <header className="osv-head">
                  <h2 id="osv-title">{fillName(cfg.step4Title)}</h2>
                  <p>{fillName(cfg.step4Desc)}</p>
                </header>

                <div className="osv-block">
                  <span className="osv-section-label">Phong cách hướng dẫn của Gia sư AI</span>
                  <div className="osv-grid-2">
                    {activeAiStyles.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        className={`osv-opt-card ${aiStyle === st.id ? 'on' : ''}`}
                        onClick={() => setAiStyle(st.id)}
                      >
                        <div className="osv-opt-top">
                          <b>{st.title}</b>
                          <span className="osv-mini-badge">{st.badge}</span>
                        </div>
                        <small>{st.desc}</small>
                      </button>
                    ))}
                  </div>

                  {/* Live Preview câu trả lời mẫu theo phong cách vừa bấm */}
                  <div className="osv-ai-preview">
                    <div className="osv-ai-preview-head">
                      <IcoSpark size={13} />
                      <span>Xem trước cách AI trả lời với phong cách "{aiStyleObj.title}":</span>
                    </div>
                    <p>{aiStyleObj.sampleReply}</p>
                  </div>
                </div>

                <div className="osv-block">
                  <span className="osv-section-label">Thời gian cam kết mỗi ngày</span>
                  <div className="osv-chips">
                    {activeDailyMinutes.map((dm) => (
                      <button
                        key={dm.value}
                        type="button"
                        className={`osv-chip ${dailyMinutes === dm.value ? 'on' : ''}`}
                        onClick={() => setDailyMinutes(dm.value)}
                        title={dm.hint}
                      >
                        {dm.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="osv-two-subrow">
                  <div className="osv-block">
                    <span className="osv-section-label">Khung giờ hay học nhất</span>
                    <div className="osv-chips">
                      {STUDY_WINDOWS.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          className={`osv-chip sm ${studyWindow === w.id ? 'on' : ''}`}
                          onClick={() => setStudyWindow(w.id)}
                        >
                          {w.label} <small>({w.time})</small>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="osv-block">
                    <span className="osv-section-label">Phương pháp ưu tiên</span>
                    <div className="osv-chips">
                      {LEARNING_METHODS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          className={`osv-chip sm ${learningMethod === m.id ? 'on' : ''}`}
                          onClick={() => setLearningMethod(m.id)}
                          title={m.desc}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step === 5 && blueprint && (
              <div className="osv-step-pane is-done-pane">
                <header className="osv-head">
                  <span className="osv-done-pill">
                    <IcoSpark size={13} /> {previewMode ? 'Chế độ Xem trước Admin (chưa lưu hồ sơ)' : 'Đã đồng bộ toàn bộ nền tảng ELEC AI'}
                  </span>
                  <h2 id="osv-title">{fillName(cfg.blueprintTitle)}</h2>
                  <p>{fillName(cfg.blueprintDesc)}</p>
                </header>

                {/* Thẻ chỉ số đích đến */}
                <div className="osv-bp-kpis">
                  <div className="osv-bp-kpi">
                    <span>Xuất phát → Đích đến</span>
                    <strong>{blueprint.currentScore10} → {blueprint.targetScore10}đ</strong>
                    <small>{blueprint.targetSchoolCode ? `${blueprint.targetSchoolCode} · ` : ''}{blueprint.examType}</small>
                  </div>
                  <div className="osv-bp-kpi">
                    <span>Nhịp học & Thời gian dự kiến</span>
                    <strong>{blueprint.dailyMinutes}p / ngày</strong>
                    <small>Dự kiến bứt phá sau ~{blueprint.estimatedWeeksToGoal} tuần</small>
                  </div>
                  <div className="osv-bp-kpi">
                    <span>Gia sư AI mặc định</span>
                    <strong>{blueprint.aiStyleTitle}</strong>
                    <small>Ưu tiên môn {blueprint.primarySubjectName}</small>
                  </div>
                </div>

                {/* 3 Chuyên đề ưu tiên vá ngay */}
                <div className="osv-bp-section">
                  <span className="osv-section-label">3 Chuyên đề ưu tiên vá trước trong Lộ trình</span>
                  <div className="osv-bp-topics">
                    {blueprint.priorityChapters.map((ch, idx) => (
                      <div key={ch.id} className="osv-bp-topic-row">
                        <span className="osv-bp-idx">{idx + 1}</span>
                        <div className="osv-bp-topic-meta">
                          <b>[{ch.subjectName}] {ch.name}</b>
                          <small>{ch.reason}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3 Chặng chiến lược */}
                <div className="osv-bp-section">
                  <span className="osv-section-label">Lộ trình 3 chặng cá nhân hóa</span>
                  <div className="osv-bp-phases">
                    {blueprint.phases.map((ph) => (
                      <div key={ph.step} className="osv-bp-phase">
                        <div className="osv-bp-phase-top">
                          <span>Chặng {ph.step}</span>
                          <b>{ph.range}</b>
                        </div>
                        <strong>{ph.title}</strong>
                        <p>{ph.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="osv-sync-checklist">
                  <span><IcoCheck size={12} /> Đã tạo Kế hoạch tuần 7 ngày</span>
                  <span><IcoCheck size={12} /> Đã đồng bộ Gia sư AI toàn trang</span>
                  <span><IcoCheck size={12} /> Đã ưu tiên chương yếu trên Lộ trình</span>
                </div>
              </div>
            )}
          </div>

          {/* ── CỘT PHẢI: LINH VẬT ELEC AI & LIVE TELEMETRY HỒ SƠ ── */}
          <aside className="osv-side-col" aria-label="Tóm tắt hồ sơ AI theo thời gian thực">
            <div className="osv-mascot-card">
              <div className="osv-mascot-bubble">
                <div className="osv-bubble-tag">
                  <span className="osv-live-dot" />
                  <span>ELEC AI Brain</span>
                </div>
                <p>{companionSpeech}</p>
              </div>
              <div className="osv-mascot-visual">
                <img
                  src={MASCOT_BY_STEP[step] || MASCOT_BY_STEP[1]}
                  alt="Linh vật ELEC AI"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              </div>
            </div>

            <div className="osv-telemetry-card">
              <div className="osv-tele-head">
                <IcoSliders size={13} />
                <span>AI đang hiểu bạn ({depthPct}%)</span>
              </div>
              <div className="osv-tele-bar">
                <div className="osv-tele-fill" style={{ width: `${depthPct}%` }} />
              </div>

              <dl className="osv-tele-list">
                <div>
                  <dt>Giai đoạn</dt>
                  <dd>{grade || 'Chưa chọn'} · {goalObj.short}</dd>
                </div>
                <div>
                  <dt>Môn & Tổ hợp</dt>
                  <dd>
                    {subjects.map((id) => SURVEY_SUBJECTS.find((s) => s.id === id)?.short || id).join(', ')}
                    {examBlock && examBlock !== 'other' ? ` (${examBlock})` : ''}
                  </dd>
                </div>
                <div>
                  <dt>Đích điểm số</dt>
                  <dd>
                    {currentScore10.toFixed(1)} → <b>{targetScore10.toFixed(1)}đ</b>
                    {selectedSchool ? ` · ${selectedSchool.code}` : ''}
                  </dd>
                </div>
                <div>
                  <dt>Cần kèm kỹ</dt>
                  <dd>
                    {weakAreas.length
                      ? weakAreas.slice(0, 2).join(', ') + (weakAreas.length > 2 ? ` +${weakAreas.length - 2}` : '')
                      : 'Tự đo từ trọng số đề thi'}
                  </dd>
                </div>
                <div>
                  <dt>Gia sư & Nhịp</dt>
                  <dd>{aiStyleObj.title} · {dailyMinutes}p/ngày</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>

        {/* ── FOOTER HÀNH ĐỘNG ── */}
        {step < 5 ? (
          <footer className="osv-foot">
            {step > 1 || previewMode || cfg.allowSkip ? (
              <button
                type="button"
                className="osv-btn"
                onClick={() => (step > 1 ? setStep((s) => s - 1) : handleSkip())}
              >
                {step > 1 ? (
                  <><IcoArrowLeft size={14} /> <span>Quay lại</span></>
                ) : (
                  <span>{previewMode ? 'Đóng xem trước' : 'Bỏ qua lúc này'}</span>
                )}
              </button>
            ) : <span />}
            <div className="osv-foot-right">
              <span className="osv-foot-step-hint">Bước {step} / 4</span>
              <button
                type="button"
                className="osv-btn primary"
                onClick={() => (step < 4 ? setStep((s) => s + 1) : handleFinish())}
              >
                <span>{step < 4 ? 'Tiếp tục' : (previewMode ? 'Xem Bản thiết kế mẫu' : 'Tạo lộ trình & Đồng bộ AI')}</span>
                <IcoArrowRight size={14} />
              </button>
            </div>
          </footer>
        ) : (
          <footer className="osv-foot is-final">
            <button
              type="button"
              className="osv-btn"
              onClick={() => onClose?.()}
            >
              {previewMode ? 'Đóng xem trước' : 'Vào Trang chủ'}
            </button>
            {!previewMode && (
              <div className="osv-foot-right">
                <button
                  type="button"
                  className="osv-btn"
                  onClick={() => {
                    onClose?.();
                    window.location.hash = 'ai';
                  }}
                >
                  <IcoSpark size={14} /> <span>Hỏi Gia sư AI ngay</span>
                </button>
                <button
                  type="button"
                  className="osv-btn primary"
                  onClick={() => {
                    onClose?.();
                    window.location.hash = 'roadmap';
                  }}
                >
                  <IcoRoute size={14} /> <span>Mở Lộ trình cá nhân hóa</span>
                </button>
              </div>
            )}
          </footer>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : null;
}
