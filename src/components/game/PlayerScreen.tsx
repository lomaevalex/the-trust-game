import { HelpCircle, Loader2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { GAMES, STAGES, type FinalStats, type LastTurn, type Move, type PlayerView } from "@/lib/game";
import { Countdown, Legend, RepStrip, TurnRow } from "./bits";
import { cn } from "@/lib/utils";

function feedback(good: boolean) {
  try {
    navigator.vibrate?.(good ? 30 : [40, 60, 40]);
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = good ? 880 : 220;
    g.gain.setValueAtTime(0.05, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.25);
    setTimeout(() => ctx.close(), 400);
  } catch {
    /* no audio */
  }
}

export function RulesDialog({ stage = 1 }: { stage?: number }) {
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
              <p className="font-semibold">{STAGES[s].title}</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                {STAGES[s].text.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          ))}
          <Legend />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Coin({ move, delay }: { move: Move; delay?: boolean }) {
  return move === "C" ? (
    <div className={cn("flex size-10 items-center justify-center rounded-full border-4 border-success bg-success/20 font-mono text-lg font-bold text-success animate-coin-drop", delay && "[animation-delay:120ms]")}>
      ¢
    </div>
  ) : (
    <div className="flex size-10 items-center justify-center rounded-full border-4 border-dashed border-muted-foreground/50 font-mono text-lg text-muted-foreground animate-coin-keep">
      ∅
    </div>
  );
}

function Reveal({ last }: { last: LastTurn }) {
  const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  const coop = last.opp === "C";
  return (
    <div className="flex items-center justify-center gap-4">
      <Coin move={last.opp} />
      <div className="flex flex-col">
        <span className={cn("text-sm font-semibold", coop ? "text-success" : "text-destructive")}>
          {coop ? "С вами скооперировались" : "Вас обманули"}
        </span>
        <span className={cn("font-mono text-2xl font-bold", last.pm > 0 ? "text-success" : last.pm < 0 ? "text-destructive" : "")}>{sign(last.pm)}</span>
      </div>
    </div>
  );
}

function Brief({ game, total, action }: { game: number; total: number; action?: ReactNode }) {
  const cfg = GAMES[game];
  const newStage = game === 0 || GAMES[game - 1].stage !== cfg.stage;
  const st = STAGES[cfg.stage];
  return (
    <div className="mt-6">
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
        Следующая: игра {cfg.n} из 9 · {cfg.dur === 120 ? "2 минуты" : "1 минута"}. Ваши баллы: <b className="font-mono text-foreground">{total}</b>
      </p>
      {action ? <div className="mt-6">{action}</div> : <p className="mt-6 text-sm text-muted-foreground">Ждём, когда ведущий запустит игру.</p>}
    </div>
  );
}

function Final({ f, name, total, action }: { f: FinalStats; name: string; total: number; action?: ReactNode }) {
  let acc = 0;
  const personal = f.gameScores.map((s, i) => ({ g: `И${i + 1}`, v: (acc += s) }));
  const block = f.blockGame.map((v, i) => ({ g: `И${i + 1}`, v }));
  const byGame = GAMES.map((g, i) => f.hist.filter((h) => h.g === i));
  return (
    <div className="mt-6 space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">Итоги · {name}</p>
        <h1 className="mt-2 text-3xl font-bold">
          <span className="font-mono">{total}</span> баллов
        </h1>
        {f.inTop3 && <p className="mt-2 rounded-md bg-success/15 px-3 py-2 text-sm font-semibold text-success">Вы в ТОП-3 блока-победителя!</p>}
      </div>
      <div className="grid grid-cols-2 gap-2 text-center text-xs text-muted-foreground">
        <Stat label="Место в блоке" value={`${f.rankInBlock} / ${f.blockSize}`} />
        <Stat label="Место среди всех" value={`${f.rankAll} / ${f.totalPlayers}`} />
      </div>
      <BlockRating f={f} />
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
              <span className="w-8 font-mono text-xs text-muted-foreground">И{i + 1}</span>
              <TurnRow turns={turns} />
              <span className="ml-auto font-mono text-xs tabular-nums">{f.gameScores[i]}</span>
            </div>
          ))}
        </div>
        <div className="mt-3">
          <Legend />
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
  const sizes = f.blockSizes ?? f.blockTotals.map(() => 1);
  const rows = f.blockTotals
    .map((t, b) => ({ b, t, n: sizes[b] }))
    .filter((r) => r.n > 0)
    .sort((a, b) => b.t - a.t);
  const mine = f.blockRank;
  return (
    <div className="rounded-xl border border-input bg-card p-3">
      <p className="mb-2 text-sm font-semibold">Рейтинг блоков</p>
      <div className="space-y-1">
        {rows.map((r, i) => {
          const isMine = i + 1 === mine;
          const win = r.b === f.winnerBlock;
          return (
            <div key={r.b} className={cn("flex items-center gap-2 rounded-md px-2 py-1.5 text-sm", isMine && "bg-accent font-semibold")}>
              <span className="w-5 font-mono text-muted-foreground">{i + 1}</span>
              <span className="flex-1 truncate">
                Блок {r.b + 1}
                {isMine && " · ваш"}
                {win && <span className="ml-1 text-success">· победитель</span>}
              </span>
              <span className="font-mono tabular-nums">{r.t}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
