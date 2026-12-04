import React from 'react';

const BACKGROUND_STARS = [
  { cx: '8%', cy: '14%', r: 1.1, delay: '0s' },
  { cx: '17%', cy: '28%', r: 0.9, delay: '1.4s' },
  { cx: '26%', cy: '9%', r: 1.3, delay: '2.1s' },
  { cx: '34%', cy: '22%', r: 0.8, delay: '0.8s' },
  { cx: '46%', cy: '12%', r: 1.2, delay: '3.2s' },
  { cx: '58%', cy: '19%', r: 0.9, delay: '1.9s' },
  { cx: '67%', cy: '8%', r: 1.4, delay: '0.5s' },
  { cx: '78%', cy: '25%', r: 1.0, delay: '2.7s' },
  { cx: '89%', cy: '15%', r: 1.2, delay: '1.1s' },
  { cx: '93%', cy: '34%', r: 0.8, delay: '3.8s' },
  { cx: '12%', cy: '52%', r: 0.9, delay: '2.4s' },
  { cx: '84%', cy: '48%', r: 1.0, delay: '1.6s' },
];

export const AmbientOceanCanvas: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
    >
      {/* Deep twilight indigo to ocean abyss gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 55% at 50% -10%, rgba(28, 49, 88, 0.42), transparent 70%), radial-gradient(ellipse 70% 50% at 80% 90%, rgba(19, 64, 78, 0.18), transparent 65%), linear-gradient(180deg, #060A14 0%, #080E1C 55%, #060A14 100%)',
        }}
      />

      {/* Subtle distant starlight field */}
      <svg className="absolute inset-0 w-full h-full opacity-75">
        {BACKGROUND_STARS.map((star, idx) => (
          <circle
            key={idx}
            cx={star.cx}
            cy={star.cy}
            r={star.r}
            fill="#DCE7F7"
            className="animate-star-drift"
            style={{ animationDelay: star.delay }}
          />
        ))}
      </svg>

      {/* Soft oceanic horizon curve */}
      <svg
        viewBox="0 0 1440 260"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-44 opacity-20"
      >
        <path
          d="M0,140 C360,90 720,190 1080,130 C1260,100 1360,120 1440,135 L1440,260 L0,260 Z"
          fill="url(#oceanMist)"
        />
        <defs>
          <linearGradient id="oceanMist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5EEAD4" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#060A14" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};
