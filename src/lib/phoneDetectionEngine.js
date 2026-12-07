/* ============================================================
   phoneDetectionEngine.js — Lõi nhận diện điện thoại & tối ưu hiệu năng đa thiết bị
   ------------------------------------------------------------
   Thiết kế hướng 2 mục tiêu đồng thời:
     1. MƯỢT TRÊN CẢ ĐIỆN THOẠI LẪN MÁY TÍNH:
        • Phân tầng phần cứng thực (CPU/RAM/Touch), KHÔNG tắt AI chỉ vì cửa sổ hẹp
        • Đo thời gian suy luận thực tế (EMA latency) để tự điều chỉnh nhịp quét
        • Chạy xen kẽ (staggered time-slicing): Face / Object / Hand không bao giờ
          chạy dồn cùng 1 nhịp đồng bộ gây đơ thao tác cuộn/chọn đáp án
     2. PHÁT HIỆN CHUẨN (GIẢM BỎ LỌT & CHỐNG BÁO OAN):
        • Cửa sổ trượt tích lũy điểm tin cậy (Sliding Window + Decay) thay cho
          đếm 3 lần liên tiếp cứng (rớt 1 frame mờ không bị mất dấu)
        • Chế độ Burst Verify: vừa thấy dấu hiệu nghi ngờ → tăng tốc quét xác minh
          ngay trong 1.0 – 1.8 giây (thay vì 4–6 giây như cũ)
        • ROI Crop Zoom: phóng to vùng quanh tay / vật nghi vấn để xác minh điện
          thoại nhỏ, cầm nghiêng hoặc để xa camera
        • Bộ lọc hình học & chống báo oan máy tính Casio (tĩnh ở sát mép dưới)
        • Đa tín hiệu: Object + Hand (2 tay nhắn tin / giơ chụp đề, lọc chống cằm)
          + Gaze nhìn xuống + Screen Glow (ánh sáng xanh màn hình hắt lên mặt)
   ============================================================ */

export const MODEL_TIERS = {
  desktop: {
    id: 'desktop',
    // EfficientDet-Lite2 INT8 (448x448, mAP ~33.9%, chỉ chạy GPU ~185ms) → fallback Lite0 INT8 (GPU ~80ms / CPU ~180ms) → Lite0 FP16
    objectModels: [
      { path: '/models/efficientdet_lite2_int8.tflite', delegates: ['GPU'] },
      { path: '/models/efficientdet_lite0_int8.tflite', delegates: ['GPU', 'CPU'] },
      { path: '/models/efficientdet_lite0.tflite', delegates: ['GPU', 'CPU'] },
    ],
    baseFaceMs: 750,
    baseObjMs: 900,
    burstObjMs: 420,
    baseHandMs: 950,
    minYieldMs: 140,
    allowRoiZoom: true,
    allowHand: true,
    videoConstraints: {
      width: { ideal: 640, max: 640 },
      height: { ideal: 480, max: 480 },
      frameRate: { ideal: 15, max: 20 },
      facingMode: 'user',
    },
  },
  mobile: {
    id: 'mobile',
    // EfficientDet-Lite0 INT8 (4.6MB, 320x320: GPU ~80ms, CPU ~180ms — nhanh gấp 2.3x bản FP16 cũ!)
    objectModels: [
      { path: '/models/efficientdet_lite0_int8.tflite', delegates: ['GPU', 'CPU'] },
      { path: '/models/efficientdet_lite0.tflite', delegates: ['GPU', 'CPU'] },
    ],
    baseFaceMs: 1050,
    baseObjMs: 1350,
    burstObjMs: 560,
    baseHandMs: 1800,
    minYieldMs: 200,
    allowRoiZoom: true, // chỉ chạy khi có hit mập mờ (0.26..0.54) để tiết kiệm CPU
    allowHand: true,
    videoConstraints: {
      width: { ideal: 360, max: 480 },
      height: { ideal: 270, max: 360 },
      frameRate: { ideal: 12, max: 15 },
      facingMode: 'user',
    },
  },
  lowend: {
    id: 'lowend',
    objectModels: [
      { path: '/models/efficientdet_lite0_int8.tflite', delegates: ['GPU', 'CPU'] },
      { path: '/models/efficientdet_lite0.tflite', delegates: ['GPU', 'CPU'] },
    ],
    baseFaceMs: 1300,
    baseObjMs: 1900,
    burstObjMs: 750,
    baseHandMs: 2600,
    minYieldMs: 260,
    allowRoiZoom: false,
    allowHand: false, // máy quá yếu ưu tiên Face + Object (điện thoại thật), bỏ Hand để chống lag
    videoConstraints: {
      width: { ideal: 320, max: 360 },
      height: { ideal: 240, max: 270 },
      frameRate: { ideal: 10, max: 12 },
      facingMode: 'user',
    },
  },
};

/**
 * Xác định tầng phần cứng dựa trên thiết bị thật (UA / pointer / CPU / RAM).
 * KHÔNG dùng `window.innerWidth <= 900` làm điều kiện tắt AI vì desktop có thể
 * mở cửa sổ nhỏ lúc đầu trước khi vào fullscreen.
 */
export function detectHardwareTier(env = null) {
  const nav = env?.navigator ?? (typeof navigator !== 'undefined' ? navigator : null);
  const win = env?.window ?? (typeof window !== 'undefined' ? window : null);
  const ua = String(nav?.userAgent || '');
  const isTouchUA = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const isCoarsePointer = Boolean(win?.matchMedia?.('(pointer: coarse)')?.matches);
  const isMobileDevice = isTouchUA || (isCoarsePointer && (win?.screen?.width || 1024) <= 1024);

  const cores = Number(nav?.hardwareConcurrency) || (isMobileDevice ? 6 : 8);
  const mem = Number(nav?.deviceMemory) || (isMobileDevice ? 4 : 8);

  if (cores <= 2 || mem <= 2) return MODEL_TIERS.lowend;
  if (isMobileDevice) {
    // Máy điện thoại quá cũ (<= 4 core & <= 3GB RAM) → lowend; smartphone/iPad hiện đại → mobile mượt
    if (cores <= 4 && mem <= 3) return MODEL_TIERS.lowend;
    return MODEL_TIERS.mobile;
  }
  // Laptop phổ thông 4 core / 4GB RAM → dùng tier mobile (lite0_int8 nhẹ 4.6MB) để cực mượt mà vẫn bắt điện thoại thật
  if (cores <= 4 && mem <= 4) return MODEL_TIERS.mobile;
  return MODEL_TIERS.desktop;
}

/**
 * Bộ điều phối ngân sách hiệu năng động (Adaptive Latency Budget):
 * Đo tốc độ chạy thực tế của từng model và tự động giãn nhịp nếu máy nóng/lag,
 * tuyệt đối không gây treo giao diện làm bài trên điện thoại lẫn máy tính yếu.
 */
export class AdaptiveBudgetController {
  constructor(tier = MODEL_TIERS.desktop) {
    this.tier = tier;
    this.emaFaceMs = 25;
    this.emaObjMs = 45;
    this.emaHandMs = 35;
    this.slowObjStreak = 0;
    this.slowHandStreak = 0;
    this.objectPaused = false;
    this.handPaused = !tier.allowHand;
  }

  recordLatency(kind, ms) {
    if (!Number.isFinite(ms) || ms < 0) return;
    const clamped = Math.min(ms, 2500);
    const alpha = 0.28;
    if (kind === 'face') {
      this.emaFaceMs = this.emaFaceMs * (1 - alpha) + clamped * alpha;
    } else if (kind === 'object') {
      this.emaObjMs = this.emaObjMs * (1 - alpha) + clamped * alpha;
      if (clamped > 650) {
        this.slowObjStreak += 1;
        if (this.slowObjStreak >= 5) this.objectPaused = true;
      } else {
        this.slowObjStreak = Math.max(0, this.slowObjStreak - 1);
      }
    } else if (kind === 'hand') {
      this.emaHandMs = this.emaHandMs * (1 - alpha) + clamped * alpha;
      if (clamped > 320) {
        this.slowHandStreak += 1;
        if (this.slowHandStreak >= 4) this.handPaused = true;
      } else {
        this.slowHandStreak = Math.max(0, this.slowHandStreak - 1);
      }
    }
  }

  getFaceIntervalMs() {
    const base = this.tier.baseFaceMs;
    if (this.emaFaceMs > 180) return Math.round(base * 1.5);
    if (this.emaFaceMs > 100) return Math.round(base * 1.25);
    return base;
  }

  getObjectIntervalMs(inBurst = false) {
    if (this.objectPaused) return Infinity;
    const base = inBurst ? this.tier.burstObjMs : this.tier.baseObjMs;
    if (this.emaObjMs > 320) return Math.round(base * 1.85);
    if (this.emaObjMs > 170) return Math.round(base * 1.35);
    return base;
  }

  getHandIntervalMs() {
    if (this.handPaused) return Infinity;
    const base = this.tier.baseHandMs;
    if (this.emaHandMs > 180) return Math.round(base * 1.6);
    return base;
  }

  canUseRoiZoom() {
    if (this.objectPaused || !this.tier.allowRoiZoom) return false;
    return this.emaObjMs < 260;
  }

  getYieldGapMs(lastWorkMs = 0) {
    // Luôn nhường main thread tối thiểu ~3x thời gian suy luận để giữ thao tác 60fps
    return Math.max(this.tier.minYieldMs, Math.min(550, Math.round(lastWorkMs * 2.6)));
  }

  snapshot() {
    return {
      tier: this.tier.id,
      emaFaceMs: Math.round(this.emaFaceMs),
      emaObjMs: Math.round(this.emaObjMs),
      emaHandMs: Math.round(this.emaHandMs),
      objectPaused: this.objectPaused,
      handPaused: this.handPaused,
    };
  }
}

/* ============================================================
   PHÂN TÍCH HÌNH HỌC, LỌC VẬT THỂ & ROI CROP ZOOM
   ============================================================ */

function normalizeBbox(bb, videoW, videoH) {
  if (!bb || !videoW || !videoH) return null;
  const x0 = Math.max(0, Math.min(1, (bb.originX || 0) / videoW));
  const y0 = Math.max(0, Math.min(1, (bb.originY || 0) / videoH));
  const w = Math.max(0, Math.min(1 - x0, (bb.width || 0) / videoW));
  const h = Math.max(0, Math.min(1 - y0, (bb.height || 0) / videoH));
  return {
    x0,
    y0,
    x1: x0 + w,
    y1: y0 + h,
    w,
    h,
    cx: x0 + w / 2,
    cy: y0 + h / 2,
    area: w * h,
    pixelW: bb.width || 0,
    pixelH: bb.height || 0,
  };
}

function boxDistance(a, b) {
  if (!a || !b) return 1;
  const dx = Math.max(0, Math.max(a.x0 - b.x1, b.x0 - a.x1));
  const dy = Math.max(0, Math.max(a.y0 - b.y1, b.y0 - a.y1));
  return Math.hypot(dx, dy);
}

export function handBoundingBox(hand) {
  if (!Array.isArray(hand) || !hand.length) return null;
  let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
  for (const p of hand) {
    if (p.x < x0) x0 = p.x;
    if (p.x > x1) x1 = p.x;
    if (p.y < y0) y0 = p.y;
    if (p.y > y1) y1 = p.y;
  }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

/**
 * Kiểm tra bounding box có hình học hợp lý của 1 chiếc điện thoại cầm tay hay không.
 * Loại bỏ nhiễu siêu nhỏ và nền giả (cánh cửa / màn hình phụ quá lớn > 48% khung hình).
 */
export function isPlausiblePhoneBox(box) {
  if (!box) return false;
  if (box.area < 0.0035 || box.area > 0.48) return false;
  if (box.pixelW > 0 && box.pixelH > 0 && Math.max(box.pixelW, box.pixelH) < 16) return false;
  const aspect = box.w / (box.h || 1e-6);
  // Điện thoại đứng (~0.45..0.65), nghiêng (~0.7..1.4), nằm ngang (~1.5..2.4); nới biên cho góc chụp chéo
  if (aspect < 0.24 || aspect > 3.6) return false;
  return true;
}

/**
 * Chấm điểm danh sách detections từ MediaPipe ObjectDetector (có hỗ trợ cell phone + remote).
 * Trả về ứng viên tốt nhất cùng ngữ cảnh (gần tay, gần mặt, có cần ROI zoom không).
 */
export function evaluateObjectDetections(detections, videoW, videoH, context = {}) {
  const { hands = [], faceBox = null, gazeDown = false, screenGlow = false } = context;
  const handBoxes = (Array.isArray(hands) ? hands : []).map(handBoundingBox).filter(Boolean);

  let best = null;

  for (const det of detections || []) {
    const box = normalizeBbox(det?.boundingBox, videoW, videoH);
    if (!isPlausiblePhoneBox(box)) continue;

    for (const cat of det?.categories || []) {
      const label = String(cat?.categoryName || '').toLowerCase();
      const rawScore = Number(cat?.score) || 0;
      if (label !== 'cell phone' && label !== 'remote') continue;
      if (label === 'cell phone' && rawScore < 0.24) continue;
      if (label === 'remote' && rawScore < 0.38) continue;

      const nearHand = handBoxes.some((hb) => boxDistance(box, hb) < 0.14);
      const nearFace = faceBox ? boxDistance(box, faceBox) < 0.22 : false;
      const inLowerDeskEdge = box.cy > 0.84 && !nearHand && !nearFace;

      // Hiệu chỉnh ngữ cảnh:
      // - 'remote' chỉ có ý nghĩa khi có tay cầm / nhìn xuống / ánh sáng màn hình (tránh báo oan điều khiển TV/điều hòa trên tường)
      let effectiveScore = rawScore;
      if (label === 'remote') {
        if (!nearHand && !gazeDown && !screenGlow) continue;
        // Giảm trọng số so với cell phone trực tiếp; ROI zoom sẽ quyết định xem thực chất có phải cell phone không
        effectiveScore = rawScore * 0.78;
      }

      if (nearHand) effectiveScore += 0.06;
      if (gazeDown) effectiveScore += 0.04;
      if (screenGlow) effectiveScore += 0.05;

      // Chống báo oan máy tính Casio nằm yên ở sát mép đáy khung hình với độ tự tin thấp
      if (inLowerDeskEdge && rawScore < 0.50 && !screenGlow) {
        effectiveScore *= 0.78;
      }

      effectiveScore = Math.min(0.99, effectiveScore);

      if (!best || effectiveScore > best.effectiveScore) {
        best = {
          label,
          rawScore,
          effectiveScore,
          box,
          nearHand,
          nearFace,
          needsRoiVerify:
            (label === 'cell phone' && rawScore >= 0.24 && rawScore < 0.58) ||
            (label === 'remote' && rawScore >= 0.38),
        };
      }
    }
  }

  return best;
}

/**
 * Tính vùng crop vuông có padding quanh vật nghi vấn (hoặc quanh bàn tay) để phóng to cho ROI Zoom.
 * Trả về tọa độ pixel `{ sx, sy, sw, sh }` trên video gốc.
 */
export function computeRoiCrop(normBox, videoW, videoH, padFactor = 1.65) {
  if (!normBox || !videoW || !videoH) return null;
  const cx = normBox.cx * videoW;
  const cy = normBox.cy * videoH;
  const side = Math.max(
    Math.min(videoW, videoH) * 0.42,
    Math.max(normBox.w * videoW, normBox.h * videoH) * padFactor
  );
  const clampedSide = Math.min(side, Math.min(videoW, videoH));
  let sx = Math.round(cx - clampedSide / 2);
  let sy = Math.round(cy - clampedSide / 2);
  const sw = Math.round(clampedSide);
  const sh = Math.round(clampedSide);

  if (sx < 0) sx = 0;
  if (sy < 0) sy = 0;
  if (sx + sw > videoW) sx = Math.max(0, videoW - sw);
  if (sy + sh > videoH) sy = Math.max(0, videoH - sh);

  if (sw < 48 || sh < 48) return null;
  return { sx, sy, sw, sh };
}

/**
 * Quy đổi kết quả detection trên ảnh ROI (kích thước roiSize × roiSize) ngược về tọa độ chuẩn [0..1] của video gốc.
 */
export function remapRoiDetection(roiDet, crop, roiSize, videoW, videoH) {
  if (!roiDet?.box || !crop || !roiSize || !videoW || !videoH) return null;
  const scaleX = crop.sw / roiSize;
  const scaleY = crop.sh / roiSize;
  const origX = crop.sx + (roiDet.box.x0 * roiSize) * scaleX;
  const origY = crop.sy + (roiDet.box.y0 * roiSize) * scaleY;
  const origW = (roiDet.box.w * roiSize) * scaleX;
  const origH = (roiDet.box.h * roiSize) * scaleY;
  const box = normalizeBbox({ originX: origX, originY: origY, width: origW, height: origH }, videoW, videoH);
  if (!isPlausiblePhoneBox(box)) return null;
  return { ...roiDet, box, roiVerified: true };
}

/* ============================================================
   BỘ TÍCH LŨY BẰNG CHỨNG CỬA SỔ TRƯỢT (SLIDING WINDOW + BURST)
   ============================================================ */

export class PhoneEvidenceTracker {
  constructor({ windowMs = 4500, burstMs = 2600, triggerThreshold = 1.0 } = {}) {
    this.windowMs = windowMs;
    this.burstMs = burstMs;
    this.triggerThreshold = triggerThreshold;
    this.events = []; // [{ at, weight, score, label, box, roiVerified }]
    this.burstUntil = 0;
    this.lastStaticPos = null;
    this.staticCount = 0;
  }

  reset() {
    this.events = [];
    this.burstUntil = 0;
    this.lastStaticPos = null;
    this.staticCount = 0;
  }

  isInBurst(nowMs) {
    return nowMs < this.burstUntil;
  }

  /**
   * Ghi nhận 1 lần quét ObjectDetector (candidate = null nếu frame đó không thấy gì).
   * Trả về `{ triggered, totalWeight, hits, best, inBurst }`.
   */
  pushObservation(nowMs, candidate, { gazeDown = false, handPhonePosture = false, screenGlow = false } = {}) {
    // Dọn các mẫu cũ hơn windowMs
    const cutoff = nowMs - this.windowMs;
    this.events = this.events.filter((e) => e.at >= cutoff);

    if (!candidate) {
      // Không xóa trắng về 0 ngay khi rớt 1 frame mờ! Chỉ giảm nhẹ trọng số hiện tại để không bị đứt mạch oan
      for (const e of this.events) {
        e.weight *= 0.84;
      }
      this.events = this.events.filter((e) => e.weight >= 0.08);
      return {
        triggered: false,
        totalWeight: this._sumWeight(nowMs),
        hits: this.events.length,
        best: null,
        inBurst: this.isInBurst(nowMs),
      };
    }

    // Theo dõi vật tĩnh đứng im 1 chỗ ở sát đáy (Casio để bàn không nhúc nhích)
    if (this.lastStaticPos && candidate.box) {
      const moved = Math.hypot(
        candidate.box.cx - this.lastStaticPos.cx,
        candidate.box.cy - this.lastStaticPos.cy
      );
      if (moved < 0.015 && candidate.box.cy > 0.82 && !candidate.nearHand) {
        this.staticCount += 1;
      } else {
        this.staticCount = 0;
      }
    }
    this.lastStaticPos = candidate.box ? { cx: candidate.box.cx, cy: candidate.box.cy } : null;

    // Bật burst mode ngay khi có dấu hiệu khả nghi để xác minh trong ~1.0–1.8 giây
    if (candidate.effectiveScore >= 0.28) {
      this.burstUntil = Math.max(this.burstUntil, nowMs + this.burstMs);
    }

    let weight = 0;
    const isDirectPhone = candidate.label === 'cell phone';
    const eff = candidate.effectiveScore;

    if (isDirectPhone) {
      if (eff >= 0.65 || (candidate.roiVerified && eff >= 0.56)) {
        weight = 0.58; // 2 hit liên tiếp (~0.8–1.3s) là đủ báo chắc chắn!
      } else if (eff >= 0.45) {
        weight = 0.38; // 3 hit trong 4.5s (chịu được 1 frame trượt)
      } else if (eff >= 0.32 && (candidate.nearHand || gazeDown || handPhonePosture || screenGlow || candidate.roiVerified)) {
        weight = 0.28; // điểm thấp hơn cần ngữ cảnh đi kèm
      } else if (eff >= 0.34) {
        weight = 0.22;
      }
    } else if (candidate.label === 'remote') {
      // 'remote' không tự bắn đơn lẻ nhanh được, chỉ cộng điểm khi đi cùng tay/mắt nhìn xuống/screen glow
      if (eff >= 0.40 && (candidate.nearHand || (gazeDown && (handPhonePosture || screenGlow)))) {
        weight = 0.26;
      }
    }

    // Thưởng nhỏ nếu đồng thời có đa tín hiệu (gaze nhìn xuống + tư thế cầm điện thoại)
    if (weight > 0) {
      if (candidate.nearHand && gazeDown) weight += 0.07;
      if (handPhonePosture && isDirectPhone) weight += 0.06;
      if (screenGlow && gazeDown) weight += 0.05;
      // Giảm điểm nếu là vật tĩnh bất động sát đáy góc máy + score thấp (rất giống máy tính Casio trên bàn)
      if (this.staticCount >= 3 && candidate.rawScore < 0.52 && !candidate.nearHand && !screenGlow) {
        weight *= 0.6;
      }

      this.events.push({
        at: nowMs,
        weight,
        rawScore: candidate.rawScore,
        effectiveScore: eff,
        label: candidate.label,
        box: candidate.box,
        roiVerified: Boolean(candidate.roiVerified),
        nearHand: Boolean(candidate.nearHand),
      });
    }

    const totalWeight = this._sumWeight(nowMs);
    // Yêu cầu tối thiểu 2 frame xác nhận (không bao giờ báo oan từ 1 frame nhiễu đơn lẻ)
    // VÀ ít nhất 1 hit là 'cell phone' thực sự (trừ khi remote + tay + nhìn xuống ≥ 4 hit liên tiếp)
    const directPhoneHits = this.events.filter((e) => e.label === 'cell phone').length;
    const triggered =
      totalWeight >= this.triggerThreshold &&
      this.events.length >= 2 &&
      (directPhoneHits >= 1 || (this.events.length >= 4 && gazeDown && handPhonePosture));

    let best = null;
    if (this.events.length > 0) {
      best = this.events.reduce((a, b) => (b.effectiveScore > a.effectiveScore ? b : a), this.events[0]);
    }

    if (triggered) {
      this.reset();
    }

    return {
      triggered,
      totalWeight: Number(totalWeight.toFixed(2)),
      hits: this.events.length,
      best,
      inBurst: this.isInBurst(nowMs),
    };
  }

  _sumWeight(nowMs) {
    let sum = 0;
    for (const e of this.events) {
      const age = Math.max(0, nowMs - e.at);
      // Suy giảm tuyến tính nhẹ theo thời gian trong cửa sổ 4.5s
      const freshness = Math.max(0.45, 1 - age / (this.windowMs * 1.35));
      sum += e.weight * freshness;
    }
    return sum;
  }
}

/* ============================================================
   PHÂN TÍCH ÁNH SÁNG MÀN HÌNH (SCREEN GLOW) SIÊU NHẸ (0.1ms)
   ============================================================ */

/**
 * Phát hiện ánh sáng màn hình điện thoại hắt ngược lên vùng dưới mặt/cằm
 * khi học sinh giấu điện thoại ngay dưới tầm camera.
 * Chạy trực tiếp trên mảng RGBA 24×18 sẵn có của `analyzeFrameLiveness` → chi phí ~0.1ms!
 */
export function analyzeScreenGlow(rgbaData, w, h, probeState) {
  if (!rgbaData || !w || !h) return { glow: false, ratio: 0 };
  const midRow = Math.floor(h * 0.55);
  let topBlue = 0, topLuma = 0, topN = 0;
  let botBlue = 0, botLuma = 0, botN = 0;

  for (let row = 0; row < h; row++) {
    for (let col = Math.floor(w * 0.2); col < Math.ceil(w * 0.8); col++) {
      const i = (row * w + col) * 4;
      const r = rgbaData[i];
      const g = rgbaData[i + 1];
      const b = rgbaData[i + 2];
      const y = 0.299 * r + 0.587 * g + 0.114 * b;
      const blueExcess = b - (r + g) * 0.5;
      if (row < midRow) {
        topLuma += y;
        topBlue += blueExcess;
        topN++;
      } else {
        botLuma += y;
        botBlue += blueExcess;
        botN++;
      }
    }
  }

  if (!topN || !botN) return { glow: false, ratio: 0 };
  const topMean = topLuma / topN;
  const botMean = botLuma / botN;
  const botBlueDiff = (botBlue / botN) - (topBlue / topN);
  const lumaBoost = botMean - topMean;

  // Hiệu chuẩn đường nền chậm khi phòng bình thường
  if (probeState) {
    if (probeState.baseBotBoost == null) {
      probeState.baseBotBoost = lumaBoost;
      probeState.baseBlueDiff = botBlueDiff;
    } else {
      probeState.baseBotBoost = probeState.baseBotBoost * 0.96 + lumaBoost * 0.04;
      probeState.baseBlueDiff = probeState.baseBlueDiff * 0.96 + botBlueDiff * 0.04;
    }
  }

  const deltaLuma = probeState ? lumaBoost - probeState.baseBotBoost : lumaBoost;
  const deltaBlue = probeState ? botBlueDiff - probeState.baseBlueDiff : botBlueDiff;
  // Vùng cằm/ngực bỗng sáng vọt lên kèm sắc xanh đặc trưng của màn hình LED/OLED
  const glow = (deltaLuma > 14 && deltaBlue > 4.5) || (deltaLuma > 22 && botMean > 95);
  return { glow, deltaLuma: Number(deltaLuma.toFixed(1)), deltaBlue: Number(deltaBlue.toFixed(1)) };
}

/* ============================================================
   VẼ KHUNG ĐỎ BẰNG CHỨNG LÊN SNAPSHOT CHO GIÁO VIÊN XEM NHANH
   ============================================================ */

export function drawPhoneEvidenceOverlay(ctx, canvasW, canvasH, meta = null) {
  const box = meta?.bbox || meta?.box;
  if (!ctx || !box || !canvasW || !canvasH) return;
  const x = Math.max(2, Math.round(box.x0 * canvasW));
  const y = Math.max(2, Math.round(box.y0 * canvasH));
  const bw = Math.max(12, Math.round(box.w * canvasW));
  const bh = Math.max(12, Math.round(box.h * canvasH));

  ctx.save();
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = Math.max(2, Math.round(canvasW / 140));
  ctx.strokeRect(x, y, bw, bh);

  const pct = Math.round((meta?.score || meta?.effectiveScore || 0) * 100);
  const tag = pct > 0 ? `PHONE ${pct}%` : 'PHONE';
  ctx.font = `bold ${Math.max(10, Math.round(canvasW / 28))}px sans-serif`;
  const tw = ctx.measureText(tag).width + 8;
  const th = Math.max(14, Math.round(canvasW / 20));
  const ty = y > th + 2 ? y - th - 2 : y + 2;
  ctx.fillStyle = 'rgba(239, 68, 68, 0.92)';
  ctx.fillRect(x, ty, tw, th);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(tag, x + 4, ty + th - 4);
  ctx.restore();
}
