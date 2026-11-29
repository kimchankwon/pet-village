import type { GameToNative, NativeToGame } from "../../../../src/embed/protocol";

export type { GameToNative, NativeToGame };

export interface GameViewHandle {
  send(message: NativeToGame): void;
  reload(): void;
}

export interface GameViewProps {
  uri: string;
  origin: string;
  onMessage(message: GameToNative): void;
  onLoadError(description: string): void;
  /** The WebView is reloading itself after its renderer died. */
  onRecover?(): void;
}
