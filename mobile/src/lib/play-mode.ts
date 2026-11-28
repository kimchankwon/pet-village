import * as SecureStore from "expo-secure-store";
import { useSyncExternalStore } from "react";
import { Platform } from "react-native";

export type PlayMode = "guest" | "account" | null;

const KEY = "petVillagePlayMode";
let mode: PlayMode = null;
let loaded = false;
const listeners = new Set<() => void>();

function read(): Promise<string | null> {
  if (Platform.OS === "web") return Promise.resolve(globalThis.localStorage?.getItem(KEY) ?? null);
  return SecureStore.getItemAsync(KEY);
}

function write(value: PlayMode): Promise<void> {
  if (Platform.OS === "web") {
    if (value) globalThis.localStorage?.setItem(KEY, value);
    else globalThis.localStorage?.removeItem(KEY);
    return Promise.resolve();
  }
  return value ? SecureStore.setItemAsync(KEY, value) : SecureStore.deleteItemAsync(KEY);
}

function emit() {
  listeners.forEach((notify) => notify());
}

export async function loadPlayMode() {
  const stored = await read().catch(() => null);
  mode = stored === "guest" || stored === "account" ? stored : null;
  loaded = true;
  emit();
}

export async function setPlayMode(next: PlayMode) {
  mode = next;
  emit();
  await write(next).catch(() => {});
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

export function usePlayMode(): { mode: PlayMode; loaded: boolean } {
  const current = useSyncExternalStore(subscribe, () => mode);
  const ready = useSyncExternalStore(subscribe, () => loaded);
  return { mode: current, loaded: ready };
}
