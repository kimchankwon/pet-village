import { useSyncExternalStore } from "react";

import type { GameProfile, NativeToGame } from "../../../src/embed/protocol";

type Send = (message: NativeToGame) => void;

let send: Send | null = null;
let profile: GameProfile | null = null;
const listeners = new Set<() => void>();
const pendingRenames = new Map<string, { resolve: () => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>();
let nextRequest = 0;

export function attachGame(next: Send | null) {
  send = next;
  if (!next) {
    clearProfile();
    for (const [id, pending] of pendingRenames) {
      clearTimeout(pending.timer);
      pending.reject(new Error("The game closed"));
      pendingRenames.delete(id);
    }
  }
}

export function sendToGame(message: NativeToGame) {
  send?.(message);
}

export function clearProfile() {
  profile = null;
  listeners.forEach((notify) => notify());
}

export function setProfile(next: GameProfile) {
  profile = next;
  listeners.forEach((notify) => notify());
}

export function getProfile(): GameProfile | null {
  return profile;
}

export function useGameProfile(): GameProfile | null {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => profile,
  );
}

export function renameInGame(displayName: string, petName: string, timeoutMs = 10_000): Promise<void> {
  if (!send) return Promise.reject(new Error("The game isn't running"));
  const requestId = `rename-${++nextRequest}`;
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      pendingRenames.delete(requestId);
      reject(new Error("The village didn't answer. Try again."));
    }, timeoutMs);
    pendingRenames.set(requestId, { resolve, reject, timer });
    sendToGame({ type: "rename", requestId, displayName, petName });
  });
}

export function settleRename(requestId: string, error: string | null) {
  const pending = pendingRenames.get(requestId);
  if (!pending) return;
  clearTimeout(pending.timer);
  pendingRenames.delete(requestId);
  if (error) pending.reject(new Error(error));
  else pending.resolve();
}
