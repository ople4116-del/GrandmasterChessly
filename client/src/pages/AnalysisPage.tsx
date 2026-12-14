import React, { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  FlipVertical2,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { classifyMove, formatEval } from '../engine/chessEngine';
import { stockfish } from '../engine/stockfishService';
import { BoardTheme, EvalResult, MoveClassification, PieceColor, PieceType, UserSettings } from '../types/chess';
import { ChessBoard } from '../components/ChessBoard';
import { ChessPieceSvg } from '../components/ChessPieces';
import { EvalBar } from '../components/EvalBar';
import { CLASSIFICATION_META, ClassificationBadge } from '../components/ClassificationBadge';
import { sound } from '../utils/sound';

interface AnalysisPageProps {
  initialPgn?: string | null;
  theme: BoardTheme;
  settings: UserSettings;
}

interface ReviewedMove {
  san: string;
  from: string;
  to: string;
  fen: string;
  color: PieceColor;
  evalCp: number;
  bestSan?: string;
  classification: MoveClassification;
}

const SUMMARY_TYPES: MoveClassification[] = [
  'brilliant',
  'great',
  'best',
  'excellent',
  'book',
  'inaccuracy',
  'mistake',
  'blunder',
];

export const AnalysisPage: React.FC<AnalysisPageProps> = ({ initialPgn, theme, settings }) => {
  const [moves, setMoves] = useState<Array<{ san: string; from: string; to: string; fen: string; color: PieceColor }>>([]);
  const [ply, setPly] = useState(0);
  const [orientation, setOrientation] = useState<PieceColor>('w');
  const [showBestArrow, setShowBestArrow] = useState(true);
  const [pgnInput, setPgnInput] = useState('');
  const [fenInput, setFenInput] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [editorMode, setEditorMode] = useState(false);
  const [editorFen, setEditorFen] = useState(new Chess().fen());
  const [selectedBrush, setSelectedBrush] = useState<{ color: PieceColor; type: PieceType } | 'erase'>({
    color: 'w',
    type: 'q',
  });
  const [editorTurn, setEditorTurn] = useState<PieceColor>('w');
  const [evalResult, setEvalResult] = useState<EvalResult>({ evalCp: 0, lines: [] });
  const [reviewedMoves, setReviewedMoves] = useState<ReviewedMove[] | null>(null);
  const [reviewRunning, setReviewRunning] = useState(false);
  const [reviewProgress, setReviewProgress] = useState('');
  const [usingWasm, setUsingWasm] = useState(false);

  const loadPgn = (pgnText: string) => {
    const c = new Chess();
    try {
      c.loadPgn(pgnText);
      const verbose = c.history({ verbose: true });
      const replay = new Chess();
      const list = verbose.map((m) => {
        replay.move(m);
        return {
          san: m.san,
          from: m.from,
          to: m.to,
          fen: replay.fen(),
          color: m.color,
        };
      });
      setMoves(list);
      setPly(list.length);
      setReviewedMoves(null);
      setShowImport(false);
    } catch {
      alert('Invalid PGN format');
    }
  };

  useEffect(() => {
    if (initialPgn) {
      loadPgn(initialPgn);
    }
  }, [initialPgn]);

  const currentFen = useMemo(() => {
    if (ply === 0 || moves.length === 0) return new Chess().fen();
    return moves[ply - 1]?.fen || new Chess().fen();
  }, [moves, ply]);

  const lastMove = useMemo(() => {
    if (ply === 0 || !moves[ply - 1]) return null;
    return { from: moves[ply - 1].from, to: moves[ply - 1].to };
  }, [moves, ply]);

  const currentReviewedMove = useMemo(() => {
    if (!reviewedMoves || ply === 0) return null;
    return reviewedMoves[ply - 1] || null;
  }, [reviewedMoves, ply]);

  useEffect(() => {
    let cancelled = false;
    stockfish.analyzePosition(currentFen, 12, 3).then((res) => {
      if (!cancelled) {
        setEvalResult(res);
        setUsingWasm(stockfish.isUsingWasm());
      }
    });
    return () => {
      cancelled = true;
    };
  }, [currentFen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft') setPly((p) => Math.max(0, p - 1));
      if (e.key === 'ArrowRight') setPly((p) => Math.min(moves.length, p + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moves.length]);

  const handleBoardMove = (from: string, to: string, promotion?: string): boolean => {
    const c = new Chess(currentFen);
    try {
      const m = c.move({ from, to, promotion: promotion || 'q' });
      if (!m) return false;
      const sliced = moves.slice(0, ply);
      const nextList = [
        ...sliced,
        { san: m.san, from: m.from, to: m.to, fen: c.fen(), color: m.color },
      ];
      setMoves(nextList);
      setPly(nextList.length);
      setReviewedMoves(null);
      if (m.captured) sound.capture();
      else sound.move();
      return true;
    } catch {
      return false;
    }
  };

  const runGameReview = async () => {
    if (moves.length === 0) return;
    setReviewRunning(true);
    setReviewProgress(`0 / ${moves.length}`);
    const result: ReviewedMove[] = [];
    const prevFen = new Chess().fen();
    let prevEval = await stockfish.analyzePosition(prevFen, 10, 1);

    for (let idx = 0; idx < moves.length; idx++) {
      const m = moves[idx];
      setReviewProgress(`${idx + 1} / ${moves.length}`);
      const nextEval = await stockfish.analyzePosition(m.fen, 10, 1);
      const isBest =
        prevEval.bestMove?.from === m.from && prevEval.bestMove?.to === m.to;
      const cls = classifyMove(prevEval.evalCp, nextEval.evalCp, isBest, m.color, idx);
      result.push({
        ...m,
        evalCp: nextEval.evalCp,
        bestSan: prevEval.bestMove?.san,
        classification: cls,
      });
      prevEval = nextEval;
    }
    setUsingWasm(stockfish.isUsingWasm());
    setReviewedMoves(result);
    setReviewRunning(false);
    setReviewProgress('');
  };

  const accuracyStats = useMemo(() => {
    if (!reviewedMoves || reviewedMoves.length === 0) return null;
    const scoreMap: Record<MoveClassification, number> = {
      brilliant: 100,
      great: 100,
      best: 100,
      excellent: 92,
      good: 82,
      book: 96,
      inaccuracy: 58,
      mistake: 32,
      blunder: 10,
    };
    const wMoves = reviewedMoves.filter((m) => m.color === 'w');
    const bMoves = reviewedMoves.filter((m) => m.color === 'b');
    const avg = (arr: ReviewedMove[]) =>
      arr.length === 0 ? 100 : Math.round(arr.reduce((s, m) => s + scoreMap[m.classification], 0) / arr.length);

    const countBy = (arr: ReviewedMove[], cls: MoveClassification) =>
      arr.filter((m) => m.classification === cls).length;

    return {
      white: avg(wMoves),
      black: avg(bMoves),
      wMoves,
      bMoves,
      countBy,
    };
  }, [reviewedMoves]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(300px, 590px) minmax(300px, 1fr)',
          gap: '20px',
          alignItems: 'start',
        }}
      >
        {/* Left: EvalBar + ChessBoard or Board Editor */}
        <div style={{ display: 'flex', gap: '10px', alignItems: 'stretch', width: '100%' }}>
          <EvalBar
            evalCp={evalResult.evalCp}
            mateIn={evalResult.mateIn}
            orientation={orientation}
            heightPx={540}
          />
          <div style={{ flex: 1 }}>
            {editorMode ? (
              <div className="chess-grid" style={{ maxWidth: '540px' }}>
                {['8', '7', '6', '5', '4', '3', '2', '1'].map((rank, rIdx) =>
                  ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((file, fIdx) => {
                    const sq = `${file}${rank}`;
                    const isLight = (rIdx + fIdx) % 2 === 0;
                    const edChess = new Chess(editorFen);
                    const piece = edChess.get(sq as never);
                    return (
                      <div
                        key={sq}
                        className="chess-square"
                        style={{ backgroundColor: isLight ? theme.light : theme.dark }}
                        onClick={() => {
                          const c = new Chess(editorFen);
                          if (selectedBrush === 'erase') {
                            c.remove(sq as never);
                          } else {
                            c.put({ color: selectedBrush.color, type: selectedBrush.type }, sq as never);
                          }
                          const parts = c.fen().split(' ');
                          parts[1] = editorTurn;
                          setEditorFen(parts.join(' '));
                        }}
                      >
                        {piece && (
                          <div style={{ width: '86%', height: '86%' }}>
                            <ChessPieceSvg color={piece.color} type={piece.type} styleId={settings.pieceStyleId} />
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <ChessBoard
                fen={currentFen}
                orientation={orientation}
                theme={theme}
                pieceStyleId={settings.pieceStyleId}
                interactive={true}
                playerColor="both"
                showCoordinates={settings.showCoordinates}
                coordPosition={settings.coordPosition}
                highlightLastMove={settings.highlightLastMove}
                showLegalMoves={settings.showLegalMoves}
                autoQueen={settings.autoQueen}
                lastMove={lastMove}
                bestMoveArrow={showBestArrow && evalResult.bestMove ? evalResult.bestMove : null}
                moveBadge={
                  currentReviewedMove
                    ? { square: currentReviewedMove.to, classification: currentReviewedMove.classification }
                    : null
                }
                onMove={handleBoardMove}
                sizePx={540}
              />
            )}
          </div>
        </div>

        {/* Right: Coach Review, Board Editor, Engine Lines & Move List */}
        <div className="panel-card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span
                className="font-mono-chess"
                style={{
                  fontSize: '18px',
                  fontWeight: 800,
                  padding: '4px 10px',
                  borderRadius: '6px',
                  background: evalResult.evalCp >= 0 ? '#f0f0f0' : '#181614',
                  color: evalResult.evalCp >= 0 ? '#181614' : '#f0f0f0',
                }}
              >
                {formatEval(evalResult.evalCp, evalResult.mateIn)}
              </span>
              <span style={{ fontSize: '13px', color: '#b0ada8', fontWeight: 600 }}>
                {usingWasm ? 'Stockfish 19 WASM · Depth 12' : 'Game Review & Engine'}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button className="btn-secondary" style={{ fontSize: '12px', padding: '6px 10px' }} onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}>
                <FlipVertical2 size={14} /> Flip
              </button>
              <button className="btn-secondary" style={{ fontSize: '12px', padding: '6px 10px' }} onClick={() => setShowImport((v) => !v)}>
                <Upload size={14} /> Import
              </button>
              <button
                className={editorMode ? 'btn-emerald' : 'btn-secondary'}
                style={{ fontSize: '12px', padding: '6px 10px' }}
                onClick={() => {
                  setEditorFen(currentFen);
                  setEditorMode((v) => !v);
                }}
              >
                <Edit3 size={14} /> Board Editor
              </button>
              <button
                className="btn-secondary"
                style={{ fontSize: '12px', padding: '6px 10px' }}
                onClick={() => navigator.clipboard?.writeText(currentFen)}
              >
                <Copy size={14} /> FEN
              </button>
              <button
                className="btn-secondary"
                style={{ fontSize: '12px', padding: '6px 10px' }}
                disabled={moves.length === 0}
                onClick={() => {
                  const c = new Chess();
                  moves.forEach((m) => c.move(m.san));
                  const blob = new Blob([c.pgn()], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'grandmaster-chessly-game.pgn';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download size={14} /> PGN
              </button>
              <button
                className="btn-secondary"
                style={{ fontSize: '12px', padding: '6px 10px' }}
                onClick={() => {
                  setMoves([]);
                  setPly(0);
                  setReviewedMoves(null);
                }}
              >
                <RotateCcw size={14} /> Reset
              </button>
            </div>
          </div>

          {editorMode && (
            <div style={{ background: '#24221f', padding: '12px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#81b64c' }}>
                BOARD EDITOR — CLICK SQUARES TO PLACE OR ERASE
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px' }}>
                {(['w', 'b'] as PieceColor[]).flatMap((col) =>
                  (['k', 'q', 'r', 'b', 'n', 'p'] as PieceType[]).map((pt) => {
                    const active = selectedBrush !== 'erase' && selectedBrush.color === col && selectedBrush.type === pt;
                    return (
                      <button
                        key={`${col}-${pt}`}
                        onClick={() => setSelectedBrush({ color: col, type: pt })}
                        style={{
                          padding: '4px',
                          borderRadius: '6px',
                          background: active ? 'rgba(129,182,76,0.28)' : '#1c1a17',
                          border: active ? '1px solid #81b64c' : '1px solid transparent',
                          cursor: 'pointer',
                          height: '38px',
                        }}
                      >
                        <ChessPieceSvg color={col} type={pt} styleId={settings.pieceStyleId} />
                      </button>
                    );
                  })
                )}
                <button
                  onClick={() => setSelectedBrush('erase')}
                  title="Erase piece"
                  style={{
                    padding: '4px',
                    borderRadius: '6px',
                    background: selectedBrush === 'erase' ? 'rgba(224,79,79,0.28)' : '#1c1a17',
                    border: selectedBrush === 'erase' ? '1px solid #e04f4f' : '1px solid transparent',
                    color: '#f07878',
                    cursor: 'pointer',
                    height: '38px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button className="btn-secondary" style={{ fontSize: '12px' }} onClick={() => setEditorTurn((t) => (t === 'w' ? 'b' : 'w'))}>
                  Turn: {editorTurn === 'w' ? 'White' : 'Black'}
                </button>
                <button className="btn-secondary" style={{ fontSize: '12px' }} onClick={() => setEditorFen('4k3/8/8/8/8/8/8/4K3 w - - 0 1')}>
                  Clear (Kings Only)
                </button>
                <button className="btn-secondary" style={{ fontSize: '12px' }} onClick={() => setEditorFen(new Chess().fen())}>
                  Start Pos
                </button>
                <button
                  className="btn-emerald"
                  style={{ fontSize: '12px', flex: 1 }}
                  onClick={() => {
                    try {
                      const c = new Chess(editorFen);
                      setMoves([{ san: 'Setup', from: 'a1', to: 'a1', fen: c.fen(), color: c.turn() }]);
                      setPly(1);
                      setReviewedMoves(null);
                      setEditorMode(false);
                    } catch {
                      alert('Position must have both Kings and no pawns on 1st/8th rank.');
                    }
                  }}
                >
                  Analyze Position
                </button>
              </div>
            </div>
          )}

          {showImport && (
            <div style={{ background: '#24221f', padding: '12px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <textarea
                rows={3}
                value={pgnInput}
                onChange={(e) => setPgnInput(e.target.value)}
                placeholder="Paste PGN here..."
                style={{ width: '100%', background: '#181614', color: '#fff', border: '1px solid rgba(255,255,255,0.14)', borderRadius: '6px', padding: '8px', fontSize: '12px' }}
              />
              <button className="btn-emerald" style={{ fontSize: '12px', padding: '6px 12px' }} onClick={() => loadPgn(pgnInput)}>
                Load PGN
              </button>
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  value={fenInput}
                  onChange={(e) => setFenInput(e.target.value)}
                  placeholder="Or paste FEN..."
                  style={{ flex: 1, background: '#181614', color: '#fff', border: '1px solid rgba(255,255,255,0.14)', borderRadius: '6px', padding: '6px 8px', fontSize: '12px' }}
                />
                <button
                  className="btn-secondary"
                  style={{ fontSize: '12px' }}
                  onClick={() => {
                    try {
                      const c = new Chess(fenInput);
                      setMoves([{ san: 'FEN', from: 'a1', to: 'a1', fen: c.fen(), color: c.turn() }]);
                      setPly(1);
                      setShowImport(false);
                    } catch {
                      alert('Invalid FEN');
                    }
                  }}
                >
                  Load FEN
                </button>
              </div>
            </div>
          )}

          {/* Coach Callout for the Current Move */}
          {currentReviewedMove && (
            <div
              style={{
                background: '#24221f',
                borderLeft: `4px solid ${CLASSIFICATION_META[currentReviewedMove.classification].bg}`,
                borderRadius: '8px',
                padding: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <ClassificationBadge classification={currentReviewedMove.classification} size={32} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: '14px', color: '#fff' }}>
                  {currentReviewedMove.san} is {CLASSIFICATION_META[currentReviewedMove.classification].label}
                </div>
                <div style={{ fontSize: '12px', color: '#b0ada8', marginTop: '2px' }}>
                  {CLASSIFICATION_META[currentReviewedMove.classification].desc}
                  {['inaccuracy', 'mistake', 'blunder'].includes(currentReviewedMove.classification) &&
                    currentReviewedMove.bestSan && (
                      <span style={{ color: '#81b64c', fontWeight: 700 }}>
                        {' '}Best was {currentReviewedMove.bestSan}.
                      </span>
                    )}
                </div>
              </div>
            </div>
          )}

          {/* Top Engine Lines */}
          <div style={{ background: '#1c1a17', borderRadius: '8px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#8f8c86' }}>TOP ENGINE LINES</span>
              <label style={{ fontSize: '11px', color: '#b0ada8', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                <input type="checkbox" checked={showBestArrow} onChange={(e) => setShowBestArrow(e.target.checked)} />
                Best Move Arrow
              </label>
            </div>
            {evalResult.lines.length === 0 ? (
              <div style={{ fontSize: '12px', color: '#7d7a75' }}>Game over position</div>
            ) : (
              evalResult.lines.map((line, i) => (
                <div key={i} className="font-mono-chess" style={{ fontSize: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, color: '#81b64c', minWidth: '46px' }}>
                    {formatEval(line.evalCp, line.mateIn)}
                  </span>
                  <span style={{ color: '#d0cdc7', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {line.moves.join(' ')}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Game Review Trigger & Summary */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              className="btn-emerald"
              disabled={moves.length === 0 || reviewRunning}
              onClick={runGameReview}
            >
              <Sparkles size={16} />{' '}
              {reviewRunning ? `Analyzing (${reviewProgress})...` : 'Run Full Game Review'}
            </button>

            {accuracyStats && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div style={{ background: '#24221f', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '11px', color: '#9c9892', fontWeight: 700 }}>WHITE ACCURACY</div>
                    <div style={{ fontSize: '22px', fontWeight: 800, color: '#fff' }}>{accuracyStats.white}%</div>
                  </div>
                  <div style={{ background: '#24221f', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '11px', color: '#9c9892', fontWeight: 700 }}>BLACK ACCURACY</div>
                    <div style={{ fontSize: '22px', fontWeight: 800, color: '#fff' }}>{accuracyStats.black}%</div>
                  </div>
                </div>

                {/* Classification Breakdown Table */}
                <div style={{ background: '#1c1a17', borderRadius: '8px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {SUMMARY_TYPES.map((cls) => {
                    const wCount = accuracyStats.countBy(accuracyStats.wMoves, cls);
                    const bCount = accuracyStats.countBy(accuracyStats.bMoves, cls);
                    if (wCount === 0 && bCount === 0) return null;
                    return (
                      <div key={cls} style={{ display: 'grid', gridTemplateColumns: '36px 1fr 36px', alignItems: 'center', fontSize: '12px' }}>
                        <span className="font-mono-chess" style={{ fontWeight: 700, textAlign: 'center' }}>{wCount}</span>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <ClassificationBadge classification={cls} size={18} />
                          <span style={{ color: '#d0cdc7', fontWeight: 600 }}>{CLASSIFICATION_META[cls].label}</span>
                        </div>
                        <span className="font-mono-chess" style={{ fontWeight: 700, textAlign: 'center' }}>{bCount}</span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {reviewedMoves && reviewedMoves.length > 0 && (
              <svg viewBox="0 0 300 60" style={{ width: '100%', height: '64px', background: '#181614', borderRadius: '6px' }}>
                <line x1="0" y1="30" x2="300" y2="30" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
                <polyline
                  fill="none"
                  stroke="#81b64c"
                  strokeWidth="2"
                  points={reviewedMoves
                    .map((m, idx) => {
                      const x = (idx / Math.max(1, reviewedMoves.length - 1)) * 300;
                      const clamped = Math.max(-800, Math.min(800, m.evalCp));
                      const y = 30 - (clamped / 800) * 26;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />
              </svg>
            )}
          </div>

          {/* Navigation Controls */}
          <div style={{ display: 'flex', gap: '6px' }}>
            <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setPly(0)} disabled={ply === 0}>
              <ChevronFirst size={17} />
            </button>
            <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setPly((p) => Math.max(0, p - 1))} disabled={ply === 0}>
              <ChevronLeft size={17} />
            </button>
            <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setPly((p) => Math.min(moves.length, p + 1))} disabled={ply >= moves.length}>
              <ChevronRight size={17} />
            </button>
            <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setPly(moves.length)} disabled={ply >= moves.length}>
              <ChevronLast size={17} />
            </button>
          </div>

          {/* Clickable Move List with Classification Icons */}
          <div
            className="font-mono-chess"
            style={{
              background: '#1c1a17',
              borderRadius: '8px',
              padding: '10px',
              maxHeight: '210px',
              overflowY: 'auto',
              display: 'grid',
              gridTemplateColumns: '36px 1fr 1fr',
              gap: '4px 8px',
              fontSize: '13px',
            }}
          >
            {moves.length === 0 ? (
              <span style={{ gridColumn: '1 / -1', color: '#7d7a75' }}>Make moves on the board or import a PGN</span>
            ) : (
              Array.from({ length: Math.ceil(moves.length / 2) }).map((_, i) => {
                const wIdx = i * 2;
                const bIdx = i * 2 + 1;
                const wRev = reviewedMoves?.[wIdx];
                const bRev = reviewedMoves?.[bIdx];

                return (
                  <React.Fragment key={i}>
                    <span style={{ color: '#7d7a75' }}>{i + 1}.</span>
                    <button
                      onClick={() => setPly(wIdx + 1)}
                      style={{
                        background: ply === wIdx + 1 ? 'rgba(129,182,76,0.28)' : 'transparent',
                        border: 'none',
                        color: '#f0f0f0',
                        textAlign: 'left',
                        cursor: 'pointer',
                        borderRadius: '4px',
                        padding: '2px 6px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span>{moves[wIdx]?.san}</span>
                      {wRev && <ClassificationBadge classification={wRev.classification} size={16} />}
                    </button>
                    {moves[bIdx] ? (
                      <button
                        onClick={() => setPly(bIdx + 1)}
                        style={{
                          background: ply === bIdx + 1 ? 'rgba(129,182,76,0.28)' : 'transparent',
                          border: 'none',
                          color: '#d0cdc7',
                          textAlign: 'left',
                          cursor: 'pointer',
                          borderRadius: '4px',
                          padding: '2px 6px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <span>{moves[bIdx].san}</span>
                        {bRev && <ClassificationBadge classification={bRev.classification} size={16} />}
                      </button>
                    ) : (
                      <span />
                    )}
                  </React.Fragment>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
