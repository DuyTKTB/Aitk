import { describe, it, expect, vi } from 'vitest';

vi.mock('../src/lib/firebase.js', () => ({
  rtdb: null,
  db: {},
}));

import {
  isProctorRtdbReady,
  initProctorRtdbSession,
  readProctorRtdbMediaOnce,
  cleanupProctorRtdbSession,
  uploadThumbnailRtdb,
  uploadBurstRtdb,
  writePresenceRtdb,
  listenProctorRtdbMedia,
  listenProctorRtdbPresence,
  startStudentWebRTCResponder,
  connectTeacherWebRTCStream,
} from '../src/lib/proctorRtdb.js';

describe('proctorRtdb graceful fallback when RTDB unavailable', () => {
  it('reports not ready and returns false/noop safely', async () => {
    expect(isProctorRtdbReady()).toBe(false);
    expect(await initProctorRtdbSession({ sessionId: 's1', teacherId: 't1' })).toBe(false);
    const archived = await readProctorRtdbMediaOnce('s1');
    expect(archived).toBeInstanceOf(Map);
    expect(archived.size).toBe(0);
    await expect(cleanupProctorRtdbSession('s1')).resolves.toBeUndefined();
    expect(await uploadThumbnailRtdb({ sessionId: 's1', studentId: 'u1', dataUrl: 'data:image/jpeg;base64,abc' })).toBe(false);
    expect(await uploadBurstRtdb({ sessionId: 's1', studentId: 'u1', frames: ['data:image/jpeg;base64,abc'] })).toBe(false);
    expect(await writePresenceRtdb({ sessionId: 's1', studentId: 'u1', currentQuestion: 2, answered: 1 })).toBe(false);

    const unsubMedia = listenProctorRtdbMedia('s1', () => {});
    const unsubPres = listenProctorRtdbPresence('s1', () => {});
    expect(typeof unsubMedia).toBe('function');
    expect(typeof unsubPres).toBe('function');
    unsubMedia();
    unsubPres();
  });

  it('triggers fallback state immediately for WebRTC when RTDB or RTCPeerConnection unavailable', () => {
    const stopStudent = startStudentWebRTCResponder({
      sessionId: 's1',
      studentId: 'u1',
      getStream: () => null,
    });
    expect(typeof stopStudent).toBe('function');
    stopStudent();

    const states = [];
    const stopTeacher = connectTeacherWebRTCStream({
      sessionId: 's1',
      studentId: 'u1',
      teacherId: 't1',
      onState: (st) => states.push(st),
    });
    expect(states).toContain('fallback');
    expect(typeof stopTeacher).toBe('function');
    stopTeacher();
  });
});
