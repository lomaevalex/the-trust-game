import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Fires only after ~1 s of continuous press, then locks briefly — protects against stray taps on stage. */
export function HoldButton({ label, onFire, disabled, variant = "primary", hold = 1000, lock = 2500 }: { label: string; onFire: () => void; disabled?: boolean; variant?: "primary" | "outline"; hold?: number; lock?: number }) {
  const [pressing, setPressing] = useState(false);
  const [locked, setLocked] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  const off = disabled || locked;
  const start = () => {
    if (off) return;
    setPressing(true);
    t.current = setTimeout(() => {
      setPressing(false);
      setLocked(true);
      onFire();
      setTimeout(() => setLocked(false), lock);
    }, hold);
  };
  const cancel = () => { clearTimeout(t.current); setPressing(false); };
  return (
    <button
      type="button"
      disabled={off}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        "relative h-20 w-full touch-none select-none overflow-hidden rounded-xl text-lg font-semibold disabled:opacity-50",
        variant === "primary" ? "bg-primary text-primary-foreground" : "border border-input bg-card text-foreground",
      )}
    >
      <span
        aria-hidden
        className={cn("absolute inset-0 origin-left bg-foreground/20", variant === "primary" && "bg-background/25")}
        style={{ transform: `scaleX(${pressing ? 1 : 0})`, transition: pressing ? `transform ${hold}ms linear` : "transform 150ms ease-out" }}
      />
      <span className="relative block px-3 leading-tight">{label}</span>
      <span className="relative mt-1 block text-xs font-normal opacity-70">{locked ? "Готово" : "Нажмите и удерживайте"}</span>
    </button>
  );
}
