import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

import { parseGameToNative } from "../../../../src/embed/protocol";
import { colors } from "@/theme";
import type { GameViewHandle, GameViewProps } from "./types";

export const GameView = forwardRef<GameViewHandle, GameViewProps>(function GameView(
  { uri, origin, onMessage, onLoadError },
  ref,
) {
  const frame = useRef<HTMLIFrameElement>(null);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  useImperativeHandle(ref, () => ({
    send: (message) => frame.current?.contentWindow?.postMessage(JSON.stringify(message), origin),
    reload: () => {
      if (frame.current) frame.current.src = uri;
    },
  }));

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || event.origin !== origin) return;
      const message = parseGameToNative(event.data);
      if (message) onMessageRef.current(message);
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [origin]);

  return (
    <iframe
      ref={frame}
      src={uri}
      title="Pet Village"
      allow="autoplay; fullscreen"
      onError={() => onLoadError("The village didn't load")}
      style={{ flex: 1, width: "100%", height: "100%", border: 0, display: "block", background: colors.night }}
    />
  );
});
