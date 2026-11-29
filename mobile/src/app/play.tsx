import { useAuthActions, useAuthToken } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import { useKeepAwake } from "expo-keep-awake";
import { Redirect, router, useFocusEffect } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import { ActivityIndicator, AppState, BackHandler, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { EmbedSession } from "../../../src/embed/protocol";
import { GameView } from "@/components/game/game-view";
import type { GameToNative, GameViewHandle } from "@/components/game/types";
import { Panel } from "@/components/ui/panel";
import { PixelButton } from "@/components/ui/pixel-button";
import { initialLoading, loadingReducer, scheduleReadyTimeout, startsReload, type LoadingEvent } from "@/lib/game-loading";
import { attachGame, clearProfile, setProfile, settleRename, useGameProfile } from "@/lib/game-session";
import { gameOrigin, gameUrl } from "@/lib/game-url";
import { haptic, hapticSelect } from "@/lib/haptics";
import { setPlayMode, usePlayMode } from "@/lib/play-mode";
import { colors, fonts } from "@/theme";

const URI = gameUrl();
const ORIGIN = gameOrigin();

export default function Play() {
  useKeepAwake();
  const insets = useSafeAreaInsets();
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
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <TopBar left={insets.left} right={insets.right} onMenu={openMenu} />

      <View style={styles.stage}>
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
            <Text style={styles.loadingTitle}>PET VILLAGE</Text>
            <ActivityIndicator color={colors.mint} />
            <Text style={styles.loadingText}>Opening the village gates…</Text>
          </View>
        ) : null}
        {loading.phase === "failed" ? (
          <View style={styles.overlay}>
            <Panel style={styles.errorPanel}>
              <Text style={styles.errorTitle}>Can&apos;t reach the village</Text>
              <Text style={styles.errorBody}>Your pet is safe. Check your connection, then try again.</Text>
              <PixelButton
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
      </View>
    </View>
  );
}

/**
 * The native top bar. It owns the profile subscription so a coin or name
 * change re-renders this row only, not the screen that holds the WebView.
 */
const TopBar = memo(function TopBar({ left, right, onMenu }: { left: number; right: number; onMenu: () => void }) {
  const profile = useGameProfile();
  return (
    <View style={[styles.bar, { paddingLeft: left + 8, paddingRight: right + 8 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open menu"
        onPress={onMenu}
        hitSlop={10}
        style={({ pressed }) => [styles.menuChip, pressed && styles.menuChipPressed]}
      >
        <Text style={styles.menuChipText}>Menu</Text>
      </Pressable>
      <Text style={styles.title} numberOfLines={1}>
        {profile?.petName ? profile.petName : "Pet Village"}
      </Text>
      {/* No pet yet (the adoption screen): coins mean nothing until there is one. */}
      {profile?.petName ? (
        <View style={styles.coins} accessible accessibilityLabel={`${profile.coins} coins`}>
          <View style={styles.coinIcon} />
          <Text style={styles.coinText}>{profile.coins}</Text>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.night },
  bar: { height: 48, flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.night, borderBottomWidth: 2, borderColor: colors.line },
  // 36 tall in a 48 bar; hitSlop takes the tap target past 44 each way.
  menuChip: { minHeight: 36, justifyContent: "center", backgroundColor: colors.mint, borderWidth: 2, borderColor: colors.mintSoft, paddingHorizontal: 14 },
  menuChipPressed: { transform: [{ translateY: 1 }], opacity: 0.85 },
  menuChipText: { fontFamily: fonts.pixel, fontSize: 11, color: colors.mintDeep },
  title: { flex: 1, fontFamily: fonts.pixel, fontSize: 11, color: colors.mint },
  coins: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: colors.panel, borderWidth: 2, borderColor: colors.line },
  coinIcon: { width: 12, height: 12, backgroundColor: colors.coin, borderWidth: 2, borderColor: "#b8901a" },
  coinText: { fontFamily: fonts.body, fontSize: 22, color: colors.coin },
  stage: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", gap: 14, backgroundColor: colors.night, padding: 24 },
  loadingTitle: { fontFamily: fonts.pixel, fontSize: 14, color: colors.mint },
  loadingText: { fontFamily: fonts.body, fontSize: 22, color: colors.muted },
  errorPanel: { width: "100%", maxWidth: 380 },
  errorTitle: { fontFamily: fonts.pixel, fontSize: 12, color: colors.coin, lineHeight: 20 },
  errorBody: { fontFamily: fonts.body, fontSize: 22, color: colors.text },
});
