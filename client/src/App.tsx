import React, { useEffect, useMemo, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { BOARD_THEMES } from './data/chessData';
import { GameRecord, PageRoute, UserRatings, UserSettings } from './types/chess';
import { Sidebar } from './components/Sidebar';
import { HomePage } from './pages/HomePage';
import { PlayPage } from './pages/PlayPage';
import { PuzzlesPage } from './pages/PuzzlesPage';
import { LearnPage } from './pages/LearnPage';
import { AnalysisPage } from './pages/AnalysisPage';
import { SocialPage } from './pages/SocialPage';
import { ProfilePage } from './pages/ProfilePage';
import { PlayCoachPage } from './pages/PlayCoachPage';
import { VariantsPage } from './pages/VariantsPage';
import {
  GameHistoryPage,
  StatsPage,
  TournamentsPage,
  YearInChessPage,
} from './pages/CommunitySuitePages';
import { sound } from './utils/sound';

function generateDefaultUsername(): string {
  const digits = Math.floor(100 + Math.random() * 99900);
  return `Grandmaster_${digits}`;
}

const DEFAULT_SETTINGS: UserSettings = {
  username: generateDefaultUsername(),
  avatar: '😎',
  country: 'Global',
  bio: 'Playing chess on Grandmaster Chessly!',
  boardThemeId: 'emerald',
  pieceStyleId: 'classic',
  boardSizePx: 550,
  showCoordinates: true,
  coordPosition: 'inside',
  highlightLastMove: true,
  soundEnabled: true,
  lowTimeWarning: true,
  autoQueen: false,
  showLegalMoves: true,
  enablePremoves: true,
  confirmMove: false,
  animationSpeed: 'normal',
  figurineNotation: false,
  showEvalByDefault: true,
  coachExplanations: true,
  coachThreatArrows: true,
  analysisDepth: 12,
  highContrast: false,
  blindfoldMode: false,
  reducedMotion: false,
};

const DEFAULT_RATINGS: UserRatings = {
  bullet: 800,
  blitz: 800,
  rapid: 800,
  puzzles: 800,
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [route, setRoute] = useState<PageRoute>('home');
  const [playSubMode, setPlaySubMode] = useState<string | undefined>(undefined);
  const [reviewPgn, setReviewPgn] = useState<string | null>(null);

  const [settings, setSettings] = useState<UserSettings>(() => {
    const loaded = loadJson('gm_settings_v2', DEFAULT_SETTINGS);
    if (loaded.username === 'GrandmasterPlayer') {
      loaded.username = generateDefaultUsername();
    }
    return loaded;
  });
  const [ratings, setRatings] = useState<UserRatings>(() =>
    loadJson('gm_ratings_v2', DEFAULT_RATINGS)
  );
  const [games, setGames] = useState<GameRecord[]>(() => {
    try {
      const raw = localStorage.getItem('gm_games');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [socket, setSocket] = useState<Socket | null>(null);
  const [serverConnected, setServerConnected] = useState(false);

  useEffect(() => {
    sound.enabled = settings.soundEnabled;
    localStorage.setItem('gm_settings_v2', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('gm_ratings_v2', JSON.stringify(ratings));
  }, [ratings]);

  useEffect(() => {
    localStorage.setItem('gm_games', JSON.stringify(games));
  }, [games]);

  useEffect(() => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL as string | undefined;
    const isNetlifyStatic = window.location.hostname.endsWith('.netlify.app');

    if (!socketUrl && isNetlifyStatic) {
      setServerConnected(false);
      return;
    }

    const s = io(socketUrl || undefined, {
      path: '/socket.io',
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
    });
    setSocket(s);

    s.on('connect', () => setServerConnected(true));
    s.on('disconnect', () => setServerConnected(false));
    s.on('connect_error', () => setServerConnected(false));

    return () => {
      s.disconnect();
    };
  }, []);

  const activeTheme = useMemo(
    () => BOARD_THEMES.find((t) => t.id === settings.boardThemeId) || BOARD_THEMES[0],
    [settings.boardThemeId]
  );

  const handleNavigate = (nextRoute: PageRoute, subMode?: string) => {
    setPlaySubMode(subMode);
    setRoute(nextRoute);
  };

  const handleReviewGame = (pgn: string) => {
    setReviewPgn(pgn);
    setRoute('analysis');
  };

  const handleSaveGame = (record: GameRecord) => {
    setGames((prev) => [record, ...prev].slice(0, 50));
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeRoute={route}
        activeSubMode={playSubMode}
        onNavigate={handleNavigate}
        username={settings.username}
        blitzRating={ratings.blitz}
        serverConnected={serverConnected}
      />

      <main className="main-content">
        {route === 'home' && (
          <HomePage
            username={settings.username}
            ratings={ratings}
            theme={activeTheme}
            recentGames={games}
            onNavigate={handleNavigate}
            onReviewGame={handleReviewGame}
          />
        )}
        {route === 'play' && (
          <PlayPage
            initialTab={playSubMode}
            settings={settings}
            ratings={ratings}
            theme={activeTheme}
            socket={socket}
            serverConnected={serverConnected}
            onSaveGame={handleSaveGame}
            onReviewGame={handleReviewGame}
            onUpdateRating={(cat, val) => setRatings((r) => ({ ...r, [cat]: val }))}
          />
        )}
        {route === 'play-coach' && (
          <PlayCoachPage
            theme={activeTheme}
            settings={settings}
            ratings={ratings}
            onSaveGame={handleSaveGame}
            onReviewGame={handleReviewGame}
          />
        )}
        {route === 'puzzles' && (
          <PuzzlesPage
            theme={activeTheme}
            settings={settings}
            puzzleRating={ratings.puzzles}
            onUpdatePuzzleRating={(val) => setRatings((r) => ({ ...r, puzzles: val }))}
          />
        )}
        {route === 'learn' && <LearnPage theme={activeTheme} settings={settings} />}
        {route === 'stats' && <StatsPage ratings={ratings} games={games} />}
        {route === 'tournaments' && <TournamentsPage onNavigate={handleNavigate} />}
        {route === 'variants' && <VariantsPage theme={activeTheme} settings={settings} />}
        {route === 'history' && <GameHistoryPage games={games} onReviewGame={handleReviewGame} />}
        {route === 'year-in-chess' && (
          <YearInChessPage settings={settings} ratings={ratings} games={games} />
        )}
        {route === 'analysis' && (
          <AnalysisPage initialPgn={reviewPgn} theme={activeTheme} settings={settings} />
        )}
        {route === 'social' && (
          <SocialPage theme={activeTheme} serverConnected={serverConnected} />
        )}
        {route === 'profile' && (
          <ProfilePage
            settings={settings}
            ratings={ratings}
            games={games}
            onUpdateSettings={(patch) => setSettings((s) => ({ ...s, ...patch }))}
            onReviewGame={handleReviewGame}
          />
        )}
      </main>
    </div>
  );
}

export default App;
