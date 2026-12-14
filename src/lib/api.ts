// Network client for /api/room: 429 back-off with jitter, anti-panic offline mode.
export class ApiError extends Error {
  constructor(public status: number, public code: string) {
    super(code);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const jitter = (base: number, spread: number) => base + (Math.random() * 2 - 1) * spread;

async function call<T>(init: () => Promise<Response>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const res = await init();
    if (res.status === 429 && attempt < 4) {
      await sleep(1500 + Math.random() * 1000);
      continue;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error ?? "error");
    return data as T;
  }
}

export function apiGet<T>(params: Record<string, string>): Promise<T> {
  return call<T>(() => fetch(`/api/room?${new URLSearchParams(params)}`, { cache: "no-store" }));
}
export function apiPost<T>(body: Record<string, unknown>): Promise<T> {
  return call<T>(() =>
    fetch("/api/room", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  );
}

/** Track consecutive network failures; after 3 → offline with 25–30 s retries. */
export function nextDelay(failures: number, normal: number) {
  if (failures === 0) return normal;
  if (failures < 3) return 2000;
  return 25_000 + Math.random() * 5000;
}

export function eventGet<T>(key: string, as: "host" | "remote"): Promise<T> {
  return call<T>(() => fetch(`/api/event?${new URLSearchParams({ key, as })}`, { cache: "no-store" }));
}
export function eventPost<T>(body: Record<string, unknown>): Promise<T> {
  return call<T>(() =>
    fetch("/api/event", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  );
}
