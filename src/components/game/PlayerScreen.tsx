import { HelpCircle, Loader2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { gamesFor, stagesFor, type GameTheme, type FinalStats, type LastTurn, type Move, type PlayerView } from "@/lib/game";
import { Countdown, Legend, RepLegend, RepStrip, ScoreTurns, pointsWord, Leaderboard, MyRank } from "./bits";
import { cn } from "@/lib/utils";
import { archCheat, archCoop } from "@/lib/architects";

export function RulesDialog({ stage = 1, theme, blocks }: { stage?: number; theme?: GameTheme; blocks?: number | undefined }) {
  const stages = stagesFor(theme, blocks);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" aria-label="Как играть">
          <HelpCircle className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Как играть</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          {[1, 2, 3, 4].filter((s) => s <= stage).map((s) => (
            <div key={s}>
              <p className="font-semibold">{stages[s].title}</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                {stages[s].text.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          ))}
          <Legend />
          {stage >= 2 && <RepLegend />}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Coin({ move }: { move: Move }) {
  if (move === "C")
    return (
      <div className="coin-roll size-11 shrink-0">
        <svg viewBox="0 0 44 44" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id="coin-fill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="oklch(0.9 0.15 110)" />
              <stop offset="0.55" stopColor="oklch(0.72 0.16 135)" />
              <stop offset="1" stopColor="oklch(0.52 0.13 150)" />
            </linearGradient>
            <linearGradient id="coin-rim" x1="1" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="oklch(0.45 0.11 150)" />
              <stop offset="1" stopColor="oklch(0.93 0.12 105)" />
            </linearGradient>
            <linearGradient id="coin-glint" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="white" stopOpacity="0" />
              <stop offset="0.5" stopColor="white" stopOpacity="0.75" />
              <stop offset="1" stopColor="white" stopOpacity="0" />
            </linearGradient>
            <clipPath id="coin-clip"><circle cx="22" cy="22" r="20" /></clipPath>
          </defs>
          <g className="coin-spin">
            <circle cx="22" cy="22" r="21" fill="url(#coin-rim)" />
            <circle cx="22" cy="22" r="17" fill="url(#coin-fill)" stroke="oklch(0.45 0.11 150 / 0.5)" strokeWidth="1" />
            <text x="22" y="29" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="20" fill="oklch(0.32 0.08 150)">¢</text>
          </g>
          <g clipPath="url(#coin-clip)">
            <rect className="coin-glint" x="-14" y="-10" width="12" height="64" fill="url(#coin-glint)" transform="rotate(25 22 22)" />
          </g>
        </svg>
      </div>
    );
  return (
    <div className="coin-roll size-11 shrink-0">
      <div className="coin-shake size-full">
        <svg viewBox="0 0 44 44" className="coin-fade size-full" aria-hidden="true">
          <g className="coin-spin">
            <circle className="coin-dash" cx="22" cy="22" r="19" fill="none" stroke="var(--muted-foreground)" strokeWidth="3" strokeDasharray="6 5" strokeLinecap="round" />
            <circle className="coin-dash coin-red" cx="22" cy="22" r="19" fill="none" stroke="var(--destructive)" strokeWidth="3" strokeDasharray="6 5" strokeLinecap="round" />
          </g>
        </svg>
      </div>
    </div>
  );
}

function CountUp({ to }: { to: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setV(to);
    let raf = 0;
    const t0 = performance.now() + 300;
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 450));
      setV(Math.round(to * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : "0"}</>;
}

function Reveal({ last, theme, game, name, colleague }: { last: LastTurn; theme?: GameTheme; game: number; name: string; colleague: string }) {
  const label = last.me === "C" ? last.opp === "C" ? "Вы оба сотрудничали" : "Вас обманули" : last.opp === "C" ? "Вы обманули" : "Взаимный обман";
  const phrase = (move: Move, who: string) => move === "C" ? archCoop(game, last.turn - 1, who) : archCheat(game, last.turn - 1, who);
  return (
    <div className="flex w-full flex-col items-center justify-center gap-2" aria-live="polite" data-testid="move-result">
      <div className="flex items-center justify-center gap-3">
        <Coin move={last.opp} />
        <span className={cn("font-mono text-3xl font-bold tabular-nums", last.pm > 0 ? "text-success" : last.pm < 0 ? "text-destructive" : "text-foreground")}><CountUp to={last.pm} /></span>
      </div>
      <p className="text-sm font-semibold">{label}</p>
      {theme === "architects" && <div className="w-full text-center text-[11px] italic leading-snug">
        <p className={last.me === "C" ? "text-success" : "text-destructive"}>«{phrase(last.me, name)}»</p>
        <p className={last.opp === "C" ? "text-success" : "text-destructive"}>«{phrase(last.opp, colleague)}»</p>
      </div>}
    </div>
  );
}

interface Props {
  view: PlayerView | null;
  offset: number;
  onMove: (m: Move) => void;
  onAccept: (yes: boolean, proposalId?: number) => void;
  top: ReactNode;
  briefAction?: ReactNode;
  doneAction?: ReactNode;
  finalAction?: ReactNode;
  offline?: boolean;
}

export function PlayerScreen({ view, offset, onMove, onAccept, top, briefAction, doneAction, finalAction, offline }: Props) {
  const [reveal, setReveal] = useState<LastTurn | null>(null);
  const seen = useRef<string>("");
  const colleague = useRef("");
  const priorMatch = useRef<PlayerView["match"]>(null);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  const inited = useRef(false);
  useEffect(() => {
    if (!view) return;
    if (view.match) {
      priorMatch.current = view.match;
      if (view.match.oppName) colleague.current = view.match.oppName;
    }
    const key = view.last ? `${view.game}:${view.last.turn}:${view.gameTurns.length}` : "none";
    if (!inited.current) {
      inited.current = true;
      seen.current = key;
      return;
    }
    if (view.last && key !== seen.current && view.last.turn === view.gameTurns.length) {
      seen.current = key;
      setReveal(view.last);
      clearTimeout(revealTimer.current);
      revealTimer.current = setTimeout(() => setReveal(null), 1200);
    }
  }, [view]);

  useEffect(() => () => clearTimeout(revealTimer.current), []);

  useEffect(() => setBusy(false), [view?.match?.turn, view?.status, view?.proposal?.myAcc, view?.proposal?.id]);

  const games = gamesFor(view?.theme);
  const cfg = games[view?.game ?? 0];
  const arch = view?.theme === "architects";
  const match = view?.match ?? (reveal && priorMatch.current ? {
    ...priorMatch.current,
    turn: reveal.turn,
    oppRep: priorMatch.current.oppRep ? [...priorMatch.current.oppRep, reveal.po].slice(-cfg.hist) : null,
  } : null);
  const act = (fn: () => void) => {
    setBusy(true);
    fn();
  };

  return (
    <main className="flex min-h-screen justify-center bg-background px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="w-full max-w-sm">
        {top}
        {offline && (
          <p className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            Нет связи с сервером. Переподключаемся…
          </p>
        )}
        {!view ? (
          <div className="mt-16 flex justify-center text-muted-foreground">
            <Loader2 className="size-6 animate-spin" />
          </div>
        ) : view.phase === "lobby" ? (
          <div className="mt-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">Эволюция доверия</p>
            <h1 className="mt-3 text-2xl font-bold">Вы в игре, {view.name}!</h1>
            <p className="mt-2 text-muted-foreground">Ждём, когда ведущий начнёт игру.</p>
          </div>
        ) : view.phase === "finished" && view.final ? (
          <Final f={view.final} name={view.name} total={view.total} action={finalAction} />
        ) : view.phase === "brief" ? (
          <Brief theme={view.theme} blocks={view.blocks} game={view.game} total={view.total} block={view.block} action={briefAction} />
        ) : (
          <>
            <div className="mt-4 rounded-xl border border-input bg-card px-1 py-3">
              <p className="text-center text-xs text-muted-foreground">Этап {cfg.stage} · Игра {cfg.n}/{games.length}{cfg.stage >= 4 && view.block !== null ? ` · Блок ${view.block + 1}` : ""}</p>
              <div className="relative mt-2 flex h-[clamp(2.5rem,13vw,3.25rem)] items-center justify-between gap-2 font-display font-bold" data-testid="total-score">
                <span className="shrink-0 whitespace-nowrap text-[clamp(0.875rem,4.5vw,1.125rem)]" data-testid="total-score-prefix">Вы набрали</span>
                <span className={cn(
                  "absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-mono leading-none tracking-tighter tabular-nums",
                  `${view.total < 0 ? "-" : ""}${Math.abs(view.total)}`.length >= 4 ? "text-[clamp(2rem,10vw,2.5rem)]" : "text-[clamp(2.5rem,13vw,3.25rem)]",
                )} data-testid="total-score-value">{view.total < 0 ? `−${Math.abs(view.total)}` : view.total}</span>
                <span className="shrink-0 whitespace-nowrap text-[clamp(0.875rem,4.5vw,1.125rem)]" data-testid="total-score-suffix">{pointsWord(view.total)}</span>
              </div>
            </div>

            {match && (
              <>
                <div className="mt-4 rounded-xl border border-input bg-card p-4">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">{arch ? "Коллега" : "Соперник"}</p>
                      <p className="truncate font-semibold">{match.oppName}</p>
                    </div>
                  </div>
                  {match.oppRep && (
                    <div className="mt-3">
                      <p className="mb-1 text-xs text-muted-foreground">Репутация {arch ? "коллеги" : "соперника"}</p>
                      <RepStrip marks={match.oppRep} len={cfg.hist} revision={`${view.game}:${match.oppName}`} />
                    </div>
                  )}
                </div>
                <div className="mt-4 rounded-xl border border-input bg-card p-4">
                  <div className="flex items-center justify-between gap-1 text-xs">
                    <p className="whitespace-nowrap font-semibold">Ход {Math.min(match.turn + 1, 10)}/10</p>
                    <span className={cn("whitespace-nowrap font-mono tabular-nums", view.gameScore > 0 ? "text-success" : view.gameScore < 0 ? "text-destructive" : "text-muted-foreground")}>{view.gameScore > 0 ? "+" : view.gameScore < 0 ? "−" : ""}{Math.abs(view.gameScore)} за игру</span>
                    <Countdown endsAt={view.endsAt} offset={offset} className="text-base font-bold" />
                  </div>
                  <div className="mt-4"><ScoreTurns turns={view.gameTurns} /></div>
                  <div className="mt-4 flex h-[140px] items-center justify-center" data-testid="move-area">
                    {reveal ? <Reveal last={reveal} theme={view.theme} game={view.game} name={view.name} colleague={colleague.current} /> : (
                      <div className="grid w-full gap-3">
                        <Button size="lg" disabled={busy || match.waiting}
                          className="h-16 bg-success px-3 text-base font-semibold text-success-foreground hover:bg-success/90"
                          onClick={() => act(() => onMove("C"))}>Сотрудничать</Button>
                        <Button size="lg" variant="outline" disabled={busy || match.waiting}
                          className="h-16 border-destructive/50 px-3 text-base font-semibold text-destructive hover:bg-destructive/10"
                          onClick={() => act(() => onMove("D"))}>Обмануть</Button>
                      </div>
                    )}
                  </div>


                </div>
              </>
            )}
            {!match && (
            <div className="mt-4 rounded-xl border border-input bg-card p-4">
              {view.status === "proposal" && view.proposal && (
                <div>
                  <p className="mb-2 font-semibold">Ваш случайный партнёр, его репутация:</p>
                  <RepStrip marks={view.proposal.oppRep} len={cfg.hist} />
                  {view.proposal.myAcc !== null ? (
                    <p className="mt-6 flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
                      <Loader2 className="size-4 animate-spin" /> Ждём ответа партнёра…
                    </p>
                  ) : (
                    <div className="mt-5 grid grid-cols-1 gap-3">
                      <Button size="lg" className="h-auto min-h-12 whitespace-normal py-3" disabled={busy} onClick={() => act(() => onAccept(true, view.proposal?.id))}>
                        Я согласен играть с этим партнером
                      </Button>
                      <Button size="lg" variant="outline" className="h-auto min-h-12 whitespace-normal py-3" disabled={busy} onClick={() => act(() => onAccept(false, view.proposal?.id))}>
                        Я не согласен играть с этим партнером
                      </Button>
                    </div>
                  )}
                </div>
              )}
              {view.status === "searching" && (
                <div className="py-8 text-center">
                  <Loader2 className="mx-auto size-6 animate-spin text-muted-foreground" />
                  <p className="mt-3 font-semibold">Ищем партнёра…</p>
                  <p className="mt-1 text-sm">
                    Свободных партнёров: <span className="font-mono font-bold">{view.free}</span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">Без пары до конца таймера — 0 баллов.</p>
                </div>
              )}
              {(view.status === "done" || view.status === "idle") && (
                <div className="py-4 text-center">
                  {reveal && (
                    <div className="mb-4 flex h-24 items-center justify-center border-b border-input pb-3">
                      <Reveal last={reveal} theme={view.theme} game={view.game} name={view.name} colleague={colleague.current} />
                    </div>
                  )}
                   <p className="font-semibold">Игра {cfg.n} завершена: {view.gameScore > 0 ? "+" : ""}{view.gameScore}</p>
                  <div className="mt-3">
                    <ScoreTurns turns={view.gameTurns} />
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">Ждём окончания игры у остальных.</p>
                  {doneAction && <div className="mt-4">{doneAction}</div>}
                </div>
              )}
            </div>
            )}
            {view.game >= 1 && (
            <div className="mt-4 rounded-xl border border-input bg-card p-4">
              <p className="mb-1 text-xs text-muted-foreground">Ваша репутация</p>
              <RepStrip marks={view.myRep ?? []} revision={`${view.game}`} />
            </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function Brief({ game, total, block, action, theme, blocks }: { game: number; total: number; block: number | null; action?: ReactNode; theme?: GameTheme; blocks?: number }) {
  const games = gamesFor(theme);
  const stages = stagesFor(theme, blocks);
  const cfg = games[game];
  const newStage = game === 0 || games[game - 1].stage !== cfg.stage;
  const st = stages[cfg.stage];
  return (
    <div className="mt-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Игра {cfg.n} из {games.length}</p>
        <div className="shrink-0 text-right">
          <div className="font-mono text-3xl font-bold leading-none tabular-nums">{total}</div>
          <div className="mt-1 text-xs text-muted-foreground">ваши баллы</div>
        </div>
      </div>
      {cfg.stage >= 4 && block !== null && (theme === "architects" ?
        <div className="mb-6 rounded-xl border border-input bg-card py-6 text-center" data-testid="block-reveal">
          <p className="text-xl font-semibold">Вы в блоке</p>
          <p className="my-2 font-mono text-[112px] font-bold leading-none tabular-nums">{block + 1}</p>
          <p className="text-xl font-semibold">из {blocks ?? 6}</p>
        </div> : <p className="mb-5 text-3xl font-bold">Ваш блок <span className="font-mono tabular-nums">{block + 1}</span></p>)}
      {newStage ? (
        <>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">Новый этап</p>
          <h1 className="mt-2 text-2xl font-bold">{st.title}</h1>
          <ul className="mt-4 space-y-2 text-sm">
            {st.text.map((t) => (
              <li key={t} className="rounded-lg border border-input bg-card p-3">
                {t}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <h1 className="text-2xl font-bold">Перерыв</h1>
      )}
      <p className="mt-4 text-sm text-muted-foreground">
        Следующая: игра {cfg.n} из {games.length} · {cfg.dur === 120 ? "2 минуты" : "1 минута"}.
      </p>
      {action ? <div className="mt-6">{action}</div> : <p className="mt-6 text-sm text-muted-foreground">Ждём, когда ведущий запустит игру.</p>}
    </div>
  );
}

function Final({ f, name, total, action }: { f: FinalStats; name: string; total: number; action?: ReactNode }) {
  let acc = 0;
  const personal = f.gameScores.map((s, i) => ({ g: `И${i + 1}`, v: (acc += s) }));
  const block = f.blockGame.map((v, i) => ({ g: `И${i + 1}`, v }));
  const byGame = f.gameScores.map((_, i) => f.hist.filter((h) => h.g === i));
  return (
    <div className="mt-6 space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">Итоги · {name}</p>
        <h1 className="mt-2 text-3xl font-bold">
          <span className="font-mono">{total}</span> баллов
        </h1>
        {f.inTop3 && <p className="mt-2 rounded-md bg-success/15 px-3 py-2 text-sm font-semibold text-success">Вы в ТОП-3 блока-победителя!</p>}
        {f.isCraftiest && <p className="mt-2 rounded-md bg-success/15 px-3 py-2 text-sm font-semibold text-success">Ваш приз — «Самый хитрый»!</p>}
      </div>
      <div className="grid grid-cols-2 gap-2 text-center text-xs text-muted-foreground">
        <Stat label="Место в блоке" value={`${f.rankInBlock} / ${f.blockSize}`} />
        <Stat label="Место среди всех" value={`${f.rankAll} / ${f.totalPlayers}`} />
      </div>
      <BlockRating f={f} />
      <Leaderboard rows={f.leaderboard} meId={f.leaderboard.find((r) => r.name === name)?.id} />
      <MyRank rows={f.myRank ?? []} meId={f.myRank?.find((r) => r.name === name)?.id ?? -1} />
      <ChartCard title="Ваши баллы по играм">
        <LineChart data={personal}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="g" fontSize={11} stroke="var(--muted-foreground)" />
          <YAxis fontSize={11} width={32} stroke="var(--muted-foreground)" />
          <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)" }} />
          <Line dataKey="v" name="Баллы" stroke="var(--chart-1)" strokeWidth={2} dot={false} />
        </LineChart>
      </ChartCard>
      <ChartCard title="Баллы вашего блока">
        <LineChart data={block}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="g" fontSize={11} stroke="var(--muted-foreground)" />
          <YAxis fontSize={11} width={40} stroke="var(--muted-foreground)" />
          <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)" }} />
          <Line dataKey="v" name="Блок" stroke="var(--chart-2)" strokeWidth={2} dot={false} />
        </LineChart>
      </ChartCard>
      <ChartCard title="Распределение баллов в вашем блоке">
        <BarChart data={f.histogram}>
          <XAxis dataKey="label" fontSize={9} stroke="var(--muted-foreground)" interval={1} />
          <YAxis fontSize={11} width={28} stroke="var(--muted-foreground)" allowDecimals={false} />
          <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)" }} />
          <Bar dataKey="count" name="Игроков">
            {f.histogram.map((h, i) => (
              <Cell key={i} fill={h.mine ? "var(--chart-1)" : "var(--chart-6)"} />
            ))}
          </Bar>
        </BarChart>
      </ChartCard>
      <div className="rounded-xl border border-input bg-card p-3">
        <div className="mb-2 flex items-center justify-between text-sm font-semibold">
          <span>История ходов</span>
          <span className="font-mono tabular-nums">Итого: {total}</span>
        </div>
        <div className="space-y-2">
          {byGame.map((turns, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-6 shrink-0 font-mono text-xs text-muted-foreground">И{i + 1}</span>
              <div className="min-w-0 flex-1"><ScoreTurns turns={turns} /></div>
              <span className="w-8 shrink-0 text-right font-mono text-xs tabular-nums">{f.gameScores[i]}</span>
            </div>
          ))}
        </div>
      </div>
      {action}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-input bg-card p-2">
      {label}
      <div className="font-mono text-sm font-bold text-foreground">{value}</div>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactElement }) {
  return (
    <div className="rounded-xl border border-input bg-card p-3">
      <p className="mb-2 text-sm font-semibold">{title}</p>
      <div className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function BlockRating({ f }: { f: FinalStats }) {
  const winners = f.winnerBlocks;
  return (
    <div className="rounded-xl border border-input bg-card p-3">
      <p className="text-sm font-semibold">Рейтинг блоков</p>
      <p className="mb-2 mt-1 text-xs text-success">
        {winners.length > 1 ? "Блоки-победители" : "Блок-победитель"}: {winners.map((b) => `Блок ${b + 1}`).join(", ")}
      </p>
      <div className="space-y-1">
        {f.blockRanking.map((r) => {
          const isMine = r.block === f.block;
          const win = winners.includes(r.block);
          return (
            <div key={r.block} className={cn("flex items-center gap-2 rounded-md px-2 py-1.5 text-sm", isMine && "bg-accent font-semibold")}>
              <span className="w-5 font-mono text-muted-foreground">{r.rank}</span>
              <span className="flex-1 truncate">
                Блок {r.block + 1}
                {isMine && " · ваш"}
                {win && <span className="ml-1 text-success">· победитель</span>}
              </span>
              <span className="font-mono tabular-nums">{r.total}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
