/* ============================================================
   BaoElecAdminPortal.jsx — Cổng Đăng Nhập & Quản Trị /baoelec/admin/
   ------------------------------------------------------------
   • Bắt buộc đăng nhập đúng tài khoản Admin (Firebase Auth + kiểm tra
     Custom Claim `admin`, Firestore `users/{uid}.role === 'admin'`,
     hoặc Supabase `profiles.role === 'admin'`).
   • Khi xác thực thành công sẽ mở toàn bộ giao diện Admin chủ đạo ELEC AI
     (AdminShell + BaoElecManager) để đăng bài thời gian thực & sửa 105 ĐH.
   ============================================================ */

import { useCallback, useEffect, useState } from 'react';
import '../../admin.css';
import '../../admin-dashboard.css';
import '../../admin-upgrade.css';
import '../../styles/dash-vitality.css';
import '../../styles/teacher-ds.css';
import '../../styles/admin-apple.css';
import '../../styles/admin-teacher.css';
import '../../styles/admin-polish.css';
import '../../styles/admin-enhance.css';
import '../../styles/admin-apple-emil.css';
import '../../styles/baoelec-admin.css';
import { useAuth } from '../../hooks/useAuth.jsx';
import { translateAuthError } from '../../lib/firebase.js';
import { verifyBaoElecAdminAccess } from '../../lib/baoelecCmsService.js';
import { AdminUIProvider, PageLoader } from './AdminUI.jsx';
import { IconLock, IconBack, IconRefresh } from './AdminIcons.jsx';
import BaoElecManager from './BaoElecManager.jsx';

function resolveInitialSection() {
  if (typeof window === 'undefined') return 'articles';
  const p = (window.location.pathname || '').toLowerCase();
  if (p.includes('quan-ly-du-lieu')) return 'universities';
  if (p.includes('quan-ly-bai-viet')) return 'articles';
  return 'overview';
}

export default function BaoElecAdminPortal() {
  const { ready, user, login, loginWithGoogle, logout } = useAuth();
  const [status, setStatus] = useState('checking'); // checking | login | denied | admin
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [initialSection] = useState(resolveInitialSection);

  const checkAccess = useCallback(async () => {
    if (!ready) return;
    if (!user) {
      setStatus('login');
      return;
    }
    setStatus('checking');
    const res = await verifyBaoElecAdminAccess(user);
    setStatus(res.ok ? 'admin' : 'denied');
  }, [ready, user]);

  useEffect(() => {
    checkAccess();
  }, [checkAccess]);

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setAuthError('Vui lòng nhập đầy đủ Email và Mật khẩu tài khoản Admin.');
      return;
    }
    setAuthBusy(true);
    setAuthError('');
    try {
      await login(email.trim(), password);
    } catch (err) {
      setAuthError(translateAuthError ? translateAuthError(err) : (err?.message || 'Đăng nhập thất bại.'));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await loginWithGoogle();
    } catch (err) {
      setAuthError(translateAuthError ? translateAuthError(err) : (err?.message || 'Không đăng nhập được bằng Google.'));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminNavChange = (key) => {
    if (key === 'baoelec') return;
    window.location.href = key === 'dashboard' ? '/#admin' : `/#admin/${key}`;
  };

  if (!ready || status === 'checking') {
    return (
      <AdminUIProvider>
        <PageLoader text="Đang xác thực quyền Quản trị Admin ELEC AI..." />
      </AdminUIProvider>
    );
  }

  if (status === 'login') {
    return (
      <div className="becms-gate-page">
        <div className="becms-gate-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
            <img src="/img/logo.png" alt="ELEC AI" width={38} height={38} style={{ borderRadius: 10 }} />
            <div>
              <div style={{ fontSize: '1.08rem', fontWeight: 900, color: '#1d4ed8' }}>
                ELEC AI · Admin CMS
              </div>
              <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                Cổng Quản Trị Báo Tuyển Sinh &amp; 105 Trường ĐH
              </div>
            </div>
          </div>

          <h1 style={{ fontSize: '1.32rem', fontWeight: 800, margin: '0 0 6px' }}>
            Đăng nhập tài khoản Quản trị
          </h1>
          <p style={{ fontSize: '0.84rem', color: '#64748b', margin: '0 0 18px', lineHeight: 1.5 }}>
            Chỉ tài khoản Admin được cấp quyền mới có thể đăng bài, hẹn giờ và sửa chi tiết toàn bộ hệ thống Báo ELEC AI.
          </p>

          {authError && (
            <div style={{
              marginBottom: 14,
              padding: '10px 12px',
              borderRadius: 12,
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.28)',
              color: '#dc2626',
              fontSize: '0.82rem',
              fontWeight: 600,
            }}>
              {authError}
            </div>
          )}

          <form onSubmit={handleEmailLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div className="becms-field-label"><span>Email Admin</span></div>
              <input
                type="email"
                className="becms-input"
                placeholder="admin@elecai.id.vn"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
              />
            </div>

            <div>
              <div className="becms-field-label">
                <span>Mật khẩu</span>
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  style={{ border: 'none', background: 'none', color: '#2563eb', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  {showPwd ? 'Ẩn' : 'Hiện'}
                </button>
              </div>
              <input
                type={showPwd ? 'text' : 'password'}
                className="becms-input"
                placeholder="Nhập mật khẩu Admin..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>

            <button
              type="submit"
              className="becms-btn pri"
              disabled={authBusy}
              style={{ width: '100%', padding: '11px 16px', fontSize: '0.9rem', marginTop: 4 }}
            >
              {authBusy ? 'Đang xác thực...' : 'Đăng nhập Quản trị'}
            </button>
          </form>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '14px 0', color: '#94a3b8', fontSize: '0.76rem' }}>
            <span style={{ flex: 1, height: 1, background: 'rgba(148,163,184,0.28)' }} />
            <span>HOẶC</span>
            <span style={{ flex: 1, height: 1, background: 'rgba(148,163,184,0.28)' }} />
          </div>

          <button
            type="button"
            className="becms-btn"
            disabled={authBusy}
            onClick={handleGoogleLogin}
            style={{ width: '100%', padding: '10px 14px', fontSize: '0.86rem' }}
          >
            Đăng nhập bằng Google Admin
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18, fontSize: '0.8rem' }}>
            <a href="/baoelec/" style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 600 }}>← Về Báo ELEC AI</a>
            <a href="/" style={{ color: '#64748b', textDecoration: 'none', fontWeight: 600 }}>Trang chủ ELEC AI</a>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'denied') {
    return (
      <div className="becms-gate-page">
        <div className="becms-gate-card" style={{ textAlign: 'center' }}>
          <div style={{
            width: 62,
            height: 62,
            borderRadius: 18,
            margin: '0 auto 14px',
            display: 'grid',
            placeItems: 'center',
            background: 'linear-gradient(135deg, #f87171, #ef4444)',
            color: '#ffffff',
          }}>
            <IconLock size={28} />
          </div>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 8px' }}>
            Không có quyền Quản trị Admin
          </h1>
          <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0 0 18px', lineHeight: 1.55 }}>
            Tài khoản <b>{user?.email || user?.uid}</b> hiện không có vai trò Admin nên không thể chỉnh sửa nội dung Báo ELEC AI.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            <button type="button" className="becms-btn pri" onClick={() => logout()}>
              Đăng xuất để đổi tài khoản Admin
            </button>
            <button type="button" className="becms-btn" onClick={checkAccess}>
              <IconRefresh size={14} /> Kiểm tra lại quyền
            </button>
            <a href="/baoelec/" className="becms-btn">
              <IconBack size={14} /> Về Báo ELEC AI
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminUIProvider>
      <BaoElecManager
        initialSection={initialSection}
        onNavigate={handleAdminNavChange}
      />
    </AdminUIProvider>
  );
}
