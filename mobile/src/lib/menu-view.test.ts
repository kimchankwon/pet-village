import { describe, expect, test } from "vitest";

import { visibleMenuView } from "./menu-view";

describe("visibleMenuView", () => {
  test("an open action view closes while the game reloads and comes back with it", () => {
    for (const view of ["colour", "names", "pet"] as const) {
      expect(visibleMenuView(view, false)).toBe("root");
      expect(visibleMenuView(view, true)).toBe(view);
    }
    expect(visibleMenuView("root", false)).toBe("root");
  });
});
