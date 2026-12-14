import React from 'react';
import { formatEval } from '../engine/chessEngine';
import { PieceColor } from '../types/chess';

interface EvalBarProps {
  evalCp: number;
  mateIn?: number;
  orientation?: PieceColor;
  heightPx?: number;
}

export const EvalBar: React.FC<EvalBarProps> = ({
  evalCp,
  mateIn,
  orientation = 'w',
  heightPx = 560,
}) => {
  // Clamp centipawns to [-1000, 1000] for smooth sigmoid-like percentage
  let whitePct = 50;
  if (mateIn !== undefined) {
    whitePct = mateIn > 0 ? 100 : 0;
  } else {
    const clamped = Math.max(-1000, Math.min(1000, evalCp));
    whitePct = 50 + (clamped / 1000) * 46;
  }

  const label = formatEval(evalCp, mateIn);
  const whiteWinning = mateIn !== undefined ? mateIn > 0 : evalCp >= 0;

  return (
    <div
      style={{
        width: '28px',
        height: `${heightPx}px`,
        maxHeight: '100%',
        background: '#1c1a17',
        borderRadius: '4px',
        overflow: 'hidden',
        position: 'relative',
        border: '1px solid rgba(255,255,255,0.1)',
        flexShrink: 0,
        display: 'flex',
        flexDirection: orientation === 'w' ? 'column-reverse' : 'column',
      }}
      title={`Evaluation: ${label}`}
    >
      <div
        style={{
          width: '100%',
          height: `${whitePct}%`,
          background: '#f2f0ec',
          transition: 'height 0.3s ease',
        }}
      />
      <span
        className="font-mono-chess"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          textAlign: 'center',
          fontSize: '9px',
          fontWeight: 700,
          padding: '3px 1px',
          color: whiteWinning ? '#1c1a17' : '#f2f0ec',
          bottom: orientation === 'w' ? (whiteWinning ? '3px' : undefined) : undefined,
          top: orientation === 'w' ? (!whiteWinning ? '3px' : undefined) : whiteWinning ? '3px' : undefined,
          pointerEvents: 'none',
        }}
      >
        {label}
      </span>
    </div>
  );
};
