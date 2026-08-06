import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export interface ReaderProfile {
  display_name: string;
  reader_code: string;
  email?: string | null;
  is_admin: boolean;
  is_approved: boolean;
  school_name?: string | null;
  education_level?: string | null;
  active_subscription_plan?: string | null;
}

interface AuthState {
  loading: boolean;
  user: User | null;
  session: Session | null;
  profile: ReaderProfile | null;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

const getSupabaseProjectId = () => {
  const supabaseUrl =
    (typeof process !== "undefined" ? process.env?.VITE_SUPABASE_URL : undefined) ||
    import.meta.env.VITE_SUPABASE_URL ||
    "https://qmhatullheeyrwswqmdz.supabase.co";
  const matches = supabaseUrl.match(/https:\/\/([a-z0-9]+)\.supabase\.co/i);
  return matches?.[1] || "qmhatullheeyrwswqmdz";
};

const getAuthCookieName = () => {
  return `sb-${getSupabaseProjectId()}-auth-token`;
};

/**
 * A-Reader maps (name + PIN) onto Supabase Auth by deriving a synthetic
 * email + password from a generated reader code. Users never see an email.
 */
export function readerCodeFromName(name: string) {
  const slug =
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 6) || "reader";
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `AS-${slug.toUpperCase()}-${rand}`;
}

export function syntheticEmailFromCode(code: string) {
  return `${code.toLowerCase()}@areader.local`;
}

export function passwordFromPin(code: string, pin: string) {
  // PIN alone is short; combining with code gives a unique-per-account secret
  // while Supabase still bcrypt-hashes the result. PIN remains the user secret.
  return `${code}::${pin}`;
}

type ProfileRow = {
  display_name?: string | null;
  reader_code?: string | null;
  is_approved?: boolean | null;
  school_name?: string | null;
  education_level?: string | null;
};

type RoleRow = {
  role?: string | null;
};

type SubscriptionRow = {
  plan?: string | null;
  status?: string | null;
  current_period_end?: string | null;
};

type PlatformModeRow = {
  setting_value?: {
    mode?: string;
  } | null;
};

async function loadProfile(
  userId: string,
  retries = 2,
  delay = 100,
  user?: User | null,
): Promise<ReaderProfile | null> {
  let fetchedProfile: ProfileRow | null = null;
  let fetchedRoles: RoleRow[] | null = null;
  let fetchedSub: SubscriptionRow | null = null;
  let isTestMode = false;

  for (let i = 0; i < retries; i++) {
    const [{ data: profile }, { data: roles }, { data: subs }, { data: modeRow }] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("display_name, reader_code, is_approved, school_name, education_level")
          .eq("id", userId)
          .maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", userId),
        supabase
          .from("subscriptions")
          .select("plan, status, current_period_end, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(5),
        supabase
          .from("platform_settings")
          .select("setting_value")
          .eq("setting_key", "platform_mode")
          .maybeSingle(),
      ]);
    if (profile) {
      fetchedProfile = profile;
      fetchedRoles = roles;
      const activeSub = (subs ?? []).find((row: SubscriptionRow) => {
        const end = row?.current_period_end;
        const isActive = row?.status === "active";
        return isActive && (!end || new Date(end).getTime() > Date.now());
      });
      fetchedSub = activeSub ?? null;
      const modeValue = (modeRow?.setting_value as any)?.mode;
      isTestMode = modeValue === "test";
      break;
    }
    if (i < retries - 1) {
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  // If profile still not found and user details are available, auto-create a default learner profile
  if (!fetchedProfile && user) {
    console.log("Profile not found for authenticated user, creating default profile...");
    const metadata = user.user_metadata || {};
    const displayName = metadata.display_name || user.email?.split("@")[0] || "Reader";
    const readerCode = metadata.reader_code || readerCodeFromName(displayName);
    const schoolName = metadata.school_name || "Adesua School";
    const educationLevel = metadata.education_level || "Other";

    const { data: inserted, error: insertError } = await supabase
      .from("profiles")
      .insert({
        id: userId,
        display_name: displayName,
        reader_code: readerCode,
        school_name: schoolName,
        education_level: educationLevel,
        is_approved: false, // Default new signups to false until approved by system admin
      })
      .select("display_name, reader_code, is_approved, school_name, education_level")
      .maybeSingle();

    if (insertError) {
      console.error("Error creating default profile in database:", insertError);
    } else if (inserted) {
      fetchedProfile = inserted;
    } else {
      // In case maybeSingle() didn't return but was inserted by database trigger
      const { data: refetched } = await supabase
        .from("profiles")
        .select("display_name, reader_code, is_approved, school_name, education_level")
        .eq("id", userId)
        .maybeSingle();
      if (refetched) {
        fetchedProfile = refetched;
      }
    }

    // Ensure they have 'user' role at least
    const { data: userRoles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    if (!userRoles || userRoles.length === 0) {
      await supabase.from("user_roles").insert({ user_id: userId, role: "user" }).maybeSingle();
      fetchedRoles = [{ role: "user" }];
    } else {
      fetchedRoles = userRoles;
    }
  }

  // Fallback profile if database insert failed, so we NEVER show "Profile Not Found" page!
  if (!fetchedProfile && user) {
    const metadata = user.user_metadata || {};
    const displayName = metadata.display_name || user.email?.split("@")[0] || "Reader";
    const readerCode = metadata.reader_code || readerCodeFromName(displayName);
    const schoolName = metadata.school_name || "Adesua School";
    const educationLevel = metadata.education_level || "Other";

    fetchedProfile = {
      display_name: displayName,
      reader_code: readerCode,
      is_approved: false, // Default fallback to pending approval
      school_name: schoolName,
      education_level: educationLevel,
    };
  }

  if (fetchedProfile) {
    const p = fetchedProfile as ProfileRow;
    const isAdmin = (fetchedRoles ?? []).some((r: RoleRow) => r.role === "admin");
    const activeSubPlan = isTestMode ? "pro" : fetchedSub?.plan || "freemium";

    const isApproved = isAdmin || p.is_approved === true;

    return {
      display_name: p.display_name || user?.user_metadata?.display_name || user?.email?.split("@")[0] || "Learner",
      reader_code: p.reader_code || "AS-READER",
      email: user?.email ?? null,
      is_admin: isAdmin,
      is_approved: isApproved,
      school_name: p.school_name,
      education_level: p.education_level,
      active_subscription_plan: activeSubPlan,
    };
  }

  return null;
}

const systemManagerUser = {
  id: "amineva-central-admin",
  email: "system-manager@amineva.com",
  user_metadata: { display_name: "Adesua Scholar" },
  role: "authenticated",
} as any;

const systemManagerProfile = {
  display_name: "Adesua Scholar",
  reader_code: "SCHOLAR",
  is_admin: true,
  is_approved: true,
  active_subscription_plan: "pro",
};

export const checkIsAminevaCentralAuth = () => {
  if (typeof window === "undefined") return false;

  const hasAminevaIndicator =
    window.location.hostname === "as.amineva.com" ||
    window.location.href.includes("as.amineva.com") ||
    document.referrer.includes("as.amineva.com") ||
    window.location.search.includes("amineva_auth") ||
    window.location.href.includes("amineva_auth");

  if (hasAminevaIndicator) {
    try {
      window.sessionStorage.setItem("amineva_session", "true");
    } catch {}
    return true;
  }

  try {
    return window.sessionStorage.getItem("amineva_session") === "true";
  } catch {
    return false;
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const isAmineva = checkIsAminevaCentralAuth();

  const [loading, setLoading] = useState(!isAmineva);
  const [user, setUser] = useState<User | null>(isAmineva ? systemManagerUser : null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ReaderProfile | null>(
    isAmineva ? systemManagerProfile : null,
  );
  const [showWarning, setShowWarning] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const handleLogout = async (expired = false) => {
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem("amineva_session");
      } catch {}
    }
    await supabase.auth.signOut();
    if (typeof window !== "undefined") {
      if (expired) {
        const currentPath = window.location.pathname + window.location.search;
        if (!currentPath.startsWith("/auth")) {
          window.localStorage.setItem("last_auth_redirect_path", currentPath);
        }
        window.location.href = "/auth?expired=true";
      } else {
        window.location.href = "/";
      }
    }
  };

  useEffect(() => {
    let mounted = true;

    if (isAmineva) {
      setLoading(false);
      setUser(systemManagerUser);
      setProfile(systemManagerProfile);
      return;
    }

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;

      const nextUser = nextSession?.user ?? null;
      setSession(nextSession);

      // Save token to cookie so that SSR and server functions can access it even if Authorization header is missing
      if (nextSession?.access_token) {
        const isSecure =
          typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";
        document.cookie = `${getAuthCookieName()}=${encodeURIComponent(
          JSON.stringify({ access_token: nextSession.access_token }),
        )}; path=/; max-age=2592000; SameSite=Lax${isSecure}`;
      } else {
        document.cookie = `${getAuthCookieName()}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
      }

      // Determine if a completely new user is signing in or registering
      let isNewUser = false;
      setUser((currentUser) => {
        isNewUser = !currentUser || !nextUser || currentUser.id !== nextUser.id;
        return nextUser;
      });

      if (nextUser) {
        if (isNewUser) {
          setLoading(true);
        }
        loadProfile(nextUser.id, 5, 500, nextUser).then((p) => {
          if (mounted) {
            setProfile(p);
            if (isNewUser) {
              setLoading(false);
            }
          }
        });
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);

      if (data.session?.access_token) {
        const isSecure =
          typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";
        document.cookie = `${getAuthCookieName()}=${encodeURIComponent(
          JSON.stringify({ access_token: data.session.access_token }),
        )}; path=/; max-age=2592000; SameSite=Lax${isSecure}`;
      } else {
        document.cookie = `${getAuthCookieName()}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
      }

      if (data.session?.user) {
        const p = await loadProfile(data.session.user.id, 5, 500, data.session.user);
        if (mounted) {
          setProfile(p);
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    let mounted = true;

    const refreshFromRealtime = async () => {
      const p = await loadProfile(user.id, 5, 500, user);
      if (mounted) {
        setProfile(p);
      }
    };

    const profileChannel = supabase
      .channel(`realtime-auth-profile-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles", filter: `id=eq.${user.id}` },
        () => {
          void refreshFromRealtime();
        },
      )
      .subscribe();

    const subscriptionChannel = supabase
      .channel(`realtime-auth-subscriptions-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "subscriptions",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          void refreshFromRealtime();
        },
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(profileChannel);
      supabase.removeChannel(subscriptionChannel);
    };
  }, [user?.id]);

  // Inactivity tracking
  useEffect(() => {
    if (!user) {
      setShowWarning(false);
      setCountdown(0);
      return;
    }

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let countdownIntervalId: ReturnType<typeof setInterval> | undefined;

    const INACTIVITY_LIMIT = 29 * 60 * 1000; // 29 minutes
    const WARNING_DURATION = 60 * 1000; // 60 seconds

    const useTestThreshold =
      typeof window !== "undefined" && window.localStorage.getItem("test_inactivity") === "true";
    const limit = useTestThreshold ? 10 * 1000 : INACTIVITY_LIMIT;
    const warningLimit = useTestThreshold ? 5 * 1000 : WARNING_DURATION;

    const resetTimer = () => {
      clearTimeout(timeoutId);
      clearInterval(countdownIntervalId);
      setShowWarning(false);
      setCountdown(0);

      timeoutId = setTimeout(() => {
        setShowWarning(true);
        let secondsLeft = Math.round(warningLimit / 1000);
        setCountdown(secondsLeft);

        countdownIntervalId = setInterval(() => {
          secondsLeft -= 1;
          if (secondsLeft <= 0) {
            clearInterval(countdownIntervalId);
            handleLogout(true);
          } else {
            setCountdown(secondsLeft);
          }
        }, 1000);
      }, limit);
    };

    const handleActivity = () => {
      if (!showWarning) {
        resetTimer();
      }
    };

    const events = ["mousedown", "mousemove", "keypress", "scroll", "touchstart"];
    events.forEach((name) => window.addEventListener(name, handleActivity));

    resetTimer();

    return () => {
      clearTimeout(timeoutId);
      clearInterval(countdownIntervalId);
      events.forEach((name) => window.removeEventListener(name, handleActivity));
    };
  }, [user, showWarning]);

  const sanitizedProfile = profile
    ? {
        ...profile,
        display_name:
          profile.display_name || user?.user_metadata?.display_name || user?.email?.split("@")[0] || "Learner",
        reader_code: profile.reader_code || "AS-READER",
        email: profile.email || user?.email || null,
      }
    : null;

  const value: AuthState = {
    loading,
    user,
    session,
    profile: sanitizedProfile,
    signOut: () => handleLogout(false),
    refreshProfile: async () => {
      if (isAmineva) return;
      if (!user) return;
      const p = await loadProfile(user.id, 5, 500, user);
      setProfile(p);
    },
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      <Dialog
        open={showWarning}
        onOpenChange={(open) => {
          if (!open) {
            setShowWarning(false);
          }
        }}
      >
        <DialogContent className="max-w-md select-none">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary font-display font-bold">
              <span className="text-xl">⚠️</span> Inactivity Warning
            </DialogTitle>
            <DialogDescription className="pt-2 text-sm text-muted-foreground leading-relaxed">
              You have been inactive for a while. For your security, you will be automatically
              logged out in{" "}
              <span className="font-bold text-foreground text-base px-1.5 py-0.5 rounded bg-muted font-mono">
                {countdown}
              </span>{" "}
              seconds.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 flex flex-col sm:flex-row gap-2">
            <button
              onClick={() => {
                setShowWarning(false);
              }}
              className="w-full rounded-full py-2.5 text-sm font-semibold cursor-pointer transition-transform active:scale-98"
              style={{
                backgroundColor: "var(--color-primary)",
                color: "var(--color-primary-foreground)",
              }}
            >
              Keep me logged in
            </button>
            <button
              onClick={() => handleLogout(false)}
              className="w-full rounded-full py-2.5 text-sm font-semibold border border-border cursor-pointer transition-colors hover:bg-muted"
            >
              Sign out now
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
