import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw, Check } from 'lucide-react';
import { BREATHING_PATTERNS } from '../data/constellation';
import type { BreathingPattern } from '../types/pisces';

interface BreathingSanctuaryProps {
  onCompleteSession: (pattern: BreathingPattern, cycles: number) => string;
  onReturnToChat: () => void;
}

type BreathPhase = 'idle' | 'inhale' | 'holdIn' | 'exhale' | 'holdOut';

const PHASE_LABELS: Record<BreathPhase, string> = {
  idle: 'Ready when you are',
  inhale: 'Breathe in slowly',
  holdIn: 'Hold gently',
  exhale: 'Release softly',
  holdOut: 'Rest in stillness',
};

export const BreathingSanctuary: React.FC<BreathingSanctuaryProps> = ({
  onCompleteSession,
  onReturnToChat,
}) => {
  const [selectedPatternId, setSelectedPatternId] = useState<string>(BREATHING_PATTERNS[0].id);
  const [isRunning, setIsRunning] = useState(false);
  const [phase, setPhase] = useState<BreathPhase>('idle');
  const [secondsLeft, setSecondsLeft] = useState<number>(BREATHING_PATTERNS[0].inhale);
  const [cyclesCompleted, setCyclesCompleted] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [backdropError, setBackdropError] = useState(false);

  const pattern = useMemo(
    () => BREATHING_PATTERNS.find((p) => p.id === selectedPatternId) ?? BREATHING_PATTERNS[0],
    [selectedPatternId],
  );

  const resetTimer = (nextPattern: BreathingPattern) => {
    setIsRunning(false);
    setPhase('idle');
    setSecondsLeft(nextPattern.inhale);
    setCyclesCompleted(0);
    setElapsedSeconds(0);
  };

  const handleSelectPattern = (nextPattern: BreathingPattern) => {
    setSelectedPatternId(nextPattern.id);
    setSavedNotice(null);
    resetTimer(nextPattern);
  };

  useEffect(() => {
    if (!isRunning) return;

    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        if (phase === 'idle' || phase === 'inhale') {
          if (pattern.holdIn > 0) {
            setPhase('holdIn');
            return pattern.holdIn;
          }
          setPhase('exhale');
          return pattern.exhale;
        }

        if (phase === 'holdIn') {
          setPhase('exhale');
          return pattern.exhale;
        }

        if (phase === 'exhale') {
          if (pattern.holdOut > 0) {
            setPhase('holdOut');
            return pattern.holdOut;
          }
          setCyclesCompleted((c) => c + 1);
          setPhase('inhale');
          return pattern.inhale;
        }

        setCyclesCompleted((c) => c + 1);
        setPhase('inhale');
        return pattern.inhale;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRunning, phase, pattern]);

  const handleStartPause = () => {
    setSavedNotice(null);
    if (!isRunning) {
      if (phase === 'idle') {
        setPhase('inhale');
        setSecondsLeft(pattern.inhale);
      }
      setIsRunning(true);
    } else {
      setIsRunning(false);
    }
  };

  const handleCompletePause = () => {
    if (elapsedSeconds < 5 && cyclesCompleted === 0) return;
    const effectiveCycles = Math.max(1, cyclesCompleted);
    const litStarName = onCompleteSession(pattern, effectiveCycles);
    setSavedNotice(
      `${litStarName} illuminated in your Pisces constellation after ${effectiveCycles} ${
        effectiveCycles === 1 ? 'cycle' : 'cycles'
      }.`,
    );
    resetTimer(pattern);
  };

  const orbScale =
    phase === 'inhale' || phase === 'holdIn'
      ? 1.18
      : phase === 'exhale'
        ? 0.84
        : 0.94;

  const orbDurationMs =
    phase === 'inhale'
      ? pattern.inhale * 1000
      : phase === 'exhale'
        ? pattern.exhale * 1000
        : 450;

  return (
    <section className="mx-auto max-w-[1100px] px-6 py-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div className="max-w-xl">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-[#E6ECF5] [text-wrap:balance]">
            Guided tidal breathing
          </h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-[#9BA8BE]">
            A quiet breathing pause alongside your conversation with Pisces. Follow the gentle rise and fall whenever your mind feels crowded.
          </p>
        </div>

        <div
          role="group"
          aria-label="Breathing rhythm"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#0B1222] p-1 self-start"
        >
          {BREATHING_PATTERNS.map((item) => {
            const active = item.id === pattern.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPattern(item)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#16233E] text-[#E6ECF5]'
                    : 'text-[#9BA8BE] hover:text-[#E6ECF5]'
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#0B1222]">
        {!backdropError && (
          <img
            src="/src/assets/images/pisces_tidal_sanctuary_1796378348419.jpg"
            alt="Moonlit coastal cove reflecting starlight on calm water"
            referrerPolicy="no-referrer"
            onError={() => setBackdropError(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#060A14]/95 via-[#060A14]/72 to-[#060A14]/65"
        />

        <div className="relative z-10 flex flex-col items-center justify-center px-6 py-12 sm:py-16 text-center">
          <p className="text-xs text-[#9BA8BE]">
            {pattern.name} · {pattern.subtitle}
          </p>

          <div className="relative my-10 flex h-64 w-64 items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-white/15"
            />
            <div
              aria-hidden="true"
              className="absolute h-44 w-44 rounded-full border border-[#5EEAD4]/45 bg-[#5EEAD4]/10 transition-transform ease-in-out"
              style={{
                transform: `scale(${orbScale})`,
                transitionDuration: `${orbDurationMs}ms`,
              }}
            />
            <div
              aria-hidden="true"
              className="absolute h-32 w-32 rounded-full border border-[#E2C275]/30 bg-[#0A1324]/85 transition-transform ease-in-out"
              style={{
                transform: `scale(${orbScale * 0.94})`,
                transitionDuration: `${orbDurationMs}ms`,
              }}
            />
            <div className="relative z-10 flex flex-col items-center">
              <span className="font-mono-tabular text-4xl font-normal text-[#E6ECF5]">
                {phase === 'idle' ? `${pattern.inhale}s` : `${secondsLeft}s`}
              </span>
              <span className="mt-2 text-xs font-medium text-[#5EEAD4]">
                {PHASE_LABELS[phase]}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#9BA8BE] font-mono-tabular">
            <span>Inhale {pattern.inhale}s</span>
            {pattern.holdIn > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>Hold {pattern.holdIn}s</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>Exhale {pattern.exhale}s</span>
            {pattern.holdOut > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>Rest {pattern.holdOut}s</span>
              </>
            )}
            {cyclesCompleted > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#E2C275]">{cyclesCompleted} completed</span>
              </>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleStartPause}
              className="inline-flex items-center gap-2 rounded-lg bg-[#5EEAD4] px-5 py-2.5 text-xs font-semibold text-[#06121A] hover:bg-[#7CF2DF] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2C275]"
            >
              {isRunning ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  {phase === 'idle' ? 'Start Breathing' : 'Resume'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => resetTimer(pattern)}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0B1222]/75 px-4 py-2.5 text-xs font-medium text-[#DCE5F2] hover:border-white/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>

            {(cyclesCompleted >= 1 || elapsedSeconds >= 10) && (
              <button
                type="button"
                onClick={handleCompletePause}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2C275]/45 bg-[#E2C275]/12 px-4 py-2.5 text-xs font-semibold text-[#F4DDA0] hover:bg-[#E2C275]/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                Finish Pause
              </button>
            )}

            <button
              type="button"
              onClick={onReturnToChat}
              className="px-4 py-2.5 text-xs font-medium text-[#9BA8BE] hover:text-[#E6ECF5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Back to Chat
            </button>
          </div>

          {savedNotice && (
            <p className="mt-5 text-xs text-[#5EEAD4]" role="status">
              {savedNotice}
            </p>
          )}
        </div>
      </div>
    </section>
  );
};
