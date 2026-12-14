import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { CheckCircle2, Flame, HelpCircle, Play, RotateCcw, Timer, XCircle, Zap } from 'lucide-react';
import { PUZZLES } from '../data/chessData';
import { BoardTheme, PieceColor, UserSettings } from '../types/chess';
import { ChessBoard } from '../components/ChessBoard';
import { sound } from '../utils/sound';

interface PuzzlesPageProps {
  theme: BoardTheme;
  settings: UserSettings;
  puzzleRating: number;
  onUpdatePuzzleRating: (newRating: number) => void;
}

export const PuzzlesPage: React.FC<PuzzlesPageProps> = ({
  theme,
  settings,
  puzzleRating,
  onUpdatePuzzleRating,
}) => {
  const [mode, setMode] = useState<'standard' | 'rush'>('standard');
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [fen, setFen] = useState(PUZZLES[0].fen);
  const [status, setStatus] = useState<'playing' | 'correct' | 'wrong' | 'solved'>('playing');
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [streak, setStreak] = useState(0);

  // Puzzle Rush state
  const [rushActive, setRushActive] = useState(false);
  const [rushTime, setRushTime] = useState(180);
  const [rushScore, setRushScore] = useState(0);
  const [rushStrikes, setRushStrikes] = useState(0);

  const chessRef = useRef(new Chess(PUZZLES[0].fen));
  const puzzle = PUZZLES[puzzleIdx];
  const playerColor: PieceColor = useMemo(() => new Chess(puzzle.fen).turn(), [puzzle.fen]);

  const loadPuzzle = (idx: number) => {
    const p = PUZZLES[idx % PUZZLES.length];
    chessRef.current = new Chess(p.fen);
    setPuzzleIdx(idx % PUZZLES.length);
    setStepIdx(0);
    setFen(p.fen);
    setStatus('playing');
    setLastMove(null);
    setShowHint(false);
  };

  // Rush countdown
  useEffect(() => {
    if (!rushActive) return;
    const t = setInterval(() => {
      setRushTime((prev) => {
        if (prev <= 1) {
          setRushActive(false);
          sound.gameEnd();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [rushActive]);

  const startRush = () => {
    setMode('rush');
    setRushScore(0);
    setRushStrikes(0);
    setRushTime(180);
    setRushActive(true);
    loadPuzzle(0);
    sound.gameStart();
  };

  const handleMove = (from: string, to: string, promotion?: string): boolean => {
    if (status === 'solved') return false;
    if (mode === 'rush' && !rushActive) return false;

    const temp = new Chess(chessRef.current.fen());
    let moveRes;
    try {
      moveRes = temp.move({ from, to, promotion: promotion || 'q' });
    } catch {
      return false;
    }
    if (!moveRes) return false;

    const expectedSan = puzzle.solution[stepIdx];
    const isCorrect =
      moveRes.san === expectedSan ||
      moveRes.san.replace(/[+#]/g, '') === expectedSan.replace(/[+#]/g, '');

    if (!isCorrect) {
      sound.puzzleWrong();
      setStatus('wrong');
      setStreak(0);
      if (mode === 'rush') {
        const nextStrikes = rushStrikes + 1;
        setRushStrikes(nextStrikes);
        if (nextStrikes >= 3) {
          setRushActive(false);
          sound.gameEnd();
        } else {
          setTimeout(() => loadPuzzle(puzzleIdx + 1), 650);
        }
      } else {
        onUpdatePuzzleRating(Math.max(400, puzzleRating - 12));
      }
      return false;
    }

    // Apply player's correct move
    chessRef.current.move({ from, to, promotion: promotion || 'q' });
    setFen(chessRef.current.fen());
    setLastMove({ from: moveRes.from, to: moveRes.to });
    sound.puzzleCorrect();

    const nextStep = stepIdx + 1;
    if (nextStep >= puzzle.solution.length) {
      // Puzzle complete!
      setStatus('solved');
      setStreak((s) => s + 1);
      if (mode === 'rush') {
        setRushScore((s) => s + 1);
        setTimeout(() => loadPuzzle(puzzleIdx + 1), 450);
      } else {
        onUpdatePuzzleRating(puzzleRating + 14);
      }
      return true;
    }

    // Play opponent's forced reply after short delay
    setStatus('correct');
    setStepIdx(nextStep + 1);
    setTimeout(() => {
      const oppSan = puzzle.solution[nextStep];
      const oppMove = chessRef.current.move(oppSan);
      if (oppMove) {
        setFen(chessRef.current.fen());
        setLastMove({ from: oppMove.from, to: oppMove.to });
        setStatus('playing');
      }
    }, 350);

    return true;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          className={mode === 'standard' ? 'btn-emerald' : 'btn-secondary'}
          onClick={() => {
            setMode('standard');
            setRushActive(false);
          }}
        >
          <Zap size={16} /> Rated Puzzles
        </button>
        <button className={mode === 'rush' ? 'btn-emerald' : 'btn-secondary'} onClick={startRush}>
          <Flame size={16} /> Puzzle Blitz (3 Min)
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(280px, 540px) minmax(280px, 1fr)',
          gap: '20px',
          alignItems: 'start',
        }}
      >
        <ChessBoard
          fen={fen}
          orientation={playerColor}
          theme={theme}
          interactive={status !== 'solved' && (mode === 'standard' || rushActive)}
          playerColor={playerColor}
          showCoordinates={settings.showCoordinates}
          showLegalMoves={settings.showLegalMoves}
          autoQueen={settings.autoQueen}
          lastMove={lastMove}
          onMove={handleMove}
          sizePx={540}
        />

        <div className="panel-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {mode === 'rush' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '20px', fontWeight: 800 }}>
                  <Timer size={22} color="#e6912c" />
                  <span className="font-mono-chess">
                    {Math.floor(rushTime / 60)}:{(rushTime % 60).toString().padStart(2, '0')}
                  </span>
                </div>
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#81b64c' }}>Score: {rushScore}</div>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', color: '#b0ada8' }}>Strikes:</span>
                {[0, 1, 2].map((i) => (
                  <XCircle key={i} size={20} color={i < rushStrikes ? '#e04f4f' : '#4a4742'} />
                ))}
              </div>
              {!rushActive && (
                <div style={{ padding: '12px', background: '#24221f', borderRadius: '8px' }}>
                  <div style={{ fontWeight: 700, fontSize: '15px', marginBottom: '6px' }}>
                    Rush Complete! Final Score: {rushScore}
                  </div>
                  <button className="btn-emerald" onClick={startRush}>
                    <Play size={15} /> Play Again
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '12px', color: '#9c9892', fontWeight: 700 }}>PUZZLE RATING</div>
                <div style={{ fontSize: '24px', fontWeight: 800, color: '#81b64c' }}>{puzzleRating}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '12px', color: '#9c9892', fontWeight: 700 }}>STREAK</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#f7c045' }}>🔥 {streak}</div>
              </div>
            </div>
          )}

          <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ fontWeight: 700, fontSize: '17px' }}>{puzzle.title}</span>
              <span style={{ fontSize: '12px', color: '#9c9892', fontWeight: 600 }}>Rated {puzzle.rating}</span>
            </div>
            <p style={{ margin: '0 0 10px', fontSize: '13px', color: '#b0ada8', lineHeight: 1.5 }}>
              {puzzle.description}
            </p>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {puzzle.themes.map((t) => (
                <span
                  key={t}
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '3px 8px',
                    borderRadius: '999px',
                    background: '#24221f',
                    color: '#d0cdc7',
                  }}
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* Turn & Feedback Banner */}
          <div
            style={{
              padding: '12px',
              borderRadius: '8px',
              background:
                status === 'solved'
                  ? 'rgba(129, 182, 76, 0.2)'
                  : status === 'wrong'
                  ? 'rgba(224, 79, 79, 0.2)'
                  : '#24221f',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontWeight: 600,
              fontSize: '14px',
            }}
          >
            {status === 'solved' ? (
              <>
                <CheckCircle2 size={20} color="#81b64c" /> Puzzle Solved! Great vision.
              </>
            ) : status === 'wrong' ? (
              <>
                <XCircle size={20} color="#e04f4f" /> Not quite — try another move!
              </>
            ) : (
              <>
                <span
                  style={{
                    width: '14px',
                    height: '14px',
                    borderRadius: '50%',
                    background: playerColor === 'w' ? '#fff' : '#181614',
                    border: '2px solid #81b64c',
                  }}
                />
                {playerColor === 'w' ? 'White to move' : 'Black to move'}
              </>
            )}
          </div>

          {showHint && (
            <div style={{ fontSize: '13px', color: '#f7c045', background: '#24221f', padding: '10px', borderRadius: '6px' }}>
              Hint: Look at <strong>{puzzle.solution[stepIdx]}</strong>
            </div>
          )}

          {mode === 'standard' && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setShowHint(true)}>
                <HelpCircle size={15} /> Hint
              </button>
              <button className="btn-secondary" style={{ flex: 1 }} onClick={() => loadPuzzle(puzzleIdx)}>
                <RotateCcw size={15} /> Retry
              </button>
              <button className="btn-emerald" style={{ flex: 1 }} onClick={() => loadPuzzle(puzzleIdx + 1)}>
                Next Puzzle
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
