import { describe, expect, test } from "vitest";
import { gameOrigin, gameUrl } from "./game-url";

describe("gameUrl", () => {
  test("adds the embed flag and keeps the base path", () => {
    expect(gameUrl("https://kimchankwon.github.io/pet-village/")).toBe("https://kimchankwon.github.io/pet-village/?embed=native");
    expect(gameUrl("http://192.168.1.4:5173/pet-village/?debug=1")).toBe("http://192.168.1.4:5173/pet-village/?debug=1&embed=native");
  });

  test("origin is what navigation is limited to", () => {
    expect(gameOrigin("https://kimchankwon.github.io/pet-village/")).toBe("https://kimchankwon.github.io");
  });
});
