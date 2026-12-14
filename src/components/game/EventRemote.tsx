import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { Countdown } from "@/components/game/bits";
import { HoldButton } from "@/components/game/HoldButton";
import { ApiError, eventGet, eventPost, nextDelay, jitter } from "@/lib/api";
import { remoteButton, type EventAction } from "@/lib/event";
import { gamesFor, MAX_PLAYERS, type Phase } from "@/lib/game";

export interface EventState { phase: Phase; game: number; step: string; endsAt: number; now: number; players: number; qr: boolean; room: string }

export function EventRemote({ eventKey }: { eventKey: string }) {
  const [s, setS] = useState<EventState | null>(null);
  const [offset, setOffset] = useState(0);
  const [denied, setDenied] = useState(false);
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const fails = useRef(0);

  const apply = (r: EventState) => { setS(r); setOffset(r.now - Date.now()); };
  const load = useCallback(async () => apply(await eventGet<EventState>(eventKey, "remote")), [eventKey]);

  useEffect(() => {
    let stop = false;
    let t: ReturnType<typeof setTimeout>;
    const loop = async () => {
      try { await load(); fails.current = 0; setOffline(false); }
      catch (e) {
        if (e instanceof ApiError && e.status === 403) return setDenied(true);
        if (++fails.current >= 3) setOffline(true);
      }
      if (!stop) t = setTimeout(loop, nextDelay(fails.current, jitter(1000, 150)));
    };
    loop();
    return () => { stop = true; clearTimeout(t); };
  }, [load]);

  const send = async (action: EventAction, extra: Record<string, unknown> = {}) => {
    if (!s) return;
    setBusy(true);
    try { apply(await eventPost<EventState>({ key: eventKey, as: "remote", action, step: s.step, ...extra })); }
    catch { setOffline(true); }
    finally { setBusy(false); }
  };

  if (denied)
    return <Shell><p className="text-center text-sm text-muted-foreground">Ссылка пульта недействительна.</p></Shell>;
  if (!s) return <Shell><Loader2 className="mx-auto size-6 animate-spin text-muted-foreground" /></Shell>;

  const games = gamesFor("architects");
  const cfg = games[Math.min(s.game, games.length - 1)];
  const btn = remoteButton(s);
  return (
    <Shell offline={offline}>
      {s.phase === "lobby" ? (
        <>
          <p className="text-sm text-muted-foreground">Сбор участников</p>
          <p className="mt-1 text-4xl font-bold">Игроков: <span className="font-mono tabular-nums">{s.players}</span></p>
          <div className="mt-6 flex flex-col gap-3">
            <HoldButton label="Начать мероприятие" disabled={busy || s.players < 1} onFire={() => send("start")} />
            <HoldButton variant="outline" label="Заполнить ботами до 600 участников" disabled={busy || s.players >= MAX_PLAYERS} onFire={() => send("fill")} />
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="h-12 w-full">Сбросить комнату</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Сбросить комнату?</AlertDialogTitle>
                  <AlertDialogDescription>Все подключившиеся игроки будут удалены. Код комнаты и ссылки не изменятся.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Отмена</AlertDialogCancel>
                  <AlertDialogAction onClick={() => send("reset")}>Сбросить</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </>
      ) : (
        <>
          <div data-testid="event-status" className="flex items-center justify-between gap-2 rounded-xl border border-input bg-card px-3 py-3 text-sm">
            <span className="min-w-0 truncate">
              {s.phase === "finished" ? "Итоги" : `Этап ${cfg.stage} · Игра ${cfg.n}/${games.length}`}
            </span>
            {s.phase === "playing" ? <Countdown endsAt={s.endsAt} offset={offset} className="shrink-0 text-lg font-bold" /> : <span className="shrink-0 text-muted-foreground">{s.phase === "brief" ? "пауза" : "готово"}</span>}
            <span className="shrink-0 text-muted-foreground">Игроков: <b className="font-mono tabular-nums text-foreground">{s.players}</b></span>
          </div>
          <div className="mt-6 flex flex-col gap-3">
            {btn === "next" && <HoldButton label={`Начать следующую игру (${cfg.n})`} disabled={busy} onFire={() => send("next")} />}
            {s.phase === "playing" && <p className="text-center text-sm text-muted-foreground">Идёт игра {cfg.n}. Следующая кнопка появится, когда она закончится.</p>}
            {s.phase === "finished" && <p className="text-center text-sm text-muted-foreground">Итоги показаны на большом экране.</p>}
            {s.phase !== "finished" && (
              <HoldButton variant="outline" label={s.qr ? "Скрыть QR для потерявшихся" : "Показать QR для потерявшихся"} disabled={busy} onFire={() => send("qr", { show: !s.qr })} />
            )}
          </div>
        </>
      )}
    </Shell>
  );
}

function Shell({ children, offline }: { children: React.ReactNode; offline?: boolean }) {
  return (
    <main className="flex min-h-screen justify-center bg-background px-4 py-6" style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}>
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Пульт · Итоги 2026</span>
          <ThemeSwitcher />
        </div>
        {offline && <p className="mt-2 text-xs text-destructive">Нет связи с сервером. Переподключаемся…</p>}
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
