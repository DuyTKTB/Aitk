import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/* Tự động gộp các biến môi trường VITE_* bị lặp dòng trong file .env (ví dụ nhiều dòng VITE_GEMINI_KEY=...)
   thành chuỗi phân cách bởi dấu phẩy để Vite và Client nhận đầy đủ tất cả API keys. */
(function mergeEnvFiles() {
  const envFiles = ['.env', '.env.local'];
  const collected = {};
  for (const file of envFiles) {
    const filePath = path.resolve(process.cwd(), file);
    if (!fs.existsSync(filePath)) continue;
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eq = line.indexOf('=');
        if (eq <= 0) continue;
        const k = line.slice(0, eq).trim();
        let v = line.slice(eq + 1).trim();
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
          v = v.slice(1, -1);
        }
        if (!v) continue;
        if (!collected[k]) collected[k] = [];
        v.split(/[\s,;|]+/).forEach((item) => {
          const s = item.trim();
          if (s && !collected[k].includes(s)) collected[k].push(s);
        });
      }
    } catch { /* ignore */ }
  }
  for (const [k, arr] of Object.entries(collected)) {
    if (k.startsWith('VITE_') && arr.length > 0) {
      process.env[k] = arr.join(',');
    }
  }
})();

/* Tách các thư viện lớn ra chunk riêng:
   trước đây toàn bộ firebase + three + pdf nằm trong 1 file index ~1,4 MB,
   khiến lần tải đầu chậm và mỗi lần sửa code là trình duyệt phải tải lại tất cả.
   Cách tách dưới đây chỉ chia theo gói, không đổi cách import của ứng dụng. */
const BIG_VENDORS = [
  /* React phải đứng đầu: nếu để mặc định, React bị "hút" vào chunk three
     (vì @react-three/fiber import React) khiến mọi trang phải tải three. */
  [/node_modules[\\/](react|react-dom|scheduler)[\\/]/, 'vendor-react'],
  [/node_modules[\\/](@firebase|firebase)[\\/]/, 'vendor-firebase'],
  [/node_modules[\\/]@supabase[\\/]/, 'vendor-supabase'],
  /* Không tách riêng `three`: khi tách, entry bị Rollup gắn import vào chunk three
     nên mọi trang phải tải ~950 kB. Để nguyên, three chỉ nằm trong chunk Lab3D (lazy). */
  /* Không tách riêng `pdf`: khi tách, trang chủ vẫn preload ~460 kB pdf
     dù chưa dùng tới. Để nguyên, pdf chỉ tải khi mở công cụ cần nó. */
  /* Không tách riêng `docx|jspdf|html2canvas|file-saver`: khi tách, dist/index.html
     tự gắn modulepreload ~995 kB lên trang chủ dù chỉ dùng lúc xuất đề Word/PDF. */
  [/node_modules[\\/](katex|mathjax)[\\/]/, 'vendor-math'],
  [/node_modules[\\/](framer-motion|gsap)[\\/]/, 'vendor-motion'],
];

/* Middleware chạy API /api/email-otp trực tiếp trong vite dev (không đóng gói vào client build) */
function devEmailOtpApiPlugin() {
  const loadServerEnv = () => {
    const merged = {};
    for (const file of ['.env', '.env.local']) {
      const p = path.resolve(process.cwd(), file);
      if (!fs.existsSync(p)) continue;
      try {
        for (const raw of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
          const line = raw.trim();
          if (!line || line.startsWith('#')) continue;
          const eq = line.indexOf('=');
          if (eq <= 0) continue;
          const k = line.slice(0, eq).trim();
          let v = line.slice(eq + 1).trim();
          if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
            v = v.slice(1, -1);
          }
          if (!k.startsWith('VITE_') && v) {
            merged[k] = merged[k] ? `${merged[k]},${v}` : v;
          }
        }
      } catch { /* ignore */ }
    }
    for (const [k, v] of Object.entries(merged)) {
      process.env[k] = v;
    }
  };

  return {
    name: 'dev-email-otp-api',
    configureServer(server) {
      server.middlewares.use('/api/email-otp', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          loadServerEnv();
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          req.body = Buffer.concat(chunks).toString('utf8');

          let statusCode = 200;
          const wrappedRes = {
            status(code) {
              statusCode = code;
              return wrappedRes;
            },
            json(payload) {
              res.statusCode = statusCode;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify(payload));
              return wrappedRes;
            },
          };

          // Cache-busting (?t=Date.now()) để Node ESM luôn nạp phiên bản mới nhất từ disk khi sửa code hoặc đổi key
          const apiFileUrl = `${pathToFileURL(path.resolve(process.cwd(), 'api/email-otp.js')).href}?t=${Date.now()}`;
          const mod = await import(/* @vite-ignore */ apiFileUrl);
          return await mod.default(req, wrappedRes);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ ok: false, message: err?.message || 'Lỗi server dev OTP' }));
        }
      });
      server.middlewares.use('/api/ai-chat', async (req, res, next) => {
        if (req.method !== 'POST' && req.method !== 'OPTIONS') return next();
        try {
          loadServerEnv();
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          req.body = Buffer.concat(chunks).toString('utf8');

          let statusCode = 200;
          const wrappedRes = {
            status(code) {
              statusCode = code;
              return wrappedRes;
            },
            json(payload) {
              res.statusCode = statusCode;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify(payload));
              return wrappedRes;
            },
          };

          const apiFileUrl = `${pathToFileURL(path.resolve(process.cwd(), 'api/ai-chat.js')).href}?t=${Date.now()}`;
          const mod = await import(/* @vite-ignore */ apiFileUrl);
          return await mod.default(req, wrappedRes);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ ok: false, error: err?.message || 'Lỗi server dev AI Chat' }));
        }
      });
      server.middlewares.use('/api/submit-exam', async (req, res, next) => {
        if (req.method !== 'POST' && req.method !== 'OPTIONS') return next();
        try {
          loadServerEnv();
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          req.body = Buffer.concat(chunks).toString('utf8');

          let statusCode = 200;
          const wrappedRes = {
            setHeader(k, v) {
              res.setHeader(k, v);
              return wrappedRes;
            },
            status(code) {
              statusCode = code;
              return wrappedRes;
            },
            json(payload) {
              res.statusCode = statusCode;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify(payload));
              return wrappedRes;
            },
          };

          const apiFileUrl = `${pathToFileURL(path.resolve(process.cwd(), 'api/submit-exam.js')).href}?t=${Date.now()}`;
          const mod = await import(/* @vite-ignore */ apiFileUrl);
          return await mod.default(req, wrappedRes);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ ok: false, error: err?.message || 'Lỗi server dev chấm thi' }));
        }
      });
      server.middlewares.use('/api/youtube-search', async (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'OPTIONS') return next();
        try {
          let statusCode = 200;
          const wrappedRes = {
            setHeader(k, v) {
              res.setHeader(k, v);
              return wrappedRes;
            },
            status(code) {
              statusCode = code;
              return wrappedRes;
            },
            json(payload) {
              res.statusCode = statusCode;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify(payload));
              return wrappedRes;
            },
          };

          const apiFileUrl = `${pathToFileURL(path.resolve(process.cwd(), 'api/youtube-search.js')).href}?t=${Date.now()}`;
          const mod = await import(/* @vite-ignore */ apiFileUrl);
          return await mod.default(req, wrappedRes);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ ok: false, results: [], error: err?.message || 'Lỗi server dev tìm YouTube' }));
        }
      });
    },
  };
}

/* Phục vụ thư mục tĩnh `baoelec/` tại đường dẫn `/baoelec/` cả trong `vite dev` lẫn copy vào `dist/baoelec/` khi `vite build` */
function baoelecPortalPlugin() {
  const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
  };

  return {
    name: 'baoelec-portal-plugin',
    configureServer(server) {
      server.middlewares.use('/baoelec', async (req, res, next) => {
        const fullUrl = req.url || '/';
        const [rawUrl, queryStr = ''] = fullUrl.split('?');
        // Để Vite xử lý các module import (?import, ?raw, ?url)
        if (/(^|&)(import|raw|url|inline)(&|=|$)/.test(queryStr)) {
          return next();
        }
        // Phục vụ trực tiếp React App cho toàn bộ route /baoelec/admin/*
        if (/^\/admin(\/|$)/.test(rawUrl)) {
          try {
            const rootHtmlPath = path.resolve(process.cwd(), 'index.html');
            const rawHtml = fs.readFileSync(rootHtmlPath, 'utf-8');
            const transformed = await server.transformIndexHtml(req.originalUrl || '/baoelec/admin/', rawHtml);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(transformed);
            return;
          } catch (err) {
            return next(err);
          }
        }
        if (req.originalUrl === '/baoelec') {
          res.statusCode = 302;
          res.setHeader('Location', '/baoelec/');
          res.end();
          return;
        }
        const relPath = rawUrl === '/' ? 'index.html' : rawUrl.replace(/^\/+/, '');
        const absFile = path.resolve(process.cwd(), 'baoelec', decodeURIComponent(relPath));
        const rootDir = path.resolve(process.cwd(), 'baoelec');
        if (!absFile.startsWith(rootDir)) return next();

        let target = absFile;
        if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
          target = path.join(target, 'index.html');
        }
        if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
          return next();
        }
        const ext = path.extname(target).toLowerCase();
        res.statusCode = 200;
        res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
        fs.createReadStream(target).pipe(res);
      });
    },
    closeBundle() {
      const srcDir = path.resolve(process.cwd(), 'baoelec');
      const outDir = path.resolve(process.cwd(), 'dist', 'baoelec');
      const adminDir = path.resolve(srcDir, 'admin');
      if (fs.existsSync(srcDir) && fs.existsSync(path.resolve(process.cwd(), 'dist'))) {
        fs.cpSync(srcDir, outDir, {
          recursive: true,
          force: true,
          filter: (s) => {
            const norm = path.resolve(s);
            return norm !== adminDir && !norm.startsWith(adminDir + path.sep);
          },
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), devEmailOtpApiPlugin(), baoelecPortalPlugin()],
  worker: {
    format: 'es',
  },
  optimizeDeps: {
    include: [
      '@casualoffice/docs',
      'yjs',
      'y-prosemirror',
      '@hocuspocus/provider',
      'y-websocket',
    ],
  },
  test: {
    css: true,
    server: {
      deps: {
        inline: [/@casualoffice/, /prosemirror/],
      },
    },
  },
  server: {
    watch: {
      ignored: ['**/báo cáo/**', '**/Tài liệu Sinh học Elec AI/**', '**/*.docx', '**/*.doc', '**/*.pdf', '**/*.rar', '**/*.zip'],
    },
  },
  build: {
    chunkSizeWarningLimit: 1800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          for (const [re, name] of BIG_VENDORS) {
            if (re.test(id)) return name;
          }
          return undefined;
        },
      },
    },
  },
});
