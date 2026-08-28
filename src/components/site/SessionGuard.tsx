import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useApp } from "@/lib/store";
import { claimSession, watchSession } from "@/lib/sessionGuard";

/**
 * Enforces one active device per Adesua ID: the newest sign-in takes the
 * account and every older device is signed out.
 *
 * This device always claims the account first — it is never signed out on the
 * strength of a session row that existed before it signed in.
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
      await useApp.getState().signOut("another_device");
      toast.error("Signed out", {
        description:
          "Your Adesua ID was used to sign in on another device. Only one device can be active at a time.",
      });
      navigate("/login", { replace: true });
    };

    let dispose: (() => void) | undefined;

    void (async () => {
      // Claim first: the newest sign-in always wins.
      const claim = await claimSession(currentUserId);
      if (disposed) return;
      dispose = watchSession(currentUserId, claim, () => void evict());
    })();

    return () => {
      disposed = true;
      dispose?.();
    };
  }, [currentUserId, navigate]);

  return null;
}
