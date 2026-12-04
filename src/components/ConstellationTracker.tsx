import React, { useMemo, useState } from 'react';
import {
  PISCES_FILAMENTS,
  PISCES_STARS,
  getLunarPhaseLabel,
} from '../data/constellation';
import type { CelestialMoment, PiscesStar } from '../types/pisces';

interface ConstellationTrackerProps {
  illuminatedStarIds: string[];
  moments: CelestialMoment[];
  onReturnToChat: () => void;
}

export const ConstellationTracker: React.FC<ConstellationTrackerProps> = ({
  illuminatedStarIds,
  moments,
  onReturnToChat,
}) => {
  const [selectedStarId, setSelectedStarId] = useState<string>(PISCES_STARS[0].id);
  const [skyError, setSkyError] = useState(false);

  const starMap = useMemo(() => {
    const map = new Map<string, PiscesStar>();
    for (const s of PISCES_STARS) map.set(s.id, s);
    return map;
  }, []);

  const selectedStar = starMap.get(selectedStarId) ?? PISCES_STARS[0];
  const isSelectedLit = illuminatedStarIds.includes(selectedStar.id);
  const linkedMoment = moments.find((m) => m.starId === selectedStar.id);

  const litCount = illuminatedStarIds.length;
  const lunarPhase = getLunarPhaseLabel(litCount);

  return (
    <section className="mx-auto max-w-[1100px] px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
        <div className="max-w-xl">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-[#E6ECF5] [text-wrap:balance]">
            Your Pisces constellation
          </h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-[#9BA8BE]">
            As you talk with Pisces and pause to breathe, stars along the two currents of Pisces illuminate naturally—quiet markers of showing up for yourself.
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0">
          <div className="text-right">
            <p className="text-xs text-[#9BA8BE]">{lunarPhase}</p>
            <p className="font-mono-tabular text-sm text-[#E2C275]">
              {litCount} / {PISCES_STARS.length} stars lit
            </p>
          </div>
          <button
            type="button"
            onClick={onReturnToChat}
            className="px-4 py-2 text-xs font-semibold text-[#06121A] bg-[#5EEAD4] hover:bg-[#7CF2DF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Back to Chat
          </button>
        </div>
      </div>

      {/* Main Constellation Map + Star Inspector */}
      <div className="flex flex-col lg:flex-row items-stretch gap-8">
        <div className="flex-1 min-w-0 relative overflow-hidden rounded-xl border border-white/10 bg-[#070C18]">
          {!skyError && (
            <img
              src="/src/assets/images/pisces_cosmic_ocean_1796378346880.jpg"
              alt="Starry nocturnal ocean horizon under the Pisces constellation"
              referrerPolicy="no-referrer"
              onError={() => setSkyError(true)}
              className="absolute inset-0 h-full w-full object-cover scale-[1.08] opacity-30"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#060A14]/70 via-[#070C18]/75 to-[#060A14]/90"
          />

          <div className="relative z-10 p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <p className="text-xs text-[#9BA8BE]">
                Select any star to view its celestial note
              </p>
              <p className="font-mono-tabular text-xs text-[#9BA8BE]">
                RA 23h–02h · Pisces
              </p>
            </div>

            <svg
              viewBox="0 0 800 370"
              className="w-full h-auto select-none"
              role="img"
              aria-label="Interactive Pisces constellation star chart"
            >
              {PISCES_FILAMENTS.map(([fromId, toId]) => {
                const a = starMap.get(fromId);
                const b = starMap.get(toId);
                if (!a || !b) return null;
                const bothLit =
                  illuminatedStarIds.includes(fromId) && illuminatedStarIds.includes(toId);
                return (
                  <line
                    key={`${fromId}-${toId}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={bothLit ? '#E2C275' : '#64748B'}
                    strokeOpacity={bothLit ? 0.65 : 0.25}
                    strokeWidth={bothLit ? 1.4 : 1}
                    strokeDasharray={bothLit ? undefined : '3 4'}
                  />
                );
              })}

              {PISCES_STARS.map((star) => {
                const lit = illuminatedStarIds.includes(star.id);
                const selected = star.id === selectedStar.id;
                const baseRadius =
                  star.magnitude === 'bright' ? 5.5 : star.magnitude === 'medium' ? 4.2 : 3.2;

                return (
                  <g
                    key={star.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${star.name} (${lit ? 'Illuminated' : 'Unlit'})`}
                    onClick={() => setSelectedStarId(star.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedStarId(star.id);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    <circle cx={star.x} cy={star.y} r={18} fill="transparent" />

                    {selected && (
                      <circle
                        cx={star.x}
                        cy={star.y}
                        r={baseRadius + 7}
                        fill="none"
                        stroke="#5EEAD4"
                        strokeWidth={1.2}
                        strokeOpacity={0.85}
                      />
                    )}

                    {lit && (
                      <circle
                        cx={star.x}
                        cy={star.y}
                        r={baseRadius + 4.5}
                        fill={star.id === 'alrescha' ? '#E2C275' : '#5EEAD4'}
                        fillOpacity={0.2}
                      />
                    )}

                    <circle
                      cx={star.x}
                      cy={star.y}
                      r={baseRadius}
                      fill={
                        lit
                          ? star.id === 'alrescha'
                            ? '#F4DDA0'
                            : '#9FF6E8'
                          : '#475569'
                      }
                      stroke={lit ? '#FFFFFF' : '#94A3B8'}
                      strokeOpacity={lit ? 0.85 : 0.45}
                      strokeWidth={0.8}
                    />

                    {(star.magnitude === 'bright' || selected) && (
                      <text
                        x={star.x}
                        y={star.y - baseRadius - 8}
                        textAnchor="middle"
                        className="fill-[#DCE5F2] text-[11px]"
                        style={{ fontFamily: 'var(--font-sans)' }}
                      >
                        {star.name}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Star Details Panel */}
        <aside className="lg:w-[320px] shrink-0 rounded-xl border border-white/10 bg-[#0B1222]/90 p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs text-[#9BA8BE]">
              {selectedStar.designation} · {isSelectedLit ? 'Illuminated' : 'Awaiting Light'}
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-semibold text-[#E6ECF5]">
              {selectedStar.name}
            </h2>
            <p className="mt-1 font-mono-tabular text-xs text-[#7D8BA3]">
              {selectedStar.coordinates}
            </p>

            <p className="mt-4 text-sm leading-relaxed text-[#CBD5E1]">
              {selectedStar.meaning}
            </p>

            <div className="mt-6 pt-5 border-t border-white/10">
              {isSelectedLit ? (
                <div className="space-y-2 text-xs text-[#9BA8BE]">
                  <p className="font-semibold text-[#5EEAD4]">Lit in your night sky</p>
                  {linkedMoment ? (
                    <>
                      <p className="text-[#CBD5E1] leading-relaxed">{linkedMoment.summary}</p>
                      <p className="font-mono-tabular text-[#7D8BA3]">
                        {new Date(linkedMoment.timestamp).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </>
                  ) : (
                    <p className="text-[#CBD5E1]">
                      Your opening anchor star in the Pisces sanctuary.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-[#9BA8BE]">
                    Continue your conversation with Pisces or take a guided breathing pause to illuminate this star.
                  </p>
                  <button
                    type="button"
                    onClick={onReturnToChat}
                    className="w-full py-2 px-4 text-xs font-semibold text-[#06121A] bg-[#5EEAD4] hover:bg-[#7CF2DF] rounded-lg transition-colors cursor-pointer"
                  >
                    Talk with Pisces
                  </button>
                </div>
              )}
            </div>
          </div>

          <p className="mt-6 pt-4 border-t border-white/10 text-[11px] text-[#7D8BA3]">
            {selectedStar.fishBranch === 'knot'
              ? 'Binding Knot of Pisces'
              : selectedStar.fishBranch === 'western'
                ? 'Western Circlet'
                : 'Northern Current'}
          </p>
        </aside>
      </div>
    </section>
  );
};
