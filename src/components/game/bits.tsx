import { useEffect, useState } from "react";
import type { Mark, Outcome, Turn } from "@/lib/game";
import { REP_LEN, TURNS } from "@/lib/game";
import { cn } from "@/lib/utils";

export function RepStrip({ marks, len = REP_LEN }: { marks: Mark[]; len?: number }) {
  const cells = Array.from({ length: len }, (_, i) => marks[marks.length - len + i]);
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${len}, minmax(0, 1.25rem))` }} aria-label="Репутация">
      {cells.map((m, i) => (
        <span
          key={i}
          className={cn(
            "flex aspect-square w-full items-center justify-center rounded-sm font-mono text-[10px] font-bold tabular-nums leading-none",
            m === undefined && "border border-dashed border-input",
            m === 3 && "bg-destructive text-destructive-foreground",
            (m === 2 || m === "s") && "bg-success text-success-foreground",
            m === 0 && "bg-warning text-warning-foreground",
            m === -1 && "bg-muted-foreground text-background",
          )}
        >
          {m === undefined ? "" : m === "s" ? "0" : m > 0 ? `+${m}` : m < 0 ? "−1" : "0"}
        </span>
      ))}
    </div>
  );
}

const REP_LEGEND: [Mark, string][] = [
  [3, "обманул сотрудничавшего"],
  [2, "взаимное сотрудничество"],
  [0, "взаимный обман"],
  ["s", "пропущенный ход"],
  [-1, "его обманули"],
];

export function RepLegend() {
  return (
    <div>
      <p className="mb-1 text-xs font-semibold">Репутация</p>
      <div className="grid gap-1 text-xs text-muted-foreground">
        {REP_LEGEND.map(([m, label]) => (
          <span key={String(m)} className="flex items-center gap-2">
            <span className="w-5"><RepStrip marks={[m]} len={1} /></span>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

export const OUTCOME_LABEL: Record<Outcome, string> = {
  cc: "Взаимное сотрудничество",
  cd: "Вас обманули",
  dc: "Вы обманули",
  dd: "Взаимный обман",
  none: "Без пары",
};

export function OutcomeDot({ o, t, className }: { o?: Outcome; t?: 1; className?: string }) {
  return (
    <span
      title={o ? OUTCOME_LABEL[o] + (t ? " (тайм-аут)" : "") : "Впереди"}
      className={cn(
        "inline-block size-4 rounded-full border",
        !o && "border-dashed border-input",
        o === "cc" && "border-success bg-success",
        o === "dc" && "border-destructive bg-destructive",
        o === "cd" && "border-2 border-destructive bg-transparent",
        o === "dd" && (t ? "border-muted-foreground/40 bg-muted" : "border-muted-foreground bg-muted-foreground"),
        o === "none" && "border-input bg-muted",
        className,
      )}
    />
  );
}

export function TurnRow({ turns }: { turns: Turn[] }) {
  return (
    <div className="flex gap-1.5">
      {Array.from({ length: TURNS }, (_, i) => (
        <OutcomeDot key={i} o={turns[i]?.o} t={turns[i]?.t} />
      ))}
    </div>
  );
}

export function Legend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {(["cc", "dc", "cd", "dd", "none"] as Outcome[]).map((o) => (
        <span key={o} className="flex items-center gap-1.5">
          <OutcomeDot o={o} className="size-3" /> {OUTCOME_LABEL[o]}
        </span>
      ))}
    </div>
  );
}

/** Countdown synced to server clock (offset = serverNow - localNow at receipt). */
export function Countdown({ endsAt, offset, className }: { endsAt: number; offset: number; className?: string }) {
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((x) => x + 1), 250);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, Math.ceil((endsAt - (Date.now() + offset)) / 1000));
  return (
    <span className={cn("font-mono tabular-nums", left <= 10 && "text-destructive", className)}>
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
    </span>
  );
}

export function Leaderboard({ rows, meId }: { rows: { id: number; name: string; block: number; total: number }[]; meId?: number }) {
  return (
    <div className="rounded-xl border border-input bg-card p-3">
      <p className="mb-2 text-sm font-semibold">ТОП-20 игроков</p>
      <div className="space-y-0.5">
        {rows.map((r, i) => (
          <div key={r.id} className={"flex items-center gap-2 rounded-md px-2 py-1 text-sm" + (r.id === meId ? " bg-accent font-semibold" : "")}>
            <span className="w-6 font-mono tabular-nums text-muted-foreground">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate">{r.name}</span>
            <span className="shrink-0 text-xs text-muted-foreground">Блок {r.block + 1}</span>
            <span className="w-12 shrink-0 text-right font-mono tabular-nums">{r.total}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MyRank({ rows, meId }: { rows: { id: number; name: string; block: number; total: number; rank: number }[]; meId: number }) {
  if (!rows.length) return null;
  return (
    <>
      <p className="text-center font-mono text-muted-foreground">···</p>
      <div className="rounded-xl border border-input bg-card p-3">
        <p className="mb-2 text-sm font-semibold">Ваше место в рейтинге</p>
        <div className="space-y-0.5">
          {rows.map((r) => (
            <div key={r.id} className={"flex items-center gap-2 rounded-md px-2 py-1 text-sm" + (r.id === meId ? " bg-accent font-semibold" : "")}>
              <span className="w-8 font-mono tabular-nums text-muted-foreground">{r.rank}</span>
              <span className="min-w-0 flex-1 truncate">{r.name}{r.id === meId ? " (вы)" : ""}</span>
              <span className="shrink-0 text-xs text-muted-foreground">Блок {r.block + 1}</span>
              <span className="w-12 shrink-0 text-right font-mono tabular-nums">{r.total}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
