import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { PlayerScreen, RulesDialog } from "@/components/game/PlayerScreen";
import { ApiError, apiGet, apiPost, jitter, nextDelay } from "@/lib/api";
import { gamesFor, type Move, type PlayerView } from "@/lib/game";

export const Route = createFileRoute("/play")({
  validateSearch: z.object({ room: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Вход в игру — Эволюция доверия" },
      { name: "description", content: "Подключитесь к комнате ведущего и играйте в «Эволюцию доверия»." },
      { property: "og:title", content: "Эволюция доверия — вход игрока" },
      { property: "og:description", content: "Сканируйте QR-код ведущего и вступайте в игру." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Play,
});

type Resp = PlayerView & { known: boolean; version: number };

function Top({ stage = 1, theme, blocks }: { stage?: number; theme?: "architects" | undefined; blocks?: number | undefined }) {
  return (
    <div className="flex items-center justify-between">
      <a href="/" className="text-xs text-muted-foreground hover:text-foreground">
        ← На главную
      </a>
      <div className="flex items-center gap-1">
        <RulesDialog stage={stage} theme={theme} blocks={blocks} />
        <ThemeSwitcher />
      </div>
    </div>
  );
}

function Play() {
  const { room: rawRoom } = Route.useSearch();
  const room = rawRoom?.toUpperCase();
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<Resp | null>(null);
  const [offset, setOffset] = useState(0);
  const [offline, setOffline] = useState(false);
  const [missing, setMissing] = useState(false);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const fails = useRef(0);

  useEffect(() => {
    if (!room) return;
    setToken(localStorage.getItem(`trust-player-${room}`));
    setName(localStorage.getItem(`trust-state-${room}`) ?? "");
    setReady(true);
  }, [room]);

  const accept = useCallback((v: Resp) => {
    if (!v.known) {
      localStorage.removeItem(`trust-player-${room}`);
      setToken(null);
      setView(null);
      return;
    }
    setOffset(v.now - Date.now());
    setView(v);
  }, [room]);

  useEffect(() => {
    if (!room || !token) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const loop = async () => {
      let delay = 2500;
      try {
        const v = await apiGet<Resp>({ room, token });
        if (stop) return;
        fails.current = 0;
        setOffline(false);
        accept(v);
        const s = v.phase;
        delay =
          s === "lobby"
            ? jitter(2250, 400)
            : s === "playing" && v.status !== "done"
              ? jitter(1000, 150)
              : s === "finished"
                ? 30_000
                : jitter(4500, 500);
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) {
          setMissing(true);
          return;
        }
        fails.current++;
        if (fails.current >= 3) setOffline(true);
      }
      delay = nextDelay(fails.current, delay);
      if (!stop) timer = setTimeout(loop, delay);
    };
    loop();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [room, token, accept]);

  const join = async () => {
    setErr("");
    try {
      const saved = localStorage.getItem(`trust-player-${room}`);
      const r = await apiPost<{ token: string }>({ action: "join", room, name: name.trim(), ...(saved ? { token: saved } : {}) });
      localStorage.setItem(`trust-player-${room}`, r.token);
      localStorage.setItem(`trust-state-${room}`, name.trim());
      setToken(r.token);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) setMissing(true);
      else if (e instanceof ApiError && e.code === "name_taken") setErr("Это имя уже занято — добавьте первую букву фамилии");
      else if (e instanceof ApiError && e.code === "full") setErr("Комната заполнена (600 игроков).");
      else if (e instanceof ApiError && e.code === "started") setErr("Игра уже началась. Вернуться можно только с телефона, с которого вы вошли.");
      else setErr("Не удалось подключиться. Попробуйте ещё раз.");
    }
  };

  const report = async (body: Record<string, unknown>) => {
    try {
      const v = await apiPost<Resp>({ action: "report", room, token, ...body });
      accept(v);
    } catch {
      fails.current++;
    }
  };

  const shell = (children: React.ReactNode) => (
    <main className="flex min-h-screen justify-center bg-background px-4 py-6">
      <div className="w-full max-w-sm">
        <Top />
        {children}
      </div>
    </main>
  );

  if (!room)
    return shell(
      <div className="mt-16 text-center">
        <h1 className="text-2xl font-bold">Отсканируйте QR-код ведущего</h1>
        <p className="mt-2 text-sm text-muted-foreground">Ссылка для входа появится на экране ведущего.</p>
        <a href="/" className="mt-6 inline-block text-sm text-muted-foreground hover:text-foreground">
          ← На главную
        </a>
      </div>,
    );
  if (missing)
    return shell(
      <div className="mt-16 text-center">
        <h1 className="text-xl font-bold">Комната {room} не найдена</h1>
        <p className="mt-2 text-sm text-muted-foreground">Проверьте ссылку или попросите ведущего показать QR-код ещё раз.</p>
      </div>,
    );
  if (!ready) return shell(null);
  if (!token)
    return shell(
      <form
        className="mt-10"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) join();
        }}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">Эволюция доверия</p>
        <h1 className="mt-3 text-3xl font-bold">Комната {room}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Введите имя. Вернуться в игру можно только с этого телефона: имя не понадобится.</p>
        <Input className="mt-6 h-12 w-full text-base" placeholder="Ваше имя" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        {err && <p className="mt-2 text-sm text-destructive">{err}</p>}
        <Button type="submit" size="lg" className="mt-4 w-full" disabled={!name.trim()}>
          Войти в игру
        </Button>
      </form>,
    );

  return (
    <PlayerScreen
      view={view}
      offset={offset}
      offline={offline}
      onMove={(m: Move) => report({ kind: "move", move: m })}
      onAccept={(yes, proposalId) => report({ kind: "accept", yes, proposalId })}
      top={<Top theme={view?.theme} blocks={view?.blocks} stage={view && view.phase !== "lobby" ? gamesFor(view.theme)[view.game]?.stage ?? 1 : 1} />}
    />
  );
}
