import { describe, expect, it } from "vitest";
import { holdsAnyExactly } from "./permissionMatch";

describe("holdsAnyExactly", () => {
    it("is true when one wanted permission is held", () => {
        expect(holdsAnyExactly(["contacts", "tickets:reports:view"], ["tickets:reports:view"])).toBe(true);
        expect(holdsAnyExactly(["support:qa:manage"], ["support:qa:review", "support:qa:manage"])).toBe(true);
    });

    it("takes a single permission too", () => {
        expect(holdsAnyExactly(["companies"], "companies")).toBe(true);
        expect(holdsAnyExactly(["companies:read"], "companies")).toBe(false);
    });

    it("does not let the old flat tickets stand for tickets:reports:view", () => {
        expect(holdsAnyExactly(["tickets"], ["tickets:reports:view"])).toBe(false);
        expect(holdsAnyExactly(["tickets"], "tickets:reports:view")).toBe(false);
    });

    it("is false with nothing held or nothing wanted", () => {
        expect(holdsAnyExactly([], ["tickets:reports:view"])).toBe(false);
        expect(holdsAnyExactly(["tickets:reports:view"], [])).toBe(false);
    });
});
