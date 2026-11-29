import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import { Image } from "expo-image";
import { Redirect, router } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useGoogleSignIn } from "@/auth/use-google-sign-in";
import { PixelButton } from "@/components/ui/pixel-button";
import { setPlayMode } from "@/lib/play-mode";
import { colors, fonts } from "@/theme";

type Mode = "signIn" | "signUp";

function useBob(delay: number) {
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || cancelled) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(value, { toValue: -8, duration: 420, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== "web" }),
          Animated.timing(value, { toValue: 0, duration: 420, easing: Easing.in(Easing.quad), useNativeDriver: Platform.OS !== "web" }),
          Animated.delay(900),
        ]),
      );
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [delay, value]);
  return value;
}

function Village() {
  const penguin = useBob(0);
  const pet = useBob(220);
  const puffle = useBob(440);
  return (
    <View style={styles.village} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.snowGround} />
      <View style={styles.cast}>
        <Animated.View style={{ transform: [{ translateY: puffle }] }}>
          <Image source={require("../../assets/images/sprites/puffle.png")} style={styles.puffle} contentFit="contain" />
        </Animated.View>
        <Animated.View style={{ transform: [{ translateY: penguin }] }}>
          <Image source={require("../../assets/images/sprites/penguin.png")} style={styles.penguin} contentFit="contain" />
        </Animated.View>
        <Animated.View style={{ transform: [{ translateY: pet }] }}>
          <Image source={require("../../assets/images/sprites/mametchi.png")} style={styles.pet} contentFit="contain" />
        </Animated.View>
      </View>
    </View>
  );
}

export default function SignIn() {
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useConvexAuth();
  const { signIn } = useAuthActions();
  const googleSignIn = useGoogleSignIn();
  const [mode, setMode] = useState<Mode>("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"google" | "password" | null>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const passwordFocused = useRef(false);

  // The ScrollView only scrolls the focused field into view; while typing the
  // password, scroll on to the end so Sign in clears the keyboard too.
  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidShow", () => {
      if (passwordFocused.current) scrollRef.current?.scrollToEnd({ animated: true });
    });
    return () => sub.remove();
  }, []);

  if (isAuthenticated) return <Redirect href="/play" />;

  async function run(kind: "google" | "password", action: () => Promise<unknown>) {
    setError(null);
    setBusy(kind);
    try {
      await action();
      await setPlayMode("account");
    } catch (cause) {
      setError(cause instanceof Error ? friendly(cause.message) : "Sign-in failed. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const canSubmit = email.trim().length > 3 && password.length >= 8;

  return (
    <View style={styles.root}>
      {/* The ScrollView adjusts its own insets for the keyboard and scrolls the
          focused field into view; a KeyboardAvoidingView around it left the
          password field and Sign in under the keyboard. */}
      <ScrollView
        ref={scrollRef}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="interactive"
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.brand} accessibilityRole="header">
          PET VILLAGE
        </Text>
        <Text style={styles.lede}>Walk the snowy village, look after your pet, and play with friends.</Text>

        <Village />

        <View style={styles.actions}>
          <PixelButton
            label="Continue with Google"
            tone="light"
            busy={busy === "google"}
            disabled={busy !== null}
            onPress={() => void run("google", googleSignIn)}
            icon={<Text style={styles.googleG}>G</Text>}
          />

          <View style={styles.divider} accessibilityRole="none">
            <View style={styles.rule} />
            <Text style={styles.dividerText}>or use email</Text>
            <View style={styles.rule} />
          </View>

          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            accessibilityLabel="Email"
          />
          <TextInput
            ref={passwordRef}
            onFocus={() => {
              passwordFocused.current = true;
              if (Keyboard.isVisible()) scrollRef.current?.scrollToEnd({ animated: true });
            }}
            onBlur={() => {
              passwordFocused.current = false;
            }}
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder={mode === "signUp" ? "Password (8+ characters)" : "Password"}
            placeholderTextColor={colors.muted}
            secureTextEntry
            autoComplete={mode === "signUp" ? "new-password" : "current-password"}
            textContentType={mode === "signUp" ? "newPassword" : "password"}
            returnKeyType="go"
            onSubmitEditing={() => canSubmit && void run("password", () => signIn("password", { email: email.trim(), password, flow: mode }))}
            accessibilityLabel="Password"
          />
          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}
          <PixelButton
            label={mode === "signIn" ? "Sign in" : "Create account"}
            tone="primary"
            busy={busy === "password"}
            disabled={!canSubmit || busy !== null}
            onPress={() => void run("password", () => signIn("password", { email: email.trim(), password, flow: mode }))}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setError(null);
              setMode(mode === "signIn" ? "signUp" : "signIn");
            }}
            hitSlop={12}
          >
            <Text style={styles.switch}>
              {mode === "signIn" ? "New here? Create an account" : "Have an account? Sign in"}
            </Text>
          </Pressable>

          <View style={styles.guestBlock}>
            <PixelButton
              label="Play as guest"
              onPress={() => {
                void setPlayMode("guest");
                router.replace("/play");
              }}
              accessibilityHint="Your village is saved on this phone only"
            />
            <Text style={styles.note}>Guests keep their village on this phone. Sign in to sync it everywhere.</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function friendly(message: string): string {
  if (/InvalidSecret|InvalidAccountId|Invalid password/i.test(message)) return "That email and password don't match.";
  if (/already exists/i.test(message)) return "That email already has an account. Sign in instead.";
  if (/network|fetch/i.test(message)) return "Can't reach the village. Check your connection.";
  return "Sign-in failed. Try again.";
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.night },
  scroll: { flexGrow: 1, paddingHorizontal: 24, alignItems: "center", gap: 16 },
  brand: { fontFamily: fonts.pixel, fontSize: 22, color: colors.mint, textShadowColor: colors.mintDeep, textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0, marginTop: 8 },
  lede: { fontFamily: fonts.body, fontSize: 22, color: colors.muted, textAlign: "center", maxWidth: 320 },
  village: { width: "100%", maxWidth: 420, height: 170, justifyContent: "flex-end", overflow: "hidden" },
  snowGround: { position: "absolute", left: 0, right: 0, bottom: 0, height: 44, backgroundColor: colors.ice, borderTopWidth: 3, borderColor: "#ffffff" },
  cast: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 6, paddingBottom: 18 },
  penguin: { width: 122, height: 116 },
  pet: { width: 66, height: 78 },
  puffle: { width: 62, height: 60 },
  actions: { width: "100%", maxWidth: 420, gap: 12 },
  googleG: { fontFamily: fonts.pixel, fontSize: 16, color: "#4285F4" },
  divider: { flexDirection: "row", alignItems: "center", gap: 10, marginVertical: 4 },
  rule: { flex: 1, height: 2, backgroundColor: colors.line },
  dividerText: { fontFamily: fonts.body, fontSize: 20, color: colors.muted },
  input: {
    minHeight: 52,
    borderWidth: 3,
    borderColor: colors.lineSoft,
    backgroundColor: "#161225",
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 24,
    paddingHorizontal: 14,
  },
  error: { fontFamily: fonts.body, fontSize: 21, color: colors.danger },
  switch: { fontFamily: fonts.body, fontSize: 21, color: colors.mintSoft, textAlign: "center", paddingVertical: 4 },
  guestBlock: { marginTop: 12, gap: 8 },
  note: { fontFamily: fonts.body, fontSize: 19, color: colors.muted, textAlign: "center" },
});
