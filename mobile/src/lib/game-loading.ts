export const READY_TIMEOUT_MS = 20_000;

export type LoadingState =
  | { phase: "loading" }
  | { phase: "ready" }
  | { phase: "failed"; reason: string };

export type LoadingEvent =
  | { type: "ready" }
  | { type: "error"; reason: string }
  | { type: "timeout" }
  | { type: "recover" }
  | { type: "retry" };

export const initialLoading: LoadingState = { phase: "loading" };

export function loadingReducer(state: LoadingState, event: LoadingEvent): LoadingState {
  switch (event.type) {
    case "ready":
      return { phase: "ready" };
    case "error":
      return { phase: "failed", reason: event.reason };
    case "timeout":
      return state.phase === "loading" ? { phase: "failed", reason: "The village didn't answer" } : state;
    case "recover":
    case "retry":
      return { phase: "loading" };
  }
}

export function waitsForReady(state: LoadingState): boolean {
  return state.phase === "loading";
}

export function startsReload(event: LoadingEvent): boolean {
  return event.type === "recover" || event.type === "retry";
}

/**
 * Arms the ready timeout for a load that is still waiting. Returns the cancel
 * function (a no-op when nothing was armed), so it drops straight into an
 * effect cleanup.
 */
export function scheduleReadyTimeout(state: LoadingState, onTimeout: () => void, ms = READY_TIMEOUT_MS): () => void {
  if (!waitsForReady(state)) return () => {};
  const timer = setTimeout(onTimeout, ms);
  return () => clearTimeout(timer);
}
