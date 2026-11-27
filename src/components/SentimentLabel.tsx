import React from 'react';
import { CheckCircle2, MinusCircle, AlertTriangle } from 'lucide-react';
import type { SentimentLabel } from '../types/feedback.ts';

interface SentimentLabelProps {
  sentiment: SentimentLabel;
  className?: string;
}

export function SentimentIndicator({
  sentiment,
  className = '',
}: SentimentLabelProps) {
  if (sentiment === 'Positive') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 whitespace-nowrap ${className}`}
      >
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Positive</span>
      </span>
    );
  }
  if (sentiment === 'Neutral') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap ${className}`}
      >
        <MinusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Neutral</span>
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap ${className}`}
    >
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Negative</span>
    </span>
  );
}
