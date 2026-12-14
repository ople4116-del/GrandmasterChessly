import React, { useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Dices, RefreshCw } from 'lucide-react';
import { findBestBotMove } from '../engine/chessEngine';
import { BoardTheme, PieceColor, UserSettings } from '../types/chess';
import { ChessBoard } from '../components/ChessBoard';
import { sound } from '../utils/sound';

type VariantId = 'chess960' | 'koth' | 'threecheck' | 'blindfold';

function generateChess960Fen(): string {
  const rank = new Array(8).fill('');
  // Light & dark square bishops
  const lightSquares = [1, 3, 5, 7];
  const darkSquares = [0, 2, 4, 6];
  rank[lightSquares[Math.floor(Math.random() * 4)]] = 'B';
  rank[darkSquares[Math.floor(Math.random() * 4)]] = 'B';

  const empty = () => rank.map((v, i) => (v === '' ? i : -1)).filter((i) => i !== -1);
  // Queen
  const e1 = empty();
  rank[e1[Math.floor(Math.random() * e1.length)]] = 'Q';
  // 2 Knights
  for (let k = 0; k < 2; k++) {
    const e2 = empty();
    rank[e2[Math.floor(Math.random() * e2.length)]] = 'N';
  }
  // Remaining 3 squares: R, K, R in order so King is between Rooks
  const e3 = empty();
  rank[e3[0]] = 'R';
  rank[e3[1]] = 'K';
  rank[e3[2]] = 'R';

  const whiteRow = rank.join('');
  const blackRow = whiteRow.toLowerCase();
  return `${blackRow}/pppppppp/8/8/8/8/PPPPPPPP/${whiteRow} w KQkq - 0 1`;
}

const KOTH_CENTER = new Set(['d4', 'e4', 'd5', 'e5']);

interface VariantsPageProps {
  theme: BoardTheme;
  settings: UserSettings;
}

export const VariantsPage: React.FC<VariantsPageProps> = ({ theme, settings }) => {
  const [variant, setVariant] = useState<VariantId>('chess960');
  const [fen, setFen] = useState(() => generateChess960Fen());
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [whiteChecks, setWhiteChecks] = useState(0);
  const [blackChecks, setBlackChecks] = useState(0);
  const [winner, setWinner] = useState<string | null>(null);
  const [vsBot, setVsBot] = useState(true);
  const [peekBoard, setPeekBoard] = useState(false);

  const chessRef = useRef(new Chess(fen));

  const startVariant = (v: VariantId) => {
    setVariant(v);
    const startFen = v === 'chess960' ? generateChess960Fen() : new Chess().fen();
    chessRef.current = new Chess(startFen);
    setFen(startFen);
    setLastMove(null);
    setWhiteChecks(0);
    setBlackChecks(0);
    setWinner(null);
    sound.gameStart();
  };

  const checkVariantWin = (color: PieceColor, toSq: string): boolean => {
    if (chessRef.current.isCheckmate()) {
      setWinner(`${color === 'w' ? 'White' : 'Black'} wins by Checkmate!`);
      sound.gameEnd();
      return true;
    }
    if (variant === 'koth') {
      const piece = chessRef.current.get(toSq as never);
      if (piece && piece.type === 'k' && KOTH_CENTER.has(toSq)) {
        setWinner(`${color === 'w' ? 'White' : 'Black'} reached the Hill (${toSq})!`);
        sound.gameEnd();
        return true;
      }
    }
    if (variant === 'threecheck' && chessRef.current.inCheck()) {
      if (color === 'w') {
        const next = whiteChecks + 1;
        setWhiteChecks(next);
        if (next >= 3) {
          setWinner('White wins by 3 Checks!');
          sound.gameEnd();
          return true;
        }
      } else {
        const next = blackChecks + 1;
        setBlackChecks(next);
        if (next >= 3) {
          setWinner('Black wins by 3 Checks!');
          sound.gameEnd();
          return true;
        }
      }
    }
    return false;
  };

  const handleMove = (from: string, to: string, promotion?: string): boolean => {
    if (winner) return false;
    let res;
    try {
      res = chessRef.current.move({ from, to, promotion: promotion || 'q' });
    } catch {
      return false;
    }
    if (!res) return false;

    setFen(chessRef.current.fen());
    setLastMove({ from: res.from, to: res.to });
    if (res.captured) sound.capture();
    else sound.move();

    if (checkVariantWin(res.color, res.to)) return true;

    if (vsBot && !chessRef.current.isGameOver()) {
      setTimeout(() => {
        const bot = findBestBotMove(chessRef.current.fen(), 2, 40);
        if (bot) {
          const bRes = chessRef.current.move({
            from: bot.from,
            to: bot.to,
            promotion: bot.promotion || 'q',
          });
          if (bRes) {
            setFen(chessRef.current.fen());
            setLastMove({ from: bRes.from, to: bRes.to });
            if (bRes.captured) sound.capture();
            else sound.move();
            checkVariantWin(bRes.color, bRes.to);
          }
        }
      }, 300);
    }

    return true;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {[
          { id: 'chess960' as VariantId, label: 'Chess960 (Fischer Random)' },
          { id: 'koth' as VariantId, label: 'King of the Hill' },
          { id: 'threecheck' as VariantId, label: 'Three-Check' },
          { id: 'blindfold' as VariantId, label: 'Blindfold Chess' },
        ].map((v) => (
          <button
            key={v.id}
            className={variant === v.id ? 'btn-emerald' : 'btn-secondary'}
            onClick={() => startVariant(v.id)}
          >
            <Dices size={16} /> {v.label}
          </button>
        ))}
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
          theme={theme}
          pieceStyleId={settings.pieceStyleId}
          interactive={!winner}
          playerColor={vsBot ? 'w' : 'both'}
          showCoordinates={settings.showCoordinates}
          coordPosition={settings.coordPosition}
          highlightLastMove={settings.highlightLastMove}
          showLegalMoves={settings.showLegalMoves}
          autoQueen={settings.autoQueen}
          hidePieces={variant === 'blindfold' && !peekBoard}
          lastMove={lastMove}
          onMove={handleMove}
          sizePx={540}
        />

        <div className="panel-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}>
            {variant === 'chess960'
              ? 'Chess960 (Fischer Random)'
              : variant === 'koth'
              ? 'King of the Hill'
              : variant === 'threecheck'
              ? 'Three-Check'
              : 'Blindfold Chess'}
          </h2>
          <p style={{ margin: 0, fontSize: '13px', color: '#b0ada8', lineHeight: 1.55 }}>
            {variant === 'chess960'
              ? 'The back-rank pieces are randomized into one of 960 starting positions, testing pure chess creativity from move 1.'
              : variant === 'koth'
              ? 'Win by delivering checkmate OR by marching your King onto one of the 4 center squares (d4, e4, d5, e5).'
              : variant === 'threecheck'
              ? 'Win by delivering checkmate OR by checking the opponent’s King 3 times!'
              : 'All pieces are hidden! Visualize the board in your mind, or hold Peek Board if you get lost.'}
          </p>
          {variant === 'blindfold' && (
            <button
              className="btn-secondary"
              onMouseDown={() => setPeekBoard(true)}
              onMouseUp={() => setPeekBoard(false)}
              onMouseLeave={() => setPeekBoard(false)}
              onClick={() => setPeekBoard((p) => !p)}
            >
              {peekBoard ? 'Hide Pieces' : 'Peek Board'}
            </button>
          )}

          {variant === 'threecheck' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div style={{ background: '#24221f', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: '#9c9892', fontWeight: 700 }}>WHITE CHECKS</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#81b64c' }}>{whiteChecks} / 3</div>
              </div>
              <div style={{ background: '#24221f', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: '#9c9892', fontWeight: 700 }}>BLACK CHECKS</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#e6912c' }}>{blackChecks} / 3</div>
              </div>
            </div>
          )}

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', cursor: 'pointer' }}>
            <input type="checkbox" checked={vsBot} onChange={(e) => setVsBot(e.target.checked)} />
            Play against Variant Bot (uncheck for 2-player local)
          </label>

          {winner && (
            <div style={{ padding: '12px', background: 'rgba(129,182,76,0.2)', borderRadius: '8px', fontWeight: 700 }}>
              {winner}
            </div>
          )}

          <button className="btn-emerald" onClick={() => startVariant(variant)}>
            <RefreshCw size={16} /> New {variant === 'chess960' ? 'Random 960' : 'Variant'} Game
          </button>
        </div>
      </div>
    </div>
  );
};
