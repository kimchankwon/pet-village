import { afterEach, describe, expect, test, vi } from "vitest";

import { attachGame, getProfile, renameInGame, setProfile, settleRename } from "./game-session";

afterEach(() => {
  attachGame(null);
  vi.useRealTimers();
});

describe("renameInGame", () => {
  test("resolves when the game confirms and rejects with the game's reason", async () => {
    const sent: { requestId: string }[] = [];
    attachGame((message) => {
      if (message.type === "rename") sent.push(message);
    });
    const ok = renameInGame("Kim", "Mochi");
    settleRename(sent[0]!.requestId, null);
    await expect(ok).resolves.toBeUndefined();

    const taken = renameInGame("Kim", "Mochi");
    settleRename(sent[1]!.requestId, "That pet name is already taken");
    await expect(taken).rejects.toThrow("already taken");
  });

  test("times out when the game never answers, and fails fast with no game", async () => {
    vi.useFakeTimers();
    attachGame(() => {});
    const pending = renameInGame("Kim", "Mochi", 1000);
    vi.advanceTimersByTime(1001);
    await expect(pending).rejects.toThrow("didn't answer");
    attachGame(null);
    await expect(renameInGame("a", "b")).rejects.toThrow("isn't running");
  });
});

describe("profile", () => {
  test("is cleared when the game detaches, so the next session never shows the last pet", () => {
    attachGame(() => {});
    setProfile({ petName: "Mochi", displayName: "", penguinColor: "blue", coins: 30 });
    expect(getProfile()).not.toBeNull();
    attachGame(null);
    expect(getProfile()).toBeNull();
  });
});
