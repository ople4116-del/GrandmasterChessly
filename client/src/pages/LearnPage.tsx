import React, { useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  HelpCircle,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react';
import { LESSONS, OPENINGS } from '../data/chessData';
import { findBestBotMove } from '../engine/chessEngine';
import { BoardTheme, PieceColor, UserSettings } from '../types/chess';
import { ChessBoard } from '../components/ChessBoard';
import { sound } from '../utils/sound';

interface LearnPageProps {
  theme: BoardTheme;
  settings: UserSettings;
}

const ENDGAME_DRILLS = [
  {
    id: 'lucena',
    title: 'Lucena Position (Winning)',
    goal: 'Build the bridge and promote your e7 pawn to win.',
    fen: '1K1k4/1P6/8/8/8/8/r7/4R3 w - - 0 1',
  },
  {
    id: 'kp_opposition',
    title: 'King & Pawn Opposition',
    goal: 'Use key squares and opposition to escort your pawn to promotion.',
    fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1',
  },
  {
    id: 'rook_mate',
    title: 'Rook & King Checkmate',
    goal: 'Drive the lone Black King to the edge and deliver checkmate.',
    fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1',
  },
  {
    id: 'two_bishops',
    title: 'Two Bishops Checkmate',
    goal: 'Coordinate your King and both Bishops to trap Black in the corner.',
    fen: '8/8/8/4k3/8/8/2BB4/4K3 w - - 0 1',
  },
];

const OPENING_TRAPS = [
  {
    id: 'fried_liver',
    title: 'Fried Liver Attack',
    side: 'w' as PieceColor,
    fen: 'r1bqkb1r/ppp2ppp/2n5/3np1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - 0 6',
    expected: 'Nxf7',
    desc: 'Black recaptured on d5 with the Knight. Sacrifice on f7 to drag the King into the center!',
  },
  {
    id: 'fishing_pole',
    title: 'Fishing Pole Trap',
    side: 'b' as PieceColor,
    fen: 'r1bqk2r/pppp1ppp/2n2n2/1Bb1p3/4P3/2N2N2/PPPP1PPP/R1BQ1RK1 b kq - 5 5',
    expected: 'Ng4',
    desc: 'Bait White into playing h3 and prepare ...h5 to open the h-file for your Queen and Rook!',
  },
  {
    id: 'stafford_trap',
    title: 'Stafford Gambit Trap',
    side: 'b' as PieceColor,
    fen: 'r1bqkb1r/pppp1ppp/2n5/4N3/4P3/8/PPPP1PPP/RNBQKB1R b KQkq - 0 4',
    expected: 'Nxe5',
    desc: 'Recapture on e5, or play ...Qh4 / ...Bc5 traps if White gets greedy!',
  },
  {
    id: 'lasker_trap',
    title: 'Lasker Trap (Albin Countergambit)',
    side: 'b' as PieceColor,
    fen: 'rnbqkbnr/ppp2ppp/8/3pP3/1B6/8/PPP1PPPP/RN1QKBNR b KQkq - 1 4',
    expected: 'Nc6',
    desc: 'Develop with tempo against the Bishop on b4!',
  },
];

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

function randomSquare(): string {
  return FILES[Math.floor(Math.random() * 8)] + RANKS[Math.floor(Math.random() * 8)];
}

export const LearnPage: React.FC<LearnPageProps> = ({ theme, settings }) => {
  const [tab, setTab] = useState<'lessons' | 'openings' | 'traps' | 'vision' | 'endgames'>('lessons');

  // Traps state
  const [trapIdx, setTrapIdx] = useState(0);
  const [trapFen, setTrapFen] = useState(OPENING_TRAPS[0].fen);
  const [trapMsg, setTrapMsg] = useState('');
  const trapRef = useRef(new Chess(OPENING_TRAPS[0].fen));

  // Lessons state
  const [selectedLessonIdx, setSelectedLessonIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [lessonFen, setLessonFen] = useState(LESSONS[0].steps[0].fen);
  const [lessonFeedback, setLessonFeedback] = useState<string>('');
  const [showHint, setShowHint] = useState(false);
  const lessonChessRef = useRef(new Chess(LESSONS[0].steps[0].fen));

  // Openings state
  const [selectedOpeningIdx, setSelectedOpeningIdx] = useState(0);
  const [openingPly, setOpeningPly] = useState(0);

  // Vision Trainer state
  const [visionActive, setVisionActive] = useState(false);
  const [visionOrientation, setVisionOrientation] = useState<PieceColor>('w');
  const [visionTarget, setVisionTarget] = useState<string>('e4');
  const [visionTime, setVisionTime] = useState(30);
  const [visionScore, setVisionScore] = useState(0);
  const [visionMisses, setVisionMisses] = useState(0);
  const [visionBest, setVisionBest] = useState(0);
  const [visionFlash, setVisionFlash] = useState<{ sq: string; ok: boolean } | null>(null);

  // Endgame Drills state
  const [drillIdx, setDrillIdx] = useState(0);
  const [drillFen, setDrillFen] = useState(ENDGAME_DRILLS[0].fen);
  const [drillStatus, setDrillStatus] = useState<string>('');
  const drillChessRef = useRef(new Chess(ENDGAME_DRILLS[0].fen));

  useEffect(() => {
    if (!visionActive) return;
    const t = setInterval(() => {
      setVisionTime((prev) => {
        if (prev <= 1) {
          setVisionActive(false);
          sound.gameEnd();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [visionActive]);

  const startVision = () => {
    setVisionScore(0);
    setVisionMisses(0);
    setVisionTime(30);
    setVisionTarget(randomSquare());
    setVisionActive(true);
    sound.gameStart();
  };

  const handleVisionClick = (sq: string) => {
    if (!visionActive) return;
    if (sq === visionTarget) {
      sound.puzzleCorrect();
      const next = visionScore + 1;
      setVisionScore(next);
      if (next > visionBest) setVisionBest(next);
      setVisionFlash({ sq, ok: true });
      setVisionTarget(randomSquare());
    } else {
      sound.puzzleWrong();
      setVisionMisses((m) => m + 1);
      setVisionFlash({ sq, ok: false });
    }
    setTimeout(() => setVisionFlash(null), 220);
  };

  const loadDrill = (idx: number) => {
    const d = ENDGAME_DRILLS[idx];
    setDrillIdx(idx);
    drillChessRef.current = new Chess(d.fen);
    setDrillFen(d.fen);
    setDrillStatus('');
  };

  const handleDrillMove = (from: string, to: string, promotion?: string): boolean => {
    if (drillChessRef.current.isGameOver()) return false;
    let res;
    try {
      res = drillChessRef.current.move({ from, to, promotion: promotion || 'q' });
    } catch {
      return false;
    }
    if (!res) return false;
    setDrillFen(drillChessRef.current.fen());
    if (res.captured) sound.capture();
    else sound.move();

    if (drillChessRef.current.isGameOver()) {
      setDrillStatus(drillChessRef.current.isCheckmate() ? 'Checkmate! Drill completed!' : 'Draw');
      sound.gameEnd();
      return true;
    }

    setTimeout(() => {
      const bot = findBestBotMove(drillChessRef.current.fen(), 2, 0);
      if (bot) {
        const bRes = drillChessRef.current.move({
          from: bot.from,
          to: bot.to,
          promotion: bot.promotion || 'q',
        });
        if (bRes) {
          setDrillFen(drillChessRef.current.fen());
          if (bRes.captured) sound.capture();
          else sound.move();
          if (drillChessRef.current.isGameOver()) {
            setDrillStatus('Game Over');
          }
        }
      }
    }, 280);
    return true;
  };

  const currentLesson = LESSONS[selectedLessonIdx];
  const currentStep = currentLesson.steps[stepIdx];

  const selectLesson = (idx: number) => {
    const l = LESSONS[idx];
    setSelectedLessonIdx(idx);
    setStepIdx(0);
    setLessonFen(l.steps[0].fen);
    lessonChessRef.current = new Chess(l.steps[0].fen);
    setLessonFeedback('');
    setShowHint(false);
  };

  const handleLessonMove = (from: string, to: string, promotion?: string): boolean => {
    const temp = new Chess(lessonChessRef.current.fen());
    let res;
    try {
      res = temp.move({ from, to, promotion: promotion || 'q' });
    } catch {
      return false;
    }
    if (!res) return false;

    const matched = currentStep.expectedMoves.some(
      (exp) => exp === res.san || exp.replace(/[+#]/g, '') === res.san.replace(/[+#]/g, '')
    );

    if (!matched) {
      sound.puzzleWrong();
      setLessonFeedback('Not the lesson move — try again or use a Hint!');
      return false;
    }

    lessonChessRef.current.move({ from, to, promotion: promotion || 'q' });
    setLessonFen(lessonChessRef.current.fen());
    sound.puzzleCorrect();

    if (stepIdx + 1 < currentLesson.steps.length) {
      setLessonFeedback('Correct! Advancing to next step...');
      setTimeout(() => {
        const nextStep = stepIdx + 1;
        setStepIdx(nextStep);
        setLessonFen(currentLesson.steps[nextStep].fen);
        lessonChessRef.current = new Chess(currentLesson.steps[nextStep].fen);
        setLessonFeedback('');
        setShowHint(false);
      }, 800);
    } else {
      setLessonFeedback('Lesson Complete! Well played.');
    }
    return true;
  };

  const currentOpening = OPENINGS[selectedOpeningIdx];
  const openingChess = new Chess();
  let openingLastMove: { from: string; to: string } | null = null;
  for (let i = 0; i < openingPly && i < currentOpening.moves.length; i++) {
    const m = openingChess.move(currentOpening.moves[i]);
    if (m) openingLastMove = { from: m.from, to: m.to };
  }

  const visionRanks = visionOrientation === 'w' ? RANKS : [...RANKS].reverse();
  const visionFiles = visionOrientation === 'w' ? FILES : [...FILES].reverse();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button className={tab === 'lessons' ? 'btn-emerald' : 'btn-secondary'} onClick={() => setTab('lessons')}>
          <BookOpen size={16} /> Lessons
        </button>
        <button className={tab === 'openings' ? 'btn-emerald' : 'btn-secondary'} onClick={() => setTab('openings')}>
          <Compass size={16} /> Openings Explorer
        </button>
        <button className={tab === 'traps' ? 'btn-emerald' : 'btn-secondary'} onClick={() => setTab('traps')}>
          <Target size={16} /> Opening Traps
        </button>
        <button className={tab === 'vision' ? 'btn-emerald' : 'btn-secondary'} onClick={() => setTab('vision')}>
          <Crosshair size={16} /> Coordinate Vision
        </button>
        <button className={tab === 'endgames' ? 'btn-emerald' : 'btn-secondary'} onClick={() => setTab('endgames')}>
          <Target size={16} /> Endgame Drills
        </button>
      </div>

      {tab === 'lessons' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(280px, 520px) minmax(280px, 1fr)',
            gap: '20px',
            alignItems: 'start',
          }}
        >
          <ChessBoard
            fen={lessonFen}
            theme={theme}
            pieceStyleId={settings.pieceStyleId}
            interactive={true}
            playerColor="w"
            showCoordinates={settings.showCoordinates}
            coordPosition={settings.coordPosition}
            showLegalMoves={settings.showLegalMoves}
            autoQueen={settings.autoQueen}
            onMove={handleLessonMove}
            sizePx={520}
          />

          <div className="panel-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {LESSONS.map((l, idx) => (
                <button
                  key={l.id}
                  onClick={() => selectLesson(idx)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: idx === selectedLessonIdx ? '1px solid #81b64c' : '1px solid transparent',
                    background: idx === selectedLessonIdx ? 'rgba(129, 182, 76, 0.16)' : '#24221f',
                    color: '#f0f0f0',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '14px' }}>
                    <span>{l.title}</span>
                    <span style={{ fontSize: '11px', color: '#81b64c' }}>{l.difficulty}</span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#9c9892', marginTop: '2px' }}>{l.category}</div>
                </button>
              ))}
            </div>

            <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '14px' }}>
              <div style={{ fontSize: '12px', color: '#81b64c', fontWeight: 700, marginBottom: '4px' }}>
                STEP {stepIdx + 1} OF {currentLesson.steps.length}
              </div>
              <p style={{ margin: '0 0 12px', fontSize: '14px', lineHeight: 1.55 }}>{currentStep.instruction}</p>

              {lessonFeedback && (
                <div
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    background: 'rgba(129, 182, 76, 0.15)',
                    fontSize: '13px',
                    fontWeight: 600,
                    marginBottom: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <CheckCircle2 size={16} color="#81b64c" /> {lessonFeedback}
                </div>
              )}

              {showHint && (
                <div style={{ fontSize: '13px', color: '#f7c045', marginBottom: '10px' }}>
                  Hint: {currentStep.hint}
                </div>
              )}

              <button className="btn-secondary" onClick={() => setShowHint(true)}>
                <HelpCircle size={15} /> Show Hint
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'openings' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(280px, 520px) minmax(280px, 1fr)',
            gap: '20px',
            alignItems: 'start',
          }}
        >
          <ChessBoard
            fen={openingChess.fen()}
            theme={theme}
            pieceStyleId={settings.pieceStyleId}
            interactive={false}
            showCoordinates={settings.showCoordinates}
            coordPosition={settings.coordPosition}
            lastMove={openingLastMove}
            onMove={() => false}
            sizePx={520}
          />

          <div className="panel-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {OPENINGS.map((op, idx) => (
                <button
                  key={op.eco + op.name}
                  onClick={() => {
                    setSelectedOpeningIdx(idx);
                    setOpeningPly(op.moves.length);
                  }}
                  className={idx === selectedOpeningIdx ? 'btn-emerald' : 'btn-secondary'}
                  style={{ fontSize: '12px', padding: '6px 12px' }}
                >
                  {op.eco}: {op.name}
                </button>
              ))}
            </div>

            <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '12px' }}>
              <h3 style={{ margin: '0 0 6px', fontSize: '18px', fontWeight: 800 }}>
                {currentOpening.eco} — {currentOpening.name}
              </h3>
              <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#b0ada8', lineHeight: 1.5 }}>
                {currentOpening.description}
              </p>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
                {currentOpening.moves.map((mv, idx) => (
                  <button
                    key={idx}
                    onClick={() => setOpeningPly(idx + 1)}
                    className="font-mono-chess"
                    style={{
                      padding: '4px 8px',
                      borderRadius: '5px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: 700,
                      background: openingPly === idx + 1 ? '#81b64c' : '#24221f',
                      color: openingPly === idx + 1 ? '#fff' : '#d0cdc7',
                    }}
                  >
                    {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}.` : ''}
                    {mv}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
                <button
                  className="btn-secondary"
                  disabled={openingPly <= 0}
                  onClick={() => setOpeningPly((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft size={16} /> Prev
                </button>
                <button
                  className="btn-secondary"
                  disabled={openingPly >= currentOpening.moves.length}
                  onClick={() => setOpeningPly((p) => Math.min(currentOpening.moves.length, p + 1))}
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>

              <div style={{ fontSize: '12px', fontWeight: 700, color: '#81b64c', marginBottom: '6px' }}>
                KEY STRATEGIC IDEAS
              </div>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: '#d0cdc7', lineHeight: 1.6 }}>
                {currentOpening.keyIdeas.map((idea) => (
                  <li key={idea}>{idea}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {tab === 'traps' && (() => {
        const trap = OPENING_TRAPS[trapIdx];
        return (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(280px, 520px) minmax(280px, 1fr)',
              gap: '20px',
              alignItems: 'start',
            }}
          >
            <ChessBoard
              fen={trapFen}
              orientation={trap.side}
              theme={theme}
              pieceStyleId={settings.pieceStyleId}
              interactive={true}
              playerColor={trap.side}
              showCoordinates={settings.showCoordinates}
              coordPosition={settings.coordPosition}
              showLegalMoves={settings.showLegalMoves}
              autoQueen={settings.autoQueen}
              onMove={(from, to, promo) => {
                const c = new Chess(trapRef.current.fen());
                try {
                  const m = c.move({ from, to, promotion: promo || 'q' });
                  if (!m) return false;
                  if (m.san.replace(/[+#]/g, '') === trap.expected.replace(/[+#]/g, '')) {
                    trapRef.current.move({ from, to, promotion: promo || 'q' });
                    setTrapFen(trapRef.current.fen());
                    setTrapMsg(`Trap sprung! ${m.san} is the key tactical strike.`);
                    sound.puzzleCorrect();
                    return true;
                  }
                  sound.puzzleWrong();
                  setTrapMsg(`Not quite! Look for ${trap.expected}.`);
                  return false;
                } catch {
                  return false;
                }
              }}
              sizePx={520}
            />
            <div className="panel-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}>Opening Trap Trainer</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {OPENING_TRAPS.map((t, idx) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setTrapIdx(idx);
                      trapRef.current = new Chess(t.fen);
                      setTrapFen(t.fen);
                      setTrapMsg('');
                    }}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: idx === trapIdx ? '1px solid #81b64c' : '1px solid transparent',
                      background: idx === trapIdx ? 'rgba(129, 182, 76, 0.16)' : '#24221f',
                      color: '#f0f0f0',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '14px' }}>{t.title}</div>
                    <div style={{ fontSize: '12px', color: '#9c9892', marginTop: '2px' }}>{t.desc}</div>
                  </button>
                ))}
              </div>
              {trapMsg && (
                <div style={{ padding: '10px', borderRadius: '8px', background: 'rgba(129,182,76,0.16)', fontWeight: 600, fontSize: '13px' }}>
                  {trapMsg}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {tab === 'vision' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(280px, 500px) minmax(280px, 1fr)',
            gap: '20px',
            alignItems: 'start',
          }}
        >
          <div style={{ position: 'relative', width: '100%', maxWidth: '500px' }}>
            <div className="chess-grid">
              {visionRanks.map((r) =>
                visionFiles.map((f) => {
                  const sq = `${f}${r}`;
                  const actualR = RANKS.indexOf(r);
                  const actualC = FILES.indexOf(f);
                  const isLight = (actualR + actualC) % 2 === 0;
                  const flash = visionFlash && visionFlash.sq === sq ? visionFlash : null;
                  return (
                    <div
                      key={sq}
                      className="chess-square"
                      onClick={() => handleVisionClick(sq)}
                      style={{
                        backgroundColor: flash
                          ? flash.ok
                            ? '#81b64c'
                            : '#e04f4f'
                          : isLight
                          ? theme.light
                          : theme.dark,
                      }}
                    />
                  );
                })
              )}
            </div>
            {visionActive && (
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  background: 'rgba(18, 16, 14, 0.86)',
                  color: '#fff',
                  fontSize: '42px',
                  fontWeight: 900,
                  padding: '10px 26px',
                  borderRadius: '14px',
                  pointerEvents: 'none',
                  border: '2px solid rgba(255,255,255,0.18)',
                }}
              >
                {visionTarget}
              </div>
            )}
          </div>

          <div className="panel-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}>Coordinate Vision Trainer</h2>
            <p style={{ margin: 0, fontSize: '13px', color: '#b0ada8' }}>
              Click the target square as fast as you can in 30 seconds to build instant board vision!
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', textAlign: 'center' }}>
              <div style={{ background: '#24221f', padding: '10px', borderRadius: '8px' }}>
                <div style={{ fontSize: '11px', color: '#9c9892' }}>TIME</div>
                <div className="font-mono-chess" style={{ fontSize: '22px', fontWeight: 800, color: '#e6912c' }}>{visionTime}s</div>
              </div>
              <div style={{ background: '#24221f', padding: '10px', borderRadius: '8px' }}>
                <div style={{ fontSize: '11px', color: '#9c9892' }}>SCORE</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#81b64c' }}>{visionScore}</div>
              </div>
              <div style={{ background: '#24221f', padding: '10px', borderRadius: '8px' }}>
                <div style={{ fontSize: '11px', color: '#9c9892' }}>BEST</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#f7c045' }}>{visionBest}</div>
              </div>
            </div>
            {visionMisses > 0 && (
              <div style={{ fontSize: '12px', color: '#9c9892' }}>
                Accuracy: {Math.round((visionScore / Math.max(1, visionScore + visionMisses)) * 100)}%
              </div>
            )}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                className={visionOrientation === 'w' ? 'btn-emerald' : 'btn-secondary'}
                style={{ flex: 1 }}
                onClick={() => setVisionOrientation('w')}
              >
                White View
              </button>
              <button
                className={visionOrientation === 'b' ? 'btn-emerald' : 'btn-secondary'}
                style={{ flex: 1 }}
                onClick={() => setVisionOrientation('b')}
              >
                Black View
              </button>
            </div>
            <button className="btn-emerald" onClick={startVision}>
              <Play size={16} /> {visionActive ? 'Restart 30s Drill' : 'Start 30s Drill'}
            </button>
          </div>
        </div>
      )}

      {tab === 'endgames' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(280px, 520px) minmax(280px, 1fr)',
            gap: '20px',
            alignItems: 'start',
          }}
        >
          <ChessBoard
            fen={drillFen}
            theme={theme}
            pieceStyleId={settings.pieceStyleId}
            interactive={true}
            playerColor="w"
            showCoordinates={settings.showCoordinates}
            coordPosition={settings.coordPosition}
            showLegalMoves={settings.showLegalMoves}
            autoQueen={settings.autoQueen}
            onMove={handleDrillMove}
            sizePx={520}
          />

          <div className="panel-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}>Endgame Drills</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {ENDGAME_DRILLS.map((d, idx) => (
                <button
                  key={d.id}
                  onClick={() => loadDrill(idx)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: idx === drillIdx ? '1px solid #81b64c' : '1px solid transparent',
                    background: idx === drillIdx ? 'rgba(129, 182, 76, 0.16)' : '#24221f',
                    color: '#f0f0f0',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '14px' }}>{d.title}</div>
                  <div style={{ fontSize: '12px', color: '#9c9892', marginTop: '2px' }}>{d.goal}</div>
                </button>
              ))}
            </div>
            {drillStatus && (
              <div style={{ padding: '10px', background: 'rgba(129,182,76,0.2)', borderRadius: '8px', fontWeight: 700 }}>
                {drillStatus}
              </div>
            )}
            <button className="btn-secondary" onClick={() => loadDrill(drillIdx)}>
              <RotateCcw size={15} /> Reset Drill
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
