import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import '../../admin.css';
import '../../admin-dashboard.css';
import '../../admin-upgrade.css';
import { useAuth } from '../../hooks/useAuth.jsx';
import { isAdmin } from '../../lib/isAdmin.js';
import { fetchGrades, fetchSubjects } from '../../lib/examApi.js';
import { supabase } from '../../lib/supabase.js';
import { IconLock, IconBack, IconRefresh } from './AdminIcons.jsx';
import { AdminUIProvider, ErrorBoundary, InlineAlert, PageLoader } from './AdminUI.jsx';
import { friendlyError } from './adminUtils.js';
import AdminShell, { Topbar, setGlobalAdminBadges } from './AdminShell.jsx';
import { subscribeAdminReports, countOpenReports } from '../../lib/userReportsService.js';
import '../../styles/dash-vitality.css';
import '../../styles/teacher-ds.css';
import '../../styles/admin-apple.css';
import '../../styles/admin-teacher.css';
import '../../styles/admin-polish.css';
import '../../styles/admin-enhance.css';
import '../../styles/admin-apple-emil.css';

const Dashboard               = lazy(() => import('./Dashboard.jsx'));
const ExamManager             = lazy(() => import('./ExamManager.jsx'));
const QuestionManager         = lazy(() => import('./QuestionManager.jsx'));
const UserManager             = lazy(() => import('./UserManager.jsx'));
const ActivityPage            = lazy(() => import('./ActivityPage.jsx'));
const SettingsPage            = lazy(() => import('./SettingsPage.jsx'));
const CreateExam              = lazy(() => import('./CreateExam.jsx'));
const GuidePage               = lazy(() => import('./GuidePage.jsx'));
const KeyManager              = lazy(() => import('./KeyManager.jsx'));
const ProUserManager          = lazy(() => import('./ProUserManager.jsx'));
const ReportManager           = lazy(() => import('./ReportManager.jsx'));
const FinanceHealthPage       = lazy(() => import('./FinanceHealthPage.jsx'));
const MonetizationControlPage = lazy(() => import('./MonetizationControlPage.jsx'));
const AuditLogPage            = lazy(() => import('./AuditLogPage.jsx'));
const BaoElecManager          = lazy(() => import('./BaoElecManager.jsx'));
const OnboardingSurveyManager = lazy(() => import('./OnboardingSurveyManager.jsx'));

/* ============================================================
   ROUTING: hash = #admin/<sub>
   ============================================================ */
const VIEWS = ['dashboard', 'exams', 'create', 'questions', 'baoelec', 'onboarding', 'keys', 'pro-users', 'users', 'finance', 'monetization', 'reports', 'audit', 'activity', 'settings', 'guide'];

function parseHash() {
  const h = (window.location.hash || '').replace(/^#/, '');
  if (!h.startsWith('admin')) return 'dashboard';
  const parts = h.split('/').filter(Boolean);
  const sub = parts[1] || 'dashboard';
  return VIEWS.includes(sub) ? sub : 'dashboard';
}

export default function AdminPanel() {
  return (
    <AdminUIProvider>
      <AdminGate />
    </AdminUIProvider>
  );
}

function AdminGate() {
  const { user } = useAuth();
  const [state, setState] = useState({ status: 'checking', error: null });
  const uid = user?.uid || user?.id;

  const check = useCallback(async () => {
    if (!user) { setState({ status: 'denied', error: null }); return; }
    if (isAdmin(user)) { setState({ status: 'admin', error: null }); return; }
    setState({ status: 'checking', error: null });
    try {
      const { data, error } = await supabase.from('profiles').select('role').eq('id', uid).maybeSingle();
      if (error) throw error;
      setState({ status: data?.role === 'admin' ? 'admin' : 'denied', error: null });
    } catch (e) {
      console.error(e);
      if (isAdmin(user)) setState({ status: 'admin', error: null });
      else setState({ status: 'error', error: friendlyError(e) });
    }
  }, [uid, user]);

  useEffect(() => { check(); }, [check]);

  if (state.status === 'checking') return <PageLoader text="Đang kiểm tra quyền…" />;
  if (!user) return <Denied title="Chưa đăng nhập" desc="Bạn cần đăng nhập để vào trang quản trị." />;
  if (state.status === 'error') {
    return (
      <Denied title="Không kiểm tra được quyền" desc={state.error}>
        <button type="button" className="adl-btn-primary" onClick={check}>
          <IconRefresh size={14} /> Thử lại
        </button>
      </Denied>
    );
  }
  if (state.status === 'denied') {
    return (
      <Denied
        title="Không có quyền truy cập"
        desc={`Tài khoản ${user.email || ''} chưa được cấp vai trò quản trị.`}
      />
    );
  }
  return <AdminApp />;
}

function AdminApp() {
  const [view, setView] = useState(parseHash);
  const [editId, setEditId] = useState(null);
  const [grades, setGrades] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [catalogError, setCatalogError] = useState(null);

  useEffect(() => {
    const onHash = () => {
      const v = parseHash();
      setView(v);
      setEditId(null);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((id, opts = {}) => {
    if (!VIEWS.includes(id)) return;
    const nextHash = id === 'dashboard' ? '#admin' : `#admin/${id}`;
    if (window.location.hash === nextHash) setView(id);
    else window.location.hash = nextHash;
    setEditId(opts.editId ?? null);
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all([fetchGrades(), fetchSubjects()])
      .then(([g, s]) => {
        if (alive) { setGrades(g || []); setSubjects(s || []); }
      })
      .catch((e) => {
        console.error(e);
        if (alive) setCatalogError(friendlyError(e));
      });

    // Đồng bộ badge toàn cục bằng count HEAD (không bị giới hạn 1000 dòng & nhẹ băng thông)
    const nowIso = new Date().toISOString();
    const soonIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    Promise.all([
      supabase.from('pro_keys').select('*', { count: 'exact', head: true }).is('used_by', null).eq('revoked', false),
      supabase.from('pro_users').select('*', { count: 'exact', head: true }).gt('expiry', nowIso).lte('expiry', soonIso),
    ]).then(([kRes, pRes]) => {
      if (!alive) return;
      const unused = kRes.count ?? 0;
      const soon = pRes.count ?? 0;
      setGlobalAdminBadges({
        key: unused > 0 ? unused : null,
        pro: soon > 0 ? soon : null,
      });
    }).catch(() => {});

    // Lắng nghe realtime số báo lỗi/góp ý chưa xử lý cho badge Admin
    const unsubReports = subscribeAdminReports(
      (list) => {
        if (!alive) return;
        const open = countOpenReports(list);
        setGlobalAdminBadges({ reports: open > 0 ? open : null });
      },
      () => {}
    );

    return () => { alive = false; unsubReports?.(); };
  }, []);

  const openExam = (id) => navigate('exams', { editId: id });

  return (
    <>
      {catalogError && (
        <div style={{ position: 'fixed', top: 16, left: '50%', transform: 'translateX(-50%)', zIndex: 999 }}>
          <InlineAlert type="warn">
            Không tải được danh sách lớp/môn: {catalogError}. Chức năng tạo đề có thể bị hạn chế.
          </InlineAlert>
        </div>
      )}

      <ErrorBoundary resetKey={view + ':' + editId}>
        <Suspense fallback={<PageLoader text="Đang mở màn hình quản trị…" />}>
          {view === 'dashboard'    && <Dashboard onNavigate={navigate} />}
          {view === 'exams'        && <ExamManager key={editId || 'list'} initialEditId={editId} onCreate={() => navigate('create')} />}
          {view === 'create'       && <CreateExamWithShell grades={grades} subjects={subjects} onNavigate={navigate} onDone={(id) => (id ? openExam(id) : navigate('exams'))} />}
          {view === 'questions'    && <QuestionManager onOpenExam={openExam} />}
          {view === 'baoelec'      && <BaoElecManager onNavigate={navigate} />}
          {view === 'onboarding'   && <OnboardingSurveyManager onNavigate={navigate} />}
          {view === 'keys'         && <KeyManager />}
          {view === 'pro-users'    && <ProUserManager />}
          {view === 'users'        && <UserManager />}
          {view === 'finance'      && <FinanceHealthPage onNavigate={navigate} />}
          {view === 'monetization' && <MonetizationControlPage onNavigate={navigate} />}
          {view === 'reports'      && <ReportManager />}
          {view === 'audit'        && <AuditLogPage />}
          {view === 'activity'     && <ActivityPage />}
          {view === 'settings'     && <SettingsPage />}
          {view === 'guide'        && <GuidePage onNavigate={navigate} />}
        </Suspense>
      </ErrorBoundary>
    </>
  );
}

function CreateExamWithShell({ grades, subjects, onNavigate, onDone }) {
  return (
    <AdminShell active="create" onChange={(k) => (onNavigate ? onNavigate(k) : (window.location.hash = k === 'dashboard' ? 'admin' : `admin/${k}`))}>
      <Topbar title="Tạo đề" subtitle="3 cách: AI, Import JSON, hoặc thủ công" />
      <CreateExam grades={grades} subjects={subjects} onDone={onDone} />
    </AdminShell>
  );
}

function Denied({ title, desc, children }) {
  return (
    <div className="vt" style={{ display: 'grid', placeItems: 'center', minHeight: '100dvh' }}>
      <div className="vt-card" style={{ maxWidth: 420, textAlign: 'center' }}>
        <span
          className="vt-list-ico"
          style={{ margin: '0 auto 1rem', width: 64, height: 64, background: 'linear-gradient(135deg, #f87171, #ef4444)' }}
        >
          <IconLock size={30} />
        </span>
        <h2 style={{ margin: '0 0 .5rem', font: '800 1.2rem var(--sans)' }}>{title}</h2>
        <p className="vt-muted" style={{ margin: '0 0 1.2rem' }}>{desc}</p>
        <div style={{ display: 'flex', gap: '.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          {children}
          <a href="#home" className="vt-btn">
            <IconBack size={14} /> Về trang chủ
          </a>
        </div>
      </div>
    </div>
  );
}