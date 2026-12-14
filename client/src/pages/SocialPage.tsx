import React, { useEffect, useState } from 'react';
import { Eye, Medal, Trophy, Tv } from 'lucide-react';
import { BoardTheme } from '../types/chess';
import { ChessBoard } from '../components/ChessBoard';

interface LiveGameSummary {
  roomId: string;
  white: string;
  black: string;
  whiteElo: number;
  blackElo: number;
  fen: string;
  movesCount: number;
}

interface LeaderboardEntry {
  username: string;
  blitz: number;
  wins: number;
  losses: number;
  draws: number;
}

interface SocialPageProps {
  theme: BoardTheme;
  serverConnected: boolean;
}

export const SocialPage: React.FC<SocialPageProps> = ({ theme, serverConnected }) => {
  const [liveGames, setLiveGames] = useState<LiveGameSummary[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [spectating, setSpectating] = useState<LiveGameSummary | null>(null);

  useEffect(() => {
    if (!serverConnected) return;
    const apiBase = (import.meta.env.VITE_SOCKET_URL as string | undefined) || '';
    const fetchSocial = async () => {
      try {
        const [gamesRes, lbRes] = await Promise.all([
          fetch(`${apiBase}/api/live-games`),
          fetch(`${apiBase}/api/leaderboard`),
        ]);
        if (gamesRes.ok) {
          const gData = await gamesRes.json();
          setLiveGames(gData);
        }
        if (lbRes.ok) {
          const lData = await lbRes.json();
          if (Array.isArray(lData)) setLeaderboard(lData);
        }
      } catch {
        // ignore
      }
    };
    fetchSocial();
    const interval = setInterval(fetchSocial, 5000);
    return () => clearInterval(interval);
  }, [serverConnected]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        {/* Live Games */}
        <div className="panel-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '18px' }}>
            <Tv size={20} color="#81b64c" /> Live Online Games
          </div>
          {!serverConnected ? (
            <div style={{ color: '#8f8c86', fontSize: '13px', padding: '12px 0', lineHeight: 1.5 }}>
              Spectator feeds and global leaderboards require the optional Node/Socket.io backend. You can still play
              live online matches and private friend rooms right now in <strong>Play Online</strong> via WebRTC P2P!
            </div>
          ) : liveGames.length === 0 ? (
            <div style={{ color: '#8f8c86', fontSize: '13px', padding: '12px 0' }}>
              No live multiplayer matches in progress right now. Start one in the Play tab!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {liveGames.map((g) => (
                <div
                  key={g.roomId}
                  style={{
                    background: '#24221f',
                    padding: '12px',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '14px' }}>
                      {g.white} ({g.whiteElo}) vs {g.black} ({g.blackElo})
                    </div>
                    <div style={{ fontSize: '12px', color: '#9c9892' }}>Move {Math.ceil(g.movesCount / 2)}</div>
                  </div>
                  <button className="btn-secondary" style={{ fontSize: '12px' }} onClick={() => setSpectating(g)}>
                    <Eye size={14} /> Watch
                  </button>
                </div>
              ))}
            </div>
          )}

          {spectating && (
            <div style={{ marginTop: '8px' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '8px' }}>
                Spectating: {spectating.white} vs {spectating.black}
              </div>
              <ChessBoard
                fen={spectating.fen}
                theme={theme}
                interactive={false}
                onMove={() => false}
                sizePx={360}
              />
            </div>
          )}
        </div>

        {/* Leaderboard */}
        <div className="panel-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '18px' }}>
            <Trophy size={20} color="#f7c045" /> Global Blitz Leaderboard
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {leaderboard.length === 0 ? (
              <div style={{ color: '#8f8c86', fontSize: '13px', padding: '12px 0' }}>
                No ranked players yet. Complete an online match to appear on the leaderboard!
              </div>
            ) : (
              leaderboard.map((entry, idx) => (
              <div
                key={entry.username}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  background: '#24221f',
                  borderRadius: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontWeight: 800, color: idx === 0 ? '#f7c045' : '#9c9892', width: '24px' }}>
                    #{idx + 1}
                  </span>
                  <Medal size={16} color={idx === 0 ? '#f7c045' : idx === 1 ? '#d0d0d0' : '#cd7f32'} />
                  <span style={{ fontWeight: 700, fontSize: '14px' }}>{entry.username}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '12px', color: '#9c9892' }}>
                    {entry.wins}W / {entry.losses}L / {entry.draws}D
                  </span>
                  <span className="font-mono-chess" style={{ fontWeight: 800, color: '#81b64c' }}>
                    {entry.blitz}
                  </span>
                </div>
              </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
