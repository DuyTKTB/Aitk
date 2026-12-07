/* ============================================================
   ExamAiDiagnostic.jsx — AI Chẩn đoán điểm yếu & Đơn thuốc học tập
   ------------------------------------------------------------
   Phân tích bài thi sau khi học sinh làm xong:
     1. Thống kê tỷ lệ làm đúng/sai theo từng chuyên đề & cấp độ Bloom
     2. AI phân tích chuyên sâu: chỉ rõ học sinh bị yếu bài nào, vì sao
     3. Bóc tách bẫy ở các câu sai & kê đơn học tập 3 bước để bù hổng
   ============================================================ */

import React, { useState, useMemo, useEffect } from 'react';
import MathText from './MathText.jsx';
import { callModel, parseJsonLoose } from '../lib/examAiUtils.js';
import { runWithCredit, CREDIT_TARIFF, formatCredits } from '../lib/creditService.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { useTeacherPro } from '../hooks/useTeacherPro.js';
import { resolveEntitlements } from '../lib/entitlements.js';
import { buildGlobalAiLearnerContext } from '../lib/learnerIntelligence.js';

const IcoSpark = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 2l2.4 5.6L20 10l-5.6 2.4L12 18l-2.4-5.6L4 10l5.6-2.4z" />
  </svg>
);

const IcoAlert = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);

const IcoCheck = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IcoBook = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
  </svg>
);

export default function ExamAiDiagnostic({ exam, result }) {
  const { user, tier } = useAuth();
  const pro = useTeacherPro();
  const ent = useMemo(() => resolveEntitlements({ user, pro, tier }), [user, pro, tier]);
  const isVip = ent.hasVipAccess;
  const [aiReport, setAiReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [vipLockedNotice, setVipLockedNotice] = useState(false);
  const [hasRequested, setHasRequested] = useState(false);

  /* Thống kê chuyên đề & mức độ bằng code (luôn tức thì & chính xác 100%) */
  const { topicStats, levelStats, wrongQuestions, strongestTopic, weakestTopic } = useMemo(() => {
    if (!exam?.questions || !result?.detail) {
      return { topicStats: [], levelStats: {}, wrongQuestions: [], strongestTopic: null, weakestTopic: null };
    }

    const tMap = {};
    const lMap = {
      nb: { key: 'nb', label: 'Nhận biết', correct: 0, total: 0 },
      th: { key: 'th', label: 'Thông hiểu', correct: 0, total: 0 },
      vd: { key: 'vd', label: 'Vận dụng', correct: 0, total: 0 },
      vdc: { key: 'vdc', label: 'Vận dụng cao', correct: 0, total: 0 },
    };

    const wrongs = [];

    exam.questions.forEach((q, i) => {
      const d = result.detail[i] || {};
      const tName = String(q.topic || 'Chuyên đề trọng tâm').trim();
      if (!tMap[tName]) {
        tMap[tName] = { name: tName, total: 0, correct: 0, wrong: 0, points: 0 };
      }
      tMap[tName].total += 1;

      const lvl = String(q.level || 'nb').toLowerCase();
      const normLvl = lvl.includes('vdc') || lvl.includes('cao') ? 'vdc'
        : lvl.includes('vd') || lvl.includes('dung') ? 'vd'
        : lvl.includes('th') || lvl.includes('hieu') ? 'th'
        : 'nb';

      if (lMap[normLvl]) lMap[normLvl].total += 1;

      if (d.isCorrect) {
        tMap[tName].correct += 1;
        if (lMap[normLvl]) lMap[normLvl].correct += 1;
      } else {
        tMap[tName].wrong += 1;
        wrongs.push({
          index: i,
          question: q,
          detail: d,
          topic: tName,
          level: normLvl,
        });
      }
    });

    const topicList = Object.values(tMap).map((t) => ({
      ...t,
      accuracy: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0,
    })).sort((a, b) => a.accuracy - b.accuracy); // Yếu nhất xếp trước

    const weakest = topicList.length > 0 && topicList[0].accuracy < 75 ? topicList[0] : null;
    const strongest = topicList.length > 0 && topicList[topicList.length - 1].accuracy >= 75 ? topicList[topicList.length - 1] : null;

    return {
      topicStats: topicList,
      levelStats: lMap,
      wrongQuestions: wrongs,
      strongestTopic: strongest,
      weakestTopic: weakest,
    };
  }, [exam, result]);

  /* Gọi AI chẩn đoán chuyên sâu */
  const handleAnalyzeWithAI = async () => {
    if (!isVip) {
      setVipLockedNotice(true);
      return;
    }
    setVipLockedNotice(false);
    setLoading(true);
    setError(null);
    setHasRequested(true);

    try {
      const system = `Bạn là Chuyên gia Khảo thí & Cố vấn Sư phạm AI của ELEC AI.
Học sinh vừa làm xong bài kiểm tra. Hãy phân tích bài nộp, chỉ rõ:
1. Học sinh bị YẾU CHUYÊN ĐỀ NÀO NHẤT và nguyên nhân cốt lõi (hổng khái niệm hay sai kỹ năng tính toán).
2. Phân tích bẫy/sai sót của các câu làm sai.
3. Kê "Đơn thuốc học tập" gồm 3 hành động khắc phục cụ thể.

Phong cách: Ngắn gọn, chuẩn xác, thấu hiểu, động viên học sinh.
Chỉ trả về JSON hợp lệ:
{
  "verdict": "1-2 câu nhận xét tổng quát về năng lực học sinh trong bài thi này.",
  "weaknesses": [
    {
      "topic": "Tên chuyên đề bị hổng",
      "issue": "Mô tả cụ thể lỗ hổng kiến thức dẫn đến mất điểm.",
      "level": "Khái niệm lý thuyết | Tính toán vận dụng"
    }
  ],
  "mistakes": [
    {
      "qNum": 1,
      "topic": "Tên chuyên đề",
      "trap": "Bẫy đề thi hoặc sai lầm kinh điển mà học sinh mắc phải ở câu này",
      "tip": "Mẹo tư duy để không sai lại"
    }
  ],
  "prescriptions": [
    "Hành động 1...",
    "Hành động 2...",
    "Hành động 3..."
  ]
}`;

      const userPrompt = `ĐỀ THI: ${exam?.title || 'Đề kiểm tra Hóa học'}
Điểm số: ${result?.score}/${result?.totalPoints} (${Math.round(((result?.score || 0) / (result?.totalPoints || 10)) * 100)}%)
Số câu làm sai: ${wrongQuestions.length}/${exam?.questions?.length || 0}

THỐNG KÊ THEO CHUYÊN ĐỀ:
${topicStats.map((t) => `- ${t.name}: Đúng ${t.correct}/${t.total} (${t.accuracy}%)`).join('\n')}

THỐNG KÊ THEO MỨC ĐỘ NHẬN THỨC:
- Nhận biết: ${levelStats.nb?.correct || 0}/${levelStats.nb?.total || 0}
- Thông hiểu: ${levelStats.th?.correct || 0}/${levelStats.th?.total || 0}
- Vận dụng: ${levelStats.vd?.correct || 0}/${levelStats.vd?.total || 0}
- Vận dụng cao: ${levelStats.vdc?.correct || 0}/${levelStats.vdc?.total || 0}

DANH SÁCH CÂU LÀM SAI (tối đa 4 câu):
${wrongQuestions.slice(0, 4).map((w) => `Câu ${w.index + 1} (${w.topic} - ${w.level}):
Đề: ${w.question.q}
Học sinh chọn: ${JSON.stringify(w.detail.picked)}
Đáp án đúng: ${w.question.answer ?? w.question.correct}
Giải thích: ${w.question.explain || 'Không có'}`).join('\n\n')}`;

      const parsed = await runWithCredit(
        {
          userId: user?.uid,
          cost: CREDIT_TARIFF.ERROR_ANALYSIS,
          actionType: 'error_analysis',
          reason: 'AI Chẩn đoán điểm yếu & Đơn thuốc học tập',
        },
        async () => {
          const learnerBlock = buildGlobalAiLearnerContext(user?.uid, { compact: true });
          const raw = await callModel({
            system: learnerBlock ? `${system}\n\n${learnerBlock}` : system,
            parts: [{ text: userPrompt }],
            temperature: 0.3,
            skipCredit: true,
          });
          const data = parseJsonLoose(raw);
          if (!data || (!data.verdict && !Array.isArray(data.prescriptions))) {
            throw new Error('AI không trả về cấu trúc phân tích hợp lệ (ELEC Credit đã được hoàn trả).');
          }
          return data;
        }
      );
      setAiReport(parsed);
    } catch (err) {
      console.warn('[ExamAiDiagnostic] Lỗi gọi AI:', err);
      setError(err.message || 'Chưa thể kết nối AI để phân tích chi tiết.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="ead-card"
      style={{
        marginTop: '1.4rem',
        padding: '1.4rem',
        borderRadius: '20px',
        background: 'linear-gradient(180deg, rgba(47, 107, 255, 0.04) 0%, rgba(255, 255, 255, 0.95) 100%)',
        border: '1.5px solid rgba(47, 107, 255, 0.18)',
        boxShadow: '0 8px 24px -6px rgba(47, 107, 255, 0.08)',
        textAlign: 'left',
      }}
    >
      {/* HEADER */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.8rem', marginBottom: '1.1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <span style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: '32px', height: '32px', borderRadius: '10px',
            background: 'linear-gradient(135deg, #2f6bff 0%, #8b5cf6 100%)', color: '#fff'
          }}>
            <IcoSpark size={18} />
          </span>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--ink, #111827)' }}>
              AI Chẩn Đoán Lỗ Hổng & Điểm Yếu
            </h3>
            <span style={{ fontSize: '0.78rem', color: 'var(--mut, #6b7280)' }}>
              Phân tích học lực tự động từ bài nộp của bạn
            </span>
          </div>
        </div>

        {!loading && (
          <button
            type="button"
            onClick={handleAnalyzeWithAI}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
              padding: '0.45rem 0.9rem', borderRadius: '10px',
              background: isVip ? '#2f6bff' : 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: '#fff', border: 'none',
              fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(47, 107, 255, 0.25)',
            }}
          >
            <IcoSpark size={13} /> {!isVip ? 'Chẩn đoán với AI (VIP)' : aiReport ? `Phân tích lại (${formatCredits(CREDIT_TARIFF.ERROR_ANALYSIS)} Credit)` : `Chẩn đoán với AI (${formatCredits(CREDIT_TARIFF.ERROR_ANALYSIS)} Credit)`}
          </button>
        )}
      </div>

      {vipLockedNotice && !isVip && (
        <div
          role="region"
          aria-label="Tính năng Chẩn đoán AI VIP"
          style={{
            marginBottom: '1rem',
            padding: '0.9rem 1rem',
            borderRadius: '14px',
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1.5px solid rgba(245, 158, 11, 0.38)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ flex: '1 1 240px', fontSize: '0.82rem', color: 'var(--ink, #1e293b)', lineHeight: 1.45 }}>
            <b>Phân tích lỗ hổng bằng AI &amp; Đơn thuốc ôn bù thuộc gói VIP.</b> Bảng tỷ lệ theo chuyên đề bên dưới vẫn xem miễn phí sau mỗi đề.
          </div>
          <a
            href="#profile?tab=vip"
            style={{
              padding: '0.45rem 0.95rem',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.8rem',
              textDecoration: 'none',
              flexShrink: 0,
            }}
          >
            Nâng cấp VIP →
          </a>
        </div>
      )}

      {/* 1. THANH CHẨN ĐOÁN THEO CHUYÊN ĐỀ */}
      {topicStats.length > 0 && (
        <div style={{ marginBottom: '1.2rem', padding: '0.9rem 1rem', borderRadius: '14px', background: 'var(--panel, #fff)', border: '1px solid var(--line, #e5e7eb)' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink, #374151)', marginBottom: '0.7rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Độ thành thạo theo từng chuyên đề trong bài:</span>
            {weakestTopic && (
              <span style={{ color: 'var(--err, #dc2626)', fontWeight: 700, fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <IcoAlert size={14} /> Yếu nhất: {weakestTopic.name} ({weakestTopic.accuracy}%)
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {topicStats.map((t, idx) => {
              const tone = t.accuracy >= 75 ? '#16a34a' : t.accuracy >= 50 ? '#f59e0b' : '#dc2626';
              return (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: 'minmax(120px, 1fr) 50px 100px', alignItems: 'center', gap: '0.8rem', fontSize: '0.82rem' }}>
                  <span style={{ fontWeight: 600, color: 'var(--ink, #1f2937)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t.name}
                  </span>
                  <span style={{ fontWeight: 700, color: tone, textAlign: 'right' }}>
                    {t.accuracy}%
                  </span>
                  <div style={{ width: '100%', height: '8px', background: 'var(--surface-2, #f3f4f6)', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ width: `${t.accuracy}%`, height: '100%', background: tone, borderRadius: '999px', transition: 'width 0.6s ease' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. KẾT QUẢ AI PHÂN TÍCH */}
      {loading ? (
        <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--mut, #6b7280)', fontSize: '0.88rem' }}>
          <div style={{ display: 'inline-block', animation: 'spin 1s linear infinite', marginBottom: '0.5rem' }}>
            <IcoSpark size={24} />
          </div>
          <div>AI đang đọc chi tiết từng câu sai để chẩn đoán điểm yếu...</div>
        </div>
      ) : aiReport ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Nhận xét tổng quan */}
          {aiReport.verdict && (
            <div style={{ padding: '0.85rem 1rem', borderRadius: '12px', background: 'var(--soft, rgba(47, 107, 255, 0.08))', border: '1px solid color-mix(in srgb, var(--acc, #2f6bff) 26%, transparent)', fontSize: '0.88rem', lineHeight: 1.55, color: 'var(--ink, #1e3a8a)' }}>
              <span style={{ fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--acc, #2563eb)' }}>
                <IcoSpark size={14} /> Nhận định từ AI:
              </span>{' '}
              {aiReport.verdict}
            </div>
          )}

          {/* Các chuyên đề bị hổng */}
          {Array.isArray(aiReport.weaknesses) && aiReport.weaknesses.length > 0 && (
            <div style={{ padding: '0.9rem 1rem', borderRadius: '14px', background: 'var(--panel, #fff)', border: '1px solid rgba(239, 68, 68, 0.28)' }}>
              <b style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--err, #dc2626)', fontSize: '0.85rem', marginBottom: '0.6rem' }}>
                <IcoAlert size={16} /> Lỗ hổng kiến thức cần chú ý:
              </b>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {aiReport.weaknesses.map((w, wi) => (
                  <div key={wi} style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', background: 'var(--err-bg, rgba(239, 68, 68, 0.1))', fontSize: '0.84rem' }}>
                    <b style={{ color: 'var(--err, #ef4444)' }}>• {w.topic}: </b>
                    <span style={{ color: 'var(--ink, #4b5563)' }}>{w.issue}</span>
                    {w.level && <small style={{ display: 'block', color: 'var(--mut, #9ca3af)', marginTop: '2px' }}>Dạng: {w.level}</small>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bẫy và sai sót tiêu biểu */}
          {Array.isArray(aiReport.mistakes) && aiReport.mistakes.length > 0 && (
            <div style={{ padding: '0.9rem 1rem', borderRadius: '14px', background: 'var(--panel, #fff)', border: '1px solid var(--line, #e5e7eb)' }}>
              <b style={{ color: 'var(--ink, #374151)', fontSize: '0.85rem', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <IcoAlert size={15} /> Giải mã bẫy ở các câu làm sai:
              </b>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {aiReport.mistakes.map((m, mi) => (
                  <div key={mi} style={{ padding: '0.55rem 0.8rem', borderRadius: '8px', background: 'var(--surface-2, #f9fafb)', border: '1px solid rgba(245, 158, 11, 0.3)', fontSize: '0.83rem', color: 'var(--ink)' }}>
                    <b>Câu {m.qNum ? m.qNum : mi + 1} ({m.topic}):</b> {m.trap}
                    {m.tip && <div style={{ color: 'var(--ok, #16a34a)', marginTop: '3px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}><IcoCheck size={13} /> Lời khuyên: {m.tip}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Đơn thuốc học tập */}
          {Array.isArray(aiReport.prescriptions) && aiReport.prescriptions.length > 0 && (
            <div style={{ padding: '0.9rem 1rem', borderRadius: '14px', background: 'var(--ok-bg, rgba(34, 197, 94, 0.1))', border: '1px solid rgba(34, 197, 94, 0.3)' }}>
              <b style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--ok, #16a34a)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                <IcoBook size={16} /> Đơn thuốc ôn tập đề xuất (Làm ngay để bù điểm):
              </b>
              <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.84rem', color: 'var(--ink, #1f2937)', lineHeight: 1.6 }}>
                {aiReport.prescriptions.map((p, pi) => (
                  <li key={pi} style={{ marginBottom: '0.2rem' }}>{p}</li>
                ))}
              </ul>
            </div>
          )}

          {/* NÚT TẠO ĐỀ ÔN BÙ LỖ HỔNG */}
          {weakestTopic && (
            <div
              style={{
                marginTop: '0.6rem',
                padding: '0.9rem 1.1rem',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, rgba(47, 107, 255, 0.08) 0%, rgba(139, 92, 246, 0.08) 100%)',
                border: '1px solid rgba(47, 107, 255, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.8rem',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1e40af' }}>
                  Luyện tập bù lỗ hổng: {weakestTopic.name}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>
                  Tỷ lệ đúng chỉ {weakestTopic.accuracy}% · AI sẽ tạo ngay đề 10 câu bám sát dạng bài bạn làm sai
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isVip) {
                    setVipLockedNotice(true);
                    return;
                  }
                  const isTeacherRole = ent.isTeacherVip;
                  const payload = {
                    title: `Đề ôn bù hổng: ${weakestTopic.name}`,
                    topic: weakestTopic.name,
                    count: 10,
                    hint: `Được tạo tự động từ bài kiểm tra trước (Học sinh đang bị yếu dạng bài này, độ chính xác ${weakestTopic.accuracy}%).`,
                  };
                  try {
                    if (isTeacherRole) {
                      localStorage.setItem('aes_remedial_preset', JSON.stringify(payload));
                      window.location.hash = '#classroom';
                    } else {
                      const prompt = `Hãy tạo cho mình đề luyện tập nhanh 10 câu bám sát chuyên đề "${weakestTopic.name}" (hiện mình đạt ${weakestTopic.accuracy}%). Sau khi mình làm xong hoặc hỏi, hãy giải thích chi tiết từng câu và bẫy thường gặp nhé!`;
                      localStorage.setItem('cs-ai-draft', prompt);
                      window.location.hash = '#ai';
                    }
                  } catch {
                    window.location.hash = '#ai';
                  }
                }}
                style={{
                  background: 'linear-gradient(135deg, #2f6bff 0%, #8b5cf6 100%)',
                  color: '#fff',
                  border: 'none',
                  padding: '0.55rem 1.1rem',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 12px rgba(47, 107, 255, 0.25)',
                }}
              >
                <IcoSpark size={15} /> Tạo ngay đề ôn bù phần này
              </button>
            </div>
          )}
        </div>
      ) : error ? (
        <div style={{ padding: '0.8rem 1rem', borderRadius: '10px', background: 'var(--err-bg, rgba(239, 68, 68, 0.12))', color: 'var(--err, #ef4444)', fontSize: '0.84rem' }}>
          {error}
        </div>
      ) : (
        <div style={{ fontSize: '0.84rem', color: 'var(--mut, #6b7280)', textAlign: 'center', padding: '0.8rem' }}>
          Bấm nút <b>"Chẩn đoán với AI"</b> ở trên để AI chỉ ra chính xác điểm yếu và bẫy bạn đã mắc phải!
        </div>
      )}
    </div>
  );
}
