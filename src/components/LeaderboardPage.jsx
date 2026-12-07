/* ============================================================================
   LeaderboardPage.jsx — Trang Bảng Xếp Hạng Chuẩn Thực Tế ELEC AI (V6)
   Sử dụng ElecLeaderboardShowcase đồng bộ với Trang chủ + Modal Đấu 1v1 / Phòng tự học / Cửa hàng
   ============================================================================ */
import { useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import ElecLeaderboardShowcase from './ElecLeaderboardShowcase.jsx';
import SpeedDuelModal from './SpeedDuelModal.jsx';
import SquadStudyRoomModal from './SquadStudyRoomModal.jsx';
import RewardShopModal from './RewardShopModal.jsx';
import { getUserAspirationsState } from '../lib/aspirationService.js';
import { loadTargetUniversity } from '../lib/studentAnalytics.js';
import '../styles/leaderboard-page.css';
import '../styles/student-v9-upgrades.css';

export default function LeaderboardPage() {
  const { user } = useAuth();
  const uid = user?.uid || 'guest';

  const [duelOpen, setDuelOpen] = useState(false);
  const [duelTick, setDuelTick] = useState(0);
  const [squadRoomOpen, setSquadRoomOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);

  const squadInfo = useMemo(() => {
    const pinned = loadTargetUniversity(uid);
    if (pinned && (pinned.code || pinned.uni)) {
      return {
        code: String(pinned.code || 'ELEC').toUpperCase(),
        uni: pinned.uni || 'Quân đoàn ELEC AI',
      };
    }
    const aspState = getUserAspirationsState(uid);
    const activeAsp =
      aspState?.aspirations?.find((a) => a.id === aspState.activeAspirationId) ||
      aspState?.aspirations?.[0];
    if (activeAsp?.school) {
      return {
        code: String(activeAsp.school.code || 'ELEC').toUpperCase(),
        uni: activeAsp.school.name || 'Quân đoàn ELEC AI',
      };
    }
    return { code: 'ELEC', uni: 'Quân đoàn ELEC AI' };
  }, [uid, duelTick]);

  return (
    <div className="lb-page">
      <div className="lb-container" style={{ maxWidth: 1120 }}>
        <ElecLeaderboardShowcase
          embedded={false}
          initialTab="global"
          duelTick={duelTick}
          onOpenDuel={() => setDuelOpen(true)}
          onOpenSquadRoom={() => setSquadRoomOpen(true)}
          onOpenShop={() => setShopOpen(true)}
        />
      </div>

      <SpeedDuelModal
        open={duelOpen}
        uid={uid}
        onClose={() => {
          setDuelOpen(false);
          setDuelTick((t) => t + 1);
        }}
      />

      <SquadStudyRoomModal
        open={squadRoomOpen}
        onClose={() => setSquadRoomOpen(false)}
        squadCode={squadInfo.code}
        squadUni={squadInfo.uni}
        memberCount={1}
        userName={user?.displayName || 'Bạn'}
      />

      <RewardShopModal
        open={shopOpen}
        onClose={() => setShopOpen(false)}
        uid={uid}
        displayName={user?.displayName || 'Học sinh ELEC AI'}
      />
    </div>
  );
}
