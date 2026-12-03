import { useEffect, useState } from 'react';

// Returns the current time and updates it every `intervalMs` (default 30s)
export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id); // cleanup on unmount
  }, [intervalMs]);

  return now;
}