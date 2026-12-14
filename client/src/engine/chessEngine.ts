import { Chess, Move } from 'chess.js';
import { EngineLine, EvalResult, MoveClassification, PieceColor, PieceType } from '../types/chess';

const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (rank 8 at index 0, rank 1 at index 7)
const PST_PAWN = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 27, 27, 10, 5, 5],
  [0, 0, 0, 24, 24, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -22, -22, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const PST_KNIGHT = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const PST_BISHOP = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 8, 12, 12, 8, 0, -10],
  [-10, 6, 6, 12, 12, 6, 6, -10],
  [-10, 0, 12, 12, 12, 12, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 6, 0, 0, 0, 0, 6, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const PST_ROOK = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [6, 12, 12, 12, 12, 12, 12, 6],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 0, 6, 6, 0, 0, 0],
];

const PST_QUEEN = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const PST_KING_MID = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 30, 10, 0, 0, 10, 30, 20],
];

const PST_KING_END = [
  [-50, -40, -30, -20, -20, -30, -40, -50],
  [-30, -20, -10, 0, 0, -10, -20, -30],
  [-30, -10, 20, 30, 30, 20, -10, -30],
  [-30, -10, 30, 40, 40, 30, -10, -30],
  [-30, -10, 30, 40, 40, 30, -10, -30],
  [-30, -10, 20, 30, 30, 20, -10, -30],
  [-30, -30, 0, 0, 0, 0, -30, -30],
  [-50, -30, -30, -30, -30, -30, -30, -50],
];

function getPstValue(type: PieceType, color: PieceColor, row: number, col: number, isEndgame: boolean): number {
  const r = color === 'w' ? row : 7 - row;
  switch (type) {
    case 'p':
      return PST_PAWN[r][col];
    case 'n':
      return PST_KNIGHT[r][col];
    case 'b':
      return PST_BISHOP[r][col];
    case 'r':
      return PST_ROOK[r][col];
    case 'q':
      return PST_QUEEN[r][col];
    case 'k':
      return isEndgame ? PST_KING_END[r][col] : PST_KING_MID[r][col];
  }
}

/**
 * Static evaluation from White's perspective in centipawns.
 */
export function staticEvalWhite(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99000 : 99000;
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition() || chess.isInsufficientMaterial()) {
    return 0;
  }

  const board = chess.board();
  let whiteMat = 0;
  let blackMat = 0;

  // Quick material pass to detect endgame
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq || sq.type === 'k' || sq.type === 'p') continue;
      if (sq.color === 'w') whiteMat += PIECE_VALUES[sq.type];
      else blackMat += PIECE_VALUES[sq.type];
    }
  }
  const isEndgame = whiteMat <= 1300 && blackMat <= 1300;

  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      const val = PIECE_VALUES[sq.type] + getPstValue(sq.type, sq.color, r, c, isEndgame);
      score += sq.color === 'w' ? val : -val;
    }
  }

  // Slight tempo bonus
  score += chess.turn() === 'w' ? 8 : -8;
  return score;
}

function scoreMoveForOrdering(move: Move): number {
  let score = 0;
  if (move.captured) {
    const victim = PIECE_VALUES[move.captured as PieceType] || 100;
    const attacker = PIECE_VALUES[move.piece as PieceType] || 100;
    score += 10000 + victim * 10 - attacker;
  }
  if (move.promotion) {
    score += 9000 + (PIECE_VALUES[move.promotion as PieceType] || 900);
  }
  if (move.san.includes('+')) {
    score += 500;
  }
  if (move.flags.includes('k') || move.flags.includes('q')) {
    score += 300;
  }
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return moves.sort((a, b) => scoreMoveForOrdering(b) - scoreMoveForOrdering(a));
}

function quiescence(chess: Chess, alpha: number, beta: number, maximizingWhite: boolean, qDepth: number): number {
  const standPat = staticEvalWhite(chess);
  if (qDepth <= 0 || chess.isGameOver()) {
    return standPat;
  }

  if (maximizingWhite) {
    if (standPat >= beta) return beta;
    if (alpha < standPat) alpha = standPat;

    const captures = orderMoves(
      chess.moves({ verbose: true }).filter((m) => m.captured || m.promotion)
    );
    for (const move of captures) {
      chess.move(move);
      const score = quiescence(chess, alpha, beta, false, qDepth - 1);
      chess.undo();
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  } else {
    if (standPat <= alpha) return alpha;
    if (beta > standPat) beta = standPat;

    const captures = orderMoves(
      chess.moves({ verbose: true }).filter((m) => m.captured || m.promotion)
    );
    for (const move of captures) {
      chess.move(move);
      const score = quiescence(chess, alpha, beta, true, qDepth - 1);
      chess.undo();
      if (score <= alpha) return alpha;
      if (score < beta) beta = score;
    }
    return beta;
  }
}

function alphaBeta(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizingWhite: boolean
): number {
  if (chess.isGameOver()) {
    const evalScore = staticEvalWhite(chess);
    // Prefer faster mates
    if (evalScore > 50000) return evalScore + depth * 100;
    if (evalScore < -50000) return evalScore - depth * 100;
    return evalScore;
  }
  if (depth <= 0) {
    return quiescence(chess, alpha, beta, maximizingWhite, 3);
  }

  const moves = orderMoves(chess.moves({ verbose: true }));
  if (maximizingWhite) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const ev = alphaBeta(chess, depth - 1, alpha, beta, false);
      chess.undo();
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      chess.move(move);
      const ev = alphaBeta(chess, depth - 1, alpha, beta, true);
      chess.undo();
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function findBestBotMove(
  fen: string,
  depth = 2,
  randomness = 0
): { from: string; to: string; promotion?: string; san: string } | null {
  const chess = new Chess(fen);
  const moves = orderMoves(chess.moves({ verbose: true }));
  if (moves.length === 0) return null;

  const isWhite = chess.turn() === 'w';
  const scored: Array<{ move: Move; score: number }> = [];

  for (const move of moves) {
    chess.move(move);
    const score = alphaBeta(chess, Math.max(0, depth - 1), -Infinity, Infinity, !isWhite);
    chess.undo();
    // Add slight jitter if randomness > 0
    const jitter = randomness > 0 ? (Math.random() - 0.5) * randomness : 0;
    scored.push({ move, score: score + jitter });
  }

  scored.sort((a, b) => (isWhite ? b.score - a.score : a.score - b.score));
  const best = scored[0].move;
  return {
    from: best.from,
    to: best.to,
    promotion: best.promotion,
    san: best.san,
  };
}

function extractPv(chess: Chess, maxPlies: number): string[] {
  const pv: string[] = [];
  const temp = new Chess(chess.fen());
  for (let i = 0; i < maxPlies; i++) {
    if (temp.isGameOver()) break;
    const moves = orderMoves(temp.moves({ verbose: true }));
    if (moves.length === 0) break;
    const isW = temp.turn() === 'w';
    let bestMove = moves[0];
    let bestScore = isW ? -Infinity : Infinity;
    // Quick 1-ply lookahead for PV continuation
    for (const m of moves.slice(0, 12)) {
      temp.move(m);
      const s = staticEvalWhite(temp);
      temp.undo();
      if (isW ? s > bestScore : s < bestScore) {
        bestScore = s;
        bestMove = m;
      }
    }
    temp.move(bestMove);
    pv.push(bestMove.san);
  }
  return pv;
}

export function evaluatePosition(fen: string, depth = 2): EvalResult {
  const chess = new Chess(fen);
  if (chess.isGameOver()) {
    const score = staticEvalWhite(chess);
    const mateIn = Math.abs(score) > 50000 ? 0 : undefined;
    return { evalCp: score, mateIn, lines: [] };
  }

  const moves = orderMoves(chess.moves({ verbose: true }));
  const isWhite = chess.turn() === 'w';
  const results: Array<{ move: Move; score: number; pv: string[] }> = [];

  for (const move of moves) {
    chess.move(move);
    const score = alphaBeta(chess, Math.max(0, depth - 1), -Infinity, Infinity, !isWhite);
    const pv = [move.san, ...extractPv(chess, 3)];
    chess.undo();
    results.push({ move, score, pv });
  }

  results.sort((a, b) => (isWhite ? b.score - a.score : a.score - b.score));

  const top = results[0];
  const mateIn =
    Math.abs(top.score) > 50000
      ? Math.max(1, Math.ceil((99500 - Math.abs(top.score)) / 100)) * (top.score > 0 ? 1 : -1)
      : undefined;

  const lines: EngineLine[] = results.slice(0, 3).map((r) => ({
    moves: r.pv,
    firstMoveUci: `${r.move.from}${r.move.to}${r.move.promotion || ''}`,
    evalCp: r.score,
    mateIn:
      Math.abs(r.score) > 50000
        ? Math.max(1, Math.ceil((99500 - Math.abs(r.score)) / 100)) * (r.score > 0 ? 1 : -1)
        : undefined,
  }));

  return {
    evalCp: top.score,
    mateIn,
    bestMove: {
      from: top.move.from,
      to: top.move.to,
      san: top.move.san,
    },
    lines,
  };
}

export function classifyMove(
  prevEvalCp: number,
  nextEvalCp: number,
  isBestMove: boolean,
  moverColor: PieceColor,
  plyIndex = 99
): MoveClassification {
  // Convert to mover's perspective
  const prev = moverColor === 'w' ? prevEvalCp : -prevEvalCp;
  const next = moverColor === 'w' ? nextEvalCp : -nextEvalCp;
  const loss = prev - next;

  if (plyIndex < 4 && Math.abs(loss) <= 25) {
    return 'book';
  }
  if (isBestMove) {
    if (loss <= -120) return 'brilliant';
    if (loss <= -40) return 'great';
    return 'best';
  }
  if (loss <= 15) return 'excellent';
  if (loss <= 45) return 'good';
  if (loss <= 110) return 'inaccuracy';
  if (loss <= 250) return 'mistake';
  return 'blunder';
}

export function formatEval(evalCp: number, mateIn?: number): string {
  if (mateIn !== undefined) {
    if (mateIn === 0) return '#';
    return mateIn > 0 ? `M${mateIn}` : `-M${Math.abs(mateIn)}`;
  }
  const pawns = evalCp / 100;
  const sign = pawns > 0 ? '+' : '';
  return `${sign}${pawns.toFixed(1)}`;
}
