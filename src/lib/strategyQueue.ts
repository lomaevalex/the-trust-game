// Local outbox for training records: sends in the background, keeps them while offline.
import type { EventRecord } from "./game";

const KEY = "trust-strategy-queue";

function load(): EventRecord[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as EventRecord[];
  } catch {
    return [];
  }
}
const save = (q: EventRecord[]) => localStorage.setItem(KEY, JSON.stringify(q.slice(-50)));

export function enqueueRecord(rec: EventRecord) {
  const q = load();
  if (!q.some((r) => r.eventId === rec.eventId)) save([...q, rec]);
}

let flushing = false;
export async function flushRecords() {
  if (flushing) return;
  flushing = true;
  try {
    for (const rec of load()) {
      try {
        const res = await fetch("/api/strategies", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(rec) });
        // stored, duplicate or rejected for good: drop; server/network errors: keep for later
        if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) save(load().filter((r) => r.eventId !== rec.eventId));
        else break;
      } catch {
        break;
      }
    }
  } finally {
    flushing = false;
  }
}
