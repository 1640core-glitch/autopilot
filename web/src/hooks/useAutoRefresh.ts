import { useState, useEffect } from 'react';

const DEFAULT_INTERVAL = 15;
const AUTO_REFRESH_COOKIE_NAME = 'autoRefresh';

function getAutoRefreshFromCookie(): boolean {
  const cookies = document.cookie.split(';');
  for (const cookie of cookies) {
    const [name, val] = cookie.trim().split('=');
    if (name === AUTO_REFRESH_COOKIE_NAME) {
      return val === 'true';
    }
  }
  return false;
}

function saveAutoRefreshToCookie(enabled: boolean): void {
  const maxAge = 60 * 60 * 24 * 365;
  document.cookie = `${AUTO_REFRESH_COOKIE_NAME}=${enabled}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

interface UseAutoRefreshResult {
  autoRefresh: boolean;
  countdown: number;
  refreshTrigger: number;
  toggleAutoRefresh: () => void;
}

export function useAutoRefresh(
  onRefresh: () => void,
  interval: number = DEFAULT_INTERVAL
): UseAutoRefreshResult {
  const [autoRefresh, setAutoRefresh] = useState(getAutoRefreshFromCookie);
  const [countdown, setCountdown] = useState(interval);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    if (!autoRefresh) {
      setCountdown(interval);
      return;
    }
    const id = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          onRefresh();
          setRefreshTrigger((t) => t + 1);
          return interval;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [autoRefresh, onRefresh, interval]);

  const toggleAutoRefresh = () => {
    setAutoRefresh((v) => {
      const newValue = !v;
      saveAutoRefreshToCookie(newValue);
      return newValue;
    });
  };

  return { autoRefresh, countdown, refreshTrigger, toggleAutoRefresh };
}
