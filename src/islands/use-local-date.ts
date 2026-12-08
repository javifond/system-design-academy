import { useEffect, useState } from 'react';
import { localDate } from '../lib/dates';

/**
 * The learner's local calendar date, kept current while the page stays open: re-read when the tab
 * becomes visible or gains focus, and at each local midnight.
 */
export function useLocalDate(): string {
  const [today, setToday] = useState(() => localDate());

  useEffect(() => {
    const refresh = (): void => {
      setToday(localDate());
    };
    let timer: ReturnType<typeof setTimeout>;
    const scheduleMidnight = (): void => {
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(
        () => {
          refresh();
          scheduleMidnight();
        },
        midnight.getTime() - now.getTime() + 1_000,
      );
    };
    scheduleMidnight();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  return today;
}
