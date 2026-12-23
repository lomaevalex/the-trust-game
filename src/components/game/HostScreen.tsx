import { Leaderboard } from "./bits";
import { ChevronDown, ChevronUp, Maximize2, Minimize2, Loader2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useRef, useState, type ReactElement } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend as RLegend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { Countdown } from "@/components/game/bits";
import { ApiError, apiGet, apiPost, eventGet, eventPost, jitter, nextDelay } from "@/lib/api";
import { stepOf } from "@/lib/event";
import { blocksPanelTitle, cooperationPercent, BLOCKS, gamesFor, stagesFor, MAX_PLAYERS, type HostView } from "@/lib/game";

const BLOCK_COLORS = Array.from({ length: 6 }, (_, i) => `var(--block-${i + 1})`);
const tip = { background: "var(--popover)", border: "1px solid var(--border)", fontSize: 12 };

export function HostScreen({ sessionKey = "trust", title = "Эволюция доверия", blockControl = false, theme, eventKey }: { sessionKey?: string; title?: string; blockControl?: boolean; theme?: "architects"; eventKey?: string }) {
  const [code, setCode] = useState<string | null>(null);
  const [host, setHost] = useState<string | null>(null);
  const [view, setView] = useState<HostView | null>(null);
  const [invalid, setInvalid] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const fails = useRef(0);
  const ver = useRef(-1);

  const create = useCallback(async () => {
    setInvalid(null);
    const r = await apiPost<{ room: string; hostToken: string }>({ action: "create", ...(theme ? { theme } : {}) });
    localStorage.setItem(`${sessionKey}-host-${r.room}`, r.hostToken);
    localStorage.setItem(`${sessionKey}-active-host`, r.room);
    ver.current = -1;
    setView(null);
    setCode(r.room);
    setHost(r.hostToken);
  }, [sessionKey, theme]);

  useEffect(() => {
    if (eventKey) {
      eventGet<{ room: string; hostToken: string }>(eventKey, "host")
        .then((r) => { setCode(r.room); setHost(r.hostToken); })
        .catch((e) => (e instanceof ApiError && e.status === 403 ? setInvalid("ITOGI") : setOffline(true)));
      return;
    }
    const active = localStorage.getItem(`${sessionKey}-active-host`);
    const tok = active ? localStorage.getItem(`${sessionKey}-host-${active}`) : null;
    if (active && tok) {
      setCode(active);
      setHost(tok);
    } else create().catch(() => setOffline(true));
  }, [create, sessionKey, eventKey]);

  const refresh = useCallback(async (force = false) => {
    if (!code || !host) return;
    const s = await apiGet<{ version: number }>({ room: code });
    if (force || s.version !== ver.current) {
      const v = await apiGet<HostView>({ room: code, kind: "full", host });
      ver.current = v.version;
      setOffset(v.now - Date.now());
      setView(v);
    }
  }, [code, host]);

  useEffect(() => {
    if (!code || !host) return;
    let stop = false;
    let t: ReturnType<typeof setTimeout>;
    const loop = async () => {
      try {
        await refresh();
        fails.current = 0;
        setOffline(false);
      } catch (e) {
        if (e instanceof ApiError && (e.status === 404 || e.status === 403)) {
          setInvalid(code);
          if (eventKey) return;
          localStorage.removeItem(`${sessionKey}-active-host`);
          return;
        }
        fails.current++;
        if (fails.current >= 3) setOffline(true);
      }
      if (!stop) t = setTimeout(loop, nextDelay(fails.current, eventKey ? jitter(1000, 150) : jitter(2500, 400)));
    };
    loop();
    return () => {
      stop = true;
      clearTimeout(t);
    };
  }, [code, host, refresh, sessionKey, eventKey]);

  useEffect(() => {
    if (view?.phase !== "playing") return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [view?.phase]);

  const act = async (action: string, extra: Record<string, unknown> = {}) => {
    setBusy(true);
    try {
      if (eventKey && (action === "start" || action === "next" || action === "reset" || action === "qr"))
        await eventPost({ key: eventKey, as: "host", action, ...(view ? { step: stepOf(view) } : {}), ...extra });
      else await apiPost({ action, room: code, host, ...extra });
      await refresh(true);
    } finally {
      setBusy(false);
    }
  };

  const newGame = async () => {
    if (eventKey) return act("reset");
    if (code && host) apiPost({ action: "delete", room: code, host }).catch(() => {});
    localStorage.removeItem(`${sessionKey}-active-host`);
    await create();
  };

  if (invalid)
    return (
      <Center>
        <h1 className="text-xl font-bold">Связь с комнатой {invalid} не установлена</h1>
        <p className="mt-2 text-sm text-muted-foreground">Комната могла быть удалена или сервер перезапущен.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {eventKey ? <Button onClick={() => window.location.reload()}>Перезагрузить страницу</Button> : <Button onClick={() => create()}>Создать новую комнату</Button>}
          <Button variant="outline" asChild>
            <a href="/">← На главную</a>
          </Button>
        </div>
      </Center>
    );
  if (!view)
    return (
      <Center>
        <Loader2 className="mx-auto size-6 animate-spin text-muted-foreground" />
        {offline && <p className="mt-3 text-sm text-destructive">Нет связи с сервером. Переподключаемся…</p>}
      </Center>
    );

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const link = `${origin}/play?room=${view.code}`;
  const total = view.humans.length + view.bots;
  const games = gamesFor(view.theme);
  const stages = stagesFor(view.theme, view.blocksFormed);
  const cfg = games[view.game];

  const header = (right: React.ReactNode) => (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-4">
        {view.phase !== "playing" && (
          <a href="/" className="text-sm text-muted-foreground hover:text-foreground">
            ← На главную
          </a>
        )}
        <span className="font-mono text-sm text-muted-foreground">Комната {view.code}</span>
        {offline && <span className="text-xs text-destructive">нет связи…</span>}
      </div>
      <div className="flex items-center gap-2">
        {right}
        <ThemeSwitcher />
      </div>
    </div>
  );

  if (view.phase === "lobby")
    return (
      <main className="min-h-screen bg-background px-4 py-6">
        <div className="mx-auto max-w-3xl">
          {header(null)}
          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">{title}</p>
          <h1 className="mt-2 text-4xl font-bold">Подключайтесь!</h1>
          <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            <div className="rounded-xl bg-white p-4">
              <QRCodeSVG value={link} size={260} bgColor="#ffffff" fgColor="#000000" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-muted-foreground">Ссылка для входа</p>
              <p className="break-all font-mono text-lg">{link}</p>
              <p className="mt-4 text-sm text-muted-foreground">
                Игроков: <b className="font-mono text-foreground">{total}</b>
                {view.bots > 0 && ` (из них ботов: ${view.bots})`}
              </p>
              {blockControl && (
                <div className="mt-4 inline-flex items-center gap-1 rounded-md border border-input">
                  <Button variant="ghost" size="icon" className="size-8" aria-label="Меньше" disabled={busy || view.blocks <= 1} onClick={() => act("blocks", { count: view.blocks - 1 })}>
                    <ChevronDown className="size-4" />
                  </Button>
                  <span className="w-6 text-center font-mono text-sm tabular-nums">{view.blocks}</span>
                  <Button variant="ghost" size="icon" className="size-8" aria-label="Больше" disabled={busy || view.blocks >= BLOCKS} onClick={() => act("blocks", { count: view.blocks + 1 })}>
                    <ChevronUp className="size-4" />
                  </Button>
                </div>
              )}
              <Button size="lg" className="mt-4 w-full" disabled={busy || total < 1} onClick={() => act("start")}>
                Старт игры
              </Button>
              <Button variant="outline" className="mt-2 w-full" disabled={busy || total >= MAX_PLAYERS} onClick={() => act("fill")}>
                Дополнить комнату ботами до 600 игроков (стресс-тест)
              </Button>
            </div>
          </div>
          {view.humans.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2">
              {view.humans.map((n) => (
                <span key={n} className="rounded-full border border-input bg-card px-3 py-1 text-sm">
                  {n}
                </span>
              ))}
            </div>
          )}
        </div>
      </main>
    );

  if (view.phase === "finished" && view.final) {
    const f = view.final;
    return (
      <main className="min-h-screen bg-background px-4 py-6">
        <div className="mx-auto max-w-7xl">
          {header(<Button onClick={newGame}>Новая игра</Button>)}
          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">Итоги</p>
          <h1 className="mt-2 text-4xl font-bold">
            {f.winnerBlocks.length > 1 ? "Блоки-победители" : "Блок-победитель"}: {f.winnerBlocks.map((b) => b + 1).join(", ")}
          </h1>
          {f.top.map((g) => (
            <div key={g.block} className="mt-4">
              {f.top.length > 1 && <p className="mb-2 text-sm font-semibold">ТОП-3 блока {g.block + 1}</p>}
              <ol className="grid gap-3 sm:grid-cols-3">
                {g.players.map((p, i) => (
                  <li key={`${p.name}-${i}`} className="rounded-xl border border-input bg-card p-4">
                    <span className="text-sm text-muted-foreground">{p.place} место</span>
                    <p className="truncate text-xl font-semibold">{p.name}</p>
                    <p className="font-mono text-2xl font-bold text-success">{p.total}</p>
                  </li>
                ))}
              </ol>
            </div>
          ))}
          {f.craftiest.length > 0 && (
            <div className="mt-3 rounded-xl border border-input bg-card p-4">
              <span className="text-sm text-muted-foreground">Самый хитрый</span>
              {f.craftiest.map((p, i) => (
                <div key={`${p.name}-${i}`} className="flex items-baseline justify-between gap-3">
                  <p className="break-words text-xl font-semibold">{p.name}</p>
                  <p className="font-mono text-2xl font-bold text-success">{p.total}</p>
                </div>
              ))}
            </div>
          )}
          <div className="mt-8 max-w-2xl">
            <Leaderboard rows={f.leaderboard} />
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {f.blocks.map((b) => (
              <div key={b.block} className={`rounded-xl border bg-card p-3 ${f.winnerBlocks.includes(b.block) ? "border-success" : "border-input"}`}>
                <div className="flex justify-between text-sm">
                  <span className="font-semibold">
                    <span className="font-mono text-muted-foreground">{b.rank} место · </span>Блок {b.block + 1}
                  </span>
                  <span className="font-mono">{b.total}</span>
                </div>
                <div className="mt-2 h-40">
                  <ResponsiveContainer>
                    <BarChart data={b.hist}>
                      <XAxis dataKey="label" fontSize={9} stroke="var(--muted-foreground)" />
                      <YAxis fontSize={10} width={28} allowDecimals={false} stroke="var(--muted-foreground)" />
                      <Tooltip contentStyle={tip} />
                      <Bar dataKey="count" name="Игроков" fill={BLOCK_COLORS[b.block]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  const quant = view.snaps.map((s) => ({
    t: s.t,
    min: s.q[0],
    p10: s.q[1],
    p25: s.q[2],
    med: s.q[3],
    p75: s.q[4],
    p90: s.q[5],
    max: s.q[6],
  }));
  const blocks = view.snaps.map((s) => ({ t: s.t, ...Object.fromEntries(s.blocks.map((v, i) => [`b${i + 1}`, v])) }));
  const coop = games.map((g, i) => ({
    g: `И${g.n}`,
    v: cooperationPercent(view.coopGame[i] ?? 0, view.movesGame[i] ?? 0),
  }));
  const stage4 = cfg.stage >= 4;

  return (
    <main className="min-h-screen bg-background px-4 py-6">
      <div className="mx-auto max-w-7xl">
        {header(
          view.phase === "playing" ? (
            <>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">Завершить игру</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Завершить всю игру?</AlertDialogTitle>
                    <AlertDialogDescription>Оставшиеся игры не будут сыграны, игроки увидят итоги.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Отмена</AlertDialogCancel>
                    <AlertDialogAction onClick={() => act("finish")}>Завершить</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          ) : (
            <Button size="lg" disabled={busy} onClick={() => act("next")}>
              Начать игру {cfg.n}
            </Button>
          ),
        )}

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">{stages[cfg.stage].title}</p>
            <h1 className="mt-1 text-3xl font-bold">
              {view.phase === "brief" ? `Пауза перед игрой ${cfg.n}` : `Игра ${cfg.n} из ${games.length}`}
            </h1>
          </div>
          {view.phase === "playing" && (
            <div className="text-right">
              <Countdown endsAt={view.endsAt} offset={offset} className="text-5xl font-bold" />
              <p className="text-sm text-muted-foreground">
                Матчей идёт: <span className="font-mono">{view.active}</span> · завершили: <span className="font-mono tabular-nums">{view.done}/{total}</span>
              </p>
            </div>
          )}
        </div>

        {view.phase === "brief" && (view.game === 0 || games[view.game - 1].stage !== cfg.stage) && (
          <ul className="mt-4 grid gap-2 md:grid-cols-2">
            {stages[cfg.stage].text.map((t) => (
              <li key={t} className="rounded-lg border border-input bg-card p-3 text-lg">
                {t}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Panel title="Динамика баллов всех игроков (анонимно)">
            <AreaChart data={quant}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="t" hide />
              <YAxis fontSize={11} width={36} stroke="var(--muted-foreground)" />
              <Tooltip contentStyle={tip} />
              <Area dataKey="max" name="Максимум" stroke="var(--success)" fill="transparent" strokeDasharray="4 4" />
              <Area dataKey="p90" name="90%" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.08} />
              <Area dataKey="p75" name="75%" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.12} />
              <Area dataKey="med" name="Медиана" stroke="var(--chart-1)" strokeWidth={3} fill="transparent" />
              <Area dataKey="p25" name="25%" stroke="var(--chart-6)" fill="transparent" />
              <Area dataKey="min" name="Минимум" stroke="var(--destructive)" fill="transparent" strokeDasharray="4 4" />
            </AreaChart>
          </Panel>
          {stage4 && <Panel title={blocksPanelTitle(view.blocksFormed)}>
              <LineChart data={blocks}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="t" hide />
                <YAxis fontSize={11} width={44} stroke="var(--muted-foreground)" />
                <Tooltip contentStyle={tip} />
                <RLegend />
                {BLOCK_COLORS.slice(0, view.blocksFormed).map((c, i) => (
                  <Line key={i} dataKey={`b${i + 1}`} name={`Блок ${i + 1}`} stroke={c} dot={false} strokeWidth={2} />
                ))}
              </LineChart>
          </Panel>}
          <Panel title="Доля сотрудничества по играм, %">
            <BarChart data={coop}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="g" fontSize={11} stroke="var(--muted-foreground)" />
              <YAxis fontSize={11} width={32} domain={[0, 100]} stroke="var(--muted-foreground)" />
              <Tooltip contentStyle={tip} />
              <Bar dataKey="v" name="Сотрудничество, %" fill="var(--chart-2)" />
            </BarChart>
          </Panel>
        </div>
        {eventKey && (
          <div className="mt-6 flex justify-end">
            <Button variant="outline" disabled={busy} onClick={() => act("qr", { show: !view.qr })}>{view.qr ? "Скрыть QR возврата" : "Показать QR возврата"}</Button>
          </div>
        )}
        {eventKey && view.qr && (
          <div className="fixed bottom-6 right-6 z-40 flex flex-col items-center gap-3 rounded-2xl border border-input bg-card p-5 shadow-lg" data-testid="event-qr">
            <p className="text-lg font-semibold">Вернуть игроков в игру</p>
            <div className="rounded-xl bg-white p-4"><QRCodeSVG value={link} size={280} bgColor="#ffffff" fgColor="#000000" /></div>
            <p className="font-mono text-sm">{link}</p>
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => act("qr", { show: false })}>Скрыть</Button>
          </div>
        )}
        {!eventKey && view.phase === "playing" && (
          <details className="mt-6 rounded-xl border border-input bg-card p-4">
            <summary className="cursor-pointer text-sm font-semibold">Вернуть игроков в игру</summary>
            <div className="mt-4 flex flex-col items-center gap-4">
              <div className="rounded-xl bg-white p-4"><QRCodeSVG value={link} size={260} bgColor="#ffffff" fgColor="#000000" /></div>
              <a href={link} className="break-all text-center font-mono text-sm underline">{link}</a>
              <p className="text-center text-sm text-muted-foreground">Зарегистрированные игроки вернутся со своими баллами и репутацией. Новые игроки подключиться уже не могут.</p>
            </div>
          </details>
        )}
      </div>
    </main>
  );
}

function Panel({ title, children }: { title: string; children: ReactElement }) {
  const [big, setBig] = useState(false);
  return (
    <div className={big ? "fixed inset-0 z-50 flex flex-col bg-background p-6" : "rounded-xl border border-input bg-card p-4"}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">{title}</p>
        <Button variant="ghost" size="icon" className="size-8" onClick={() => setBig(!big)} aria-label={big ? "Свернуть" : "Развернуть"}>
          {big ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
        </Button>
      </div>
      <div className={big ? "mt-4 flex-1" : "mt-2 h-64"}>
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">{children}</div>
    </main>
  );
}
