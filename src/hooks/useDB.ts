import { useEffect, useState } from 'react';
import { getDB } from '../lib/db';
import { DB } from '../types';

export function useDB(): DB {
  const [, setTick] = useState(0);
  useEffect(() => {
    const onChange = () => setTick(t => t + 1);
    window.addEventListener('dineflow-db', onChange);
    return () => window.removeEventListener('dineflow-db', onChange);
  }, []);
  return getDB();
}
