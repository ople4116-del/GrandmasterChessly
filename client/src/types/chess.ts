export type PieceColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type PieceStyleId =
  | 'classic'
  | 'neo'
  | 'wood'
  | 'glass'
  | 'metal'
  | 'marble'
  | 'newspaper'
  | 'bases'
  | 'eightbit'
  | 'neon'
  | 'icy'
  | 'gold'
  | 'obsidian'
  | 'emerald'
  | 'coral'
  | 'amethyst'
  | 'vintage'
  | 'tournament'
  | 'shadow'
  | 'royal';

export type PageRoute =
  | 'home'
  | 'play'
  | 'puzzles'
  | 'learn'
  | 'play-coach'
  | 'stats'
  | 'tournaments'
  | 'variants'
  | 'history'
  | 'year-in-chess'
  | 'analysis'
  | 'social'
  | 'profile';

export interface BoardTheme {
  id: string;
  name: string;
  light: string;
  dark: string;
  lightTexture?: string;
  darkTexture?: string;
  highlightLight: string;
  highlightDark: string;
  coordLight: string;
  coordDark: string;
}

export interface TimeControl {
  id: string;
  label: string;
  category: 'bullet' | 'blitz' | 'rapid' | 'classical' | 'unlimited';
  initialSeconds: number;
  incrementSeconds: number;
}

export interface BotProfile {
  id: string;
  name: string;
  title?: string;
  elo: number;
  avatar: string;
  tagline: string;
  depth: number;
  randomness: number;
  accentColor: string;
}

export type MoveClassification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface MoveRecord {
  san: string;
  from: string;
  to: string;
  fen: string;
  color: PieceColor;
  captured?: string;
  promotion?: string;
  flags: string;
  moveNumber: number;
  evalCp?: number;
  classification?: MoveClassification;
}

export interface EngineLine {
  moves: string[];
  firstMoveUci: string;
  evalCp: number;
  mateIn?: number;
}

export interface EvalResult {
  evalCp: number;
  mateIn?: number;
  bestMove?: { from: string; to: string; san: string };
  lines: EngineLine[];
}

export interface PuzzleItem {
  id: string;
  title: string;
  rating: number;
  themes: string[];
  fen: string;
  solution: string[];
  description: string;
}

export interface LessonStep {
  instruction: string;
  fen: string;
  expectedMoves: string[];
  opponentReply?: string;
  hint: string;
}

export interface LessonItem {
  id: string;
  title: string;
  category: 'Mating Patterns' | 'Tactics' | 'Endgames' | 'Openings';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  steps: LessonStep[];
}

export interface OpeningLine {
  eco: string;
  name: string;
  moves: string[];
  description: string;
  keyIdeas: string[];
}

export interface GameRecord {
  id: string;
  white: string;
  black: string;
  whiteElo: number;
  blackElo: number;
  result: '1-0' | '0-1' | '1/2-1/2';
  reason: string;
  timeControl: string;
  pgn: string;
  date: string;
  mode: 'bot' | 'online' | 'local' | 'coach' | 'variant';
}

export interface UserSettings {
  username: string;
  avatar: string;
  country: string;
  bio: string;
  boardThemeId: string;
  pieceStyleId: PieceStyleId;
  boardSizePx: number;
  showCoordinates: boolean;
  coordPosition: 'inside' | 'outside';
  highlightLastMove: boolean;
  soundEnabled: boolean;
  lowTimeWarning: boolean;
  autoQueen: boolean;
  showLegalMoves: boolean;
  enablePremoves: boolean;
  confirmMove: boolean;
  animationSpeed: 'slow' | 'normal' | 'fast' | 'none';
  figurineNotation: boolean;
  showEvalByDefault: boolean;
  coachExplanations: boolean;
  coachThreatArrows: boolean;
  analysisDepth: 10 | 12 | 14;
  highContrast: boolean;
  blindfoldMode: boolean;
  reducedMotion: boolean;
}

export interface UserRatings {
  bullet: number;
  blitz: number;
  rapid: number;
  puzzles: number;
}
