import { describe, it, expect } from "vitest";
import { rankWindow } from "@/lib/game";
const room = (n: number) => ({ players: Array.from({ length: n }, (_, i) => ({ id: i, name: "P" + i, block: 0, total: 1000 - i })) }) as never;
describe("rankWindow", () => {
  it("hidden inside top-20", () => expect(rankWindow(room(30), 19)).toEqual([]));
  it("neighbours around 25th", () => expect(rankWindow(room(30), 24).map((r) => r.rank)).toEqual([24, 25, 26]));
  it("last place shows three last", () => expect(rankWindow(room(30), 29).map((r) => r.rank)).toEqual([28, 29, 30]));
});
