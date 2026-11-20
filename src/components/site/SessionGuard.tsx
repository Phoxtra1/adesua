import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useApp } from "@/lib/store";
import { claimSession, watchSession } from "@/lib/sessionGuard";

/**
 * Enforces one active device per Adesua ID: the newest sign-in takes the
 * account and every older device is signed out.
 *
 * Open administrator console and public routes are exempted so administrative
 * operations and public registration are never interrupted.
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
      const path = typeof window !== "undefined" ? window.location.pathname : "";
      if (path.startsWith("/admin") || path === "/" || path === "/pending" || path === "/login" || path === "/register" || path === "/demo") {
        return;
      }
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
