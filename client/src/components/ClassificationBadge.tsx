import React from 'react';
import { BookOpen, Star, ThumbsUp } from 'lucide-react';
import { MoveClassification } from '../types/chess';

export const CLASSIFICATION_META: Record<
  MoveClassification,
  { label: string; symbol: string; bg: string; fg: string; desc: string }
> = {
  brilliant: {
    label: 'Brilliant',
    symbol: '!!',
    bg: '#1baca6',
    fg: '#ffffff',
    desc: 'A hard-to-find sacrifice or tactical stroke that wins or saves the game.',
  },
  great: {
    label: 'Great Move',
    symbol: '!',
    bg: '#5c8bb0',
    fg: '#ffffff',
    desc: 'The only strong move in a critical position.',
  },
  best: {
    label: 'Best Move',
    symbol: '★',
    bg: '#81b64c',
    fg: '#ffffff',
    desc: 'The top engine choice.',
  },
  excellent: {
    label: 'Excellent',
    symbol: '👍',
    bg: '#96bc4b',
    fg: '#ffffff',
    desc: 'A very strong move that maintains your advantage.',
  },
  good: {
    label: 'Good',
    symbol: '✓',
    bg: '#95b776',
    fg: '#ffffff',
    desc: 'A solid, playable move.',
  },
  book: {
    label: 'Book',
    symbol: '📖',
    bg: '#a88865',
    fg: '#ffffff',
    desc: 'Standard opening theory.',
  },
  inaccuracy: {
    label: 'Inaccuracy',
    symbol: '?!',
    bg: '#f7c045',
    fg: '#1d1b18',
    desc: 'Slightly weakens your position or misses a better option.',
  },
  mistake: {
    label: 'Mistake',
    symbol: '?',
    bg: '#e6912c',
    fg: '#ffffff',
    desc: 'A noticeable error that gives your opponent counterplay.',
  },
  blunder: {
    label: 'Blunder',
    symbol: '??',
    bg: '#ca3431',
    fg: '#ffffff',
    desc: 'A critical oversight that loses material or the game.',
  },
};

interface ClassificationBadgeProps {
  classification: MoveClassification;
  size?: number;
}

export const ClassificationBadge: React.FC<ClassificationBadgeProps> = ({
  classification,
  size = 22,
}) => {
  const meta = CLASSIFICATION_META[classification];
  const iconSize = Math.round(size * 0.56);

  return (
    <div
      title={meta.label}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        backgroundColor: meta.bg,
        color: meta.fg,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 900,
        fontSize: `${Math.round(size * 0.52)}px`,
        lineHeight: 1,
        boxShadow: '0 2px 6px rgba(0,0,0,0.45)',
        border: '1.5px solid rgba(255,255,255,0.22)',
        flexShrink: 0,
        userSelect: 'none',
      }}
    >
      {classification === 'best' ? (
        <Star size={iconSize} fill={meta.fg} strokeWidth={2} />
      ) : classification === 'excellent' || classification === 'good' ? (
        <ThumbsUp size={iconSize} fill={meta.fg} strokeWidth={2} />
      ) : classification === 'book' ? (
        <BookOpen size={iconSize} strokeWidth={2.4} />
      ) : (
        <span>{meta.symbol}</span>
      )}
    </div>
  );
};
