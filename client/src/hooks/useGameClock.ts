import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';

/** Тикает каждые 100 мс: обновляет шахматные часы и фиксирует проигрыш по времени. */
export function useGameClock() {
  const tickClock = useGameStore((s) => s.tickClock);
  useEffect(() => {
    const id = setInterval(() => tickClock(Date.now()), 100);
    return () => clearInterval(id);
  }, [tickClock]);
}
