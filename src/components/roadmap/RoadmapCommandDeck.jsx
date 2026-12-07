/* ============================================================
   RoadmapCommandDeck.jsx — BÀN ĐIỀU KHIỂN THỦ KHOA (3-GIÂY HIỂU NGAY)
   ------------------------------------------------------------
   Thay thế 5 tầng điều hướng rối mắt bằng 1 Command Deck siêu gọn:
     • Trái: Nguyện vọng 1 + Tổ hợp xét tuyển + Đếm ngược ngày thi
       + Điểm dự đoán THPT 2025–2026 tách rõ 3 phần (Phần I · II · III)
     • Phải: Thẻ "Nhiệm vụ hôm nay" duy nhất (1 nút CTA chạy ngay)
       + Gợi ý Adaptive Detour nếu phát hiện lỗ hổng gốc
       + Nút mở biểu đồ phân tích sâu & Đánh giá năng lực
   ============================================================ */

import { useState } from 'react';
import { formatMathAndChemSymbols } from '../../lib/chemFormulaFormatter.js';
import { SUBJECT_META } from '../../data/curriculumDag.js';

const SvgIcon = ({ size = 15, className = '', children }) => (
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
    className={className}
  >
    {children}
  </svg>
);

const IcoTarget = ({ size = 14 }) => (
  <SvgIcon size={size}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
  </SvgIcon>
);

const IcoPlay = ({ size = 14 }) => (
  <SvgIcon size={size}>
    <polygon points="6 4 20 12 6 20 6 4" fill="currentColor" />
  </SvgIcon>
);

const IcoShieldCheck = ({ size = 14 }) => (
  <SvgIcon size={size}>
    <path d="M12 3 4.5 6.2v5.4c0 4.7 3.2 8.2 7.5 9.6 4.3-1.4 7.5-4.9 7.5-9.6V6.2z" />
    <path d="m9 12.2 2 2 4-4.2" />
  </SvgIcon>
);

const IcoChart = ({ size = 14 }) => (
  <SvgIcon size={size}>
    <path d="M3 3v18h18" />
    <path d="m7 14 4-4 3 3 5-6" />
  </SvgIcon>
);

const IcoClock = ({ size = 13 }) => (
  <SvgIcon size={size}>
    <circle cx="12" cy="12" r="9" />
    <polyline points="12 7 12 12 15.5 14" />
  </SvgIcon>
);

const IcoDetour = ({ size = 13 }) => (
  <SvgIcon size={size}>
    <path d="M9 14 4 9l5-5" />
    <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
  </SvgIcon>
);

export default function RoadmapCommandDeck({
  autoRoadmap,
  subjectMeta,
  masteredCount = 0,
  totalCount = 0,
  dueTotal = 0,
  showHubOverview = false,
  onToggleHubOverview,
  onStartMission,
  onJumpDetour,
  onOpenDiagnostic,
  onSwitchSubject,
  onUpdateTargetScore,
  onUpdateExtScore,
}) {
  const [editingTarget, setEditingTarget] = useState(false);
  const [draftTarget, setDraftTarget] = useState('');
  const [editingExtSub, setEditingExtSub] = useState(null);
  const [draftExtScore, setDraftExtScore] = useState('');

  const weighted = autoRoadmap?.weightedExam || {
    hasEvidence: false,
    total10: 5.5,
    part1: 2.75,
    part2: 2.0,
    part3: 0.75,
  };
  const asp = autoRoadmap?.activeAsp;
  const blockBreakdown = autoRoadmap?.blockBreakdown || null;
  const learner = autoRoadmap?.learnerProfile || null;
  const target10 = autoRoadmap?.targetSubject10 ?? 8.5;
  const predicted10 = autoRoadmap?.predictedSubject10 ?? weighted.total10;
  const gap10 = autoRoadmap?.subjectGap10 ?? Math.max(0, Math.round((target10 - predicted10) * 100) / 100);
  const primary = autoRoadmap?.primaryAction;
  const detour = autoRoadmap?.primaryDetour;
  const blockInfo = autoRoadmap?.blockTrackInfo;
  const isOutOfBlock = Boolean(asp && autoRoadmap?.isSubjectInAspirationBlock === false && autoRoadmap?.suggestedSubjectForBlock);
  const isNonKhtnBlock = Boolean(asp && blockInfo?.isNonKhtnBlock);
  const suggestedSubMeta = autoRoadmap?.suggestedSubjectForBlock ? SUBJECT_META[autoRoadmap.suggestedSubjectForBlock] : null;

  const p1Pct = Math.round((weighted.part1 / 4.5) * 100);
  const p2Pct = Math.round((weighted.part2 / 4.0) * 100);
  const p3Pct = Math.round((weighted.part3 / 1.5) * 100);
  const completionPct = totalCount ? Math.round((masteredCount / totalCount) * 100) : 0;

  const commitTarget = () => {
    const val = Number(String(draftTarget).replace(',', '.'));
    if (Number.isFinite(val) && val >= 4 && val <= 10) {
      onUpdateTargetScore?.(val);
    }
    setEditingTarget(false);
  };

  const commitExtScore = (subCode) => {
    const val = Number(String(draftExtScore).replace(',', '.'));
    if (Number.isFinite(val) && val >= 0 && val <= 10) {
      onUpdateExtScore?.(subCode, val);
    }
    setEditingExtSub(null);
  };

  return (
    <section className="rm-pro-deck" aria-label="Bàn điều khiển lộ trình học tập">
      {/* Cột trái: Nguyện vọng + Điểm dự đoán 3 phần đề 2025-2026 */}
      <div className="rm-pro-deck-left">
        <div className="rm-pro-deck-eyebrow">
          <span className="rm-pro-asp-pill">
            <IcoTarget size={13} />
            <span>
              {asp
                ? `${asp.school?.code || 'NV1'} · ${asp.major?.name || 'Mục tiêu ĐH'} (${asp.block || 'KHTN'})`
                : (learner?.isCompleted
                  ? `${learner.goalShort}${learner.examBlock && learner.examBlock !== 'other' ? ` · Khối ${learner.examBlock}` : ''} · ${learner.dailyMinutes}p/ngày`
                  : `Lộ trình ${subjectMeta?.name || 'KHTN'} · Chuẩn GDPT 2018`)}
            </span>
          </span>
          <span className="rm-pro-countdown">
            <IcoClock size={12} />
            <span>Còn {autoRoadmap?.daysUntilExam || 120} ngày tới kỳ thi {learner?.examType || 'THPT'}</span>
          </span>
          <button
            type="button"
            className="rm-pro-asp-sync-btn"
            style={{ padding: '4px 10px', fontSize: '0.73rem' }}
            onClick={() => window.dispatchEvent(new CustomEvent('elec-open-onboarding-survey'))}
            title="Cập nhật mục tiêu, môn học, điểm yếu và nhịp học mỗi ngày"
          >
            {learner?.isCompleted ? 'Chỉnh khảo sát' : 'Làm khảo sát AI'}
          </button>
        </div>

        {/* Thanh đồng bộ Tổ hợp Nguyện vọng NV1 */}
        {isOutOfBlock && suggestedSubMeta && (
          <div className="rm-pro-asp-sync-bar is-warn" role="status">
            <span>
              Khối <b>{asp.block}</b> ({asp.school?.code}) xét tuyển <b>{blockInfo?.blockDesc || suggestedSubMeta.name}</b> — bạn đang xem môn ngoài tổ hợp ({subjectMeta?.name}).
            </span>
            <button
              type="button"
              className="rm-pro-asp-sync-btn"
              onClick={() => onSwitchSubject?.(suggestedSubMeta.key)}
            >
              Chuyển sang {suggestedSubMeta.name} ({asp.block}) →
            </button>
          </div>
        )}

        {isNonKhtnBlock && (
          <div className="rm-pro-asp-sync-bar is-info" role="status">
            <span>
              NV1 ({asp.school?.code} · khối <b>{asp.block}</b>: {blockInfo?.blockDesc || 'Xã hội / Ngoại ngữ'}) không bắt buộc KHTN — bạn đang ôn bổ trợ môn {subjectMeta?.name}.
            </span>
            <button
              type="button"
              className="rm-pro-asp-sync-btn"
              onClick={onToggleHubOverview}
            >
              Xem / đổi NV1
            </button>
          </div>
        )}

        <div className="rm-pro-score-row">
          <div className="rm-pro-score-main">
            <div className="rm-pro-score-num">
              <strong>{weighted.hasEvidence ? predicted10.toFixed(2) : '—'}</strong>
              <span>/ 10đ {subjectMeta?.shortName || 'KHTN'}</span>
            </div>
            <div className="rm-pro-score-sub">
              {editingTarget ? (
                <span className="rm-pro-target-inline-edit">
                  Mục tiêu {subjectMeta?.shortName}:
                  <input
                    type="number"
                    min="4"
                    max="10"
                    step="0.25"
                    value={draftTarget}
                    onChange={(e) => setDraftTarget(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitTarget();
                      if (e.key === 'Escape') setEditingTarget(false);
                    }}
                    style={{ width: 58, padding: '1px 5px', borderRadius: 6, border: '1px solid #2563eb', fontSize: 12, fontWeight: 700, marginLeft: 4 }}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={commitTarget}
                    style={{ marginLeft: 4, padding: '1px 7px', borderRadius: 6, background: '#2563eb', color: '#fff', border: 'none', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                  >
                    Lưu
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="rm-pro-target-chip-btn"
                  onClick={() => {
                    setDraftTarget(String(target10));
                    setEditingTarget(true);
                  }}
                  title={`Chỉnh điểm mục tiêu riêng cho môn ${subjectMeta?.name || 'KHTN'}`}
                >
                  Mục tiêu {subjectMeta?.shortName}: <b>{target10}đ</b> ✎
                </button>
              )}
              <i className="rm-pro-dot" aria-hidden="true" />
              <span
                className={`rm-pro-pace tone-${autoRoadmap?.paceTone || 'muted'}`}
                title={autoRoadmap?.paceAdvice || ''}
              >
                {autoRoadmap?.paceStatus || 'Chưa đo điểm'}
                {weighted.hasEvidence && gap10 > 0 ? ` (−${gap10}đ)` : ''}
              </span>
              <i className="rm-pro-dot" aria-hidden="true" />
              <span><b>{masteredCount}/{totalCount}</b> chuyên đề vững ({completionPct}%)</span>
            </div>
            <div className="rm-pro-deck-tools">
              <button
                type="button"
                className={`rm-pro-ghost-btn ${showHubOverview ? 'is-on' : ''}`}
                onClick={onToggleHubOverview}
                title="Mở biểu đồ tiến bộ Điểm / Elo và quản lý Nguyện vọng"
              >
                <IcoChart size={14} />
                <span>{showHubOverview ? 'Ẩn biểu đồ' : 'Biểu đồ & NV'}</span>
              </button>
              <button
                type="button"
                className="rm-pro-ghost-btn"
                onClick={onOpenDiagnostic}
                title="Làm bài đánh giá năng lực (15 / 25 / 40 câu) để hiệu chỉnh lộ trình"
              >
                <IcoShieldCheck size={14} />
                <span>Đo năng lực</span>
              </button>
            </div>
          </div>

          <div className="rm-pro-deck-mascot" aria-hidden="true">
            <img
              src={
                completionPct >= 65
                  ? '/img/elec/elec-celebrate.png'
                  : weighted.hasEvidence && gap10 > 2
                    ? '/img/elec/elec-super-saiyan.png'
                    : '/img/elec/elec-cool.png'
              }
              alt="Bé Elec đồng hành lộ trình"
              draggable={false}
            />
          </div>
        </div>

        {/* Phân rã 3 Phần chuẩn đề thi Bộ GD&ĐT 2025-2026 */}
        <div className="rm-pro-parts-grid" aria-label="Dự báo điểm theo 3 phần đề thi THPT 2025-2026">
          <div className="rm-pro-part-chip">
            <div className="rm-pro-part-head">
              <span>Phần I · 4 chọn 1</span>
              <b>{weighted.hasEvidence ? `${weighted.part1.toFixed(2)}` : '—'} / 4.5đ</b>
            </div>
            <div className="rm-pro-part-bar">
              <i className="p1" style={{ width: `${weighted.hasEvidence ? Math.max(6, p1Pct) : 0}%` }} />
            </div>
          </div>

          <div className="rm-pro-part-chip">
            <div className="rm-pro-part-head">
              <span>Phần II · Đúng/Sai</span>
              <b>{weighted.hasEvidence ? `${weighted.part2.toFixed(2)}` : '—'} / 4.0đ</b>
            </div>
            <div className="rm-pro-part-bar">
              <i className="p2" style={{ width: `${weighted.hasEvidence ? Math.max(6, p2Pct) : 0}%` }} />
            </div>
          </div>

          <div className="rm-pro-part-chip">
            <div className="rm-pro-part-head">
              <span>Phần III · Điền số</span>
              <b>{weighted.hasEvidence ? `${weighted.part3.toFixed(2)}` : '—'} / 1.5đ</b>
            </div>
            <div className="rm-pro-part-bar">
              <i className="p3" style={{ width: `${weighted.hasEvidence ? Math.max(6, p3Pct) : 0}%` }} />
            </div>
          </div>
        </div>

        {/* Mô phỏng tổng điểm 3 môn Tổ hợp xét tuyển (Thang 30) */}
        {blockBreakdown && (
          <div
            className="rm-pro-block-sim"
            aria-label={`Mô phỏng tổng 3 môn khối ${blockBreakdown.blockCode}`}
            style={{
              marginTop: 10,
              padding: '8px 11px',
              borderRadius: 12,
              background: 'rgba(15, 23, 42, 0.035)',
              border: '1px solid rgba(148, 163, 184, 0.24)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              fontSize: 12,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
              <span style={{ fontWeight: 700, color: 'var(--ink-2, #475569)' }}>
                Khối {blockBreakdown.blockCode}:
              </span>
              {blockBreakdown.subjects.map((sub) => {
                const isActiveKhtn = sub.isKhtn && sub.code === subjectMeta?.key;
                if (!sub.isKhtn && editingExtSub === sub.code) {
                  return (
                    <span key={sub.code} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <b>{sub.label}:</b>
                      <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.25"
                        value={draftExtScore}
                        onChange={(e) => setDraftExtScore(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitExtScore(sub.code);
                          if (e.key === 'Escape') setEditingExtSub(null);
                        }}
                        style={{ width: 52, padding: '1px 5px', borderRadius: 6, border: '1px solid #2563eb', fontSize: 12, fontWeight: 700 }}
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => commitExtScore(sub.code)}
                        style={{ padding: '1px 7px', borderRadius: 6, background: '#2563eb', color: '#fff', border: 'none', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                      >
                        Lưu
                      </button>
                    </span>
                  );
                }

                return (
                  <button
                    key={sub.code}
                    type="button"
                    onClick={() => {
                      if (sub.isKhtn) {
                        onSwitchSubject?.(sub.code);
                      } else {
                        setDraftExtScore(String(sub.score));
                        setEditingExtSub(sub.code);
                      }
                    }}
                    title={
                      sub.isKhtn
                        ? `Điểm dự báo thật môn ${sub.fullName} (bấm để chuyển sang lộ trình ${sub.fullName})`
                        : `Bấm để nhập điểm dự kiến môn ${sub.fullName} của bạn`
                    }
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '2px 8px',
                      borderRadius: 999,
                      border: '1px solid ' + (isActiveKhtn ? sub.accent : 'rgba(148,163,184,0.35)'),
                      background: isActiveKhtn ? `${sub.accent}18` : 'transparent',
                      color: 'inherit',
                      fontSize: 11.5,
                      cursor: 'pointer',
                    }}
                  >
                    <span>{sub.label}</span>
                    <b>{sub.isEstimate ? `~${sub.score.toFixed(1)}` : sub.score.toFixed(2)}</b>
                    {!sub.isKhtn && <span style={{ opacity: 0.65 }}>✎</span>}
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
              <span>
                Tổng: <b style={{ color: '#2563eb' }}>{blockBreakdown.total30.toFixed(2)}</b>/30đ
              </span>
              {blockBreakdown.targetScore30 !== null && (
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: blockBreakdown.gap30 <= 0 ? '#059669' : '#d97706',
                  }}
                >
                  {blockBreakdown.gap30 <= 0
                    ? `(Vượt chuẩn +${Math.abs(blockBreakdown.gap30).toFixed(2)}đ)`
                    : `(Chuẩn ${blockBreakdown.targetScore30} · thiếu ${blockBreakdown.gap30.toFixed(2)}đ)`}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Cột phải: Thẻ Nhiệm vụ hôm nay duy nhất (1-Click CTA + Bé Elec cổ vũ) */}
      <div className="rm-pro-mission-card">
        <img
          src={dueTotal > 0 || detour ? '/img/elec/elec-fighting.png' : '/img/elec/elec-hello.png'}
          alt=""
          className="rm-pro-mission-mascot"
          aria-hidden="true"
        />
        <div className="rm-pro-mission-top">
          <span className="rm-pro-mission-kicker">NHIỆM VỤ ƯU TIÊN HÔM NAY</span>
          {dueTotal > 0 && (
            <span className="rm-pro-due-pill">{dueTotal} câu đến hạn ôn</span>
          )}
        </div>

        <h2 className="rm-pro-mission-title">
          {primary
            ? formatMathAndChemSymbols(primary.chapterName)
            : `Khởi động lộ trình ${subjectMeta?.name || 'KHTN'}`}
        </h2>

        <p className="rm-pro-mission-sub">
          {primary
            ? formatMathAndChemSymbols(primary.subline)
            : 'Làm bài đánh giá năng lực (15–40 câu) để hệ thống mở khóa điểm dự đoán và lộ trình riêng.'}
        </p>

        {detour && (
          <button
            type="button"
            className="rm-pro-detour-pill"
            onClick={() => onJumpDetour?.(detour.rootId)}
            title={detour.reason}
          >
            <img src="/img/elec/elec-think.png" alt="" className="rm-pro-mini-sticker" aria-hidden="true" />
            <IcoDetour size={13} />
            <span>
              Gốc cần vá trước: <b>{formatMathAndChemSymbols(detour.rootName)}</b> (Lớp {detour.rootGrade})
            </span>
          </button>
        )}

        <div className="rm-pro-mission-actions">
          <button
            type="button"
            className="rm-pro-cta-primary"
            onClick={() => {
              if (primary?.chapterId) {
                onStartMission?.(primary.chapterId, primary.mode || 'fresh');
              } else {
                onOpenDiagnostic?.();
              }
            }}
          >
            <IcoPlay size={13} />
            <span>{primary?.buttonLabel || 'Bắt đầu ngay'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
