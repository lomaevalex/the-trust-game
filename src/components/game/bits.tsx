import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Mark, Turn } from "@/lib/game";
import { REP_LEN, TURNS } from "@/lib/game";
import { cn } from "@/lib/utils";

function MarkCell({ mark, className }: { mark?: Mark; className?: string }) {
  return <span className={cn(
    "flex min-w-0 items-center justify-center rounded-sm font-mono font-bold tabular-nums leading-none",
    mark === undefined && "border border-dashed border-input",
    mark === 3 && "bg-destructive text-destructive-foreground",
    (mark === 2 || mark === "s") && "bg-success text-success-foreground",
    mark === 0 && "bg-warning text-warning-foreground",
    mark === -1 && "bg-muted-foreground text-background",
    className,
  )}>{mark === undefined ? "" : mark === "s" ? "0" : mark > 0 ? `+${mark}` : mark < 0 ? "−1" : "0"}</span>;
}

export function RepStrip({ marks, len = REP_LEN, revision }: { marks: Mark[]; len?: number; revision?: string }) {
  const cells = Array.from({ length: len }, (_, i) => marks[marks.length - len + i]);
  const identity = revision ?? "";
  const signature = `${identity}:${JSON.stringify(cells)}`;
  const prev = useRef({ signature, identity, cells });
  const [slide, setSlide] = useState<{ oldest: Mark | undefined; key: string } | null>(null);
  useEffect(() => {
    if (prev.current.signature === signature) return;
    const previous = prev.current;
    prev.current = { signature, identity, cells };
    const appended = previous.identity === identity
      && cells.at(-1) !== undefined
      && cells.slice(0, -1).every((mark, i) => mark === previous.cells[i + 1]);
    if (!appended) {
      setSlide(null);
      return;
    }
    setSlide({ oldest: previous.cells[0], key: signature });
    const timer = setTimeout(() => setSlide(null), 400);
    return () => clearTimeout(timer);
  }, [identity, signature]);
  return (
    <div className="overflow-hidden [container-type:inline-size]" aria-label="Репутация">
      <div key={slide?.key ?? "still"} className={cn("grid gap-1", slide && "rep-shift")}
        style={{ gridAutoRows: `calc((100cqw - ${4 * (len - 1)}px) / ${len})`, gridTemplateColumns: `repeat(${len + (slide ? 1 : 0)}, minmax(0, 1fr))`,
          ...(slide ? { width: `calc(100% + (100% + 4px) / ${len})`, "--rep-step": `calc((100% + 4px) / ${len + 1})` } : {}) } as CSSProperties}>
        {slide && <MarkCell mark={slide.oldest} className="rep-old h-full text-[10px]" />}
        {cells.map((m, i) => <MarkCell key={i} mark={m} className={cn("h-full text-[10px]", slide && i === len - 1 && "rep-new")} />)}
      </div>
    </div>
  );
}

export function ScoreTurns({ turns }: { turns: Turn[] }) {
  const initial = useRef(turns.length);
  return <div className="grid w-full grid-cols-10 gap-1" aria-label="Результаты ходов">
    {Array.from({ length: TURNS }, (_, i) => {
      const turn = turns[i];
      return <MarkCell key={i} mark={turn ? turn.t || turn.o === "none" ? "s" : turn.p : undefined}
        className={cn("h-10 text-[11px]", turn && i >= initial.current && "turn-new")} />;
    })}
  </div>;
}

export function pointsWord(value: number): string {
  const n = Math.abs(value), hundred = n % 100, ten = n % 10;
  if (hundred >= 11 && hundred <= 14) return "баллов";
  if (ten === 1) return "балл";
  if (ten >= 2 && ten <= 4) return "балла";
  return "баллов";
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

const TURN_LEGEND: [Mark, string][] = [
  [3, "вы обманули, партнёр сотрудничал"],
  [2, "взаимное сотрудничество"],
  [0, "взаимный обман"],
  ["s", "пропущенный ход или нет пары"],
  [-1, "вас обманули"],
];

/** Turn outcomes shown with the same coloured score cells as the turn row. */
export function Legend() {
  return (
    <div>
      <p className="mb-1 text-xs font-semibold">Баллы за ход</p>
      <div className="grid gap-1 text-xs text-muted-foreground">
        {TURN_LEGEND.map(([m, label]) => (
          <span key={String(m)} className="flex min-w-0 items-center gap-2">
            <MarkCell mark={m} className="size-5 shrink-0 text-[10px]" />
            <span className="min-w-0">{label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Countdown synced to server clock (offset = serverNow - localNow at receipt). */
export function Countdown({ endsAt, offset, className, pulse = true }: { endsAt: number; offset: number; className?: string; pulse?: boolean }) {
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((x) => x + 1), 250);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, Math.ceil((endsAt - (Date.now() + offset)) / 1000));
  return (
    <span className={cn("font-mono tabular-nums", left <= 10 && "text-destructive", pulse && left > 0 && left <= 10 && "timer-pulse", className)}>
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
            <span className="min-w-0 flex-1 truncate">{r.name}{r.id === meId ? " (вы)" : ""}</span>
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
