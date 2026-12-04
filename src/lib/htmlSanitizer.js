/* ============================================================
   src/lib/htmlSanitizer.js — Defense-in-depth HTML Sanitizer
   ------------------------------------------------------------
   Làm sạch HTML trước khi đưa vào `dangerouslySetInnerHTML`:
   • Xóa triệt để thẻ thực thi/nhúng nguy hiểm (`<script>`, `<iframe>`,
     `<object>`, `<embed>`, `<applet>`, `<base>`, `<meta>`, `<link>`,
     `<form>`, `<foreignObject>`, `<template>`, `<style>`).
   • Gỡ toàn bộ thuộc tính sự kiện (`on*=`), `srcdoc`, `formaction`.
   • Chặn giao thức nguy hiểm (`javascript:`, `vbscript:`, `data:text/html`,
     `data:image/svg+xml`) trong `href`, `src`, `xlink:href`, `action`.
   • Chặn CSS injection (`expression(...)`, `url(javascript:...)`, `-moz-binding`).
   • Giữ nguyên định dạng học liệu hợp lệ (`<p>`, `<mark>`, `<table>`, `<sup>`,
     `<sub>`, `<strong>`, `<em>`, `<span class="...">`, ảnh PNG/JPG/WebP).
   ============================================================ */

const BLOCKED_PAIR_TAGS_RE = /<\s*(script|iframe|object|embed|applet|style|form|template|foreignobject|noscript|title|textarea)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;
const BLOCKED_SINGLE_TAGS_RE = /<\s*\/?\s*(script|iframe|object|embed|applet|style|base|meta|link|form|input|button|textarea|select|option|foreignobject|template)\b[^>]*>/gi;
const EVENT_ATTR_RE = /\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const DANGEROUS_ATTR_RE = /\s+(?:srcdoc|formaction)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const DANGEROUS_URI_ATTR_RE = /(\s+(?:href|src|xlink:href|action|poster)\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
const STYLE_ATTR_RE = /(\s+style\s*=\s*)(?:"([^"]*)"|'([^']*)')/gi;

function isDangerousUri(raw) {
  // Loại bỏ khoảng trắng & ký tự điều khiển có thể dùng để vượt regex (vd: "java\tscript:")
  const cleaned = String(raw || '')
    .replace(/[\u0000-\u001F\u007F\s]+/g, '')
    .replace(/&#x?[0-9a-f]+;?/gi, '')
    .toLowerCase();

  if (!cleaned) return false;
  if (cleaned.startsWith('javascript:') || cleaned.startsWith('vbscript:') || cleaned.startsWith('file:')) {
    return true;
  }
  if (cleaned.startsWith('data:')) {
    // Chỉ cho phép ảnh bitmap an toàn, chặn data:text/html và data:image/svg+xml
    return !/^data:image\/(?:png|jpe?g|webp|gif|avif);base64,/i.test(cleaned);
  }
  return false;
}

function sanitizeStyleValue(raw) {
  const val = String(raw || '');
  if (/(?:expression\s*\(|javascript\s*:|vbscript\s*:|behavior\s*:|-moz-binding|@import|url\s*\(\s*['"]?\s*(?:javascript|data:text\/html|data:image\/svg))/i.test(val)) {
    return '';
  }
  return val;
}

/**
 * Làm sạch chuỗi HTML theo nhiều vòng (chống lồng ghép thẻ kiểu `<scr<script>ipt>`).
 */
export function sanitizeHtml(input) {
  if (input == null) return '';
  let html = String(input);
  if (!html) return '';

  // Xóa HTML comments có thể giấu conditional payload
  html = html.replace(/<!--[\s\S]*?-->/g, '');

  // Lặp tối đa 4 vòng để chống nested tag smuggling
  for (let i = 0; i < 4; i += 1) {
    const prev = html;
    html = html
      .replace(BLOCKED_PAIR_TAGS_RE, '')
      .replace(BLOCKED_SINGLE_TAGS_RE, '')
      .replace(EVENT_ATTR_RE, '')
      .replace(DANGEROUS_ATTR_RE, '');
    if (html === prev) break;
  }

  // Kiểm tra URI trong các thuộc tính href/src/action
  html = html.replace(DANGEROUS_URI_ATTR_RE, (match, prefix, dq, sq, bare) => {
    const val = dq ?? sq ?? bare ?? '';
    if (isDangerousUri(val)) {
      return `${prefix}"#"`;
    }
    return match;
  });

  // Kiểm tra thuộc tính style inline
  html = html.replace(STYLE_ATTR_RE, (match, prefix, dq, sq) => {
    const val = dq ?? sq ?? '';
    const safe = sanitizeStyleValue(val);
    if (!safe) return '';
    return `${prefix}"${safe.replace(/"/g, '&quot;')}"`;
  });

  return html;
}
