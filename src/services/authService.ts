import { useApp } from "@/lib/store";

export const authService = {
  async signUp(input: {
    email: string;
    name: string;
    institution: string;
    level: "JHS" | "SHS" | "Tertiary" | "Professional";
    pin: string;
  }) {
    const store = useApp.getState();
    return store.signUpWithPin({
      name: input.name,
      institution: input.institution,
      level: input.level,
      pin: input.pin,
    });
  },

  async signIn(adesuaId: string, pin: string) {
    const store = useApp.getState();
    return store.signInWithAdesuaId(adesuaId, pin);
  },

  async signOut() {
    const store = useApp.getState();
    await store.signOut();
  },

  async resetPin(recoveryId: string, newPin: string) {
    const store = useApp.getState();
    return store.resetPinWithRecoveryId(recoveryId, newPin);
  }
};
