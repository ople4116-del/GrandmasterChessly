import React from 'react';
import {
  BarChart3,
  BookOpen,
  Bot,
  Calendar,
  Crown,
  Dices,
  Globe,
  History,
  LineChart,
  Puzzle,
  Settings,
  Swords,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { PageRoute } from '../types/chess';

interface SidebarProps {
  activeRoute: PageRoute;
  activeSubMode?: string;
  onNavigate: (route: PageRoute, subMode?: string) => void;
  username: string;
  blitzRating: number;
  serverConnected: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeRoute,
  activeSubMode,
  onNavigate,
  username,
  blitzRating,
  serverConnected,
}) => {
  const navItems: Array<{
    id: PageRoute;
    subMode?: string;
    label: string;
    icon: React.ReactNode;
    accent?: string;
  }> = [
    { id: 'home', label: 'Play', icon: <Swords size={18} /> },
    { id: 'puzzles', label: 'Puzzles', icon: <Puzzle size={18} /> },
    { id: 'learn', label: 'Learn', icon: <BookOpen size={18} /> },
    { id: 'play', subMode: 'online', label: 'Play Online', icon: <Globe size={18} /> },
    { id: 'play', subMode: 'bot', label: 'Play Bots', icon: <Bot size={18} /> },
    { id: 'play-coach', label: 'Play Coach', icon: <UserCheck size={18} /> },
    { id: 'stats', label: 'Stats', icon: <BarChart3 size={18} /> },
    { id: 'tournaments', label: 'Tournaments', icon: <Trophy size={18} /> },
    { id: 'variants', label: 'Variants', icon: <Dices size={18} /> },
    { id: 'history', label: 'Game History', icon: <History size={18} /> },
    { id: 'year-in-chess', label: 'Season Recap', icon: <Calendar size={18} />, accent: '#81b64c' },
    { id: 'analysis', label: 'Match Analysis', icon: <LineChart size={18} /> },
    { id: 'social', label: 'Watch & Social', icon: <Users size={18} /> },
  ];

  return (
    <aside className="sidebar">
      {/* Brand */}
      <div
        onClick={() => onNavigate('home')}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '6px 10px 14px',
          cursor: 'pointer',
        }}
      >
        <div
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, #81b64c, #4e7828)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            flexShrink: 0,
          }}
        >
          <Crown size={18} />
        </div>
        <div>
          <div style={{ fontWeight: 800, fontSize: '15px', letterSpacing: '-0.02em', color: '#fff' }}>
            Grandmaster <span style={{ color: '#81b64c' }}>Chessly</span>
          </div>
          <div style={{ fontSize: '10px', color: '#8f8c86', fontWeight: 600 }}>CHESS PLATFORM</div>
        </div>
      </div>

      {/* Nav Links */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1, overflowY: 'auto' }}>
        {navItems.map((item) => {
          const active =
            activeRoute === item.id &&
            (item.subMode === undefined || activeSubMode === item.subMode);
          return (
            <button
              key={item.label}
              onClick={() => onNavigate(item.id, item.subMode)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '11px',
                padding: '8px 11px',
                borderRadius: '7px',
                border: 'none',
                background: active
                  ? 'rgba(129, 182, 76, 0.18)'
                  : item.accent
                  ? 'rgba(129, 182, 76, 0.08)'
                  : 'transparent',
                color: active ? '#a3d160' : '#d5d2cc',
                fontWeight: active ? 700 : 600,
                fontSize: '13.5px',
                cursor: 'pointer',
                textAlign: 'left',
                whiteSpace: 'nowrap',
              }}
            >
              <span style={{ color: active ? '#81b64c' : item.accent || '#9c9892', display: 'flex' }}>
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* User & Settings Footer */}
      <div
        style={{
          marginTop: '10px',
          padding: '10px',
          background: '#191715',
          borderRadius: '8px',
          border: '1px solid rgba(255,255,255,0.06)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 700, fontSize: '13px', color: '#f0f0f0', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {username}
          </span>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              color: '#81b64c',
              background: 'rgba(129, 182, 76, 0.14)',
              padding: '2px 6px',
              borderRadius: '4px',
            }}
          >
            {blitzRating}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#8f8c86' }}>
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                background: '#81b64c',
              }}
            />
            {serverConnected ? 'Online (Server)' : 'Online (P2P)'}
          </div>
          <button
            onClick={() => onNavigate('profile')}
            title="Settings"
            style={{
              background: activeRoute === 'profile' ? 'rgba(129,182,76,0.2)' : 'transparent',
              border: 'none',
              color: activeRoute === 'profile' ? '#81b64c' : '#b0ada8',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '12px',
              fontWeight: 600,
            }}
          >
            <Settings size={15} /> Settings
          </button>
        </div>
      </div>
    </aside>
  );
};
