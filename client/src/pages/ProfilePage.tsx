import React, { useState } from 'react';
import {
  Accessibility,
  Bot,
  Gamepad2,
  Grid,
  Monitor,
  Search,
  Settings as SettingsIcon,
  User,
} from 'lucide-react';
import { BOARD_THEMES } from '../data/chessData';
import { GameRecord, UserRatings, UserSettings } from '../types/chess';
import { ChessPieceSvg, PIECE_THEMES } from '../components/ChessPieces';

type SettingsTab = 'board' | 'gameplay' | 'profile' | 'interface' | 'coach' | 'accessibility';

interface ProfilePageProps {
  settings: UserSettings;
  ratings: UserRatings;
  games: GameRecord[];
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onReviewGame: (pgn: string) => void;
}

const AVATARS = ['😎', '👑', '♟️', '🦊', '🐯', '🦅', '🔥', '⚡'];

export const ProfilePage: React.FC<ProfilePageProps> = ({
  settings,
  ratings,
  games,
  onUpdateSettings,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('board');
  const [boardSubTab, setBoardSubTab] = useState<'boards' | 'pieces'>('boards');
  const [search, setSearch] = useState('');

  const activeTheme = BOARD_THEMES.find((t) => t.id === settings.boardThemeId) || BOARD_THEMES[0];

  const categories: Array<{ id: SettingsTab; label: string; icon: React.ReactNode }> = [
    { id: 'board', label: 'Board & Pieces', icon: <Grid size={17} /> },
    { id: 'gameplay', label: 'Gameplay', icon: <Gamepad2 size={17} /> },
    { id: 'profile', label: 'Profile', icon: <User size={17} /> },
    { id: 'interface', label: 'Interface', icon: <Monitor size={17} /> },
    { id: 'coach', label: 'Coach', icon: <Bot size={17} /> },
    { id: 'accessibility', label: 'Accessibility', icon: <Accessibility size={17} /> },
  ];

  const filteredCategories = categories.filter((c) =>
    c.label.toLowerCase().includes(search.trim().toLowerCase())
  );

  const ToggleRow = ({
    title,
    desc,
    checked,
    onChange,
  }: {
    title: string;
    desc: string;
    checked: boolean;
    onChange: (val: boolean) => void;
  }) => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        padding: '12px 0',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      <div>
        <div style={{ fontWeight: 700, fontSize: '14px', color: '#f0f0f0' }}>{title}</div>
        <div style={{ fontSize: '12px', color: '#9c9892', marginTop: '2px' }}>{desc}</div>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        style={{ width: '18px', height: '18px', accentColor: '#81b64c', cursor: 'pointer' }}
      />
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <SettingsIcon size={24} color="#b0ada8" />
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800 }}>Settings</h1>
      </div>

      <div
        className="panel-card"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(200px, 240px) 1fr',
          minHeight: '560px',
          overflow: 'hidden',
        }}
      >
        {/* Left Settings Sub-Nav */}
        <div
          style={{
            background: '#24221f',
            borderRight: '1px solid rgba(255,255,255,0.08)',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ position: 'relative', marginBottom: '6px' }}>
            <Search
              size={14}
              color="#7d7a75"
              style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Settings"
              style={{
                width: '100%',
                background: '#1a1815',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '6px',
                padding: '7px 10px 7px 30px',
                color: '#f0f0f0',
                fontSize: '13px',
              }}
            />
          </div>

          {filteredCategories.map((c) => {
            const active = activeTab === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setActiveTab(c.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '9px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  background: active ? '#35322e' : 'transparent',
                  color: active ? '#ffffff' : '#b0ada8',
                  fontWeight: active ? 700 : 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                {c.icon}
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Settings Content */}
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {activeTab === 'board' && (
            <>
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: '20px', fontWeight: 800 }}>Board & Pieces</h2>
                <div style={{ fontSize: '13px', color: '#9c9892' }}>
                  Customize the look and feel of your chess set.
                </div>
              </div>

              {/* Sub-tabs */}
              <div style={{ display: 'flex', gap: '18px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {(['boards', 'pieces'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setBoardSubTab(st)}
                    style={{
                      background: 'none',
                      border: 'none',
                      borderBottom: boardSubTab === st ? '2px solid #81b64c' : '2px solid transparent',
                      color: boardSubTab === st ? '#ffffff' : '#9c9892',
                      fontWeight: 700,
                      fontSize: '14px',
                      padding: '8px 4px',
                      cursor: 'pointer',
                      textTransform: 'capitalize',
                    }}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 210px', gap: '20px', alignItems: 'start' }}>
                {boardSubTab === 'boards' ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
                    {BOARD_THEMES.map((t) => {
                      const selected = settings.boardThemeId === t.id;
                      return (
                        <button
                          key={t.id}
                          onClick={() => onUpdateSettings({ boardThemeId: t.id })}
                          title={t.name}
                          style={{
                            padding: 0,
                            border: selected ? '2px solid #81b64c' : '2px solid transparent',
                            borderRadius: '6px',
                            overflow: 'hidden',
                            cursor: 'pointer',
                            background: 'none',
                          }}
                        >
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', aspectRatio: '1/1' }}>
                            <div style={{ background: t.light }} />
                            <div style={{ background: t.dark }} />
                            <div style={{ background: t.dark }} />
                            <div style={{ background: t.light }} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px' }}>
                    {PIECE_THEMES.map((ps) => {
                      const selected = settings.pieceStyleId === ps.id;
                      return (
                        <button
                          key={ps.id}
                          onClick={() => onUpdateSettings({ pieceStyleId: ps.id })}
                          title={ps.name}
                          style={{
                            position: 'relative',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px',
                            padding: '8px 4px',
                            borderRadius: '8px',
                            background: selected ? 'rgba(129,182,76,0.18)' : '#24221f',
                            border: selected ? '2px solid #81b64c' : '2px solid transparent',
                            color: '#f0f0f0',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ width: '40px', height: '40px' }}>
                            <ChessPieceSvg color="w" type="n" styleId={ps.id} />
                          </div>
                          <span style={{ fontSize: '10px', fontWeight: 600, color: '#b0ada8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                            {ps.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Live 3x3 Chess.com-style Preview */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      width: '192px',
                      height: '192px',
                      borderRadius: '4px',
                      overflow: 'hidden',
                      border: '1px solid rgba(255,255,255,0.12)',
                    }}
                  >
                    {[
                      { sq: 'b', col: 'b' as const, type: 'b' as const, light: false, rank: '8' },
                      { sq: 'q', col: 'b' as const, type: 'q' as const, light: true },
                      { sq: 'p', col: 'b' as const, type: 'p' as const, light: false },
                      { sq: 'e1', light: true, rank: '7' },
                      { sq: 'e2', light: false },
                      { sq: 'e3', light: true },
                      { sq: 'n', col: 'w' as const, type: 'n' as const, light: false, rank: '6' },
                      { sq: 'k', col: 'w' as const, type: 'k' as const, light: true },
                      { sq: 'r', col: 'w' as const, type: 'r' as const, light: false },
                    ].map((cell) => (
                      <div
                        key={cell.sq}
                        style={{
                          position: 'relative',
                          background: cell.light ? activeTheme.light : activeTheme.dark,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '6px',
                        }}
                      >
                        {settings.showCoordinates && cell.rank && (
                          <span
                            style={{
                              position: 'absolute',
                              top: '2px',
                              left: '4px',
                              fontSize: '10px',
                              fontWeight: 700,
                              color: cell.light ? activeTheme.coordLight : activeTheme.coordDark,
                            }}
                          >
                            {cell.rank}
                          </span>
                        )}
                        {cell.type && cell.col && (
                          <ChessPieceSvg color={cell.col} type={cell.type} styleId={settings.pieceStyleId} />
                        )}
                      </div>
                    ))}
                  </div>
                  <div style={{ fontSize: '12px', color: '#9c9892', textAlign: 'center' }}>
                    {activeTheme.name}
                  </div>
                </div>
              </div>

              <ToggleRow
                title="Show Board Coordinates"
                desc="Shows the a-h / 1-8 coordinate labels inside or outside the board."
                checked={settings.showCoordinates}
                onChange={(val) => onUpdateSettings({ showCoordinates: val })}
              />

              {settings.showCoordinates && (
                <div style={{ display: 'flex', gap: '16px', paddingLeft: '8px', fontSize: '13px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      checked={settings.coordPosition === 'inside'}
                      onChange={() => onUpdateSettings({ coordPosition: 'inside' })}
                    />
                    Inside
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      checked={settings.coordPosition === 'outside'}
                      onChange={() => onUpdateSettings({ coordPosition: 'outside' })}
                    />
                    Outside
                  </label>
                </div>
              )}

              <ToggleRow
                title="Highlight Last Move"
                desc="See the most recent move with highlights on the origin and destination squares."
                checked={settings.highlightLastMove}
                onChange={(val) => onUpdateSettings({ highlightLastMove: val })}
              />
            </>
          )}

          {activeTab === 'gameplay' && (
            <>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}>Gameplay</h2>
              <ToggleRow
                title="Play Sound Effects"
                desc="Audio feedback for moves, captures, checks, castles, and game end."
                checked={settings.soundEnabled}
                onChange={(val) => onUpdateSettings({ soundEnabled: val })}
              />
              <ToggleRow
                title="Show Legal Moves"
                desc="Display dots and capture rings for valid destination squares."
                checked={settings.showLegalMoves}
                onChange={(val) => onUpdateSettings({ showLegalMoves: val })}
              />
              <ToggleRow
                title="Always Promote to Queen"
                desc="Automatically promote pawns to a Queen without showing the picker."
                checked={settings.autoQueen}
                onChange={(val) => onUpdateSettings({ autoQueen: val })}
              />
              <ToggleRow
                title="Enable Premoves"
                desc="Queue your next move while waiting for your opponent."
                checked={settings.enablePremoves}
                onChange={(val) => onUpdateSettings({ enablePremoves: val })}
              />
              <ToggleRow
                title="Confirm Each Move"
                desc="Require confirmation before submitting moves in correspondence games."
                checked={settings.confirmMove}
                onChange={(val) => onUpdateSettings({ confirmMove: val })}
              />
            </>
          )}

          {activeTab === 'profile' && (
            <>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}>Profile</h2>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#9c9892', marginBottom: '6px' }}>
                  AVATAR
                </label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {AVATARS.map((av) => (
                    <button
                      key={av}
                      onClick={() => onUpdateSettings({ avatar: av })}
                      style={{
                        width: '40px',
                        height: '40px',
                        fontSize: '20px',
                        borderRadius: '8px',
                        border: settings.avatar === av ? '2px solid #81b64c' : '1px solid rgba(255,255,255,0.1)',
                        background: '#24221f',
                        cursor: 'pointer',
                      }}
                    >
                      {av}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#9c9892', marginBottom: '6px' }}>
                  USERNAME
                </label>
                <input
                  value={settings.username}
                  onChange={(e) => onUpdateSettings({ username: e.target.value })}
                  maxLength={20}
                  style={{
                    width: '100%',
                    background: '#1c1a17',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: '8px',
                    padding: '9px 12px',
                    color: '#fff',
                    fontSize: '14px',
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#9c9892', marginBottom: '6px' }}>
                  BIO / STATUS
                </label>
                <textarea
                  rows={2}
                  value={settings.bio}
                  onChange={(e) => onUpdateSettings({ bio: e.target.value })}
                  style={{
                    width: '100%',
                    background: '#1c1a17',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: '8px',
                    padding: '9px 12px',
                    color: '#fff',
                    fontSize: '14px',
                  }}
                />
              </div>
              <div style={{ fontSize: '13px', color: '#9c9892' }}>
                Games Played: <strong>{games.length}</strong> · Blitz Rating: <strong>{ratings.blitz}</strong>
              </div>
            </>
          )}

          {activeTab === 'interface' && (
            <>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}>Interface</h2>
              <div>
                <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '8px' }}>Piece Animation Speed</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {(['slow', 'normal', 'fast', 'none'] as const).map((sp) => (
                    <button
                      key={sp}
                      className={settings.animationSpeed === sp ? 'btn-emerald' : 'btn-secondary'}
                      style={{ textTransform: 'capitalize', padding: '6px 14px', fontSize: '13px' }}
                      onClick={() => onUpdateSettings({ animationSpeed: sp })}
                    >
                      {sp}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'coach' && (
            <>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}>Coach Settings</h2>
              <ToggleRow
                title="Show Move Explanations"
                desc="Display detailed Coach commentary during Game Review and Play Coach."
                checked={settings.coachExplanations}
                onChange={(val) => onUpdateSettings({ coachExplanations: val })}
              />
            </>
          )}

          {activeTab === 'accessibility' && (
            <>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}>Accessibility</h2>
              <ToggleRow
                title="High Contrast Mode"
                desc="Increase contrast of move indicators and board borders."
                checked={settings.highContrast}
                onChange={(val) => onUpdateSettings({ highContrast: val })}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
};
