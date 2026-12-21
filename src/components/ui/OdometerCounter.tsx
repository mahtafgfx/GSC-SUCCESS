import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { formatNumber } from '../../data/catalogs';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const EN_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

function digitValue(char: string): number | null {
  const enIdx = EN_DIGITS.indexOf(char);
  if (enIdx !== -1) return enIdx;
  const bnIdx = BN_DIGITS.indexOf(char);
  if (bnIdx !== -1) return bnIdx;
  return null;
}

interface OdometerCounterProps {
  target: number;
  active: boolean;
  lang: 'en' | 'bn';
  reducedMotion: boolean;
  startDelayMs?: number;
}

/**
 * Mechanical vertical rolling-digit odometer counter.
 * Rolls smoothly from 0 using GPU transform translate3d only,
 * with a soft vertical feather mask and full English/Bangla digit support.
 */
export function OdometerCounter({
  target,
  active,
  lang,
  reducedMotion,
  startDelayMs = 0,
}: OdometerCounterProps) {
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!active) {
      setStarted(false);
      return;
    }
    if (reducedMotion || target <= 0) {
      setStarted(true);
      return;
    }
    // Schedule start after a double-frame / stagger delay so the browser commits
    // the 0 position first and visibly animates the full roll.
    let raf1 = 0;
    let raf2 = 0;
    const timer = window.setTimeout(() => {
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setStarted(true);
        });
      });
    }, startDelayMs);

    return () => {
      window.clearTimeout(timer);
      if (raf1) window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [active, target, reducedMotion, startDelayMs]);

  const glyphs = lang === 'bn' ? BN_DIGITS : EN_DIGITS;
  const formatted = useMemo(() => formatNumber(target, lang), [target, lang]);
  const chars = useMemo(() => Array.from(formatted), [formatted]);
  const totalDigits = useMemo(
    () => chars.filter((c) => digitValue(c) !== null).length,
    [chars]
  );

  // Reduced motion or zero target: render static formatted value cleanly
  if (reducedMotion || target <= 0) {
    return (
      <span className="gsc-odometer-static tabular-nums" aria-label={formatted}>
        {formatted}
      </span>
    );
  }

  let seenDigitIndex = 0;

  return (
    <span className="gsc-odometer" role="text" aria-label={formatted}>
      {chars.map((char, idx) => {
        const num = digitValue(char);
        if (num === null) {
          return (
            <span key={`sep-${idx}`} className="gsc-odometer-sep" aria-hidden="true">
              {char}
            </span>
          );
        }

        const digitPosFromLeft = seenDigitIndex;
        const isLastDigit = digitPosFromLeft === totalDigits - 1;
        seenDigitIndex += 1;

        // Add one full extra revolution on the last digit so even small numbers
        // (like 3 or 8) visibly sweep with satisfying mechanical momentum.
        const extraTurns = isLastDigit ? 1 : 0;
        const steps = extraTurns * 10 + num;
        const strip = Array.from({ length: steps + 1 }, (_, i) => glyphs[i % 10]);

        const durationMs = 1250 + digitPosFromLeft * 180 + (isLastDigit ? 220 : 0);
        const delayMs = digitPosFromLeft * 95;
        const targetOffsetPct = started ? -(steps / strip.length) * 100 : 0;

        return (
          <span key={`d-${idx}-${target}`} className="gsc-odometer-slot" aria-hidden="true">
            <span
              className="gsc-odometer-reel"
              style={
                {
                  transform: `translate3d(0, ${targetOffsetPct}%, 0)`,
                  transitionDuration: `${durationMs}ms`,
                  transitionDelay: `${delayMs}ms`,
                } as CSSProperties
              }
            >
              {strip.map((glyph, gi) => (
                <span key={gi} className="gsc-odometer-digit">
                  {glyph}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}
