import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import Constants from "expo-constants";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PENGUIN_COLOUR_LIST } from "../../../src/embed/penguinColours";
import { Panel } from "@/components/ui/panel";
import { PixelButton } from "@/components/ui/pixel-button";
import { renameInGame, sendToGame, useGameProfile } from "@/lib/game-session";
import { haptic, hapticSelect } from "@/lib/haptics";
import { visibleMenuView, type MenuView } from "@/lib/menu-view";
import { setPlayMode, usePlayMode } from "@/lib/play-mode";
import { colors, fonts } from "@/theme";

export default function Menu() {
  const insets = useSafeAreaInsets();
  const profile = useGameProfile();
  const { isAuthenticated } = useConvexAuth();
  const { signOut } = useAuthActions();
  const { mode } = usePlayMode();
  const [chosenView, setView] = useState<MenuView>("root");
  const view = visibleMenuView(chosenView, profile !== null);
  const guest = !isAuthenticated && mode === "guest";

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

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel="Close menu" />
      <ScrollView
        contentContainerStyle={[styles.center, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        pointerEvents="box-none"
      >
        <Panel style={styles.card}>
          {view === "root" ? (
            <>
              <Text style={styles.title} accessibilityRole="header">
                Menu
              </Text>
              <Text style={styles.body}>
                {profile?.petName || "Your pet"} keeps living while you&apos;re away.{" "}
                {guest ? "Your village is saved on this phone." : "Your village is synced to the cloud."}
              </Text>
              <View style={styles.list}>
                <PixelButton label="Back to game" tone="primary" onPress={close} />
                {!guest ? <PixelButton label="Change names" disabled={!profile} onPress={() => setView("names")} /> : null}
                <PixelButton label="Penguin colour" disabled={!profile} onPress={() => setView("colour")} />
                <PixelButton label="Change pet" disabled={!profile} onPress={() => setView("pet")} />
                {!profile ? <Text style={styles.body}>Your village is still loading.</Text> : null}
                <PixelButton
                  label={guest ? "Sign in to sync" : "Sign out"}
                  tone="danger"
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
              <Text style={styles.version}>v{Constants.expoConfig?.version ?? "1.0.0"}</Text>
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
                    />
                  );
                })}
              </View>
              <PixelButton label="Back" onPress={back} />
            </>
          ) : null}

          {view === "names" ? <NamesForm initialDisplayName={profile?.displayName ?? ""} initialPetName={profile?.petName ?? ""} onDone={close} onBack={back} /> : null}

          {view === "pet" ? (
            <>
              <Text style={styles.title} accessibilityRole="header">
                Change pet?
              </Text>
              <Text style={styles.body}>
                You&apos;ll pick a new pet and name. Your coins, house, inventory, scores, and clothes stay.
              </Text>
              <View style={styles.list}>
                <PixelButton label="Back" onPress={back} />
                <PixelButton
                  label="Change pet"
                  tone="danger"
                  onPress={() => {
                    haptic("warning");
                    sendToGame({ type: "changePet" });
                    close();
                  }}
                />
              </View>
            </>
          ) : null}
        </Panel>
      </ScrollView>
    </KeyboardAvoidingView>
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
  useEffect(() => () => {
    active.current = false;
  }, []);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await renameInGame(displayName.trim(), petName.trim());
      if (!active.current) return;
      haptic("success");
      onDone();
    } catch (cause) {
      if (active.current) setError(cause instanceof Error ? cause.message : "Could not save names");
    } finally {
      if (active.current) setSaving(false);
    }
  }

  return (
    <>
      <Text style={styles.title} accessibilityRole="header">
        Change names
      </Text>
      <Text style={styles.label}>Your player name</Text>
      <TextInput
        style={styles.input}
        value={displayName}
        onChangeText={setDisplayName}
        maxLength={20}
        autoFocus
        autoCorrect={false}
        returnKeyType="next"
        accessibilityLabel="Your player name"
      />
      <Text style={styles.label}>Your pet&apos;s name</Text>
      <TextInput
        style={styles.input}
        value={petName}
        onChangeText={setPetName}
        maxLength={16}
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={() => void save()}
        accessibilityLabel="Your pet's name"
      />
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <View style={styles.list}>
        <PixelButton label="Back" onPress={onBack} />
        <PixelButton label={saving ? "Saving…" : "Save names"} tone="primary" busy={saving} onPress={() => void save()} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.scrim },
  center: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  card: { width: "100%", maxWidth: 400 },
  title: { fontFamily: fonts.pixel, fontSize: 14, color: colors.rose, textAlign: "center", lineHeight: 22 },
  body: { fontFamily: fonts.body, fontSize: 22, color: colors.muted, textAlign: "center" },
  list: { gap: 10 },
  version: { fontFamily: fonts.body, fontSize: 20, color: colors.muted, textAlign: "center" },
  swatches: { flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "center", paddingVertical: 4 },
  swatch: { width: 52, height: 52, borderWidth: 3, borderColor: "#05080d" },
  swatchCurrent: { borderColor: colors.coin, transform: [{ scale: 1.08 }] },
  swatchPressed: { opacity: 0.8 },
  label: { fontFamily: fonts.body, fontSize: 21, color: colors.text },
  input: {
    minHeight: 50,
    borderWidth: 3,
    borderColor: colors.lineSoft,
    backgroundColor: "#161225",
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 24,
    paddingHorizontal: 12,
  },
  error: { fontFamily: fonts.body, fontSize: 21, color: colors.danger },
});
