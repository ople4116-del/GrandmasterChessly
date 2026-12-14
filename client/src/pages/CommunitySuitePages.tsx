import React, { useState } from 'react';
import { BarChart3, Calendar, History, Medal, Sparkles, Trophy } from 'lucide-react';
import { GameRecord, PageRoute, UserRatings, UserSettings } from '../types/chess';

/* ---------------- STATS PAGE ---------------- */
export const StatsPage: React.FC<{ ratings: UserRatings; games: GameRecord[] }> = ({ ratings, games }) => {
  const wins = games.filter(
    (g) =>
      (g.result === '1-0' && !g.white.includes('Bot') && !g.white.includes('Coach')) ||
      (g.result === '0-1' && !g.black.includes('Bot') && !g.black.includes('Coach'))
  ).length;
  const draws = games.filter((g) => g.result === '1/2-1/2').length;
  const losses = Math.max(0, games.length - wins - draws);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <BarChart3 size={24} color="#4b9ce2" />
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800 }}>Performance & Stats</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
        {[
          { label: 'Bullet', val: ratings.bullet, color: '#e6912c' },
          { label: 'Blitz', val: ratings.blitz, color: '#f7c045' },
          { label: 'Rapid', val: ratings.rapid, color: '#81b64c' },
          { label: 'Puzzles', val: ratings.puzzles, color: '#4b9ce2' },
        ].map((r) => (
          <div key={r.label} className="panel-card" style={{ padding: '16px' }}>
            <div style={{ fontSize: '12px', color: '#9c9892', fontWeight: 700 }}>{r.label.toUpperCase()}</div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: r.color }}>{r.val}</div>
          </div>
        ))}
      </div>

      <div className="panel-card" style={{ padding: '20px' }}>
        <h3 style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: 700 }}>
          Overall Record ({games.length} Games)
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', textAlign: 'center' }}>
          <div style={{ background: '#24221f', padding: '14px', borderRadius: '8px' }}>
            <div style={{ fontSize: '24px', fontWeight: 800, color: '#81b64c' }}>{wins}</div>
            <div style={{ fontSize: '12px', color: '#9c9892' }}>Wins</div>
          </div>
          <div style={{ background: '#24221f', padding: '14px', borderRadius: '8px' }}>
            <div style={{ fontSize: '24px', fontWeight: 800, color: '#b0ada8' }}>{draws}</div>
            <div style={{ fontSize: '12px', color: '#9c9892' }}>Draws</div>
          </div>
          <div style={{ background: '#24221f', padding: '14px', borderRadius: '8px' }}>
            <div style={{ fontSize: '24px', fontWeight: 800, color: '#e04f4f' }}>{losses}</div>
            <div style={{ fontSize: '12px', color: '#9c9892' }}>Losses</div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- TOURNAMENTS PAGE ---------------- */
export const TournamentsPage: React.FC<{ onNavigate: (route: PageRoute, sub?: string) => void }> = ({
  onNavigate,
}) => {
  const [joinedIds, setJoinedIds] = useState<string[]>([]);
  const events = [
    { id: 't1', name: 'Blitz Arena', tc: '3 | 2', format: 'Arena · 45 min' },
    { id: 't2', name: 'Rapid Swiss', tc: '10 | 0', format: 'Swiss · 5 Rounds' },
    { id: 't3', name: 'Bullet Hyper-Speed', tc: '1 | 0', format: 'Arena · 30 min' },
    { id: 't4', name: 'Club Knockout', tc: '5 | 0', format: 'Knockout Bracket' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Trophy size={24} color="#f7c045" />
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800 }}>Tournaments & Arenas</h1>
        </div>
        <span style={{ fontSize: '12px', fontWeight: 700, padding: '4px 10px', borderRadius: '999px', background: 'rgba(230,145,44,0.18)', color: '#e6912c' }}>
          Live Multi-Player Brackets Coming Soon
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        {events.map((ev) => {
          const joined = joinedIds.includes(ev.id);
          return (
            <div key={ev.id} className="panel-card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 800, fontSize: '16px' }}>{ev.name}</span>
                <span style={{ fontSize: '12px', color: '#81b64c', fontWeight: 700 }}>{ev.tc}</span>
              </div>
              <div style={{ fontSize: '13px', color: '#9c9892' }}>
                {ev.format} · {joined ? 'Registered locally' : 'Preview format'}
              </div>
              <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                <button
                  className={joined ? 'btn-secondary' : 'btn-emerald'}
                  style={{ flex: 1 }}
                  onClick={() =>
                    setJoinedIds((prev) =>
                      prev.includes(ev.id) ? prev.filter((x) => x !== ev.id) : [...prev, ev.id]
                    )
                  }
                >
                  {joined ? 'Joined ✓ (Leave)' : 'Join Tournament'}
                </button>
                <button className="btn-secondary" onClick={() => onNavigate('play', 'online')}>
                  Play
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- GAME HISTORY PAGE ---------------- */
export const GameHistoryPage: React.FC<{
  games: GameRecord[];
  onReviewGame: (pgn: string) => void;
}> = ({ games, onReviewGame }) => (
  <div className="panel-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
      <History size={22} color="#81b64c" />
      <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 800 }}>Game History ({games.length})</h1>
    </div>
    {games.length === 0 ? (
      <div style={{ color: '#8f8c86', fontSize: '14px' }}>
        No games played yet. Play a Bot, Coach, or Online match to build your archive!
      </div>
    ) : (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {games.map((g) => (
          <div
            key={g.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px',
              background: '#24221f',
              borderRadius: '8px',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '14px' }}>
                {g.white} ({g.whiteElo}) vs {g.black} ({g.blackElo})
              </div>
              <div style={{ fontSize: '12px', color: '#9c9892' }}>
                {g.mode.toUpperCase()} · {g.timeControl} · {g.date} · {g.reason}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span className="font-mono-chess" style={{ fontWeight: 800 }}>{g.result}</span>
              <button className="btn-emerald" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => onReviewGame(g.pgn)}>
                <Sparkles size={14} /> Game Review
              </button>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

/* ---------------- YEAR IN CHESS PAGE ---------------- */
export const YearInChessPage: React.FC<{
  settings: UserSettings;
  ratings: UserRatings;
  games: GameRecord[];
}> = ({ settings, ratings, games }) => {
  const bestRating = Math.max(ratings.bullet, ratings.blitz, ratings.rapid, ratings.puzzles);

  const achievements = [
    { id: 'first', title: 'First Step', desc: 'Complete your first match', unlocked: games.length >= 1 },
    { id: 'five', title: 'Dedicated Player', desc: 'Play 5 or more matches', unlocked: games.length >= 5 },
    { id: 'puz', title: 'Tactical Mind', desc: 'Reach 900+ Puzzle rating', unlocked: ratings.puzzles >= 900 },
    { id: 'blitz', title: 'Club Contender', desc: 'Reach 1000+ Blitz rating', unlocked: ratings.blitz >= 1000 },
    { id: 'var', title: 'Variant Explorer', desc: 'Play a Coach or Variant match', unlocked: games.some((g) => g.mode === 'coach' || g.mode === 'variant') },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div
        className="panel-card"
        style={{
          padding: '28px',
          background: 'linear-gradient(135deg, #1e3b28 0%, #211f1c 100%)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#a3d160', fontWeight: 800 }}>
          <Calendar size={20} /> 2026 SEASON RECAP
        </div>
        <h1 style={{ margin: 0, fontSize: '30px', fontWeight: 800 }}>
          {settings.username}’s Chess Journey
        </h1>
        <p style={{ margin: 0, color: '#b0ada8', fontSize: '14px' }}>
          Your personal highlight reel across games, puzzles, and peak ratings.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginTop: '10px' }}>
          <div style={{ background: 'rgba(0,0,0,0.28)', padding: '14px', borderRadius: '8px' }}>
            <div style={{ fontSize: '12px', color: '#9c9892' }}>Peak Rating</div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#f7c045' }}>{bestRating}</div>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.28)', padding: '14px', borderRadius: '8px' }}>
            <div style={{ fontSize: '12px', color: '#9c9892' }}>Total Games</div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#81b64c' }}>{games.length}</div>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.28)', padding: '14px', borderRadius: '8px' }}>
            <div style={{ fontSize: '12px', color: '#9c9892' }}>Puzzle Rating</div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#4b9ce2' }}>{ratings.puzzles}</div>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.28)', padding: '14px', borderRadius: '8px' }}>
            <div style={{ fontSize: '12px', color: '#9c9892' }}>Chess Personality</div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Medal size={18} color="#f7c045" /> Tactician
            </div>
          </div>
        </div>
      </div>

      <div className="panel-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ fontWeight: 800, fontSize: '18px' }}>Achievements & Milestones</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
          {achievements.map((a) => (
            <div
              key={a.id}
              style={{
                padding: '12px',
                borderRadius: '8px',
                background: a.unlocked ? 'rgba(129,182,76,0.16)' : '#24221f',
                border: a.unlocked ? '1px solid #81b64c' : '1px solid rgba(255,255,255,0.06)',
                opacity: a.unlocked ? 1 : 0.6,
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '14px', color: a.unlocked ? '#a3d160' : '#d0cdc7' }}>
                {a.unlocked ? '🏆 ' : '🔒 '}{a.title}
              </div>
              <div style={{ fontSize: '12px', color: '#9c9892', marginTop: '4px' }}>{a.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
