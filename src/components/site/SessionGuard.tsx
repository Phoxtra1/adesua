import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useApp } from "@/lib/store";
import { claimSession, isEvicted, watchSession } from "@/lib/sessionGuard";

/**
 * Enforces one active device per Adesua ID: the newest sign-in takes the
 * account and every older device is signed out immediately.
 */
export function SessionGuard() {
  const navigate = useNavigate();
  const currentUserId = useApp((s) => s.currentUserId);
  const evicting = useRef(false);

  useEffect(() => {
    if (!currentUserId) {
      evicting.current = false;
      return;
    }

    let disposed = false;

    const evict = async () => {
      if (evicting.current || disposed) return;
      evicting.current = true;
      await useApp.getState().signOut();
      toast.error("Signed out", {
        description:
          "Your Adesua ID was used to sign in on another device. Only one device can be active at a time.",
      });
      navigate("/login", { replace: true });
    };

    let dispose: (() => void) | undefined;

    void (async () => {
      // Another device may have taken over while this tab was closed.
      if (await isEvicted(currentUserId)) {
        await evict();
        return;
      }
      await claimSession(currentUserId);
      if (disposed) return;
      dispose = watchSession(currentUserId, () => void evict());
    })();

    return () => {
      disposed = true;
      dispose?.();
    };
  }, [currentUserId, navigate]);

  return null;
}
