import React from 'react';
import { PieceColor, PieceStyleId, PieceType } from '../types/chess';

export type PieceShape = 'staunton' | 'eightbit' | 'geometric' | 'gothic' | 'letters' | 'crystal' | 'shield';

export interface PieceThemeMeta {
  id: PieceStyleId;
  name: string;
  shape: PieceShape;
  wFill: string;
  bFill: string;
  wStroke: string;
  bStroke: string;
  wDetail: string;
  bDetail: string;
  strokeWidth?: number;
  filter?: string;
}

export const PIECE_THEMES: PieceThemeMeta[] = [
  { id: 'classic', name: 'Classic', shape: 'staunton', wFill: '#f8f6f2', bFill: '#23211f', wStroke: '#23211f', bStroke: '#121110', wDetail: '#23211f', bDetail: '#dcd8cf' },
  { id: 'neo', name: 'Neo Modern', shape: 'geometric', wFill: '#ffffff', bFill: '#3b3835', wStroke: '#2a2825', bStroke: '#181715', wDetail: '#2a2825', bDetail: '#e8e5df', strokeWidth: 1.6 },
  { id: 'eightbit', name: '8-Bit Pixel', shape: 'eightbit', wFill: '#ffe38f', bFill: '#4f3b6b', wStroke: '#241936', bStroke: '#150d21', wDetail: '#241936', bDetail: '#f2d98d', strokeWidth: 1.5 },
  { id: 'obsidian', name: 'Gothic', shape: 'gothic', wFill: '#d4d8de', bFill: '#1b1d21', wStroke: '#383d45', bStroke: '#090a0c', wDetail: '#383d45', bDetail: '#9ca3ad' },
  { id: 'newspaper', name: 'Letter Tokens', shape: 'letters', wFill: '#ffffff', bFill: '#1a1a1a', wStroke: '#141414', bStroke: '#e5e5e5', wDetail: '#141414', bDetail: '#ffffff', strokeWidth: 2.2 },
  { id: 'wood', name: 'Wood', shape: 'staunton', wFill: '#f3d8b3', bFill: '#7a4b2a', wStroke: '#4a2c16', bStroke: '#2e1a0c', wDetail: '#5c361b', bDetail: '#e8c499' },
  { id: 'glass', name: 'Glass', shape: 'crystal', wFill: 'rgba(235, 248, 255, 0.85)', bFill: 'rgba(46, 62, 82, 0.85)', wStroke: '#5d7b96', bStroke: '#9ec0db', wDetail: '#496882', bDetail: '#d4e8f7' },
  { id: 'metal', name: 'Metal', shape: 'shield', wFill: '#d8dee6', bFill: '#49525e', wStroke: '#2b323b', bStroke: '#1a1f26', wDetail: '#2b323b', bDetail: '#c4cdd9', filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.45))' },
  { id: 'marble', name: 'Marble', shape: 'staunton', wFill: '#f0ece1', bFill: '#2e3b36', wStroke: '#4c5752', bStroke: '#18211d', wDetail: '#4c5752', bDetail: '#c9d4ce' },
  { id: 'bases', name: 'Bauhaus', shape: 'geometric', wFill: '#fff6d6', bFill: '#4a3525', wStroke: '#2d1f14', bStroke: '#1a110b', wDetail: '#7a5a3a', bDetail: '#e6cfa8', strokeWidth: 2.0 },
  { id: 'neon', name: 'Neon Cyber', shape: 'crystal', wFill: '#b8f7ff', bFill: '#1d1836', wStroke: '#00d9ff', bStroke: '#ff2e93', wDetail: '#0099bb', bDetail: '#ff66b0', filter: 'drop-shadow(0 0 4px rgba(0,217,255,0.45))' },
  { id: 'icy', name: 'Icy Crystal', shape: 'crystal', wFill: '#dff6ff', bFill: '#2d5d7b', wStroke: '#4f8db3', bStroke: '#143347', wDetail: '#3a7599', bDetail: '#bfe9ff', filter: 'drop-shadow(0 0 3px rgba(150,225,255,0.4))' },
  { id: 'gold', name: 'Gold', shape: 'shield', wFill: '#ffe27a', bFill: '#8c6216', wStroke: '#664509', bStroke: '#382403', wDetail: '#664509', bDetail: '#ffd966', filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.4))' },
  { id: 'emerald', name: 'Emerald', shape: 'geometric', wFill: '#e1f7d5', bFill: '#225937', wStroke: '#194228', bStroke: '#0d2616', wDetail: '#194228', bDetail: '#a9e38a' },
  { id: 'coral', name: 'Coral', shape: 'staunton', wFill: '#ffe7de', bFill: '#a63f32', wStroke: '#6b231a', bStroke: '#3d110c', wDetail: '#6b231a', bDetail: '#ffc4b3' },
  { id: 'amethyst', name: 'Amethyst', shape: 'crystal', wFill: '#f2e6ff', bFill: '#54327a', wStroke: '#381e54', bStroke: '#210f33', wDetail: '#381e54', bDetail: '#d4b3ff' },
  { id: 'vintage', name: 'Vintage', shape: 'staunton', wFill: '#efe3c8', bFill: '#4d4134', wStroke: '#2b231b', bStroke: '#17120e', wDetail: '#3d3227', bDetail: '#d9ccb2' },
  { id: 'tournament', name: 'Tournament', shape: 'shield', wFill: '#fcfaf2', bFill: '#2e2b27', wStroke: '#1f1d1a', bStroke: '#0f0e0c', wDetail: '#1f1d1a', bDetail: '#e8e2d5', strokeWidth: 1.9 },
  { id: 'shadow', name: 'Shadow', shape: 'gothic', wFill: '#e8e8e8', bFill: '#242424', wStroke: '#121212', bStroke: '#050505', wDetail: '#121212', bDetail: '#bdbdbd', filter: 'drop-shadow(2px 3px 2px rgba(0,0,0,0.6))' },
  { id: 'royal', name: 'Royal', shape: 'shield', wFill: '#fff3cc', bFill: '#273059', wStroke: '#7a5c12', bStroke: '#121730', wDetail: '#7a5c12', bDetail: '#f2d06b' },
];

interface PieceProps {
  color: PieceColor;
  type: PieceType;
  styleId?: PieceStyleId;
  className?: string;
}

export const ChessPieceSvg: React.FC<PieceProps> = ({
  color,
  type,
  styleId = 'classic',
  className = 'w-full h-full',
}) => {
  const isWhite = color === 'w';
  const theme = PIECE_THEMES.find((t) => t.id === styleId) || PIECE_THEMES[0];
  const fill = isWhite ? theme.wFill : theme.bFill;
  const stroke = isWhite ? theme.wStroke : theme.bStroke;
  const accent = isWhite ? '#d5d0c5' : '#4a4743';
  const detailStroke = isWhite ? theme.wDetail : theme.bDetail;
  const sw = theme.strokeWidth ?? 1.75;
  const svgStyle: React.CSSProperties = {
    filter: theme.filter,
    shapeRendering: theme.shape === 'eightbit' ? 'crispEdges' : 'auto',
  };

  /* 1. 8-BIT PIXEL ART GEOMETRY */
  if (theme.shape === 'eightbit') {
    const pxColor = fill;
    const border = stroke;
    const blocks: Record<PieceType, Array<[number, number, number, number]>> = {
      p: [
        [18, 10, 9, 9],
        [15, 19, 15, 4],
        [17, 23, 11, 8],
        [11, 31, 23, 7],
      ],
      r: [
        [10, 8, 6, 6],
        [19, 8, 7, 6],
        [29, 8, 6, 6],
        [10, 14, 25, 5],
        [14, 19, 17, 12],
        [9, 31, 27, 7],
      ],
      n: [
        [16, 8, 14, 6],
        [10, 14, 22, 7],
        [8, 18, 10, 6],
        [18, 21, 14, 10],
        [11, 31, 24, 7],
      ],
      b: [
        [20, 6, 5, 4],
        [16, 10, 13, 10],
        [14, 20, 17, 11],
        [10, 31, 25, 7],
      ],
      q: [
        [8, 10, 5, 5],
        [16, 7, 5, 6],
        [24, 7, 5, 6],
        [32, 10, 5, 5],
        [11, 15, 23, 16],
        [9, 31, 27, 7],
      ],
      k: [
        [20, 5, 5, 9],
        [16, 8, 13, 4],
        [12, 14, 21, 17],
        [9, 31, 27, 7],
      ],
    };

    return (
      <svg viewBox="0 0 45 45" className={className} style={svgStyle} aria-hidden="true">
        {blocks[type].map(([x, y, w, h], idx) => (
          <rect key={idx} x={x} y={y} width={w} height={h} fill={pxColor} stroke={border} strokeWidth={1.6} />
        ))}
      </svg>
    );
  }

  /* 2. LETTER TOKEN GEOMETRY */
  if (theme.shape === 'letters') {
    const letter = type.toUpperCase();
    return (
      <svg viewBox="0 0 45 45" className={className} style={svgStyle} aria-hidden="true">
        <circle cx="22.5" cy="22.5" r="16.5" fill={fill} stroke={stroke} strokeWidth="2.4" />
        <circle cx="22.5" cy="22.5" r="13" fill="none" stroke={detailStroke} strokeWidth="1" opacity="0.35" />
        <text
          x="22.5"
          y="28.5"
          textAnchor="middle"
          fontSize="18"
          fontWeight="900"
          fontFamily="Inter, sans-serif"
          fill={detailStroke}
        >
          {letter}
        </text>
      </svg>
    );
  }

  /* 3. MODERN GEOMETRIC (BAUHAUS / NEO) GEOMETRY */
  if (theme.shape === 'geometric') {
    return (
      <svg viewBox="0 0 45 45" className={className} style={svgStyle} aria-hidden="true">
        <g fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round">
          {type === 'p' && (
            <>
              <circle cx="22.5" cy="14" r="6" />
              <path d="M14 37 L18 22 L27 22 L31 37 Z" />
              <rect x="11" y="34" width="23" height="4" rx="2" />
            </>
          )}
          {type === 'r' && (
            <>
              <rect x="13" y="10" width="19" height="7" rx="1.5" />
              <rect x="15.5" y="17" width="14" height="16" />
              <rect x="10" y="33" width="25" height="5" rx="2" />
            </>
          )}
          {type === 'n' && (
            <>
              <path d="M14 36 L14 22 L10 18 L18 9 L29 11 L33 23 L29 36 Z" />
              <circle cx="20" cy="15" r="1.4" fill={detailStroke} stroke="none" />
              <rect x="11" y="34" width="23" height="4" rx="2" />
            </>
          )}
          {type === 'b' && (
            <>
              <circle cx="22.5" cy="9" r="2.5" />
              <path d="M22.5 11.5 L31 24 L27 34 L18 34 L14 24 Z" />
              <rect x="11" y="34" width="23" height="4" rx="2" />
            </>
          )}
          {type === 'q' && (
            <>
              <polygon points="10,14 16,25 22.5,11 29,25 35,14 32,34 13,34" />
              <circle cx="22.5" cy="9" r="2.2" />
              <rect x="10" y="34" width="25" height="4" rx="2" />
            </>
          )}
          {type === 'k' && (
            <>
              <path d="M22.5 6 V13 M19 9.5 H26" fill="none" strokeWidth="2.4" />
              <rect x="13" y="14" width="19" height="20" rx="4" />
              <rect x="10" y="34" width="25" height="4" rx="2" />
            </>
          )}
        </g>
      </svg>
    );
  }

  /* 4. GOTHIC ANGULAR SILHOUETTE */
  if (theme.shape === 'gothic') {
    return (
      <svg viewBox="0 0 45 45" className={className} style={svgStyle} aria-hidden="true">
        <g fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="miter">
          {type === 'p' && (
            <polygon points="22.5,9 28,17 24,20 32,37 13,37 21,20 17,17" />
          )}
          {type === 'r' && (
            <polygon points="10,9 15,9 15,13 20,13 20,9 25,9 25,13 30,13 30,9 35,9 33,18 30,20 33,37 12,37 15,20 12,18" />
          )}
          {type === 'n' && (
            <>
              <polygon points="12,37 16,22 8,19 14,11 23,7 31,13 35,24 31,37" />
              <polygon points="17,14 20,13 19,16" fill={detailStroke} stroke="none" />
            </>
          )}
          {type === 'b' && (
            <>
              <polygon points="22.5,7 30,19 26,25 32,37 13,37 19,25 15,19" />
              <line x1="22.5" y1="13" x2="22.5" y2="21" stroke={detailStroke} strokeWidth="1.5" />
            </>
          )}
          {type === 'q' && (
            <polygon points="7,12 15,22 22.5,7 30,22 38,12 33,37 12,37" />
          )}
          {type === 'k' && (
            <>
              <path d="M22.5 5 V12 M19 8.5 H26" fill="none" strokeWidth="2.2" />
              <polygon points="10,16 17,13 22.5,17 28,13 35,16 32,37 13,37" />
            </>
          )}
        </g>
      </svg>
    );
  }

  /* 5. CRYSTAL FACETED GEOMETRY */
  if (theme.shape === 'crystal') {
    return (
      <svg viewBox="0 0 45 45" className={className} style={svgStyle} aria-hidden="true">
        <g fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
          {type === 'p' && (
            <>
              <polygon points="22.5,8 28,14 22.5,20 17,14" />
              <polygon points="17,21 28,21 32,37 13,37" />
            </>
          )}
          {type === 'r' && (
            <>
              <polygon points="11,9 17,9 19,13 26,13 28,9 34,9 32,19 13,19" />
              <polygon points="15,19 30,19 33,37 12,37" />
            </>
          )}
          {type === 'n' && (
            <>
              <polygon points="13,37 17,22 9,17 19,7 31,12 34,25 30,37" />
              <polygon points="19,13 23,15 18,18" fill={detailStroke} stroke="none" />
            </>
          )}
          {type === 'b' && (
            <>
              <polygon points="22.5,6 30,16 26,24 32,37 13,37 19,24 15,16" />
              <line x1="22.5" y1="11" x2="22.5" y2="21" stroke={detailStroke} strokeWidth="1.5" />
            </>
          )}
          {type === 'q' && (
            <>
              <polygon points="8,14 15,23 22.5,7 30,23 37,14 32,37 13,37" />
              <polygon points="22.5,14 26,22 22.5,30 19,22" fill={detailStroke} opacity="0.3" stroke="none" />
            </>
          )}
          {type === 'k' && (
            <>
              <polygon points="22.5,5 25,11 22.5,14 20,11" />
              <polygon points="11,16 22.5,13 34,16 32,37 13,37" />
            </>
          )}
        </g>
      </svg>
    );
  }

  /* 6. SHIELD / HERALDIC GEOMETRY */
  if (theme.shape === 'shield') {
    return (
      <svg viewBox="0 0 45 45" className={className} style={svgStyle} aria-hidden="true">
        <g fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
          <path d="M11 10 H34 V24 C34 32 22.5 39 22.5 39 C22.5 39 11 32 11 24 Z" />
          <text
            x="22.5"
            y="28"
            textAnchor="middle"
            fontSize="16"
            fontWeight="900"
            fontFamily="Georgia, serif"
            fill={detailStroke}
            stroke="none"
          >
            {type === 'k' ? '♔' : type === 'q' ? '♕' : type === 'r' ? '♖' : type === 'b' ? '♗' : type === 'n' ? '♘' : '♙'}
          </text>
        </g>
      </svg>
    );
  }

  /* 7. CLASSIC STAUNTON GEOMETRY */
  switch (type) {
    case 'p':
      return (
        <svg viewBox="0 0 45 45" className={className} style={svgStyle} aria-hidden="true">
          <path
            d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M13 37.5h19" stroke={detailStroke} strokeWidth="1.2" strokeLinecap="round" opacity="0.4" />
        </svg>
      );

    case 'r':
      return (
        <svg viewBox="0 0 45 45" className={className} style={svgStyle} aria-hidden="true">
          <g fill={fill} stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
            <path d="M34 14l-3 3H14l-3-3" />
            <path d="M31 17v12.5H14V17" />
            <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
            <path d="M11 14h23" fill="none" stroke={detailStroke} strokeWidth="1.2" opacity="0.55" />
          </g>
        </svg>
      );

    case 'n':
      return (
        <svg viewBox="0 0 45 45" className={className} style={svgStyle} aria-hidden="true">
          <g fill={fill} stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
            <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
            <circle cx="15" cy="15.5" r="1" fill={detailStroke} stroke="none" />
            <path d="M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0z" fill={detailStroke} stroke="none" />
          </g>
        </svg>
      );

    case 'b':
      return (
        <svg viewBox="0 0 45 45" className={className} style={svgStyle} aria-hidden="true">
          <g fill={fill} stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" />
            <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
            <circle cx="22.5" cy="8" r="2.5" />
            <path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" fill="none" stroke={detailStroke} strokeWidth="1.4" />
          </g>
        </svg>
      );

    case 'q':
      return (
        <svg viewBox="0 0 45 45" className={className} style={svgStyle} aria-hidden="true">
          <g fill={fill} stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
            <circle cx="6" cy="12" r="2.5" />
            <circle cx="14" cy="9" r="2.5" />
            <circle cx="22.5" cy="8" r="2.5" />
            <circle cx="31" cy="9" r="2.5" />
            <circle cx="39" cy="12" r="2.5" />
            <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" />
            <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
            <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke={detailStroke} strokeWidth="1.2" opacity="0.65" />
          </g>
        </svg>
      );

    case 'k':
      return (
        <svg viewBox="0 0 45 45" className={className} style={svgStyle} aria-hidden="true">
          <g fill={fill} stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
            <path d="M22.5 11.63V6M20 8h5" fill="none" stroke={stroke} strokeWidth="2" />
            <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
            <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" />
            <path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" fill="none" stroke={detailStroke} strokeWidth="1.2" opacity="0.65" />
            <circle cx="22.5" cy="18" r="1.2" fill={accent} stroke="none" />
          </g>
        </svg>
      );
  }
};
