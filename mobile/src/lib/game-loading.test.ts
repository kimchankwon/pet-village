import { afterEach, describe, expect, test, vi } from "vitest";

import {
  initialLoading,
  loadingReducer,
  READY_TIMEOUT_MS,
  scheduleReadyTimeout,
  startsReload,
  waitsForReady,
  type LoadingEvent,
  type LoadingState,
} from "./game-loading";

const run = (events: LoadingEvent[], from: LoadingState = initialLoading) => events.reduce(loadingReducer, from);

describe("game loading", () => {
  test("a page that answers is ready and the timeout stops", () => {
    const state = run([{ type: "ready" }]);
    expect(state).toEqual({ phase: "ready" });
    expect(waitsForReady(state)).toBe(false);
    expect(run([{ type: "timeout" }], state)).toEqual({ phase: "ready" });
  });

  test("a renderer crash puts a ready game back to waiting, so a silent reload times out into the retry panel", () => {
    const afterCrash = run([{ type: "ready" }, { type: "recover" }]);
    expect(waitsForReady(afterCrash)).toBe(true);
    expect(run([{ type: "timeout" }], afterCrash)).toEqual({ phase: "failed", reason: "The village didn't answer" });
  });

  test("retry from the panel waits again and can still time out", () => {
    const failed = run([{ type: "error", reason: "HTTP 500" }]);
    expect(failed.phase).toBe("failed");
    const retried = run([{ type: "retry" }], failed);
    expect(waitsForReady(retried)).toBe(true);
    expect(run([{ type: "timeout" }], retried).phase).toBe("failed");
    expect(run([{ type: "ready" }], retried)).toEqual({ phase: "ready" });
  });

  test("only reloads clear the old game's profile", () => {
    expect(startsReload({ type: "recover" })).toBe(true);
    expect(startsReload({ type: "retry" })).toBe(true);
    expect(startsReload({ type: "ready" })).toBe(false);
    expect(startsReload({ type: "timeout" })).toBe(false);
  });
});

describe("ready timeout", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // Drives the reducer the way the play screen does: re-arming the timeout on
  // every state change and cancelling the previous one.
  function harness() {
    let state: LoadingState = initialLoading;
    let cancel = () => {};
    const dispatch = (event: LoadingEvent) => {
      state = loadingReducer(state, event);
      cancel();
      cancel = scheduleReadyTimeout(state, () => dispatch({ type: "timeout" }));
    };
    cancel = scheduleReadyTimeout(state, () => dispatch({ type: "timeout" }));
    return { dispatch, get state() { return state; } };
  }

  test("after a renderer recovery with no ready and no error, 20s later the retry panel's failed state shows", () => {
    vi.useFakeTimers();
    const game = harness();
    game.dispatch({ type: "ready" });
    vi.advanceTimersByTime(READY_TIMEOUT_MS * 2);
    expect(game.state).toEqual({ phase: "ready" });

    game.dispatch({ type: "recover" });
    vi.advanceTimersByTime(READY_TIMEOUT_MS - 1);
    expect(game.state).toEqual({ phase: "loading" });
    vi.advanceTimersByTime(1);
    expect(game.state).toEqual({ phase: "failed", reason: "The village didn't answer" });
  });

  test("a ready that arrives in time cancels the timeout, and retry arms a fresh one", () => {
    vi.useFakeTimers();
    const game = harness();
    vi.advanceTimersByTime(READY_TIMEOUT_MS - 5);
    game.dispatch({ type: "ready" });
    vi.advanceTimersByTime(READY_TIMEOUT_MS);
    expect(game.state.phase).toBe("ready");

    game.dispatch({ type: "error", reason: "HTTP 500" });
    game.dispatch({ type: "retry" });
    vi.advanceTimersByTime(READY_TIMEOUT_MS);
    expect(game.state.phase).toBe("failed");
  });
});
