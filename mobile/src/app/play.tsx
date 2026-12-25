import { useAuthActions, useAuthToken } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import { Image } from "expo-image";
import { useKeepAwake } from "expo-keep-awake";
import { Redirect, router, useFocusEffect } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import { ActivityIndicator, AppState, BackHandler, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { EmbedSession } from "../../../src/embed/protocol";
import { GameView } from "@/components/game/game-view";
import type { GameToNative, GameViewHandle } from "@/components/game/types";
import { Panel } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { initialLoading, loadingReducer, scheduleReadyTimeout, startsReload, type LoadingEvent } from "@/lib/game-loading";
import { attachGame, clearProfile, setProfile, settleRename, useGameProfile } from "@/lib/game-session";
import { gameOrigin, gameUrl } from "@/lib/game-url";
import { haptic, hapticSelect } from "@/lib/haptics";
import { setPlayMode, usePlayMode } from "@/lib/play-mode";
import { colors, fonts } from "@/theme";

const CREW = require("../../assets/images/crew.webp");
const URI = gameUrl();
const ORIGIN = gameOrigin();

export default function Play() {
  useKeepAwake();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const token = useAuthToken();
  const { signOut } = useAuthActions();
  const { mode } = usePlayMode();
  const game = useRef<GameViewHandle>(null);
  const [loading, dispatchLoading] = useReducer(loadingReducer, initialLoading);
  const loadingEvent = useCallback((event: LoadingEvent) => {
    // A reload means a new game: drop the old profile so the menu waits for it.
    if (startsReload(event)) clearProfile();
    dispatchLoading(event);
  }, []);
  const ready = loading.phase === "ready";
  const onLoadError = useCallback((reason: string) => loadingEvent({ type: "error", reason }), [loadingEvent]);
  const onRecover = useCallback(() => loadingEvent({ type: "recover" }), [loadingEvent]);

  const session: EmbedSession | null = useMemo(() => {
    if (isLoading) return null;
    if (isAuthenticated) return { mode: "cloud", token };
    if (mode === "guest") return { mode: "guest" };
    return null;
  }, [isLoading, isAuthenticated, token, mode]);

  useEffect(() => {
    attachGame((message) => game.current?.send(message));
    return () => attachGame(null);
  }, []);

  const sessionRef = useRef(session);
  useEffect(() => {
    sessionRef.current = session;
    if (ready && session) game.current?.send({ type: "session", session });
  }, [ready, session]);

  useEffect(() => scheduleReadyTimeout(loading, () => loadingEvent({ type: "timeout" })), [loading, loadingEvent]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "background" || state === "inactive") game.current?.send({ type: "background" });
      else if (state === "active") game.current?.send({ type: "foreground" });
    });
    return () => sub.remove();
  }, []);

  const openMenu = useCallback(() => {
    hapticSelect();
    router.push("/menu");
  }, []);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        openMenu();
        return true;
      });
      return () => sub.remove();
    }, [openMenu]),
  );

  const onMessage = useCallback(
    (message: GameToNative) => {
      switch (message.type) {
        case "ready":
          // Also after the WebView reloads itself (renderer crash): the new page
          // needs the session again even though `ready` was already true.
          if (sessionRef.current) game.current?.send({ type: "session", session: sessionRef.current });
          loadingEvent({ type: "ready" });
          return;
        case "openMenu":
          openMenu();
          return;
        case "profile":
          setProfile(message.profile);
          return;
        case "haptic":
          haptic(message.style);
          return;
        case "renameResult":
          settleRename(message.requestId, message.error);
          return;
        case "authExpired":
          void signOut().finally(() => setPlayMode(null));
          return;
      }
    },
    [openMenu, signOut, loadingEvent],
  );

  if (!isLoading && !isAuthenticated && mode !== "guest") return <Redirect href="/sign-in" />;

  return (
    <View style={styles.root}>
      <GameView
        ref={game}
        uri={URI}
        origin={ORIGIN}
        onMessage={onMessage}
        onLoadError={onLoadError}
        onRecover={onRecover}
      />
      {loading.phase === "loading" ? (
        <View style={styles.overlay} pointerEvents="none">
          <Image source={CREW} style={styles.loadingCrew} contentFit="contain" />
          <Text style={styles.loadingTitle}>Pet Village</Text>
          <ActivityIndicator color={colors.deep} />
          <Text style={styles.loadingText}>Opening the village gates…</Text>
        </View>
      ) : null}
      {loading.phase === "failed" ? (
        <View style={styles.overlay}>
          <Panel style={styles.errorPanel}>
            <Text style={styles.errorTitle}>Can&apos;t reach the village</Text>
            <Text style={styles.errorBody}>Your pet is safe. Check your connection, then try again.</Text>
            <Button
              label="Try again"
              tone="primary"
              onPress={() => {
                loadingEvent({ type: "retry" });
                game.current?.reload();
              }}
            />
          </Panel>
        </View>
      ) : null}
      <EarlyMenu onMenu={openMenu} />
    </View>
  );
}

const EarlyMenu = memo(function EarlyMenu({ onMenu }: { onMenu: () => void }) {
  const insets = useSafeAreaInsets();
  const profile = useGameProfile();
  if (profile?.petName) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open menu"
      onPress={onMenu}
      hitSlop={8}
      style={({ pressed }) => [styles.menuChip, { top: insets.top + 10, right: insets.right + 12 }, pressed && styles.menuChipPressed]}
    >
      <Text style={styles.menuChipText}>Menu</Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.sky },
  menuChip: { position: "absolute", minHeight: 38, justifyContent: "center", backgroundColor: colors.paper, borderWidth: 2, borderColor: colors.rose, borderRadius: 19, paddingHorizontal: 16 },
  menuChipPressed: { opacity: 0.8 },
  menuChipText: { fontFamily: fonts.strong, fontSize: 15, color: colors.deep },
  overlay: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: colors.sky, padding: 24 },
  loadingCrew: { width: 420, maxWidth: "80%", aspectRatio: 1000 / 420 },
  loadingTitle: { fontFamily: fonts.head, fontSize: 30, color: colors.deep },
  loadingText: { fontFamily: fonts.body, fontSize: 16, color: colors.soft },
  errorPanel: { width: "100%", maxWidth: 400 },
  errorTitle: { fontFamily: fonts.head, fontSize: 22, color: colors.deep, textAlign: "center" },
  errorBody: { fontFamily: fonts.body, fontSize: 16, color: colors.soft, textAlign: "center" },
});
