import React from 'react';
import {
  BookOpen,
  Bot,
  Globe,
  LineChart,
  Puzzle,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { BoardTheme, GameRecord, PageRoute, UserRatings } from '../types/chess';
import { ChessBoard } from '../components/ChessBoard';

interface HomePageProps {
  username: string;
  ratings: UserRatings;
  theme: BoardTheme;
  recentGames: GameRecord[];
  onNavigate: (route: PageRoute, subMode?: string) => void;
  onReviewGame: (pgn: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  username,
  ratings,
  theme,
  recentGames,
  onNavigate,
  onReviewGame,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Hero Banner */}
      <div
        className="panel-card"
        style={{
          padding: '28px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '28px',
          alignItems: 'center',
          background: 'linear-gradient(135deg, #2d2b27 0%, #211f1c 100%)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(129, 182, 76, 0.16)',
              color: '#a3d160',
              padding: '5px 10px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 700,
              width: 'fit-content',
            }}
          >
            <Sparkles size={14} /> Welcome back, {username}
          </div>

          <h1 style={{ margin: 0, fontSize: '34px', lineHeight: 1.15, fontWeight: 800 }}>
            Play Chess Online.
            <br />
            <span style={{ color: '#81b64c' }}>Master Every Move.</span>
          </h1>

          <p style={{ margin: 0, color: '#b0ada8', fontSize: '15px', lineHeight: 1.55, maxWidth: '480px' }}>
            Challenge real-time opponents, battle adaptive AI bots from 250 to 2450 Elo, solve tactical puzzles,
            study openings, and run full Game Review with our built-in engine.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '4px' }}>
            <button
              className="btn-emerald"
              style={{ fontSize: '15px', padding: '12px 22px' }}
              onClick={() => onNavigate('play', 'online')}
            >
              <Globe size={18} /> Play Online
            </button>
            <button
              className="btn-secondary"
              style={{ fontSize: '15px', padding: '12px 20px' }}
              onClick={() => onNavigate('play', 'bot')}
            >
              <Bot size={18} /> Play Bots
            </button>
            <button
              className="btn-secondary"
              style={{ fontSize: '15px', padding: '12px 20px' }}
              onClick={() => onNavigate('puzzles')}
            >
              <Puzzle size={18} /> Daily Puzzles
            </button>
          </div>
        </div>

        {/* Mini Interactive Preview Board */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{ width: '100%', maxWidth: '300px', pointerEvents: 'none', opacity: 0.95 }}>
            <ChessBoard
              fen="r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4"
              theme={theme}
              interactive={false}
              showCoordinates={true}
              lastMove={{ from: 'f1', to: 'c4' }}
              sizePx={300}
              onMove={() => false}
            />
          </div>
        </div>
      </div>

      {/* Ratings Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '14px',
        }}
      >
        {[
          { label: 'Bullet', value: ratings.bullet, icon: '⚡', color: '#e6912c' },
          { label: 'Blitz', value: ratings.blitz, icon: '🔥', color: '#f7c045' },
          { label: 'Rapid', value: ratings.rapid, icon: '⏱️', color: '#81b64c' },
          { label: 'Puzzles', value: ratings.puzzles, icon: '🧩', color: '#4b9ce2' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="panel-card"
            style={{ padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <div>
              <div style={{ fontSize: '12px', color: '#9c9892', fontWeight: 700, textTransform: 'uppercase' }}>
                {stat.label}
              </div>
              <div style={{ fontSize: '26px', fontWeight: 800, color: '#fff', marginTop: '2px' }}>
                {stat.value}
              </div>
            </div>
            <div style={{ fontSize: '28px' }}>{stat.icon}</div>
          </div>
        ))}
      </div>

      {/* Feature Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '14px',
        }}
      >
        {[
          {
            title: 'Play vs. Bots',
            desc: '5 unique AI personalities from Rookie (250) to Grandmaster (2450).',
            icon: <Bot size={22} color="#81b64c" />,
            action: () => onNavigate('play', 'bot'),
          },
          {
            title: 'Online & Friend Rooms',
            desc: 'Instant matchmaking or share a 6-character room code with a friend.',
            icon: <Swords size={22} color="#4b9ce2" />,
            action: () => onNavigate('play', 'online'),
          },
          {
            title: 'Tactical Puzzles & Blitz',
            desc: 'Sharpen your pattern recognition with 45+ rated puzzles and 3-min Puzzle Blitz.',
            icon: <Puzzle size={22} color="#e6912c" />,
            action: () => onNavigate('puzzles'),
          },
          {
            title: 'Match Analysis & Stockfish',
            desc: 'Stockfish 19 WASM evaluation bar, top 3 lines, best-move arrows & accuracy.',
            icon: <LineChart size={22} color="#a3d160" />,
            action: () => onNavigate('analysis'),
          },
          {
            title: 'Openings, Traps & Drills',
            desc: 'ECO opening explorer, interactive trap trainer, vision & endgame drills.',
            icon: <BookOpen size={22} color="#f7c045" />,
            action: () => onNavigate('learn'),
          },
          {
            title: 'Watch & Social',
            desc: 'Live game spectating and Elo rankings when connected to a multiplayer server.',
            icon: <Users size={22} color="#c07fe8" />,
            action: () => onNavigate('social'),
          },
        ].map((card) => (
          <button
            key={card.title}
            className="panel-card"
            onClick={card.action}
            style={{
              padding: '18px',
              textAlign: 'left',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              transition: 'transform 0.12s ease, border-color 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {card.icon}
              <span style={{ fontWeight: 700, fontSize: '16px', color: '#f0f0f0' }}>{card.title}</span>
            </div>
            <p style={{ margin: 0, fontSize: '13px', color: '#9c9892', lineHeight: 1.5 }}>{card.desc}</p>
          </button>
        ))}
      </div>

      {/* Recent Games */}
      <div className="panel-card" style={{ padding: '18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '16px' }}>
            <Trophy size={18} color="#f7c045" /> Recent Games
          </div>
          <button className="btn-secondary" style={{ fontSize: '12px', padding: '5px 10px' }} onClick={() => onNavigate('profile')}>
            View All
          </button>
        </div>
        {recentGames.length === 0 ? (
          <div style={{ color: '#8f8c86', fontSize: '13px', padding: '12px 0' }}>
            No completed games yet. Start a match against a bot or online opponent!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {recentGames.slice(0, 5).map((g) => (
              <div
                key={g.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  background: '#24221f',
                  borderRadius: '8px',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#81b64c', textTransform: 'uppercase' }}>
                    {g.mode}
                  </span>
                  <span style={{ fontSize: '14px', fontWeight: 600 }}>
                    {g.white} ({g.whiteElo}) vs {g.black} ({g.blackElo})
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className="font-mono-chess" style={{ fontWeight: 700, fontSize: '13px' }}>
                    {g.result}
                  </span>
                  <span style={{ fontSize: '12px', color: '#8f8c86' }}>{g.reason}</span>
                  <button
                    className="btn-secondary"
                    style={{ fontSize: '12px', padding: '4px 10px' }}
                    onClick={() => onReviewGame(g.pgn)}
                  >
                    Game Review
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
