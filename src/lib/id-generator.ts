export function generateAdesuaId(): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const pick = (n: number) =>
    Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `AES-${pick(3)}-${pick(4)}`;
}

export function generateRecoveryId(): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const pick = (n: number) =>
    Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `RC-${pick(3)}-${pick(4)}`;
}

export function isValidPin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}
