import { forwardRef, memo, useImperativeHandle, useRef } from "react";
import { Linking, StyleSheet } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import type { ShouldStartLoadRequest, WebViewErrorEvent, WebViewHttpErrorEvent } from "react-native-webview/lib/WebViewTypes";

import { parseGameToNative } from "../../../../src/embed/protocol";
import { isGameUrl } from "@/lib/game-url";
import { colors } from "@/theme";
import type { GameViewHandle, GameViewProps } from "./types";

// Memoised: the WebView only needs to re-render when its props change, not
// whenever the play screen around it does.
export const GameView = memo(forwardRef<GameViewHandle, GameViewProps>(function GameView(
  { uri, origin, onMessage, onLoadError, onRecover },
  ref,
) {
  const webView = useRef<WebView<object>>(null);

  useImperativeHandle(ref, () => ({
    send: (message) => webView.current?.postMessage(JSON.stringify(message)),
    reload: () => webView.current?.reload(),
  }));

  return (
    <WebView<object>
      ref={webView}
      source={{ uri }}
      style={styles.web}
      containerStyle={styles.web}
      originWhitelist={[origin]}
      onShouldStartLoadWithRequest={(request: ShouldStartLoadRequest) => {
        if (isGameUrl(request.url, origin)) return true;
        void Linking.openURL(request.url);
        return false;
      }}
      onMessage={(event: WebViewMessageEvent) => {
        const message = parseGameToNative(event.nativeEvent.data);
        if (message) onMessage(message);
      }}
      onError={(event: WebViewErrorEvent) => onLoadError(event.nativeEvent.description)}
      onHttpError={(event: WebViewHttpErrorEvent) => {
        if (event.nativeEvent.url.split("?")[0] === uri.split("?")[0]) onLoadError(`HTTP ${event.nativeEvent.statusCode}`);
      }}
      onContentProcessDidTerminate={() => {
        onRecover?.();
        webView.current?.reload();
      }}
      onRenderProcessGone={() => {
        onRecover?.();
        webView.current?.reload();
      }}
      javaScriptEnabled
      domStorageEnabled
      cacheEnabled
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      bounces={false}
      overScrollMode="never"
      scrollEnabled={false}
      setSupportMultipleWindows={false}
      allowsBackForwardNavigationGestures={false}
      textInteractionEnabled={false}
      keyboardDisplayRequiresUserAction={false}
      hideKeyboardAccessoryView
      automaticallyAdjustContentInsets={false}
      contentInsetAdjustmentBehavior="never"
      webviewDebuggingEnabled={__DEV__}
    />
  );
}));

const styles = StyleSheet.create({
  web: { flex: 1, backgroundColor: colors.night },
});
