/* ============================================================
   OpenLiveSessionStudio.jsx — Studio Thiết Lập & Mở Phòng Thi LIVE
   ------------------------------------------------------------
   Luồng mở phòng thi trực tuyến khoa học & logic:
   1. Chọn đề thi (tìm kiếm, lọc theo lớp/môn, cảnh báo nếu đang có phòng LIVE)
   2. Chọn lớp áp dụng (lớp chủ nhiệm + lớp liên kết) & tên phiên thi
   3. Thiết lập thời gian làm bài + thời gian ổn định phòng (grace time)
      và hiển thị giờ tự động đóng phòng theo thời gian thực
   4. Chọn nhanh 3 gói Giám sát AI (Cơ bản / Tiêu chuẩn / Siêu chặt)
      & tuỳ chọn xáo trộn / xem đáp án / vào thẳng màn hình giám sát
   ============================================================ */
import { useEffect, useMemo, useState } from 'react';
import { createExamSession, timeRemaining } from '../../lib/examSession.js';
import { updateExam } from '../../lib/classroom.js';

const PRESETS = [
  {
    id: 'basic',
    name: 'Cơ bản (Luyện tập)',
    desc: 'Không camera, không khoá toàn màn hình, cho phép chuyển tab 5 lần.',
    badge: 'Nhẹ nhàng',
    patch: {
      camera: 'off',
      lockdown: false,
      strictMode: false,
      fullscreenLock: false,
      blockCopyPaste: true,
      blockDevTools: false,
      blockPrintScreen: false,
      blurOnFocusLost: false,
      singleDeviceLock: false,
      blockMultiScreen: false,
      audioMonitor: false,
      requireAiModel: false,
      watermark: true,
      tabSwitchLimit: 5,
    },
  },
  {
    id: 'standard',
    name: 'Tiêu chuẩn (15p / 1 tiết)',
    desc: 'Khoá toàn màn hình, chặn sao chép & F12, thuỷ vân tên HS, tối đa 3 lần chuyển tab.',
    badge: 'Khuyên dùng',
    patch: {
      camera: 'optional',
      lockdown: false,
      strictMode: true,
      fullscreenLock: true,
      blockCopyPaste: true,
      blockDevTools: true,
      blockPrintScreen: true,
      blockLongBlur: true,
      blurOnFocusLost: true,
      singleDeviceLock: true,
      blockMultiScreen: true,
      audioMonitor: false,
      requireAiModel: false,
      watermark: true,
      snapshotOnEvent: true,
      tabSwitchLimit: 3,
    },
  },
  {
    id: 'lockdown',
    name: 'Siêu chặt (Thi học kỳ)',
    desc: 'Bắt buộc Camera AI (nhận diện mặt, người thứ 2, điện thoại), micro, tối đa 2 lần rời tab.',
    badge: 'Bảo mật cao nhất',
    patch: {
      camera: 'required',
      lockdown: true,
      strictMode: true,
      fullscreenLock: true,
      blockCopyPaste: true,
      blockDevTools: true,
      blockPrintScreen: true,
      blockLongBlur: true,
      blurOnFocusLost: true,
      singleDeviceLock: true,
      blockMultiScreen: true,
      audioMonitor: true,
      requireAiModel: true,
      watermark: true,
      snapshotOnEvent: true,
      motionGuard: true,
      tabSwitchLimit: 2,
      softToHard: 3,
      cameraChecks: { noFace: true, multiFace: true, lookAway: true, handRaise: true, phoneLike: true },
    },
  },
];

const inferPresetId = (proctor = {}) => {
  if (proctor?.lockdown || proctor?.camera === 'required') return 'lockdown';
  if (proctor?.fullscreenLock || proctor?.strictMode) return 'standard';
  return 'basic';
};

const fmtHHMM = (ms) => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export default function OpenLiveSessionStudio({
  exams = [],
  classes = [],
  sessions = [],
  user,
  initialExam = null,
  onClose,
  onCreated,
}) {
  const [search, setSearch] = useState('');
  const [filterClassId, setFilterClassId] = useState('all');
  const [selectedExamId, setSelectedExamId] = useState(() => initialExam?.id || exams[0]?.id || '');

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || initialExam || null,
    [exams, selectedExamId, initialExam],
  );

  const [targetClassId, setTargetClassId] = useState(() => initialExam?.classId || classes[0]?.id || '');
  const [sessionTitle, setSessionTitle] = useState(() => initialExam?.title || '');
  const [duration, setDuration] = useState(() => Number(initialExam?.duration) || 45);
  const [graceMinutes, setGraceMinutes] = useState(5);
  const [presetId, setPresetId] = useState(() => inferPresetId(initialExam?.proctor));
  const [shuffle, setShuffle] = useState(() => initialExam?.shuffle ?? true);
  const [showAnswerAfter, setShowAnswerAfter] = useState(() => initialExam?.showAnswerAfter ?? false);
  const [autoEnterMonitor, setAutoEnterMonitor] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  // Đồng bộ thông số mặc định khi giáo viên chọn đề khác
  const pickExam = (ex) => {
    setSelectedExamId(ex.id);
    setErr('');
    if (ex.classId) setTargetClassId(ex.classId);
    setSessionTitle(ex.title || '');
    setDuration(Number(ex.duration) > 0 ? Number(ex.duration) : 45);
    setPresetId(inferPresetId(ex.proctor));
    setShuffle(ex.shuffle ?? true);
    setShowAnswerAfter(ex.showAnswerAfter ?? false);
  };

  const classById = useMemo(() => {
    const map = {};
    classes.forEach((c) => { map[c.id] = c; });
    return map;
  }, [classes]);

  const liveByExamId = useMemo(() => {
    const map = {};
    sessions.forEach((s) => {
      if (s.status === 'live' && timeRemaining(s, nowMs) > 0) {
        map[s.examId] = s;
      }
    });
    return map;
  }, [sessions, nowMs]);

  const filteredExams = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return exams.filter((ex) => {
      if (filterClassId !== 'all' && ex.classId !== filterClassId) return false;
      if (kw) {
        const hay = `${ex.title || ''} ${ex.subject || ''} ${classById[ex.classId]?.name || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [exams, search, filterClassId, classById]);

  const selectedClass = classById[targetClassId] || null;
  const totalRoomMinutes = Math.max(1, (Number(duration) || 0) + (Number(graceMinutes) || 0));
  const estimatedEndMs = nowMs + totalRoomMinutes * 60 * 1000;
  const existingLive = selectedExam ? liveByExamId[selectedExam.id] : null;
  const qCount = selectedExam?.questions?.length || 0;

  const canLaunch = Boolean(selectedExam && qCount > 0 && targetClassId && Number(duration) >= 1 && !busy);

  const handleLaunch = async () => {
    setErr('');
    if (!selectedExam) { setErr('Vui lòng chọn một đề thi để mở phòng.'); return; }
    if (qCount === 0) { setErr('Đề thi đang chọn chưa có câu hỏi nào.'); return; }
    if (!targetClassId) { setErr('Vui lòng chọn lớp học tham gia phòng thi.'); return; }
    if (!Number(duration) || Number(duration) < 1) { setErr('Thời gian làm bài phải từ 1 phút trở lên.'); return; }

    setBusy(true);
    try {
      const preset = PRESETS.find((p) => p.id === presetId) || PRESETS[1];
      const canUpdateExam = !selectedExam.teacherId || selectedExam.teacherId === user?.uid;

      // Đồng bộ cấu hình giám sát & thời gian vào đề thi nếu giáo viên là chủ đề
      if (canUpdateExam) {
        try {
          await updateExam(selectedExam.id, {
            duration: Number(duration),
            shuffle: Boolean(shuffle),
            showAnswerAfter: Boolean(showAnswerAfter),
            proctor: {
              ...(selectedExam.proctor || {}),
              ...preset.patch,
            },
          });
        } catch (syncErr) {
          console.warn('[OpenLiveSessionStudio] Không đồng bộ được proctor vào exam:', syncErr);
        }
      }

      const session = await createExamSession({
        examId: selectedExam.id,
        examToken: selectedExam.token,
        classId: targetClassId,
        teacherId: user.uid,
        teacherName: user.displayName || user.email,
        title: (sessionTitle || selectedExam.title || 'Bài kiểm tra').trim(),
        duration: totalRoomMinutes,
      });

      onCreated?.({ session, autoEnterMonitor });
    } catch (e) {
      setErr(e?.message || 'Không mở được phòng thi trực tuyến.');
    } finally {
      setBusy(false);
    }
  };

  const cardStyle = {
    background: 'var(--t-surface-0)',
    border: '1px solid var(--t-border)',
    borderRadius: 20,
    padding: '20px 22px',
    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.035), 0 8px 24px -12px rgba(15, 23, 42, 0.06)',
  };

  return (
    <div
      className="t-shell"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99998,
        background: 'var(--t-bg)',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'var(--t-font-sans, inherit)',
      }}
    >
      <style>{`
        .ols-layout {
          flex: 1;
          min-height: 0;
          display: grid;
          grid-template-columns: minmax(340px, 430px) minmax(0, 1fr);
          overflow: hidden;
        }
        .ols-left {
          background: var(--t-surface-0);
          border-right: 1px solid var(--t-border);
          display: flex;
          flex-direction: column;
          min-height: 0;
        }
        .ols-right {
          overflow-y: auto;
          padding: 24px clamp(18px, 3.5vw, 44px) 48px;
        }
        .ols-exam-card {
          width: 100%;
          text-align: left;
          padding: 13px 15px;
          border-radius: 16px;
          border: 1.5px solid var(--t-border);
          background: var(--t-surface-0);
          cursor: pointer;
          display: grid;
          gap: 5px;
          transition: border-color .14s ease, background .14s ease, transform .12s ease;
        }
        .ols-exam-card:hover {
          border-color: var(--t-accent);
          background: var(--t-surface-2);
        }
        .ols-exam-card.active {
          border-color: var(--t-accent);
          background: var(--t-accent-subtle);
        }
        .ols-pill-btn {
          min-height: 38px;
          padding: 0 14px;
          border-radius: 12px;
          border: 1.5px solid var(--t-border);
          background: var(--t-surface-0);
          color: var(--t-ink);
          font-size: 14.5px;
          font-weight: 700;
          cursor: pointer;
          transition: all .12s ease;
        }
        .ols-pill-btn.active {
          border-color: var(--t-accent);
          background: var(--t-accent);
          color: var(--t-accent-ink);
        }
        @media (max-width: 960px) {
          .ols-layout {
            grid-template-columns: 1fr;
            overflow-y: auto;
          }
          .ols-left {
            border-right: none;
            border-bottom: 1px solid var(--t-border);
            max-height: 360px;
          }
          .ols-right {
            overflow-y: visible;
            padding: 16px;
          }
        }
      `}</style>

      {/* Header cố định */}
      <header style={{
        background: 'var(--t-surface-0)',
        borderBottom: '1px solid var(--t-border)',
        padding: '13px clamp(16px, 3vw, 32px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        flexWrap: 'wrap',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            type="button"
            onClick={onClose}
            title="Quay lại danh sách phòng thi"
            style={{
              width: 40,
              height: 40,
              borderRadius: 999,
              border: '1px solid var(--t-border-strong)',
              background: 'var(--t-surface-0)',
              color: 'var(--t-ink)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: 'clamp(1.15rem, 1.6vw, 1.4rem)', fontWeight: 800, color: 'var(--t-ink)' }}>
              Thiết lập &amp; Mở Phòng Thi Trực Tuyến
            </h2>
            <div style={{ fontSize: 13.5, color: 'var(--t-ink-muted)', marginTop: 2 }}>
              Chọn đề thi, lớp tham gia, thời gian mở phòng và chế độ giám sát AI trước khi phát đề
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLaunch}
          disabled={!canLaunch}
          style={{
            minHeight: 44,
            padding: '0 24px',
            borderRadius: 999,
            border: 'none',
            background: canLaunch ? 'var(--t-accent)' : 'var(--t-surface-3)',
            color: canLaunch ? 'var(--t-accent-ink)' : 'var(--t-ink-muted)',
            fontSize: 15,
            fontWeight: 750,
            cursor: canLaunch ? 'pointer' : 'not-allowed',
            boxShadow: canLaunch ? '0 4px 14px rgba(37, 99, 235, 0.25)' : 'none',
          }}
        >
          {busy ? 'Đang mở phòng thi…' : '▶ Mở phòng thi LIVE ngay'}
        </button>
      </header>

      {err && (
        <div style={{
          padding: '11px 24px',
          background: 'var(--t-status-err-subtle)',
          borderBottom: '1px solid var(--t-status-err)',
          color: 'var(--t-status-err)',
          fontSize: 14.5,
          fontWeight: 700,
        }}>
          {err}
        </div>
      )}

      {/* 2 cột: Trái chọn đề | Phải cấu hình chi tiết */}
      <div className="ols-layout">
        {/* CỘT TRÁI: CHỌN ĐỀ THI */}
        <aside className="ols-left">
          <div style={{ padding: '16px 16px 12px', borderBottom: '1px solid var(--t-border)', display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ fontSize: 15.5, color: 'var(--t-ink)' }}>1. Chọn đề thi ({filteredExams.length})</b>
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên đề hoặc môn học..."
              style={{
                width: '100%', minHeight: 40, padding: '8px 14px', borderRadius: 12,
                border: '1px solid var(--t-border)', background: 'var(--t-surface-2)',
                color: 'var(--t-ink)', fontSize: 14.5, boxSizing: 'border-box',
              }}
            />
            <select
              value={filterClassId}
              onChange={(e) => setFilterClassId(e.target.value)}
              style={{
                width: '100%', minHeight: 40, padding: '8px 14px', borderRadius: 12,
                border: '1px solid var(--t-border)', background: 'var(--t-surface-2)',
                color: 'var(--t-ink)', fontSize: 14.5, fontWeight: 600, boxSizing: 'border-box',
              }}
            >
              <option value="all">Tất cả các lớp ({exams.length} đề)</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'grid', gap: 10, alignContent: 'start' }}>
            {filteredExams.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '32px 12px', color: 'var(--t-ink-muted)', fontSize: 14.5 }}>
                Không tìm thấy đề thi nào phù hợp.
              </div>
            ) : filteredExams.map((ex) => {
              const active = selectedExam?.id === ex.id;
              const live = liveByExamId[ex.id];
              const clsName = classById[ex.classId]?.name;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => pickExam(ex)}
                  className={`ols-exam-card${active ? ' active' : ''}`}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <b style={{ fontSize: 15, color: 'var(--t-ink)', lineHeight: 1.35 }}>{ex.title}</b>
                    {live && (
                      <span style={{ padding: '2px 9px', borderRadius: 999, background: 'var(--t-status-err-subtle)', color: 'var(--t-status-err)', fontSize: 12, fontWeight: 800, flexShrink: 0 }}>
                        Đang LIVE
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 13.5, color: 'var(--t-ink-muted)', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {clsName && <span>Lớp <b>{clsName}</b></span>}
                    <span>· {(ex.questions || []).length} câu</span>
                    <span>· {ex.duration || 15} phút</span>
                    {ex.subject && <span>· {ex.subject}</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* CỘT PHẢI: CẤU HÌNH PHÒNG THI */}
        <main className="ols-right">
          <div style={{ maxWidth: 920, margin: '0 auto', display: 'grid', gap: 20 }}>
            {!selectedExam ? (
              <div style={{ ...cardStyle, textAlign: 'center', padding: 48 }}>
                <p style={{ margin: 0, fontSize: 16, color: 'var(--t-ink-muted)' }}>
                  Hãy chọn một đề thi ở danh sách bên trái để thiết lập phòng thi.
                </p>
              </div>
            ) : (
              <>
                {existingLive && (
                  <div style={{
                    padding: '13px 18px',
                    borderRadius: 16,
                    background: 'var(--t-status-warn-subtle)',
                    border: '1px solid var(--t-status-warn)',
                    color: 'var(--t-status-warn)',
                    fontSize: 14.5,
                    fontWeight: 700,
                  }}>
                    ⚠ Lưu ý: Đề thi này đang có 1 phòng LIVE chạy ({Math.ceil(timeRemaining(existingLive, nowMs) / 60)} phút còn lại). Bạn vẫn có thể mở phòng mới cho lớp khác hoặc ca thi mới.
                  </div>
                )}

                {/* 2. Lớp tham gia & Tên phiên thi */}
                <section style={cardStyle}>
                  <h3 style={{ margin: '0 0 14px', fontSize: 17, fontWeight: 800, color: 'var(--t-ink)' }}>
                    2. Lớp tham gia &amp; Tên phiên thi
                  </h3>
                  <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--t-ink-2)', marginBottom: 6 }}>
                        Lớp tham gia thi
                      </label>
                      <select
                        value={targetClassId}
                        onChange={(e) => setTargetClassId(e.target.value)}
                        style={{
                          width: '100%', minHeight: 44, padding: '10px 14px', borderRadius: 14,
                          border: '1px solid var(--t-border-strong)', background: 'var(--t-surface-0)',
                          color: 'var(--t-ink)', fontSize: 15.5, fontWeight: 600, boxSizing: 'border-box',
                        }}
                      >
                        <option value="">— Chọn lớp —</option>
                        {classes.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.members?.length || 0} HS){c._linked ? ' · Lớp liên kết' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--t-ink-2)', marginBottom: 6 }}>
                        Tên hiển thị phiên thi
                      </label>
                      <input
                        type="text"
                        value={sessionTitle}
                        onChange={(e) => setSessionTitle(e.target.value)}
                        placeholder="VD: Kiểm tra giữa kỳ 1 — Ca sáng"
                        style={{
                          width: '100%', minHeight: 44, padding: '10px 14px', borderRadius: 14,
                          border: '1px solid var(--t-border-strong)', background: 'var(--t-surface-0)',
                          color: 'var(--t-ink)', fontSize: 15.5, boxSizing: 'border-box',
                        }}
                      />
                    </div>
                  </div>
                </section>

                {/* 3. Thời gian làm bài & Dự kiến đóng phòng */}
                <section style={cardStyle}>
                  <h3 style={{ margin: '0 0 14px', fontSize: 17, fontWeight: 800, color: 'var(--t-ink)' }}>
                    3. Thời gian làm bài &amp; Thời lượng mở phòng
                  </h3>
                  <div style={{ display: 'grid', gap: 16 }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--t-ink-2)', marginBottom: 8 }}>
                        Thời gian làm bài của học sinh (phút)
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                        {[15, 30, 45, 50, 60, 90].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setDuration(m)}
                            className={`ols-pill-btn${Number(duration) === m ? ' active' : ''}`}
                          >
                            {m} phút
                          </button>
                        ))}
                        <input
                          type="number"
                          min="1"
                          max="240"
                          value={duration}
                          onChange={(e) => setDuration(e.target.value)}
                          style={{
                            width: 90, minHeight: 38, padding: '6px 12px', borderRadius: 12,
                            border: '1px solid var(--t-border-strong)', background: 'var(--t-surface-0)',
                            color: 'var(--t-ink)', fontSize: 15, fontWeight: 700, textAlign: 'center',
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--t-ink-2)', marginBottom: 8 }}>
                        Cộng thêm thời gian ổn định phòng / vào trễ (không làm hụt giờ làm bài)
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {[0, 3, 5, 10, 15].map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setGraceMinutes(g)}
                            className={`ols-pill-btn${Number(graceMinutes) === g ? ' active' : ''}`}
                          >
                            {g === 0 ? 'Không cộng' : `+${g} phút`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Khung tóm tắt mốc thời gian thực */}
                    <div style={{
                      padding: '14px 18px',
                      borderRadius: 16,
                      background: 'var(--t-accent-subtle)',
                      border: '1px solid color-mix(in srgb, var(--t-accent) 28%, transparent)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12,
                      fontSize: 15,
                    }}>
                      <span>
                        Mở ngay lúc <b style={{ color: 'var(--t-accent)' }}>{fmtHHMM(nowMs)}</b> → Dự kiến tự đóng phòng lúc{' '}
                        <b style={{ color: 'var(--t-accent)', fontSize: 17 }}>{fmtHHMM(estimatedEndMs)}</b>
                      </span>
                      <span style={{ fontWeight: 700, color: 'var(--t-ink-2)' }}>
                        Tổng mở phòng: {totalRoomMinutes} phút ({Number(duration) || 0}p thi + {Number(graceMinutes) || 0}p vào phòng)
                      </span>
                    </div>
                  </div>
                </section>

                {/* 4. Chế độ Giám sát AI & Quy chế */}
                <section style={cardStyle}>
                  <h3 style={{ margin: '0 0 14px', fontSize: 17, fontWeight: 800, color: 'var(--t-ink)' }}>
                    4. Mức độ Giám sát AI &amp; Quy chế phòng thi
                  </h3>
                  <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', marginBottom: 16 }}>
                    {PRESETS.map((p) => {
                      const active = presetId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPresetId(p.id)}
                          style={{
                            textAlign: 'left',
                            padding: '15px 16px',
                            borderRadius: 16,
                            border: `2px solid ${active ? 'var(--t-accent)' : 'var(--t-border)'}`,
                            background: active ? 'var(--t-accent-subtle)' : 'var(--t-surface-0)',
                            cursor: 'pointer',
                            display: 'grid',
                            gap: 6,
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                            <b style={{ fontSize: 15.5, color: 'var(--t-ink)' }}>{p.name}</b>
                            <span style={{
                              padding: '2px 9px', borderRadius: 999, fontSize: 11.5, fontWeight: 700,
                              background: active ? 'var(--t-accent)' : 'var(--t-surface-2)',
                              color: active ? 'var(--t-accent-ink)' : 'var(--t-ink-muted)',
                            }}>
                              {p.badge}
                            </span>
                          </div>
                          <span style={{ fontSize: 13.5, color: 'var(--t-ink-muted)', lineHeight: 1.45 }}>{p.desc}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))' }}>
                    {[
                      { label: 'Xáo trộn thứ tự câu hỏi', hint: 'Chống nhìn bài nhau giữa các máy gần nhau', val: shuffle, set: setShuffle },
                      { label: 'Hiện đáp án sau khi nộp', hint: 'Nên tắt khi thi lấy điểm cùng lúc', val: showAnswerAfter, set: setShowAnswerAfter },
                      { label: 'Vào ngay màn hình Giám sát LIVE', hint: 'Mở thẳng bảng theo dõi HS & mã QR', val: autoEnterMonitor, set: setAutoEnterMonitor },
                    ].map((sw) => (
                      <label key={sw.label} style={{
                        display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer',
                        padding: '12px 14px', borderRadius: 14,
                        background: sw.val ? 'var(--t-accent-subtle)' : 'var(--t-surface-2)',
                        border: `1px solid ${sw.val ? 'color-mix(in srgb, var(--t-accent) 40%, transparent)' : 'var(--t-border)'}`,
                      }}>
                        <input
                          type="checkbox"
                          checked={!!sw.val}
                          onChange={(e) => sw.set(e.target.checked)}
                          style={{ width: 18, height: 18, marginTop: 2, accentColor: 'var(--t-accent)', flexShrink: 0 }}
                        />
                        <span>
                          <b style={{ display: 'block', fontSize: 14.5, color: 'var(--t-ink)' }}>{sw.label}</b>
                          <small style={{ fontSize: 13, color: 'var(--t-ink-muted)' }}>{sw.hint}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                </section>

                {/* Tóm tắt kiểm tra trước khi phát đề */}
                <section style={{
                  ...cardStyle,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 14,
                }}>
                  <div style={{ fontSize: 14.5, color: 'var(--t-ink-2)', display: 'grid', gap: 3 }}>
                    <div>
                      Đề thi: <b style={{ color: 'var(--t-ink)' }}>{selectedExam.title}</b> ({qCount} câu)
                    </div>
                    <div>
                      Lớp: <b style={{ color: 'var(--t-ink)' }}>{selectedClass?.name || 'Chưa chọn'}</b> · Giám sát:{' '}
                      <b style={{ color: 'var(--t-accent)' }}>{PRESETS.find((p) => p.id === presetId)?.name}</b>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLaunch}
                    disabled={!canLaunch}
                    style={{
                      minHeight: 46,
                      padding: '0 26px',
                      borderRadius: 999,
                      border: 'none',
                      background: canLaunch ? 'var(--t-accent)' : 'var(--t-surface-3)',
                      color: canLaunch ? 'var(--t-accent-ink)' : 'var(--t-ink-muted)',
                      fontSize: 15.5,
                      fontWeight: 750,
                      cursor: canLaunch ? 'pointer' : 'not-allowed',
                    }}
                  >
                    {busy ? 'Đang mở phòng thi…' : '▶ Bắt đầu phát đề LIVE ngay'}
                  </button>
                </section>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
