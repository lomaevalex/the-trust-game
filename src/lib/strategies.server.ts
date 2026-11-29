// Append-only JSONL store of real players' decisions, kept on the persistent volume.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { EventRecord } from "./game";

declare global {
  // eslint-disable-next-line no-var
  var __strategySeen: Map<string, Set<string>> | undefined;
}

export function strategyFile(dir?: string): string {
  const base = dir ?? process.env["DATA_DIR"] ?? (existsSync("/data") ? "/data" : join(process.cwd(), "data"));
  return join(base, "strategies.jsonl");
}

function seenIds(file: string): Set<string> {
  globalThis.__strategySeen ??= new Map();
  let set = globalThis.__strategySeen.get(file);
  if (!set) {
    set = new Set();
    if (existsSync(file))
      for (const line of readFileSync(file, "utf8").split("\n")) {
        const m = /"eventId":"([^"]+)"/.exec(line);
        if (m?.[1]) set.add(m[1]);
      }
    globalThis.__strategySeen.set(file, set);
  }
  return set;
}

/** Appends the event once; returns false when this eventId is already stored. */
export function saveEvent(rec: EventRecord, dir?: string): boolean {
  const file = strategyFile(dir);
  const seen = seenIds(file);
  if (seen.has(rec.eventId)) return false;
  mkdirSync(join(file, ".."), { recursive: true });
  appendFileSync(file, JSON.stringify(rec) + "\n", "utf8");
  seen.add(rec.eventId);
  return true;
}

export function readEvents(dir?: string): string {
  const file = strategyFile(dir);
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}
