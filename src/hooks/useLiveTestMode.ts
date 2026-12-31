import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

// Multiple dashboard components can consume Test Mode concurrently. Keep each
// listener on a unique topic so Supabase never reuses an already-subscribed channel.
let testModeChannelSequence = 0;

/**
 * Test Mode is read from the same primary Supabase record that Career Center's
 * Edge Function checks. The legacy admin settings store is only the writer;
 * it is not a second access-control source.
 */
export function useLiveTestMode() {
  const [testMode, setTestMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("platform_settings")
        .select("test_mode")
        .maybeSingle();

      if (error) throw error;
      setTestMode(data?.test_mode === true);
    } catch (error) {
      // A missing or unreadable setting must never enable the global bypass.
      console.error("Primary Test Mode verification failed:", error);
      setTestMode(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();

    const channel = supabase
      .channel(`platform-settings-entitlements-${++testModeChannelSequence}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "platform_settings",
        },
        () => void reload(),
      )
      .subscribe();

    const handleRefresh = () => void reload();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") void reload();
    };

    window.addEventListener("adesua_platform_settings_changed", handleRefresh);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("adesua_platform_settings_changed", handleRefresh);
      document.removeEventListener("visibilitychange", handleVisibility);
      void supabase.removeChannel(channel);
    };
  }, [reload]);

  return { testMode, loading, reload };
}
