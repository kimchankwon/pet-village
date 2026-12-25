import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import Constants from "expo-constants";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PENGUIN_COLOUR_LIST } from "../../../src/embed/penguinColours";
import { Button } from "@/components/ui/button";
import { renameInGame, sendToGame, useGameProfile } from "@/lib/game-session";
import { haptic, hapticSelect } from "@/lib/haptics";
import { visibleMenuView, type MenuView } from "@/lib/menu-view";
import { setPlayMode, usePlayMode } from "@/lib/play-mode";
import { colors, fonts, shadow } from "@/theme";

/** The sheet rises a little as the scrim fades in; still when Reduce Motion is on. */
function useRise() {
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) value.setValue(1);
        else
          Animated.timing(value, {
            toValue: 1,
            duration: 180,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: Platform.OS !== "web",
          }).start();
      });
    return () => {
      cancelled = true;
    };
  }, [value]);
  return value;
}

export default function Menu() {
  const insets = useSafeAreaInsets();
  const profile = useGameProfile();
  const { isAuthenticated } = useConvexAuth();
  const { signOut } = useAuthActions();
  const { mode } = usePlayMode();
  const [chosenView, setView] = useState<MenuView>("root");
  const view = visibleMenuView(chosenView, profile !== null);
  const guest = !isAuthenticated && mode === "guest";
  const rise = useRise();

  useEffect(() => {
    sendToGame({ type: "menu", open: true });
    return () => sendToGame({ type: "menu", open: false });
  }, []);

  // Opened while the village was still loading: the game's listener wasn't
  // there for the first message, so say it again once it reports in.
  const gameReady = profile !== null;
  useEffect(() => {
    if (gameReady) sendToGame({ type: "menu", open: true });
  }, [gameReady]);

  const close = () => (router.canGoBack() ? router.back() : router.replace("/play"));
  const back = () => (view === "root" ? close() : setView("root"));
  const petName = profile?.petName || "your pet";

  return (
    <View style={styles.root}>
      <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel="Close menu" />
      <KeyboardAvoidingView style={styles.dock} behavior={Platform.OS === "ios" ? "padding" : undefined} pointerEvents="box-none">
        <Animated.View
          style={[
            styles.sheet,
            shadow,
            {
              marginLeft: insets.left + 12,
              marginRight: insets.right + 12,
              marginTop: insets.top + 8,
              marginBottom: Math.max(insets.bottom, 8),
            },
            { opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }] },
          ]}
        >
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bounces={false}>
            {view === "root" ? (
              <>
                <Text style={styles.title} accessibilityRole="header">
                  Menu
                </Text>
                <Text style={styles.body}>
                  {!profile ? "Still loading your village…" : guest ? "Guest. Saved on this phone only." : "Saved to your account."}
                </Text>
                <View style={styles.grid}>
                  {!guest ? <Button style={styles.cell} label="Change names" disabled={!profile} onPress={() => setView("names")} /> : null}
                  <Button style={styles.cell} label="Penguin colour" disabled={!profile} onPress={() => setView("colour")} />
                  <Button style={styles.cell} label="Change pet" disabled={!profile} onPress={() => setView("pet")} />
                  <Button
                    style={styles.cell}
                    label={guest ? "Sign in" : "Sign out"}
                    onPress={() => {
                      void (async () => {
                        sendToGame({ type: "background" });
                        if (!guest) await signOut();
                        await setPlayMode(null);
                        router.replace("/sign-in");
                      })();
                    }}
                  />
                </View>
                <Button label="Back to game" tone="primary" onPress={close} />
                <Text style={styles.version}>Pet Village {Constants.expoConfig?.version ?? "1.0.0"}</Text>
              </>
            ) : null}

            {view === "colour" ? (
              <>
                <Text style={styles.title} accessibilityRole="header">
                  Penguin colour
                </Text>
                <View style={styles.swatches}>
                  {PENGUIN_COLOUR_LIST.map((colour) => {
                    const current = colour.id === (profile?.penguinColor ?? "blue");
                    return (
                      <Pressable
                        key={colour.id}
                        accessibilityRole="button"
                        accessibilityLabel={colour.label}
                        accessibilityState={{ selected: current }}
                        onPress={() => {
                          hapticSelect();
                          sendToGame({ type: "penguinColor", id: colour.id });
                          close();
                        }}
                        style={({ pressed }) => [
                          styles.swatch,
                          { backgroundColor: colour.base },
                          current && styles.swatchCurrent,
                          pressed && styles.swatchPressed,
                        ]}
                      >
                        {current ? <Text style={styles.swatchTick}>✓</Text> : null}
                      </Pressable>
                    );
                  })}
                </View>
                <Button label="Back" onPress={back} />
              </>
            ) : null}

            {view === "names" ? (
              <NamesForm
                initialDisplayName={profile?.displayName ?? ""}
                initialPetName={profile?.petName ?? ""}
                onDone={close}
                onBack={back}
              />
            ) : null}

            {view === "pet" ? (
              <>
                <Text style={styles.title} accessibilityRole="header">
                  Change pet?
                </Text>
                <Text style={styles.body}>You&apos;ll choose a new pet and name it. Your coins, house, items and clothes stay.</Text>
                <View style={styles.grid}>
                  <Button
                    style={styles.cell}
                    label="Change pet"
                    tone="danger"
                    onPress={() => {
                      haptic("warning");
                      sendToGame({ type: "changePet" });
                      close();
                    }}
                  />
                  <Button style={styles.cell} label={`Keep ${petName}`} tone="primary" onPress={back} />
                </View>
              </>
            ) : null}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

function NamesForm({
  initialDisplayName,
  initialPetName,
  onDone,
  onBack,
}: {
  initialDisplayName: string;
  initialPetName: string;
  onDone: () => void;
  onBack: () => void;
}) {
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [petName, setPetName] = useState(initialPetName);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const active = useRef(true);
  useEffect(
    () => () => {
      active.current = false;
    },
    [],
  );

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await renameInGame(displayName.trim(), petName.trim());
      if (!active.current) return;
      haptic("success");
      onDone();
    } catch (cause) {
      if (active.current) setError(cause instanceof Error ? cause.message : "Couldn't save. Try again.");
    } finally {
      if (active.current) setSaving(false);
    }
  }

  return (
    <>
      <Text style={styles.title} accessibilityRole="header">
        Change names
      </Text>
      <View style={styles.grid}>
        <View style={styles.cell}>
          <Text style={styles.label}>Your name</Text>
          <TextInput
            style={styles.input}
            value={displayName}
            onChangeText={setDisplayName}
            maxLength={20}
            autoFocus
            autoCorrect={false}
            returnKeyType="next"
            accessibilityLabel="Your name"
          />
        </View>
        <View style={styles.cell}>
          <Text style={styles.label}>Pet&apos;s name</Text>
          <TextInput
            style={styles.input}
            value={petName}
            onChangeText={setPetName}
            maxLength={16}
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={() => void save()}
            accessibilityLabel="Pet's name"
          />
        </View>
      </View>
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <View style={styles.grid}>
        <Button style={styles.cell} label="Back" disabled={saving} onPress={onBack} />
        <Button style={styles.cell} label={saving ? "Saving…" : "Save"} tone="primary" busy={saving} onPress={() => void save()} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.scrim },
  dock: { flex: 1, justifyContent: "center", alignItems: "center" },
  sheet: {
    width: "88%",
    maxWidth: 560,
    flexShrink: 1,
    backgroundColor: colors.paper,
    borderWidth: 2,
    borderColor: colors.rose,
    borderRadius: 28,
  },
  content: { paddingHorizontal: 20, paddingVertical: 16, gap: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  cell: { flexGrow: 1, flexBasis: "46%" },
  title: { fontFamily: fonts.head, fontSize: 24, color: colors.deep, textAlign: "center" },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.soft, textAlign: "center" },
  version: { fontFamily: fonts.body, fontSize: 13, color: colors.soft, textAlign: "center" },
  swatches: { flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "center", paddingVertical: 4 },
  swatch: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 3,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  swatchCurrent: { borderColor: colors.gold, transform: [{ scale: 1.08 }] },
  swatchPressed: { opacity: 0.8 },
  // Colour alone doesn't say "this one": the tick does, on every swatch.
  swatchTick: {
    fontSize: 22,
    fontWeight: "900",
    color: colors.white,
    textShadowColor: colors.ink,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  label: { fontFamily: fonts.body, fontSize: 14, color: colors.soft, marginBottom: 4, marginLeft: 6 },
  input: {
    minHeight: 46,
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: 16,
    backgroundColor: colors.white,
    color: colors.ink,
    fontFamily: fonts.body,
    fontSize: 17,
    paddingHorizontal: 14,
  },
  error: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.danger, textAlign: "center" },
});
