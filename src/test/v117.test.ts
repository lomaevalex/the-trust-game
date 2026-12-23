import { describe, expect, it } from "vitest";
import { ASSET_CACHE, cacheControlFor, HTML_CACHE, withCacheControl } from "@/lib/cache-headers";
import { addPlayer, blocksPanelTitle, createRoom, hostView, stagesFor, startRoom } from "@/lib/game";

describe("v1.17 fixes", () => {
  it("TG-PLAY-028: stage 4 rules mention «Самый хитрый» in every mode", () => {
    for (const theme of [undefined, "architects"] as const)
      expect(stagesFor(theme)[4].text.join(" ")).toContain("Самый хитрый");
    // the architects text is unchanged and still carries no tie wording
    expect(stagesFor("architects")[4].text[1]).toBe(
      "Условие победы: побеждают блоки с максимальной суммой баллов. В каждом блоке-победителе награждаются ТОП-3 игрока — самые мудрые из самого сотрудничающего блока. Отдельный приз «Самый хитрый» — игрокам с абсолютным максимумом баллов вне блоков-победителей.",
    );
    expect(stagesFor()[4].text.join(" ")).toContain("при равенстве — все такие блоки");
  });

  it("TG-HOST-018: the host view reports the number of blocks actually formed", () => {
    for (const [players, formed] of [[6, 3], [12, 6], [40, 6], [1, 1]] as const) {
      const r = createRoom("ROOM1", "host", 7, 1000);
      for (let i = 0; i < players; i++) addPlayer(r, `P${i}`, `t${i}`, null, 1000);
      startRoom(r);
      const view = hostView(r, 1000);
      expect(view.blocksFormed).toBe(formed);
      expect(view.blockSizes.filter((n) => n > 0)).toHaveLength(formed);
    }
    expect(stagesFor(undefined, 3)[4].text[0]).toContain("3 скрытых блока");
    expect(blocksPanelTitle(3)).toBe("Баллы по 3 блокам");
    expect(blocksPanelTitle(6)).toBe("Баллы по 6 блокам");
    expect(blocksPanelTitle(1)).toBe("Баллы по 1 блоку");
  });

  it("TG-LOAD-017: HTML is never cached, hashed build files are cached forever, API answers are left alone", () => {
    expect(HTML_CACHE).toBe("no-cache, no-store, must-revalidate");
    expect(ASSET_CACHE).toBe("public, max-age=31536000, immutable");
    expect(cacheControlFor("/", "text/html; charset=utf-8")).toBe(HTML_CACHE);
    expect(cacheControlFor("/play", "text/html")).toBe(HTML_CACHE);
    expect(cacheControlFor("/nope", "text/html", 404)).toBe(HTML_CACHE);
    expect(cacheControlFor("/_build/assets/index-abc.js", "text/javascript")).toBe(ASSET_CACHE);
    expect(cacheControlFor("/assets/index-abc.css", "text/css")).toBe(ASSET_CACHE);
    expect(cacheControlFor("/assets/missing.js", "application/json", 404)).toBeNull();
    expect(cacheControlFor("/api/room", "application/json")).toBeNull();

    const page = withCacheControl(new Request("http://x/host"), new Response("<html></html>", { headers: { "content-type": "text/html" } }));
    expect(page.headers.get("cache-control")).toBe(HTML_CACHE);
    const api = withCacheControl(new Request("http://x/api/room?room=A"), Response.json({}, { headers: { "cache-control": "no-store" } }));
    expect(api.headers.get("cache-control")).toBe("no-store");
  });
});
