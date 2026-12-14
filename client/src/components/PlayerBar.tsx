import React from 'react';
import { PieceColor, PieceType } from '../types/chess';
import { ChessPieceSvg } from './ChessPieces';

interface PlayerBarProps {
  name: string;
  elo?: number;
  title?: string;
  avatar?: string;
  color: PieceColor;
  isTurn: boolean;
  timeSeconds?: number | null; // null = unlimited
  capturedPieces?: PieceType[];
  materialAdvantage?: number;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  name,
  elo,
  title,
  avatar = '♟️',
  color,
  isTurn,
  timeSeconds,
  capturedPieces = [],
  materialAdvantage = 0,
}) => {
  const isLowTime = timeSeconds !== null && timeSeconds !== undefined && timeSeconds > 0 && timeSeconds <= 20;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '8px 12px',
        background: '#211f1c',
        borderRadius: '8px',
        border: isTurn ? '1px solid rgba(129, 182, 76, 0.55)' : '1px solid rgba(255,255,255,0.07)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '6px',
            background: color === 'w' ? '#e5e2dc' : '#35322e',
            color: color === 'w' ? '#1d1b18' : '#f0f0f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '18px',
            flexShrink: 0,
          }}
        >
          {avatar}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {title && (
              <span
                style={{
                  background: '#a33b3b',
                  color: '#fff',
                  fontSize: '10px',
                  fontWeight: 800,
                  padding: '1px 5px',
                  borderRadius: '3px',
                }}
              >
                {title}
              </span>
            )}
            <span style={{ fontWeight: 700, fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {name}
            </span>
            {elo !== undefined && (
              <span style={{ color: '#b0ada8', fontSize: '12px', fontWeight: 600 }}>({elo})</span>
            )}
          </div>
          {/* Captured Pieces */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '2px', height: '16px', marginTop: '2px' }}>
            {capturedPieces.map((pt, i) => (
              <div key={`${pt}-${i}`} style={{ width: '14px', height: '14px' }}>
                <ChessPieceSvg color={color === 'w' ? 'b' : 'w'} type={pt} />
              </div>
            ))}
            {materialAdvantage > 0 && (
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#81b64c', marginLeft: '4px' }}>
                +{materialAdvantage}
              </span>
            )}
          </div>
        </div>
      </div>

      {timeSeconds !== null && timeSeconds !== undefined && (
        <div
          className="font-mono-chess"
          style={{
            padding: '6px 12px',
            borderRadius: '6px',
            fontSize: '18px',
            fontWeight: 700,
            background: isLowTime ? '#8c2828' : isTurn ? '#f0f0f0' : '#181614',
            color: isLowTime ? '#ffffff' : isTurn ? '#181614' : '#9c9892',
            minWidth: '82px',
            textAlign: 'center',
            transition: 'background 0.2s ease',
          }}
        >
          {formatClock(timeSeconds)}
        </div>
      )}
    </div>
  );
};
