import React, { useState } from 'react';
import { Star } from 'lucide-react';

const RATING_LABELS: Record<number, string> = {
  1: 'Very Dissatisfied',
  2: 'Dissatisfied',
  3: 'Neutral',
  4: 'Satisfied',
  5: 'Very Satisfied',
};

interface StarRatingInputProps {
  value: number;
  onChange: (rating: number) => void;
  id?: string;
}

export function StarRatingInput({ value, onChange, id }: StarRatingInputProps) {
  const [hovered, setHovered] = useState<number>(0);
  const activeRating = hovered || value;

  return (
    <div id={id} className="flex flex-wrap items-center gap-3">
      <div
        role="radiogroup"
        aria-label="Star rating from 1 to 5"
        className="inline-flex items-center gap-1"
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= activeRating;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`${star} ${star === 1 ? 'star' : 'stars'} — ${RATING_LABELS[star]}`}
              onClick={() => onChange(star)}
              onMouseEnter={() => setHovered(star)}
              onMouseLeave={() => setHovered(0)}
              className="p-1.5 rounded-md transition-transform hover:scale-110 cursor-pointer"
            >
              <Star
                className={`w-7 h-7 transition-colors ${
                  filled
                    ? 'fill-amber-400 text-amber-500'
                    : 'fill-transparent text-slate-300'
                }`}
              />
            </button>
          );
        })}
      </div>
      <span className="text-sm font-medium text-slate-700 tabular-nums">
        {activeRating > 0
          ? `${activeRating} / 5 · ${RATING_LABELS[activeRating]}`
          : 'Select a rating'}
      </span>
    </div>
  );
}

interface StarRatingDisplayProps {
  rating: number;
  showNumeric?: boolean;
}

export function StarRatingDisplay({
  rating,
  showNumeric = true,
}: StarRatingDisplayProps) {
  return (
    <div
      className="inline-flex items-center gap-1.5"
      aria-label={`${rating} out of 5 stars`}
    >
      <div className="inline-flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-3.5 h-3.5 ${
              star <= Math.round(rating)
                ? 'fill-amber-400 text-amber-500'
                : 'fill-transparent text-slate-300'
            }`}
          />
        ))}
      </div>
      {showNumeric && (
        <span className="text-xs font-mono font-medium text-slate-700 tabular-nums">
          {Number(rating).toFixed(rating % 1 === 0 ? 0 : 1)}/5
        </span>
      )}
    </div>
  );
}
