import React from 'react';

interface CategoryArtProps {
  category: string;
  year?: number | string;
  className?: string;
}

export const CATEGORY_SVGS: Record<string, React.ReactNode> = {
  'Constitutional Law': (
    <>
      <path d="M116 74h168" stroke="#b3202a" strokeWidth="4" />
      <path d="M126 80h148M140 88v76M170 88v76M200 88v76M230 88v76M260 88v76M124 168h152M114 180h172" />
    </>
  ),
  'Criminal Law': (
    <>
      <path d="M200 48v118M156 166h88M112 72h176" />
      <path d="M112 72l-26 52h52zM288 72l-26 52h52z" />
      <path d="M86 124a26 12 0 0 0 52 0M262 124a26 12 0 0 0 52 0" stroke="#b3202a" />
    </>
  ),
  'Family Law': (
    <>
      <circle cx="168" cy="84" r="18" />
      <circle cx="232" cy="84" r="18" />
      <path d="M134 166a34 42 0 0 1 68 0M198 166a34 42 0 0 1 68 0" />
      <path d="M190 128h20" stroke="#b3202a" strokeWidth="4" />
    </>
  ),
  'Property': (
    <>
      <path d="M124 112l76-60 76 60M142 100v68h116v-68M184 168v-38h32v38" />
      <path d="M114 168h172" stroke="#b3202a" strokeWidth="4" />
    </>
  ),
  'Civil Law': (
    <>
      <path d="M156 46h66l32 32v96H156zM222 46v32h32M176 112h60M176 132h60M176 152h36" />
      <circle cx="248" cy="156" r="14" stroke="#b3202a" />
    </>
  ),
  'Consumer Law': (
    <>
      <path d="M146 86h108l8 82H138zM174 86a26 26 0 0 1 52 0" />
      <path d="M180 128l14 14 28-30" stroke="#b3202a" strokeWidth="3" />
    </>
  ),
  'Service Law': (
    <>
      <path d="M136 90h128v78H136zM180 90V72h40v18M136 126h128" />
      <path d="M192 126h16v12h-16z" stroke="#b3202a" />
    </>
  ),
  'Commercial Law': (
    <>
      <path d="M130 168h140" />
      <rect x="146" y="128" width="20" height="40" />
      <rect x="178" y="104" width="20" height="64" />
      <rect x="210" y="84" width="20" height="84" />
      <rect x="242" y="60" width="20" height="108" stroke="#b3202a" />
    </>
  ),
  'Landmark Cases': (
    <>
      <path d="M120 82l80-36 80 36" stroke="#b3202a" strokeWidth="4" />
      <path d="M136 90v76M168 90v76M200 90v76M232 90v76M264 90v76M116 168h168M108 180h184" />
    </>
  ),
};

export default function CategoryArt({ category, year, className = '' }: CategoryArtProps) {
  const glyph = CATEGORY_SVGS[category] || CATEGORY_SVGS['Civil Law'];
  return (
    <svg
      viewBox="0 0 400 225"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      className={`w-full h-full block ${className}`}
    >
      <rect width="400" height="225" fill="#f7f6f2" />
      {year && (
        <text
          x="392"
          y="198"
          textAnchor="end"
          fontFamily="Newsreader, Georgia, serif"
          fontSize="150"
          fill="#0d0d0d"
          opacity="0.06"
        >
          {year}
        </text>
      )}
      <g
        fill="none"
        stroke="#0d0d0d"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {glyph}
      </g>
    </svg>
  );
}
