import React, { useMemo, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import { BoardTheme, MoveClassification, PieceColor, PieceStyleId, PieceType } from '../types/chess';
import { ChessPieceSvg } from './ChessPieces';
import { ClassificationBadge } from './ClassificationBadge';

interface Arrow {
  from: string;
  to: string;
  color: string;
}

interface ChessBoardProps {
  fen: string;
  orientation?: PieceColor;
  theme: BoardTheme;
  pieceStyleId?: PieceStyleId;
  interactive?: boolean;
  playerColor?: PieceColor | 'both';
  showCoordinates?: boolean;
  coordPosition?: 'inside' | 'outside';
  highlightLastMove?: boolean;
  showLegalMoves?: boolean;
  autoQueen?: boolean;
  hidePieces?: boolean;
  lastMove?: { from: string; to: string } | null;
  bestMoveArrow?: { from: string; to: string } | null;
  moveBadge?: { square: string; classification: MoveClassification } | null;
  premove?: { from: string; to: string; promotion?: string } | null;
  onMove: (from: string, to: string, promotion?: string) => boolean;
  onPremove?: (move: { from: string; to: string; promotion?: string } | null) => void;
  sizePx?: number;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

function squareToCoords(sq: string, orientation: PieceColor): { x: number; y: number } {
  const fileIdx = FILES.indexOf(sq[0]);
  const rankIdx = RANKS.indexOf(sq[1]);
  const col = orientation === 'w' ? fileIdx : 7 - fileIdx;
  const row = orientation === 'w' ? rankIdx : 7 - rankIdx;
  return { x: col * 12.5 + 6.25, y: row * 12.5 + 6.25 };
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  orientation = 'w',
  theme,
  pieceStyleId = 'classic',
  interactive = true,
  playerColor = 'both',
  showCoordinates = true,
  coordPosition = 'inside',
  highlightLastMove = true,
  showLegalMoves = true,
  autoQueen = false,
  hidePieces = false,
  lastMove = null,
  bestMoveArrow = null,
  moveBadge = null,
  premove = null,
  onMove,
  onPremove,
  sizePx = 560,
}) => {
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: string; to: string; color: PieceColor } | null>(null);
  const [rightHighlights, setRightHighlights] = useState<Record<string, string>>({});
  const [arrows, setArrows] = useState<Arrow[]>([]);
  const [dragFrom, setDragFrom] = useState<string | null>(null);
  const rightDragStart = useRef<string | null>(null);

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const turn = chess.turn();
  const inCheck = chess.inCheck();

  const canControlTurn =
    interactive && (playerColor === 'both' || playerColor === turn);

  const canPremove =
    interactive && Boolean(onPremove) && playerColor !== 'both' && playerColor !== turn;

  const legalTargets = useMemo(() => {
    const map = new Map<string, boolean>();
    if (!selectedSquare) return map;
    if (!canControlTurn) return map;
    const moves = chess.moves({ square: selectedSquare as Square, verbose: true });
    for (const m of moves) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [chess, selectedSquare, canControlTurn]);

  const boardMatrix = chess.board();

  const tryExecuteMove = (from: string, to: string) => {
    if (from === to) return false;
    const piece = chess.get(from as Square);
    if (!piece) return false;

    if (canPremove && onPremove) {
      if (piece.color === playerColor) {
        const isPromo =
          piece.type === 'p' &&
          ((piece.color === 'w' && to[1] === '8') || (piece.color === 'b' && to[1] === '1'));
        onPremove({ from, to, promotion: isPromo ? 'q' : undefined });
        setSelectedSquare(null);
        return true;
      }
      return false;
    }

    if (!canControlTurn) return false;

    const legalMoves = chess.moves({ square: from as Square, verbose: true });
    const matching = legalMoves.filter((m) => m.to === to);
    if (matching.length === 0) return false;

    const isPromotion = matching.some((m) => m.promotion);
    if (isPromotion && !autoQueen) {
      setPendingPromotion({ from, to, color: piece.color });
      setSelectedSquare(null);
      return true;
    }

    const ok = onMove(from, to, isPromotion ? 'q' : undefined);
    if (ok) {
      setSelectedSquare(null);
      setRightHighlights({});
      setArrows([]);
    }
    return ok;
  };

  const handleSquareClick = (sq: string) => {
    if (!interactive) return;

    if (Object.keys(rightHighlights).length > 0 || arrows.length > 0) {
      setRightHighlights({});
      setArrows([]);
    }

    if (premove && onPremove && !canControlTurn) {
      onPremove(null);
    }

    const piece = chess.get(sq as Square);

    if (selectedSquare) {
      if (selectedSquare === sq) {
        setSelectedSquare(null);
        return;
      }
      if (tryExecuteMove(selectedSquare, sq)) {
        return;
      }
    }

    if (piece) {
      const ownPiece =
        playerColor === 'both' ? piece.color === turn : piece.color === playerColor;
      if (ownPiece) {
        setSelectedSquare(sq);
        return;
      }
    }
    setSelectedSquare(null);
  };

  const handleDragStart = (e: React.DragEvent, sq: string) => {
    if (!interactive) {
      e.preventDefault();
      return;
    }
    const piece = chess.get(sq as Square);
    if (!piece) {
      e.preventDefault();
      return;
    }
    const ownPiece =
      playerColor === 'both' ? piece.color === turn : piece.color === playerColor;
    if (!ownPiece) {
      e.preventDefault();
      return;
    }
    setDragFrom(sq);
    setSelectedSquare(sq);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', sq);
  };

  const handleDrop = (e: React.DragEvent, toSq: string) => {
    e.preventDefault();
    const fromSq = dragFrom || e.dataTransfer.getData('text/plain');
    setDragFrom(null);
    if (fromSq) {
      tryExecuteMove(fromSq, toSq);
    }
  };

  const handleRightMouseDown = (e: React.MouseEvent, sq: string) => {
    if (e.button === 2) {
      rightDragStart.current = sq;
    }
  };

  const handleRightMouseUp = (e: React.MouseEvent, sq: string) => {
    if (e.button !== 2) return;
    const startSq = rightDragStart.current;
    rightDragStart.current = null;
    if (!startSq) return;

    const color = e.shiftKey
      ? 'rgba(129, 182, 76, 0.78)'
      : e.altKey
      ? 'rgba(75, 156, 226, 0.78)'
      : 'rgba(235, 97, 80, 0.78)';

    if (startSq === sq) {
      setRightHighlights((prev) => {
        const next = { ...prev };
        if (next[sq]) delete next[sq];
        else next[sq] = color;
        return next;
      });
    } else {
      setArrows((prev) => {
        const exists = prev.find((a) => a.from === startSq && a.to === sq);
        if (exists) {
          return prev.filter((a) => !(a.from === startSq && a.to === sq));
        }
        return [...prev, { from: startSq, to: sq, color }];
      });
    }
  };

  const displayRanks = orientation === 'w' ? RANKS : [...RANKS].reverse();
  const displayFiles = orientation === 'w' ? FILES : [...FILES].reverse();
  const isOutsideCoords = showCoordinates && coordPosition === 'outside';

  return (
    <div
      className="board-wrapper"
      style={{
        width: '100%',
        maxWidth: `${sizePx}px`,
        paddingLeft: isOutsideCoords ? '18px' : undefined,
        paddingBottom: isOutsideCoords ? '18px' : undefined,
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Outside Rank Coordinates */}
      {isOutsideCoords && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: '18px',
            width: '16px',
            display: 'grid',
            gridTemplateRows: 'repeat(8, 1fr)',
            alignItems: 'center',
            justifyItems: 'center',
            fontSize: '11px',
            fontWeight: 700,
            color: '#9c9892',
            pointerEvents: 'none',
          }}
        >
          {displayRanks.map((r) => (
            <span key={r}>{r}</span>
          ))}
        </div>
      )}

      {/* Outside File Coordinates */}
      {isOutsideCoords && (
        <div
          style={{
            position: 'absolute',
            left: '18px',
            right: 0,
            bottom: 0,
            height: '16px',
            display: 'grid',
            gridTemplateColumns: 'repeat(8, 1fr)',
            alignItems: 'center',
            justifyItems: 'center',
            fontSize: '11px',
            fontWeight: 700,
            color: '#9c9892',
            pointerEvents: 'none',
          }}
        >
          {displayFiles.map((f) => (
            <span key={f}>{f}</span>
          ))}
        </div>
      )}

      <div style={{ position: 'relative' }}>
        <div className="chess-grid">
          {displayRanks.map((rank, rIdx) =>
            displayFiles.map((file, fIdx) => {
              const sq = `${file}${rank}`;
              const actualRow = RANKS.indexOf(rank);
              const actualCol = FILES.indexOf(file);
              const isLight = (actualRow + actualCol) % 2 === 0;
              const piece = boardMatrix[actualRow][actualCol];

              const isSelected = selectedSquare === sq;
              const isLastMove =
                highlightLastMove && lastMove && (lastMove.from === sq || lastMove.to === sq);
              const isPremoveSq = premove && (premove.from === sq || premove.to === sq);
              const isKingInCheck = inCheck && piece?.type === 'k' && piece.color === turn;
              const isLegal = showLegalMoves && legalTargets.has(sq);
              const isCapture = legalTargets.get(sq) === true;
              const hasBadge = moveBadge && moveBadge.square === sq;

              let bg = isLight ? theme.light : theme.dark;
              if (isLastMove || isSelected) {
                bg = isLight ? theme.highlightLight : theme.highlightDark;
              }
              if (isPremoveSq) {
                bg = isLight ? '#8db7e8' : '#5382ba';
              }

              const rightHighlightColor = rightHighlights[sq];

              return (
                <div
                  key={sq}
                  className="chess-square"
                  style={{
                    backgroundColor: bg,
                    backgroundImage: isLastMove || isSelected || isPremoveSq
                      ? undefined
                      : isLight
                      ? theme.lightTexture
                      : theme.darkTexture,
                  }}
                  onClick={() => handleSquareClick(sq)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDrop(e, sq)}
                  onMouseDown={(e) => handleRightMouseDown(e, sq)}
                  onMouseUp={(e) => handleRightMouseUp(e, sq)}
                >
                  {rightHighlightColor && (
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        backgroundColor: rightHighlightColor,
                        pointerEvents: 'none',
                      }}
                    />
                  )}

                  {isKingInCheck && (
                    <div
                      className="check-glow"
                      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
                    />
                  )}

                  {/* Inside Coordinates */}
                  {showCoordinates && coordPosition === 'inside' && fIdx === 0 && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '2px',
                        left: '4px',
                        fontSize: '10px',
                        fontWeight: 700,
                        color: isLight ? theme.coordLight : theme.coordDark,
                        pointerEvents: 'none',
                        lineHeight: 1,
                      }}
                    >
                      {rank}
                    </span>
                  )}

                  {showCoordinates && coordPosition === 'inside' && rIdx === 7 && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: '2px',
                        right: '4px',
                        fontSize: '10px',
                        fontWeight: 700,
                        color: isLight ? theme.coordLight : theme.coordDark,
                        pointerEvents: 'none',
                        lineHeight: 1,
                      }}
                    >
                      {file}
                    </span>
                  )}

                  {/* Piece */}
                  {piece && !hidePieces && (
                    <div
                      draggable={interactive}
                      onDragStart={(e) => handleDragStart(e, sq)}
                      style={{
                        width: '86%',
                        height: '86%',
                        zIndex: 2,
                        cursor: interactive ? 'grab' : 'default',
                      }}
                    >
                      <ChessPieceSvg color={piece.color} type={piece.type} styleId={pieceStyleId} />
                    </div>
                  )}

                  {/* On-board Move Classification Badge (Chess.com style top-right corner) */}
                  {hasBadge && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '2px',
                        right: '2px',
                        zIndex: 8,
                        pointerEvents: 'none',
                      }}
                    >
                      <ClassificationBadge classification={moveBadge.classification} size={22} />
                    </div>
                  )}

                  {/* Legal Move Indicators */}
                  {isLegal && !isCapture && (
                    <div
                      style={{
                        position: 'absolute',
                        width: '28%',
                        height: '28%',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(0, 0, 0, 0.22)',
                        zIndex: 3,
                        pointerEvents: 'none',
                      }}
                    />
                  )}
                  {isLegal && isCapture && (
                    <div
                      style={{
                        position: 'absolute',
                        inset: '6%',
                        borderRadius: '50%',
                        border: '5px solid rgba(0, 0, 0, 0.24)',
                        zIndex: 3,
                        pointerEvents: 'none',
                      }}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* SVG Arrow Overlay */}
        <svg
          viewBox="0 0 100 100"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 5,
          }}
        >
          <defs>
            <marker id="arrow-best" markerWidth="4" markerHeight="4" refX="2.5" refY="2" orient="auto">
              <path d="M0,0 L4,2 L0,4 Z" fill="rgba(129, 182, 76, 0.88)" />
            </marker>
            <marker id="arrow-user" markerWidth="4" markerHeight="4" refX="2.5" refY="2" orient="auto">
              <path d="M0,0 L4,2 L0,4 Z" fill="rgba(235, 160, 50, 0.88)" />
            </marker>
          </defs>

          {bestMoveArrow && (() => {
            const p1 = squareToCoords(bestMoveArrow.from, orientation);
            const p2 = squareToCoords(bestMoveArrow.to, orientation);
            return (
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="rgba(129, 182, 76, 0.85)"
                strokeWidth="2.1"
                strokeLinecap="round"
                markerEnd="url(#arrow-best)"
              />
            );
          })()}

          {arrows.map((a, idx) => {
            const p1 = squareToCoords(a.from, orientation);
            const p2 = squareToCoords(a.to, orientation);
            return (
              <line
                key={`${a.from}-${a.to}-${idx}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={a.color}
                strokeWidth="2"
                strokeLinecap="round"
                markerEnd="url(#arrow-user)"
              />
            );
          })}
        </svg>

        {/* Promotion Picker Modal */}
        {pendingPromotion && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(0,0,0,0.65)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 20,
              borderRadius: '4px',
            }}
            onClick={() => setPendingPromotion(null)}
          >
            <div
              className="panel-card"
              style={{
                padding: '14px 18px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '10px',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#e5e5e5' }}>
                Choose Promotion
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                {(['q', 'r', 'b', 'n'] as PieceType[]).map((pt) => (
                  <button
                    key={pt}
                    onClick={() => {
                      onMove(pendingPromotion.from, pendingPromotion.to, pt);
                      setPendingPromotion(null);
                    }}
                    style={{
                      width: '56px',
                      height: '56px',
                      background: '#3c3934',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      padding: '6px',
                    }}
                  >
                    <ChessPieceSvg color={pendingPromotion.color} type={pt} styleId={pieceStyleId} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
