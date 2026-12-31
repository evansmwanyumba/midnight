import { useEffect, useState } from 'react';
import { api } from '../api';

export function useServerTime() {
  const [offset, setOffset] = useState(0);
  const [connected, setConnected] = useState(true);

  useEffect(() => {
    let active = true;
    const sync = async () => {
      try {
        const requestStart = Date.now();
        const response = await api.time();
        const requestEnd = Date.now();
        const estimatedServerNow = response.serverTimestamp + (requestEnd - requestStart) / 2;
        if (active) {
          setOffset(estimatedServerNow - requestEnd);
          setConnected(true);
        }
      } catch {
        if (active) setConnected(false);
      }
    };
    sync();
    const timer = window.setInterval(sync, 60_000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  return { offset, connected };
}
