import { tick } from "./game";
import { EVENT_CODE, newEventRoom, stepOf, type EventRole } from "./event";
import { persistFinished, rooms } from "./rooms.server";
import type { Room } from "./game";

/** Fixed public key shared by both links; the page names its own role. */
export const EVENT_KEY = "DKA2026";
export function roleFor(key: string | null | undefined, as: string | null | undefined): EventRole | null {
  if (key !== EVENT_KEY) return null;
  return as === "host" ? "host" : "remote";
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
