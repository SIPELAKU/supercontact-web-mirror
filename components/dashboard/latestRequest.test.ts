import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { latestRequest } from "./latestRequest";

const home = readFileSync("components/dashboard/DashboardClient.tsx", "utf8").replace(/\r\n/g, "\n");

// The body of `async function name() { ... }` in the Home page, up to the
// next function at the same indentation.
function body(name: string): string {
  const start = home.indexOf(`  async function ${name}() {`);
  expect(start, name).toBeGreaterThan(-1);
  const end = home.indexOf("\n  }\n", start);
  return home.slice(start, end);
}

describe("latestRequest", () => {
  it("the newest load is the latest", () => {
    const load = latestRequest();
    const first = load.start();
    expect(load.isLatest(first)).toBe(true);
  });

  it("starting another load makes the older one stale", () => {
    const load = latestRequest();
    const first = load.start();
    const second = load.start();
    expect(second).not.toBe(first);
    expect(load.isLatest(first)).toBe(false);
    expect(load.isLatest(second)).toBe(true);
  });

  it("each part has its own count", () => {
    const cards = latestRequest();
    const funnel = latestRequest();
    const card = cards.start();
    funnel.start();
    funnel.start();
    expect(cards.isLatest(card)).toBe(true);
  });

  it("an older answer that arrives last does not overwrite the newer one", async () => {
    const load = latestRequest();
    let shown = "";
    let resolveFirst!: (value: string) => void;
    let resolveSecond!: (value: string) => void;
    const answer = (resolve: (r: (value: string) => void) => void) => new Promise<string>(resolve);

    async function show(request: Promise<string>) {
      const ticket = load.start();
      const value = await request;
      if (load.isLatest(ticket)) shown = value;
    }

    // "30 Hari Terakhir" clicked, then "Bulan Ini" before the first answer.
    const first = show(answer((r) => (resolveFirst = r)));
    const second = show(answer((r) => (resolveSecond = r)));
    resolveSecond("Bulan Ini");
    await second;
    resolveFirst("30 Hari Terakhir");
    await first;
    expect(shown).toBe("Bulan Ini");
  });
});

describe("Home page: only the newest load writes each part", () => {
  it("keeps one counter per part", () => {
    expect(home).toContain('import { latestRequest } from "./latestRequest";');
    expect(home).toContain("const [cardsLoad] = useState(latestRequest);");
    expect(home).toContain("const [funnelLoad] = useState(latestRequest);");
    expect(home).toContain("const [productsLoad] = useState(latestRequest);");
  });

  describe("the full load (period change, assistant save)", () => {
    const all = body("fetchAll");

    it("starts a load for the cards and the funnel", () => {
      expect(all).toContain("const cards = cardsLoad.start();");
      expect(all).toContain("const funnel = funnelLoad.start();");
    });

    it("starts a products load only when the products range is whole", () => {
      expect(all).toContain("const productsTicket = productParams ? productsLoad.start() : null;");
      expect(all).toContain("if (productsTicket !== null) setProductsLoading(true);");
      expect(all).toContain(
        "const ownsProducts = () => productsTicket !== null && productsLoad.isLatest(productsTicket);",
      );
    });

    it("writes the funnel and the products only if still the newest", () => {
      expect(all).toContain("if (funnelLoad.isLatest(funnel) && funnelRes.success) setFunnelPeriods(funnelRes.data);");
      expect(all).toContain("if (ownsProducts() && productsRes?.success) setProducts(productsRes.data.items);");
    });

    it("leaves the cards and the error message to a newer load", () => {
      const stop = all.indexOf("if (!cardsLoad.isLatest(cards)) return;");
      expect(stop).toBeGreaterThan(-1);
      for (const write of ["setSummary(summaryRes.data)", "setTopDeals(topDealsRes.data.items)", "setError(errs[0])"]) {
        expect(all.indexOf(write), write).toBeGreaterThan(stop);
      }
      expect(all).toContain(
        'if (cardsLoad.isLatest(cards)) setError(err?.response?.data?.error?.message || err?.message || "");',
      );
    });

    it("ends each spinner only if still the newest", () => {
      const end = all.slice(all.indexOf("} finally {"));
      expect(end).toContain("if (cardsLoad.isLatest(cards)) setLoading(false);");
      expect(end).toContain("if (ownsProducts()) setProductsLoading(false);");
      expect(end).toContain("if (funnelLoad.isLatest(funnel)) setFunnelLoading(false);");
    });

    it("has no write left without a check", () => {
      expect(all).not.toMatch(/\n\s+if \(summaryRes\.success\) setSummary[^\n]*\n\s+if \(funnelRes/);
      expect(all).not.toMatch(/\n\s+setLoading\(false\);/);
      expect(all).not.toMatch(/\n\s+setProductsLoading\((true|false)\);/);
      expect(all).not.toMatch(/\n\s+setFunnelLoading\(false\);/);
    });
  });

  it("the products load alone (products period) checks the same way", () => {
    const products = body("fetchProductsOnly");
    expect(products.indexOf("const ticket = productsLoad.start();")).toBeGreaterThan(
      products.indexOf("if (!productParams) return;"),
    );
    expect(products).toContain("if (productsLoad.isLatest(ticket) && res.success) setProducts(res.data.items);");
    expect(products).toContain("if (productsLoad.isLatest(ticket)) setProductsLoading(false);");
  });

  it("the funnel load alone (Mingguan / Bulanan) checks the same way", () => {
    const funnel = body("fetchFunnelOnly");
    expect(funnel).toContain("const ticket = funnelLoad.start();");
    expect(funnel).toContain("if (funnelLoad.isLatest(ticket) && res.success) setFunnelPeriods(res.data);");
    expect(funnel).toContain("if (funnelLoad.isLatest(ticket)) setFunnelLoading(false);");
  });
});
