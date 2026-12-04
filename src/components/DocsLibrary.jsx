import { useEffect, useMemo, useRef, useState } from 'react';
// 🎨 Import CSS để giao diện lưới tài liệu hiển thị đúng
import './tools-neo.css';
import { GRADES, SUBJECTS, SUBJ, KINDS, DOCS } from './docsData.js';
import { IcoStar, IcoClose, norm, useStored } from './ToolsKit.jsx';
import { IconArrowUpRight } from './AIIcons.jsx';
import { SubjectIcon, subjectColor } from './SubjectIcons.jsx';
import { sanitizeHtml } from '../lib/htmlSanitizer.js';

function LazyCover({ src, alt, fallbackIcon }) {
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '200px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <span className="tn-ico-wrap" ref={ref}>
      {(!loaded || error || !src) && fallbackIcon}
      {visible && src && !error && (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className={'tn-cover' + (loaded ? ' loaded' : '')}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
        />
      )}
      {!loaded && !error && src && <span className="tn-cover-skeleton" />}
    </span>
  );
}

/* ============================================================
   MODAL XEM PDF NÂNG CAO (SMART PDF READER)
   ============================================================ */
function PdfViewerModal({ doc, onClose }) {
  const ref = useRef(null);
  const [zoom, setZoom] = useState(100);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      ref.current?.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <dialog
      ref={ref}
      className={`tn-rd-modal tn-pdf ${isFullscreen ? 'is-fullscreen' : ''}`}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      <header className="tn-rd-header">
        <div className="tn-rd-title-group">
          <span className="tn-rd-badge is-blue">
            {doc.grade ? `Lớp ${doc.grade}` : 'PDF'}
          </span>
          <h2 className="tn-rd-title" title={doc.title}>{doc.title}</h2>
          {doc.source && <span className="tn-rd-count">{doc.source}</span>}
        </div>

        <div className="tn-rd-actions">
          <div className="tn-rd-zoom" title="Thu phóng tài liệu">
            <button
              type="button"
              className="tn-rd-zoom-btn"
              onClick={() => setZoom((z) => Math.max(50, z - 15))}
              title="Thu nhỏ"
              aria-label="Thu nhỏ"
            >
              −
            </button>
            <button
              type="button"
              className="tn-rd-zoom-val"
              onClick={() => setZoom(100)}
              title="Đặt lại 100%"
            >
              {zoom}%
            </button>
            <button
              type="button"
              className="tn-rd-zoom-btn"
              onClick={() => setZoom((z) => Math.min(200, z + 15))}
              title="Phóng to"
              aria-label="Phóng to"
            >
              +
            </button>
          </div>

          {doc.file && (
            <a className="tn-rd-btn" href={doc.file} download={`${doc.title}.pdf`} title="Tải file PDF về máy">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
              <span>Tải về</span>
            </a>
          )}

          {doc.file && (
            <a className="tn-rd-btn" href={doc.file} target="_blank" rel="noopener noreferrer" title="Mở trong tab trình duyệt mới">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
              </svg>
              <span>Tab mới</span>
            </a>
          )}

          <button type="button" className="tn-rd-btn is-icon" onClick={handlePrint} title="In tài liệu này" aria-label="In tài liệu">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
          </button>

          <button type="button" className="tn-rd-btn is-icon" onClick={toggleFullscreen} title="Toàn màn hình" aria-label="Toàn màn hình">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
            </svg>
          </button>

          <span className="tn-rd-divider" aria-hidden="true" />

          <button type="button" className="tn-rd-close" onClick={() => ref.current?.close()} aria-label="Đóng cửa sổ">
            <IcoClose size={16} />
          </button>
        </div>
      </header>

      <div className="tn-pdf-body">
        <iframe
          title={doc.title}
          src={doc.file ? `${doc.file}#view=FitH&zoom=${zoom}` : doc.url}
          style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
        />
      </div>
    </dialog>
  );
}

/* ============================================================
   MODAL ĐỌC TÀI LIỆU ELEC AI TRỰC TUYẾN (SINH HỌC 10-11-12 & ĐỀ THI)
   ============================================================ */
function ElecDocReaderModal({ doc, onClose }) {
  const ref = useRef(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [fontSize, setFontSize] = useState(100);
  const [hideAnswers, setHideAnswers] = useState(false);
  const [findText, setFindText] = useState('');

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setErr('');
    fetch(doc.readerUrl)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((json) => {
        if (alive) {
          setData(json);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (alive) {
          setErr(e?.message || 'Không tải được nội dung tài liệu.');
          setLoading(false);
        }
      });
    return () => { alive = false; };
  }, [doc.readerUrl]);

  const { filteredHtml, matchCount } = useMemo(() => {
    if (!data?.html) return { filteredHtml: '', matchCount: 0 };
    const q = findText.trim();
    if (!q) return { filteredHtml: data.html, matchCount: 0 };
    const esc = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(${esc})`, 'gi');
    let hits = 0;
    const html = data.html
      .split(/(<[^>]+>)/g)
      .map((part) => {
        if (part.startsWith('<')) return part;
        return part.replace(re, (m) => {
          hits += 1;
          return `<mark class="edr-mark">${m}</mark>`;
        });
      })
      .join('');
    return { filteredHtml: html, matchCount: hits };
  }, [data?.html, findText]);

  const openAiHelp = () => {
    try {
      sessionStorage.setItem('elec_ai_prefill', `Hãy tóm tắt kiến thức trọng tâm và giải thích chi tiết các dạng bài khó trong tài liệu: "${doc.title}" (${doc.chapter || `Sinh học ${doc.grade}`}).`);
    } catch { /* ignore */ }
    ref.current?.close();
    window.location.hash = '#ai';
  };

  const subjectLabel = SUBJ[doc.subject] ? `${SUBJ[doc.subject]} ${doc.grade || ''}`.trim() : `Sinh học ${doc.grade || ''}`.trim();

  return (
    <dialog
      ref={ref}
      className="tn-rd-modal edr-dialog"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      <header className="tn-rd-header">
        <div className="tn-rd-title-group">
          <span className="tn-rd-badge is-emerald">
            <SubjectIcon subject={doc.subject || 'sinh'} size={13} />
            <span>{subjectLabel}</span>
          </span>
          <h2 className="tn-rd-title" title={doc.title}>{doc.title}</h2>
          {doc.questionCount > 0 && (
            <span className="tn-rd-count">{doc.questionCount} câu</span>
          )}
        </div>

        <div className="tn-rd-actions">
          <div className="tn-rd-zoom" title="Điều chỉnh cỡ chữ">
            <button
              type="button"
              className="tn-rd-zoom-btn"
              onClick={() => setFontSize((z) => Math.max(85, z - 10))}
              title="Giảm cỡ chữ"
              aria-label="Giảm cỡ chữ"
            >
              A−
            </button>
            <button
              type="button"
              className="tn-rd-zoom-val"
              onClick={() => setFontSize(100)}
              title="Đặt lại cỡ chữ 100%"
            >
              {fontSize}%
            </button>
            <button
              type="button"
              className="tn-rd-zoom-btn"
              onClick={() => setFontSize((z) => Math.min(140, z + 10))}
              title="Tăng cỡ chữ"
              aria-label="Tăng cỡ chữ"
            >
              A+
            </button>
          </div>

          {doc.hasAnswers && (
            <button
              type="button"
              className={`tn-rd-btn ${hideAnswers ? 'is-active' : ''}`}
              onClick={() => setHideAnswers((v) => !v)}
              title="Ẩn hoặc hiện phần đáp án và lời giải để tự luyện"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {hideAnswers ? (
                  <>
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </>
                ) : (
                  <>
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </>
                )}
              </svg>
              <span>{hideAnswers ? 'Hiện đáp án' : 'Ẩn đáp án'}</span>
            </button>
          )}

          <button type="button" className="tn-rd-btn is-ai" onClick={openAiHelp} title="Nhờ Gia sư AI giải thích tài liệu này">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3l1.9 5.3L19 10l-5.1 1.7L12 17l-1.9-5.3L5 10l5.1-1.7L12 3z" />
              <path d="M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16z" />
            </svg>
            <span>Hỏi AI</span>
          </button>

          <button type="button" className="tn-rd-btn" onClick={() => window.print()} title="In hoặc Lưu PDF">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            <span>In</span>
          </button>

          <span className="tn-rd-divider" aria-hidden="true" />

          <button type="button" className="tn-rd-close" onClick={() => ref.current?.close()} aria-label="Đóng cửa sổ">
            <IcoClose size={16} />
          </button>
        </div>
      </header>

      <div className="tn-rd-subbar">
        <div className="tn-rd-search-wrap">
          <svg className="tn-rd-search-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            className="tn-rd-search"
            placeholder="Tìm nhanh trong tài liệu (VD: Câu 15, Operon, Đột biến)..."
            value={findText}
            onChange={(e) => setFindText(e.target.value)}
            aria-label="Tìm nhanh trong tài liệu"
          />
          {findText.trim() && (
            <>
              <span className={`tn-rd-match-pill ${matchCount === 0 ? 'is-zero' : ''}`}>
                {matchCount > 0 ? `${matchCount} khớp` : '0 khớp'}
              </span>
              <button
                type="button"
                className="tn-rd-search-clear"
                onClick={() => setFindText('')}
                aria-label="Xóa từ khóa tìm kiếm"
              >
                <IcoClose size={12} />
              </button>
            </>
          )}
        </div>

        <div className="tn-rd-meta-trail">
          {doc.chapter && <span>{doc.chapter}</span>}
          {doc.chapter && doc.source && <span className="tn-rd-dot" aria-hidden="true">·</span>}
          {doc.source && <span>{doc.source}</span>}
        </div>
      </div>

      <div className={`edr-body ${hideAnswers ? 'edr-hide-ans' : ''}`}>
        {loading && (
          <div className="edr-state-box">
            <span className="edr-spinner" aria-hidden="true" />
            <p>Đang tải nội dung tài liệu {subjectLabel}...</p>
          </div>
        )}
        {!loading && err && (
          <div className="edr-state-box is-err">
            <p>Không tải được tài liệu ({err}). Vui lòng thử lại.</p>
          </div>
        )}
        {!loading && !err && data && (
          <article
            className="edr-paper"
            style={{ fontSize: `${fontSize}%` }}
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(filteredHtml) }}
          />
        )}
      </div>
    </dialog>
  );
}

/* ============================================================
   MODAL XEM DANH SÁCH BỘ SÁCH
   ============================================================ */
function getBookTypeBadge(title = '') {
  if (/chuyên đề/i.test(title)) return { label: 'Chuyên đề học tập', tone: 'indigo' };
  if (/bài tập/i.test(title)) return { label: 'Sách bài tập', tone: 'amber' };
  return { label: 'Sách giáo khoa', tone: 'blue' };
}

function BookThumb({ img, title }) {
  const [failed, setFailed] = useState(false);
  if (!img || failed) {
    return (
      <div className="tn-bm-thumb-fallback" aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
        <span>SGK</span>
      </div>
    );
  }
  return (
    <img
      src={img}
      alt={title}
      className="tn-bm-cover"
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

function BookList({ doc, onClose }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const books = doc.books || [];
  const countMode = books.length <= 1 ? '1' : books.length === 2 ? '2' : 'many';

  return (
    <dialog
      ref={ref}
      className="tn-bm-modal"
      data-count={countMode}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      <header className="tn-bm-header">
        <div className="tn-bm-head-left">
          <span className="tn-bm-icon-badge" aria-hidden="true">
            <SubjectIcon subject={doc.subject} grade={doc.grade} size={20} />
          </span>
          <div className="tn-bm-head-text">
            <h2>{doc.title}</h2>
            <p>Bộ sách chuẩn GDPT 2018 · NXB Giáo dục Việt Nam</p>
          </div>
        </div>

        <div className="tn-bm-head-right">
          <span className="tn-bm-count-pill">{books.length} cuốn sách</span>
          <button
            type="button"
            className="tn-rd-close"
            onClick={() => ref.current?.close()}
            aria-label="Đóng"
          >
            <IcoClose size={16} />
          </button>
        </div>
      </header>

      <div className="tn-bm-body">
        {books.length > 0 ? (
          <div className="tn-bm-grid" data-count={countMode}>
            {books.map((b, i) => {
              const badge = getBookTypeBadge(b.title);
              return (
                <a
                  key={i}
                  className="tn-bm-card"
                  href={b.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <div className="tn-bm-stage">
                    <BookThumb img={b.img} title={b.title} />
                  </div>
                  <div className="tn-bm-info">
                    <span className={`tn-bm-type is-${badge.tone}`}>{badge.label}</span>
                    <h3>{b.title}</h3>
                    <small className="tn-bm-pub">NXB Giáo dục VN</small>
                    <div className="tn-bm-cta">
                      <span>Đọc sách trực tuyến</span>
                      <span className="tn-bm-cta-arrow" aria-hidden="true">
                        <IconArrowUpRight size={14} />
                      </span>
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        ) : (
          <div className="tn-bm-empty">
            Chưa có thông tin sách cho môn này.
          </div>
        )}
      </div>
    </dialog>
  );
}

/* ============================================================
   MODAL THÊM TÀI LIỆU PDF CỦA BẠN (LOCAL STORAGE / UPLOAD)
   ============================================================ */
function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function UploadDocModal({ open, onClose, onSave }) {
  const ref = useRef(null);
  const fileInputRef = useRef(null);
  const [title, setTitle] = useState('');
  const [grade, setGrade] = useState(12);
  const [subject, setSubject] = useState('hoa');
  const [kind, setKind] = useState('de');
  const [note, setNote] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (open) {
      ref.current?.showModal();
    } else {
      ref.current?.close();
    }
  }, [open]);

  const processFile = (file) => {
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('Vui lòng chọn file định dạng .pdf');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg('Dung lượng file vượt quá 15MB. Vui lòng dán liên kết URL trực tuyến thay thế.');
      return;
    }
    setErrorMsg('');
    setFileName(file.name);
    setFileSize(file.size);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.pdf$/i, ''));
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFileUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e) => {
    processFile(e.target.files?.[0]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    processFile(e.dataTransfer?.files?.[0]);
  };

  const clearSelectedFile = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setFileName('');
    setFileSize(0);
    if (fileUrl.startsWith('data:')) setFileUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Vui lòng nhập tên tài liệu.');
      return;
    }
    if (!fileUrl.trim()) {
      setErrorMsg('Vui lòng chọn file PDF hoặc nhập liên kết PDF.');
      return;
    }

    onSave({
      title: title.trim(),
      grade: Number(grade) || 12,
      subject,
      kind,
      note: note.trim() || 'Tài liệu cá nhân của bạn',
      file: fileUrl.startsWith('data:') ? fileUrl : null,
      url: fileUrl,
    });

    setTitle('');
    setNote('');
    setFileUrl('');
    setFileName('');
    setFileSize(0);
    setErrorMsg('');
    onClose();
  };

  if (!open) return null;

  return (
    <dialog
      ref={ref}
      className="tn-up-modal"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <form onSubmit={handleSubmit} className="tn-up-form">
        <header className="tn-up-head">
          <div className="tn-up-head-left">
            <span className="tn-up-head-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="12" y1="18" x2="12" y2="12" />
                <line x1="9" y1="15" x2="15" y2="15" />
              </svg>
            </span>
            <div className="tn-up-head-text">
              <h2>Thêm tài liệu PDF của bạn</h2>
              <p>Tải từ máy tính hoặc lưu đường dẫn Google Drive vào kho riêng</p>
            </div>
          </div>
          <button type="button" className="tn-rd-close" onClick={onClose} aria-label="Đóng">
            <IcoClose size={16} />
          </button>
        </header>

        <div className="tn-up-body">
          {errorMsg && (
            <div className="tn-up-err" role="alert">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{errorMsg}</span>
            </div>
          )}

          <label className="tn-up-field">
            <span className="tn-up-label">
              Tên tài liệu / Tiêu đề <em className="tn-up-req">*</em>
            </span>
            <input
              type="text"
              required
              autoFocus
              placeholder="VD: Đề thi thử THPT Quốc Gia môn Hóa 2026 - Đề số 1"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>

          <div className="tn-up-row">
            <label className="tn-up-field">
              <span className="tn-up-label">Khối lớp</span>
              <select value={grade} onChange={(e) => setGrade(e.target.value)}>
                <option value={12}>Lớp 12</option>
                <option value={11}>Lớp 11</option>
                <option value={10}>Lớp 10</option>
              </select>
            </label>

            <label className="tn-up-field">
              <span className="tn-up-label">Môn học</span>
              <select value={subject} onChange={(e) => setSubject(e.target.value)}>
                {SUBJECTS.map(([s, name]) => (
                  <option key={s} value={s}>{name}</option>
                ))}
              </select>
            </label>

            <label className="tn-up-field">
              <span className="tn-up-label">Loại tài liệu</span>
              <select value={kind} onChange={(e) => setKind(e.target.value)}>
                {Object.entries(KINDS).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </select>
            </label>
          </div>

          <div
            className={`tn-up-dropzone ${isDragging ? 'is-dragging' : ''} ${fileName ? 'has-file' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              id="tn-pdf-file-input"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="tn-file-input-hidden"
            />
            {fileName ? (
              <div className="tn-up-file-card">
                <span className="tn-up-file-ico" aria-hidden="true">PDF</span>
                <div className="tn-up-file-meta">
                  <strong title={fileName}>{fileName}</strong>
                  <small>{formatFileSize(fileSize)} · Sẵn sàng lưu vào kho</small>
                </div>
                <button
                  type="button"
                  className="tn-up-file-remove"
                  onClick={clearSelectedFile}
                  title="Gỡ file đã chọn"
                >
                  Đổi file
                </button>
              </div>
            ) : (
              <label htmlFor="tn-pdf-file-input" className="tn-up-drop-label">
                <span className="tn-up-drop-circle" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                </span>
                <strong>Kéo thả file PDF vào đây hoặc bấm để chọn</strong>
                <small>Hỗ trợ tài liệu học tập, chuyên đề, đề thi, tóm tắt công thức</small>
                <span className="tn-up-drop-chips">
                  <span>Định dạng .PDF</span>
                  <span>Tối đa 15MB</span>
                </span>
              </label>
            )}
          </div>

          <div className="tn-up-divider">
            <span>Hoặc dán liên kết trực tuyến</span>
          </div>

          <label className="tn-up-field">
            <span className="tn-up-label">Link URL file PDF (Google Drive / Web)</span>
            <div className="tn-up-input-icon-wrap">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
              <input
                type="url"
                placeholder="https://example.com/tai-lieu-hoa-hoc.pdf"
                value={fileUrl.startsWith('data:') ? '' : fileUrl}
                onChange={(e) => {
                  setFileUrl(e.target.value);
                  if (fileName) {
                    setFileName('');
                    setFileSize(0);
                  }
                }}
              />
            </div>
          </label>

          <label className="tn-up-field">
            <span className="tn-up-label">Ghi chú nguồn / Tác giả <i>(tùy chọn)</i></span>
            <input
              type="text"
              placeholder="VD: Thầy cô biên soạn, Trường THPT Chuyên..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        </div>

        <footer className="tn-up-foot">
          <button type="button" className="tn-up-cancel" onClick={onClose}>
            Hủy bỏ
          </button>
          <button type="submit" className="tn-up-submit">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>Lưu vào kho tài liệu</span>
          </button>
        </footer>
      </form>
    </dialog>
  );
}

const PAGE_SIZE = 16;

/* ============================================================
   DOCS LIBRARY — GIAO DIỆN KHO TÀI LIỆU RÚT GỌN BENTO HIỆN ĐẠI
   ============================================================ */
export default function DocsLibrary({ query = '', grade: gProp, onGrade }) {
  const [gLocal, setGLocal] = useState('all');
  const grade = gProp ?? gLocal;
  const setGrade = onGrade || setGLocal;
  const [subject, setSubject] = useState('all');
  const [kind, setKind] = useState('all');
  const [view, setView] = useState('all'); // 'all' | 'fav' | 'recent' | 'mine'
  const [viewMode, setViewMode] = useStored('tools-doc-view-mode', 'grid'); // 'grid' | 'list'
  const [favs, setFavs] = useStored('tools-doc-fav', []);
  const [recent, setRecent] = useStored('tools-doc-recent', []);
  const [customDocs, setCustomDocs] = useStored('elec_custom_docs', []);
  const [pdf, setPdf] = useState(null);
  const [readerDoc, setReaderDoc] = useState(null);
  const [bookList, setBookList] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);

  // Gộp tài liệu hệ thống + tài liệu cá nhân
  const allDocs = useMemo(() => {
    return [...customDocs, ...DOCS];
  }, [customDocs]);

  const base = useMemo(() => {
    const q = norm(query.trim());
    return allDocs.filter((d) =>
      (grade === 'all' || d.grade === grade) &&
      (kind === 'all' || d.kind === kind) &&
      (view !== 'fav' || favs.includes(d.id)) &&
      (view !== 'recent' || recent.includes(d.id)) &&
      (view !== 'mine' || d.isCustom || d.source === 'Tài liệu của bạn') &&
      (!q || norm(`${d.title} ${SUBJ[d.subject] || ''} ${d.chapter || ''} ${d.sub || ''} ${d.series || ''} ${d.source || ''}`).includes(q))
    );
  }, [allDocs, grade, kind, view, query, favs, recent]);

  const list = useMemo(() => {
    const arr = subject === 'all' ? base : base.filter((d) => d.subject === subject);
    return view === 'recent'
      ? [...arr].sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id))
      : arr;
  }, [base, subject, view, recent]);

  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [grade, subject, kind, view, query]);

  const visibleList = list.slice(0, limit);
  const hasMore = limit < list.length;

  const count = (s) => base.filter((d) => d.subject === s).length;
  const toggleFav = (id) => setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));

  const handleSaveCustomDoc = (newDocData) => {
    const item = {
      ...newDocData,
      id: `custom-doc-${Date.now()}`,
      isCustom: true,
      source: 'Tài liệu của bạn',
      addedAt: new Date().toISOString(),
    };
    setCustomDocs((prev) => [item, ...prev]);
    setView('mine');
  };

  const handleDeleteCustomDoc = (id, e) => {
    e?.stopPropagation?.();
    if (window.confirm('Bạn có chắc muốn xóa tài liệu này khỏi kho cá nhân của bạn?')) {
      setCustomDocs((prev) => prev.filter((d) => d.id !== id));
      setFavs((f) => f.filter((x) => x !== id));
      setRecent((r) => r.filter((x) => x !== id));
    }
  };

  const openDoc = (d) => {
    setRecent((r) => [d.id, ...r.filter((x) => x !== d.id)].slice(0, 16));
    if (d.readerUrl) {
      setReaderDoc(d);
    } else if (d.file) {
      setPdf(d);
    } else if (d.books && d.books.length > 0) {
      setBookList(d);
    } else if (d.url) {
      if (d.url.endsWith('.pdf') || d.url.includes('/drive.google.com/')) {
        setPdf(d);
      } else {
        window.open(d.url, '_blank', 'noopener,noreferrer');
      }
    }
  };

  const clearFilters = () => {
    setGrade('all');
    setSubject('all');
    setKind('all');
    setView('all');
  };

  return (
    <div className="tn tn-compact">
      {/* ── BENTO ACTION BAR: GỘP GỌN 1 HÀNG DUY NHẤT ── */}
      <div className="tn-action-bar">
        {/* Nhóm chọn Khối lớp dạng Segmented Control */}
        <div className="tn-seg-group" role="group" aria-label="Chọn khối lớp">
          <button
            type="button"
            className={`tn-seg-btn ${grade === 'all' ? 'active' : ''}`}
            onClick={() => setGrade('all')}
          >
            Tất cả lớp
          </button>
          {GRADES.map((g) => (
            <button
              key={g}
              type="button"
              className={`tn-seg-btn ${grade === g ? 'active' : ''}`}
              onClick={() => setGrade(g)}
            >
              Lớp {g}
            </button>
          ))}
        </div>

        {/* Dropdown chọn Loại tài liệu */}
        <div className="tn-select-wrap">
          <select
            className="tn-select"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            aria-label="Chọn loại tài liệu"
          >
            <option value="all">📚 Mọi loại tài liệu</option>
            {Object.entries(KINDS).map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
        </div>

        {/* Nút lọc nhanh: Đã lưu, Gần đây, Của tôi */}
        <div className="tn-quick-filters">
          <button
            type="button"
            className={`tn-filter-pill ${view === 'fav' ? 'active' : ''}`}
            onClick={() => setView((v) => (v === 'fav' ? 'all' : 'fav'))}
            title="Tài liệu đã lưu"
          >
            <IcoStar size={13} on={view === 'fav'} />
            <span>Đã lưu ({favs.length})</span>
          </button>

          <button
            type="button"
            className={`tn-filter-pill ${view === 'recent' ? 'active' : ''}`}
            onClick={() => setView((v) => (v === 'recent' ? 'all' : 'recent'))}
            title="Tài liệu vừa mở gần đây"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>Gần đây ({recent.length})</span>
          </button>

          <button
            type="button"
            className={`tn-filter-pill ${view === 'mine' ? 'active' : ''}`}
            onClick={() => setView((v) => (v === 'mine' ? 'all' : 'mine'))}
            title="Tài liệu PDF cá nhân của bạn"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
            </svg>
            <span>Của tôi ({customDocs.length})</span>
          </button>
        </div>

        {/* Nhóm chuyển đổi View Mode (Lưới / Danh sách) + Nút Thêm PDF */}
        <div className="tn-action-right">
          <div className="tn-view-toggle" role="group" aria-label="Chế độ hiển thị">
            <button
              type="button"
              className={`tn-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              title="Hiển thị dạng lưới thẻ"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
              </svg>
            </button>
            <button
              type="button"
              className={`tn-view-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              title="Hiển thị dạng danh sách rút gọn"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="8" y1="6" x2="21" y2="6" />
                <line x1="8" y1="12" x2="21" y2="12" />
                <line x1="8" y1="18" x2="21" y2="18" />
                <line x1="3" y1="6" x2="3.01" y2="6" />
                <line x1="3" y1="12" x2="3.01" y2="12" />
                <line x1="3" y1="18" x2="3.01" y2="18" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            className="tn-upload-btn"
            onClick={() => setUploadOpen(true)}
            title="Thêm tài liệu PDF cá nhân vào kho"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Thêm PDF</span>
          </button>
        </div>
      </div>

      {/* ── THANH CHỌN MÔN HỌC DẠNG CUỘN NGANG NHẸ NHÀNG ── */}
      <div className="tn-subject-slider-wrap">
        <div className="tn-subject-slider" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={subject === 'all'}
            className={`tn-subj-chip ${subject === 'all' ? 'active' : ''}`}
            onClick={() => setSubject('all')}
          >
            <span>Tất cả môn</span>
            <span className="tn-chip-badge">{base.length}</span>
          </button>
          {SUBJECTS.map(([s, n]) => {
            const cnt = count(s);
            if (cnt === 0 && subject !== s) return null;
            return (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={subject === s}
                className={`tn-subj-chip ${subject === s ? 'active' : ''}`}
                onClick={() => setSubject(s)}
              >
                <span className="tn-subj-icon" style={{ color: subjectColor(s) }}>
                  <SubjectIcon subject={s} size={15} />
                </span>
                <span>{n}</span>
                <span className="tn-chip-badge">{cnt}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── TRẠNG THÁI HIỂN THỊ KHOẢN MỤC ── */}
      <div className="tn-summary-bar">
        <span>
          Đang hiển thị <b>{visibleList.length}</b> / <b>{list.length}</b> tài liệu
          {grade !== 'all' && <i> · Lớp {grade}</i>}
          {subject !== 'all' && <i> · {SUBJ[subject]}</i>}
          {kind !== 'all' && <i> · {KINDS[kind]}</i>}
        </span>
        {(grade !== 'all' || subject !== 'all' || kind !== 'all' || view !== 'all') && (
          <button type="button" className="tn-clear-filter-btn" onClick={clearFilters}>
            ✕ Xóa bộ lọc
          </button>
        )}
      </div>

      {/* ── CHẾ ĐỘ 1: DẠNG LƯỚI (GRID VIEW) ── */}
      {viewMode === 'grid' && (
        <div className="tn-grid">
          {visibleList.map((d) => {
            const fav = favs.includes(d.id);
            const bookCount = d.books?.length || 0;
            const fallback = (
              <span className="tn-ico" style={{ background: subjectColor(d.subject), color: '#111827' }}>
                <SubjectIcon subject={d.subject} grade={d.grade} size={28} />
              </span>
            );
            return (
              <article
                key={d.id}
                className="tn-card tn-doc-card"
                onClick={() => openDoc(d)}
              >
                <div className="tn-card-top-actions" onClick={(e) => e.stopPropagation()}>
                  {d.isCustom && (
                    <button
                      type="button"
                      className="tn-ib tn-delete-custom-btn"
                      title="Xóa tài liệu này khỏi kho cá nhân"
                      aria-label={`Xóa ${d.title}`}
                      onClick={(e) => handleDeleteCustomDoc(d.id, e)}
                    >
                      <IcoClose size={13} />
                    </button>
                  )}
                  <button
                    type="button"
                    className={`tn-ib tn-star ${fav ? 'on' : ''}`}
                    aria-pressed={fav}
                    aria-label={(fav ? 'Bỏ lưu ' : 'Lưu ') + d.title}
                    onClick={() => toggleFav(d.id)}
                  >
                    <IcoStar size={15} on={fav} />
                  </button>
                </div>

                <LazyCover src={d.img} alt={d.title} fallbackIcon={fallback} />

                <div className="tn-card-content">
                  <h3>
                    <span className="tn-card-title-text">{d.title}</span>
                    {d.isCustom && <span className="tn-badge mine">Của bạn</span>}
                    {d.hot && <span className="tn-badge hot">Hot</span>}
                    {bookCount > 1 && <span className="tn-badge new">{bookCount} sách</span>}
                    {d.readerUrl && <span className="tn-badge new">{d.questionCount > 0 ? `${d.questionCount} câu` : 'ELEC AI'}</span>}
                    {(d.file || d.url?.endsWith('.pdf')) && <span className="tn-badge pdf">PDF</span>}
                  </h3>

                  <div className="tn-meta">
                    {d.grade && <span>Lớp {d.grade}</span>}
                    {d.subject && <span>{SUBJ[d.subject] || d.subject}</span>}
                    {d.kind && <span>{KINDS[d.kind] || d.kind}</span>}
                  </div>

                  <button
                    type="button"
                    className="tn-foot"
                    onClick={(e) => {
                      e.stopPropagation();
                      openDoc(d);
                    }}
                  >
                    <span>
                      <small>Nguồn</small>
                      {d.source}{d.sub ? ` · ${d.sub}` : ''}
                    </span>
                    <span className="tn-go">
                      <IconArrowUpRight size={14} />
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ── CHẾ ĐỘ 2: DẠNG DANH SÁCH RÚT GỌN (LIST VIEW) ── */}
      {viewMode === 'list' && (
        <div className="tn-list-view">
          {visibleList.map((d) => {
            const fav = favs.includes(d.id);
            const bookCount = d.books?.length || 0;
            return (
              <div key={d.id} className="tn-list-row" onClick={() => openDoc(d)}>
                <div className="tn-list-left">
                  <span className="tn-list-ico" style={{ background: subjectColor(d.subject) }}>
                    <SubjectIcon subject={d.subject} grade={d.grade} size={18} />
                  </span>
                  <div className="tn-list-info">
                    <div className="tn-list-title-row">
                      <strong>{d.title}</strong>
                      {d.isCustom && <span className="tn-badge mine">Của bạn</span>}
                      {d.hot && <span className="tn-badge hot">Hot</span>}
                      {bookCount > 1 && <span className="tn-badge new">{bookCount} sách</span>}
                      {(d.file || d.url?.endsWith('.pdf')) && <span className="tn-badge pdf">PDF</span>}
                    </div>
                    <small className="tn-list-meta-text">
                      Lớp {d.grade} · {SUBJ[d.subject]} · {KINDS[d.kind]} · {d.source}
                    </small>
                  </div>
                </div>

                <div className="tn-list-actions" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className={`tn-ib ${fav ? 'on' : ''}`}
                    aria-label={(fav ? 'Bỏ lưu ' : 'Lưu ') + d.title}
                    onClick={() => toggleFav(d.id)}
                  >
                    <IcoStar size={14} on={fav} />
                  </button>

                  {d.isCustom && (
                    <button
                      type="button"
                      className="tn-ib tn-delete-custom-btn"
                      title="Xóa tài liệu"
                      onClick={(e) => handleDeleteCustomDoc(d.id, e)}
                    >
                      ✕
                    </button>
                  )}

                  <button type="button" className="tn-list-read-btn" onClick={() => openDoc(d)}>
                    <span>{bookCount > 1 ? 'Xem bộ sách' : 'Mở xem'}</span>
                    <IconArrowUpRight size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── NÚT TẢI THÊM ── */}
      {hasMore && (
        <div className="tn-more">
          <button type="button" className="tn-more-btn" onClick={() => setLimit((l) => l + PAGE_SIZE)}>
            Xem thêm {Math.min(PAGE_SIZE, list.length - limit)} mục ({limit}/{list.length})
          </button>
        </div>
      )}

      {/* ── TRẠNG THÁI RỖNG ── */}
      {list.length === 0 && (
        <div className="tn-empty-box">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
          <p>
            {view === 'fav'
              ? 'Bạn chưa lưu tài liệu nào. Bấm vào icon ⭐ trên thẻ để lưu lại.'
              : view === 'recent'
              ? 'Chưa có tài liệu mở gần đây.'
              : view === 'mine'
              ? 'Bạn chưa tải lên tài liệu nào. Bấm nút "+ Thêm PDF" để lưu tài liệu cá nhân.'
              : 'Không tìm thấy tài liệu phù hợp với bộ lọc hiện tại.'}
          </p>
          <button type="button" className="tn-btn" onClick={clearFilters}>
            Xóa bộ lọc
          </button>
        </div>
      )}

      {/* ── CÁC MODAL HỆ THỐNG ── */}
      {pdf && <PdfViewerModal doc={pdf} onClose={() => setPdf(null)} />}
      {readerDoc && <ElecDocReaderModal doc={readerDoc} onClose={() => setReaderDoc(null)} />}
      {bookList && <BookList doc={bookList} onClose={() => setBookList(null)} />}
      <UploadDocModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSave={handleSaveCustomDoc}
      />
    </div>
  );
}
