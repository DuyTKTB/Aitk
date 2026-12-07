import { describe, it, expect } from 'vitest';
import {
  evaluateUserPresence,
  formatPresenceLabel,
} from '../src/lib/presenceService.js';

describe('Realtime presenceService accuracy', () => {
  const NOW = 1_750_000_000_000;

  it('marks users with no RTDB session and no focus as offline (never fake green dot)', () => {
    const res = evaluateUserPresence(null, null, NOW);
    expect(res.online).toBe(false);
    expect(res.isFocusing).toBe(false);
    expect(res.status).toBe('offline');
    expect(res.label).toBe('Ngoại tuyến');
  });

  it('shows exact relative lastSeen when all sessions disconnected', () => {
    const res = evaluateUserPresence(
      { lastSeen: NOW - 8 * 60 * 1000, sessions: null },
      null,
      NOW
    );
    expect(res.online).toBe(false);
    expect(res.status).toBe('offline');
    expect(res.label).toBe('Hoạt động 8 phút trước');
  });

  it('marks user online when an active RTDB session heartbeat is fresh', () => {
    const res = evaluateUserPresence(
      {
        lastSeen: NOW - 25_000,
        sessions: {
          s_tab1: { at: NOW - 25_000, vis: 1 },
        },
      },
      null,
      NOW
    );
    expect(res.online).toBe(true);
    expect(res.status).toBe('online');
    expect(res.label).toBe('Đang hoạt động');
  });

  it('handles multi-tab sessions safely and expires orphaned crashed sessions', () => {
    // 1 tab chết từ 15 phút trước + 1 tab còn mở 20 giây trước -> vẫn online
    const multi = evaluateUserPresence(
      {
        lastSeen: NOW - 20_000,
        sessions: {
          s_crashed: { at: NOW - 15 * 60 * 1000, vis: 1 },
          s_alive: { at: NOW - 20_000, vis: 1 },
        },
      },
      null,
      NOW
    );
    expect(multi.online).toBe(true);
    expect(multi.status).toBe('online');

    // Chỉ còn tab mồ côi đã chết 10 phút -> tự chuyển offline
    const staleOnly = evaluateUserPresence(
      {
        lastSeen: NOW - 10 * 60 * 1000,
        sessions: {
          s_crashed: { at: NOW - 10 * 60 * 1000, vis: 1 },
        },
      },
      null,
      NOW
    );
    expect(staleOnly.online).toBe(false);
    expect(staleOnly.label).toBe('Hoạt động 10 phút trước');
  });

  it('distinguishes active Focus session from stopped Focus session', () => {
    const activeFocus = evaluateUserPresence(
      null,
      { active: true, lastPingAt: NOW - 40_000, task: 'Giải đề Vật lí' },
      NOW
    );
    expect(activeFocus.online).toBe(true);
    expect(activeFocus.isFocusing).toBe(true);
    expect(activeFocus.status).toBe('focusing');
    expect(activeFocus.label).toBe('Đang tập trung');

    // Đã bấm dừng phiên tập trung (active: false) dù lastPingAt mới 20s trước -> KHÔNG báo online ảo
    const stoppedFocus = evaluateUserPresence(
      null,
      { active: false, lastPingAt: NOW - 20_000 },
      NOW
    );
    expect(stoppedFocus.online).toBe(false);
    expect(stoppedFocus.isFocusing).toBe(false);
    expect(stoppedFocus.label).toBe('Vừa hoạt động');
  });

  it('formats Vietnamese relative labels cleanly', () => {
    expect(formatPresenceLabel({ online: false, isFocusing: false, lastSeenAt: NOW - 3 * 3600 * 1000, nowMs: NOW }))
      .toBe('Hoạt động 3 giờ trước');
    expect(formatPresenceLabel({ online: false, isFocusing: false, lastSeenAt: NOW - 2 * 86400 * 1000, nowMs: NOW }))
      .toBe('Hoạt động 2 ngày trước');
    expect(formatPresenceLabel({ online: false, isFocusing: false, lastSeenAt: NOW - 15 * 86400 * 1000, nowMs: NOW }))
      .toBe('Ngoại tuyến');
  });
});
