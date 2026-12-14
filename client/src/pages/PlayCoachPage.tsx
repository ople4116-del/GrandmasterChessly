import React, { useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { HelpCircle, RotateCcw, Sparkles } from 'lucide-react';
import { classifyMove, evaluatePosition, findBestBotMove } from '../engine/chessEngine';
import { BoardTheme, GameRecord, MoveClassification, UserRatings, UserSettings } from '../types/chess';
import { ChessBoard } from '../components/ChessBoard';
import { PlayerBar } from '../components/PlayerBar';
import { CLASSIFICATION_META, ClassificationBadge } from '../components/ClassificationBadge';
import { getCapturedAndMaterial } from '../utils/chessHelpers';
import { sound } from '../utils/sound';

interface PlayCoachPageProps {
  theme: BoardTheme;
  settings: UserSettings;
  ratings: UserRatings;
  onSaveGame: (record: GameRecord) => void;
  onReviewGame: (pgn: string) => void;
}

export const PlayCoachPage: React.FC<PlayCoachPageProps> = ({
  theme,
  settings,
  ratings,
  onSaveGame,
  onReviewGame,
}) => {
  const [fen, setFen] = useState(new Chess().fen());
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [moveBadge, setMoveBadge] = useState<{ square: string; classification: MoveClassification } | null>(null);
  const [coachMessage, setCoachMessage] = useState<string>(
    'Welcome to Play Coach! Make a move and I will evaluate your idea in real time.'
  );
  const [coachCls, setCoachCls] = useState<MoveClassification | null>(null);
  const [hintArrow, setHintArrow] = useState<{ from: string; to: string } | null>(null);
  const [gameOver, setGameOver] = useState<string | null>(null);
  const [botThinking, setBotThinking] = useState(false);

  const chessRef = useRef(new Chess());
  const { capturedByWhite, capturedByBlack, whiteAdvantage, blackAdvantage } = useMemo(
    () => getCapturedAndMaterial(fen),
    [fen]
  );

  const resetCoachGame = () => {
    chessRef.current = new Chess();
    setFen(chessRef.current.fen());
    setLastMove(null);
    setMoveBadge(null);
    setCoachCls(null);
    setHintArrow(null);
    setGameOver(null);
    setCoachMessage('New game started! Control the center and develop your pieces.');
    sound.gameStart();
  };

  const handleMove = (from: string, to: string, promotion?: string): boolean => {
    if (gameOver || botThinking) return false;
    const prevFen = chessRef.current.fen();
    const plyIdx = chessRef.current.history().length;
    const prevEval = evaluatePosition(prevFen, 1);

    let res;
    try {
      res = chessRef.current.move({ from, to, promotion: promotion || 'q' });
    } catch {
      return false;
    }
    if (!res) return false;

    const nextFen = chessRef.current.fen();
    const nextEval = evaluatePosition(nextFen, 1);
    const isBest = prevEval.bestMove?.from === res.from && prevEval.bestMove?.to === res.to;
    const cls = classifyMove(prevEval.evalCp, nextEval.evalCp, isBest, 'w', plyIdx);

    setFen(nextFen);
    setLastMove({ from: res.from, to: res.to });
    setMoveBadge({ square: res.to, classification: cls });
    setCoachCls(cls);
    setHintArrow(null);
    if (res.captured) sound.capture();
    else sound.move();

    const meta = CLASSIFICATION_META[cls];
    if (['inaccuracy', 'mistake', 'blunder'].includes(cls) && prevEval.bestMove) {
      setCoachMessage(
        `${res.san} is a ${meta.label}. ${meta.desc} Try ${prevEval.bestMove.san} instead — you can click Undo to retry!`
      );
    } else {
      setCoachMessage(`${res.san} is ${meta.label}! ${meta.desc}`);
    }

    if (chessRef.current.isGameOver()) {
      const reason = chessRef.current.isCheckmate() ? 'Checkmate!' : 'Draw';
      setGameOver(reason);
      sound.gameEnd();
      onSaveGame({
        id: `coach-${Date.now()}`,
        white: settings.username,
        black: 'Coach Aurelius (1400)',
        whiteElo: ratings.blitz,
        blackElo: 1400,
        result: chessRef.current.isCheckmate() ? '1-0' : '1/2-1/2',
        reason,
        timeControl: 'Coach',
        pgn: chessRef.current.pgn(),
        date: new Date().toLocaleDateString(),
        mode: 'coach',
      });
      return true;
    }

    // Coach replies
    setBotThinking(true);
    setTimeout(() => {
      const botMove = findBestBotMove(chessRef.current.fen(), 2, 50);
      if (botMove) {
        const bRes = chessRef.current.move({
          from: botMove.from,
          to: botMove.to,
          promotion: botMove.promotion || 'q',
        });
        if (bRes) {
          setFen(chessRef.current.fen());
          setLastMove({ from: bRes.from, to: bRes.to });
          if (bRes.captured) sound.capture();
          else sound.move();
          if (chessRef.current.isGameOver()) {
            const reason = chessRef.current.isCheckmate() ? 'Coach won by Checkmate' : 'Draw';
            setGameOver(reason);
            sound.gameEnd();
          }
        }
      }
      setBotThinking(false);
    }, 350);

    return true;
  };

  const handleUndo = () => {
    if (botThinking || chessRef.current.history().length < 2) return;
    chessRef.current.undo();
    chessRef.current.undo();
    setFen(chessRef.current.fen());
    setLastMove(null);
    setMoveBadge(null);
    setCoachCls(null);
    setGameOver(null);
    setCoachMessage('Move taken back! Try finding a stronger continuation.');
  };

  const showHint = () => {
    const ev = evaluatePosition(fen, 2);
    if (ev.bestMove) {
      setHintArrow({ from: ev.bestMove.from, to: ev.bestMove.to });
      setCoachMessage(`Coach Hint: Consider playing ${ev.bestMove.san}.`);
    }
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(280px, 550px) minmax(280px, 1fr)',
        gap: '20px',
        alignItems: 'start',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <PlayerBar
          name="Coach Aurelius"
          elo={1400}
          title="COACH"
          avatar="🧑‍🏫"
          color="b"
          isTurn={botThinking}
          capturedPieces={capturedByBlack}
          materialAdvantage={blackAdvantage}
        />
        <ChessBoard
          fen={fen}
          theme={theme}
          pieceStyleId={settings.pieceStyleId}
          interactive={!gameOver && !botThinking}
          playerColor="w"
          showCoordinates={settings.showCoordinates}
          coordPosition={settings.coordPosition}
          highlightLastMove={settings.highlightLastMove}
          showLegalMoves={settings.showLegalMoves}
          autoQueen={settings.autoQueen}
          lastMove={lastMove}
          moveBadge={moveBadge}
          bestMoveArrow={hintArrow}
          onMove={handleMove}
          sizePx={550}
        />
        <PlayerBar
          name={settings.username}
          elo={ratings.blitz}
          avatar={settings.avatar}
          color="w"
          isTurn={!gameOver && !botThinking}
          capturedPieces={capturedByWhite}
          materialAdvantage={whiteAdvantage}
        />
      </div>

      <div className="panel-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ fontSize: '34px' }}>🧑‍🏫</div>
          <div>
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}>Play with Coach</h2>
            <div style={{ fontSize: '13px', color: '#9c9892' }}>Real-time move feedback, hints & retry</div>
          </div>
        </div>

        <div
          style={{
            background: '#24221f',
            borderRadius: '10px',
            padding: '14px',
            borderLeft: `4px solid ${coachCls ? CLASSIFICATION_META[coachCls].bg : '#81b64c'}`,
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          {coachCls && <ClassificationBadge classification={coachCls} size={32} />}
          <div style={{ fontSize: '14px', lineHeight: 1.5, color: '#f0f0f0' }}>{coachMessage}</div>
        </div>

        {gameOver && (
          <div style={{ padding: '12px', background: 'rgba(129,182,76,0.16)', borderRadius: '8px', fontWeight: 700 }}>
            Game Over: {gameOver}
          </div>
        )}

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button className="btn-secondary" style={{ flex: 1 }} onClick={showHint} disabled={Boolean(gameOver)}>
            <HelpCircle size={16} /> Hint
          </button>
          <button className="btn-secondary" style={{ flex: 1 }} onClick={handleUndo} disabled={botThinking}>
            <RotateCcw size={16} /> Retry Move
          </button>
          <button className="btn-emerald" style={{ flex: 1 }} onClick={resetCoachGame}>
            New Game
          </button>
        </div>

        <button
          className="btn-secondary"
          onClick={() => onReviewGame(chessRef.current.pgn())}
          disabled={chessRef.current.history().length === 0}
        >
          <Sparkles size={16} /> Open Full Match Analysis
        </button>
      </div>
    </div>
  );
};
