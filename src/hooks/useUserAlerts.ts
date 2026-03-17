import { useState, useMemo, useCallback } from "react";

interface WeatherDataPoint {
  date: string;
  temp: number;
  humidity: number;
  windSpeed: number;
  windGust?: number;
  rainfall: number;
  description: string;
  pressure?: number;
  visibility?: number;
  uvIndex?: number;
}

interface ProactiveAlert {
  id: string;
  type: "info" | "success" | "warning" | "danger";
  title: string;
  message: string;
  detail: string;
  timing: string;
  tags: string[];
  isRead: boolean;
  time: string;
  icon: string;
}

/**
 * Manages user-visible alerts derived from forecast data.
 * Stub implementation — the real alert generation logic lives in Alerts.tsx.
 */
export function useUserAlerts(forecast: WeatherDataPoint[], locationName: string) {
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  // Placeholder: real alert generation is handled inside Alerts.tsx
  const allAlerts: ProactiveAlert[] = useMemo(() => [], []);

  const alerts = useMemo(
    () => allAlerts.filter((a) => !dismissedIds.has(a.id)),
    [allAlerts, dismissedIds]
  );

  const unreadAlerts = useMemo(
    () => alerts.filter((a) => !a.isRead && !readIds.has(a.id)),
    [alerts, readIds]
  );

  const markRead = useCallback((id: string) => {
    setReadIds((prev) => new Set(prev).add(id));
  }, []);

  const dismiss = useCallback((id: string) => {
    setDismissedIds((prev) => new Set(prev).add(id));
  }, []);

  return { alerts, unreadAlerts, markRead, dismiss };
}
