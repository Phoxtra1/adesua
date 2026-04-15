import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

interface DisasterAlert {
  id: string;
  title: string;
  description: string;
  alert_type: string;
  severity: "info" | "warning" | "danger";
  active: boolean;
  created_at: string;
}

/**
 * Hook to fetch disaster alerts and subscribe to real-time changes.
 * When Lovable Cloud / Supabase is connected, this will auto-update
 * whenever the admin dispatches a new alert from the Alert Engine.
 */
export function useRealtimeAlerts() {
  const [alerts, setAlerts] = useState<DisasterAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("disaster_alerts")
        .select("*")
        .eq("active", true)
        .order("created_at", { ascending: false });

      if (!error && data) {
        setAlerts(data as DisasterAlert[]);
      }
    } catch (e) {
      console.error("Failed to fetch disaster alerts:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();

    // Subscribe to real-time changes on the disaster_alerts table.
    // This requires Supabase Realtime to be enabled for the table:
    //   ALTER PUBLICATION supabase_realtime ADD TABLE disaster_alerts;
    const channel = (supabase as any).channel?.("disaster-alerts-realtime");

    if (channel) {
      channel
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "disaster_alerts" },
          (payload: any) => {
            console.log("Realtime alert change:", payload);
            // Re-fetch all active alerts on any change
            fetchAlerts();
          }
        )
        .subscribe();

      return () => {
        (supabase as any).removeChannel?.(channel);
      };
    }

    // Stub client — no realtime support, just use initial fetch
    return undefined;
  }, [fetchAlerts]);

  const dismiss = useCallback((id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  return { alerts, loading, refetch: fetchAlerts, dismiss };
}
