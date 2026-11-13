import { createRoom, tick, type Room } from "./game";

declare global {
  // eslint-disable-next-line no-var
  var __devRooms: Map<string, Room> | undefined;
}

export function rooms(): Map<string, Room> {
  globalThis.__devRooms ??= new Map<string, Room>();
  return globalThis.__devRooms;
}

const H = 3600_000;
export function sweep(now: number) {
  for (const [code, r] of rooms()) {
    const ttl = r.phase === "finished" ? 2 * H : 12 * H;
    if (now - r.lastActiveAt > ttl) rooms().delete(code);
  }
}

export function newRoom(now: number): Room {
  sweep(now);
  let code = "";
  do {
    code = Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
  } while (rooms().has(code));
  const r = createRoom(code, crypto.randomUUID(), Math.floor(Math.random() * 2 ** 31), now);
  rooms().set(code, r);
  return r;
}

export function getRoom(code: string | null, now: number): Room | undefined {
  if (!code) return undefined;
  const r = rooms().get(code.toUpperCase());
  if (r) {
    r.lastActiveAt = now;
    tick(r, now);
  }
  return r;
}
