// Slows down password guessing: 5 failed sign-ins per email+IP in 15 minutes, then a lock-out until the window passes.
// In-memory, so it resets on restart and is per-server; the password hash cost is the second line of defence.
const WINDOW = 15 * 60 * 1000, MAX = 5;
const fails = new Map<string, number[]>();

const recent = (key: string) => (fails.get(key) ?? []).filter((t) => Date.now() - t < WINDOW);

export function isLocked(key: string): boolean { return recent(key).length >= MAX; }
export function recordFailure(key: string) {
  const r = recent(key); r.push(Date.now()); fails.set(key, r);
  if (fails.size > 5000) for (const [k, v] of fails) if (!v.some((t) => Date.now() - t < WINDOW)) fails.delete(k);
}
export function clearFailures(key: string) { fails.delete(key); }
