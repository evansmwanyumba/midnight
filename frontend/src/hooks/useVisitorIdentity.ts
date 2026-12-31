import { useState } from 'react';

const STORAGE_KEY = 'midnight.visitor.v1';

export function useVisitorIdentity() {
  const [visitorId] = useState(() => {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(STORAGE_KEY, id);
    return id;
  });
  return visitorId;
}
