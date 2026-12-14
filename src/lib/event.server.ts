import { tick } from "./game";
import { EVENT_CODE, newEventRoom, stepOf, type EventRole } from "./event";
import { persistFinished, rooms } from "./rooms.server";
import type { Room } from "./game";

/** Keys come from Amvera env vars ITOGI_HOST_KEY / ITOGI_REMOTE_KEY; unset keys never match. */
export function roleFor(key: string | null): EventRole | null {
  if (!key) return null;
  const h = process.env["ITOGI_HOST_KEY"], r = process.env["ITOGI_REMOTE_KEY"];
  if (h && key === h) return "host";
  if (r && key === r) return "remote";
  return null;
}

export function eventRoom(now: number): Room {
  let r = rooms().get(EVENT_CODE);
  if (!r) {
    r = newEventRoom(crypto.randomUUID(), Math.floor(Math.random() * 2 ** 31), now);
    r.eventId = crypto.randomUUID();
    rooms().set(EVENT_CODE, r);
  }
  r.lastActiveAt = now;
  tick(r, now);
  persistFinished(r, now);
  return r;
}

export function eventState(r: Room, role: EventRole, now: number) {
  return {
    role,
    room: r.code,
    ...(role === "host" ? { hostToken: r.hostToken } : {}),
    phase: r.phase,
    game: r.game,
    step: stepOf(r),
    endsAt: r.endsAt,
    now,
    players: r.players.length,
    qr: !!r.qr,
    version: r.version,
  };
}
