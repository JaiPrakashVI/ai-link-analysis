import React from 'react';
import { BRAND } from '../../config/brand';

interface LogoMarkProps {
  showWordmark?: boolean;
  size?: number;
  monochrome?: boolean;
}

export const LogoMark: React.FC<LogoMarkProps> = ({
  showWordmark = true,
  size = 18,
  monochrome = false,
}) => {
  return (
    <span className="inline-flex items-baseline gap-1.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="self-center flex-shrink-0"
      >
        {/* Crisp 16px-legible citation bracket [1] mark */}
        <path
          d="M5 2.5H3V13.5H5M11 2.5H13V13.5H11"
          stroke={monochrome ? 'currentColor' : '#E8471C'}
          strokeWidth="1.5"
          strokeLinecap="square"
        />
        <path
          d="M7 5.5L8.25 4.5V11.5M6.75 11.5H9.5"
          stroke={monochrome ? 'currentColor' : '#16150F'}
          strokeWidth="1.4"
          strokeLinecap="square"
        />
      </svg>
      {showWordmark && (
        <span className="font-display text-xl text-ink tracking-tight leading-none">
          {BRAND.name}
        </span>
      )}
    </span>
  );
};
