import { create } from "zustand";

const STRIPE_STORE_KEY = "adesua-stripe-config-v1";

export interface StripeConfigState {
  publishableKey: string;
  secretKey: string;
  scheduledActivationTime: string; // ISO date string
  isConfigured: boolean;
  setStripeKeys: (pubKey: string, secKey: string) => void;
  setActivationSchedule: (hoursFromNow: number | string) => void;
  isTimeDue: () => boolean;
}

// Default activation deadline: 24 hours from initial setup
const defaultDeadline = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

export const useStripeStore = create<StripeConfigState>((set, get) => {
  const saved = localStorage.getItem(STRIPE_STORE_KEY);
  const parsed = saved ? JSON.parse(saved) : null;

  return {
    publishableKey: parsed?.publishableKey || "",
    secretKey: parsed?.secretKey || "",
    scheduledActivationTime: parsed?.scheduledActivationTime || defaultDeadline,
    isConfigured: Boolean(parsed?.publishableKey && parsed?.secretKey),

    setStripeKeys: (pubKey: string, secKey: string) => {
      const isConfigured = Boolean(pubKey.trim() && secKey.trim());
      const next = {
        ...get(),
        publishableKey: pubKey.trim(),
        secretKey: secKey.trim(),
        isConfigured,
      };
      localStorage.setItem(STRIPE_STORE_KEY, JSON.stringify(next));
      set({ publishableKey: pubKey.trim(), secretKey: secKey.trim(), isConfigured });
    },

    setActivationSchedule: (hoursOrDate: number | string) => {
      let targetIso: string;
      if (typeof hoursOrDate === "number") {
        targetIso = new Date(Date.now() + hoursOrDate * 60 * 60 * 1000).toISOString();
      } else {
        targetIso = new Date(hoursOrDate).toISOString();
      }
      const next = { ...get(), scheduledActivationTime: targetIso };
      localStorage.setItem(STRIPE_STORE_KEY, JSON.stringify(next));
      set({ scheduledActivationTime: targetIso });
    },

    isTimeDue: () => {
      const state = get();
      if (state.isConfigured) return false;
      const targetTime = new Date(state.scheduledActivationTime).getTime();
      return Date.now() >= targetTime;
    },
  };
});
