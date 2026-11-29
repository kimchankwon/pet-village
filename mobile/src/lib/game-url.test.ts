import { describe, expect, test } from "vitest";
import { gameOrigin, gameUrl, isGameUrl } from "./game-url";

describe("gameUrl", () => {
  test("adds the embed flag and keeps the base path", () => {
    expect(gameUrl("https://kimchankwon.github.io/pet-village/")).toBe("https://kimchankwon.github.io/pet-village/?embed=native");
    expect(gameUrl("http://192.168.1.4:5173/pet-village/?debug=1")).toBe("http://192.168.1.4:5173/pet-village/?debug=1&embed=native");
  });

  test("origin is what navigation is limited to", () => {
    expect(gameOrigin("https://kimchankwon.github.io/pet-village/")).toBe("https://kimchankwon.github.io");
  });
});

describe("isGameUrl", () => {
  const origin = "https://kimchankwon.github.io";
  test("allows the game's own pages and the blank start page", () => {
    expect(isGameUrl("https://kimchankwon.github.io/pet-village/?embed=native", origin)).toBe(true);
    expect(isGameUrl("about:blank", origin)).toBe(true);
  });
  test("refuses look-alike hosts, other schemes and malformed URLs", () => {
    expect(isGameUrl("https://kimchankwon.github.io.attacker.example/", origin)).toBe(false);
    expect(isGameUrl("http://kimchankwon.github.io/pet-village/", origin)).toBe(false);
    expect(isGameUrl("about:srcdoc", origin)).toBe(false);
    expect(isGameUrl("not a url", origin)).toBe(false);
  });
});
