import { useEffect, useState } from 'react';

export function useCountdown(target: Date, offset: number) {
  const calculate = () => Math.max(0, target.getTime() - (Date.now() + offset));
  const [remaining, setRemaining] = useState(calculate);

  useEffect(() => {
    setRemaining(calculate());
    const timer = window.setInterval(() => setRemaining(calculate()), 1000);
    return () => window.clearInterval(timer);
  }, [target.getTime(), offset]);

  const totalSeconds = Math.max(0, Math.floor(remaining / 1000));
  return {
    remaining,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    complete: remaining <= 0,
  };
}
