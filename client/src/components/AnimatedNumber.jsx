import { useEffect, useRef, useState } from 'react';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Smoothly animates a numeric display value using requestAnimationFrame.
 */
export default function AnimatedNumber({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  formatLocale = false,
  duration = 560,
}) {
  const [display, setDisplay] = useState(value);
  const previousRef = useRef(value);

  useEffect(() => {
    const start = previousRef.current;
    const end = value;

    if (!Number.isFinite(end)) {
      previousRef.current = end;
      setDisplay(end);
      return undefined;
    }

    if (prefersReducedMotion() || !Number.isFinite(start) || start === end) {
      previousRef.current = end;
      setDisplay(end);
      return undefined;
    }

    let rafId = 0;
    const startedAt = performance.now();

    function frame(now) {
      const elapsed = now - startedAt;
      const progress = Math.min(elapsed / duration, 1);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = start + (end - start) * eased;
      setDisplay(current);

      if (progress < 1) {
        rafId = requestAnimationFrame(frame);
      } else {
        previousRef.current = end;
        setDisplay(end);
      }
    }

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  if (!Number.isFinite(display)) {
    return (
      <>
        {prefix}
        {display}
        {suffix}
      </>
    );
  }

  const formatted = formatLocale
    ? Math.round(display).toLocaleString()
    : display.toFixed(decimals);

  return (
    <>
      {prefix}
      {formatted}
      {suffix}
    </>
  );
}
