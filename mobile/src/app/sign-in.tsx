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
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useGoogleSignIn } from "@/auth/use-google-sign-in";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { setPlayMode } from "@/lib/play-mode";
import { googleErrorMessage, signInErrorMessage } from "@/lib/sign-in-errors";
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
          Animated.timing(value, { toValue: -5, duration: 620, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== "web" }),
          Animated.timing(value, { toValue: 0, duration: 620, easing: Easing.in(Easing.quad), useNativeDriver: Platform.OS !== "web" }),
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

function Crew() {
  const bob = useBob(0);
  return (
    <Animated.View
      style={[styles.crewBox, { transform: [{ translateY: bob }] }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image source={require("../../assets/images/crew.webp")} style={styles.crew} contentFit="contain" />
    </Animated.View>
  );
}

export default function SignIn() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const sideways = width > height;
  const { isAuthenticated } = useConvexAuth();
  const { signIn } = useAuthActions();
  const googleSignIn = useGoogleSignIn();
  const [emailOpen, setEmailOpen] = useState(false);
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
      const message = cause instanceof Error ? cause.message : null;
      setError(kind === "google" ? googleErrorMessage(message) : signInErrorMessage(message, mode));
    } finally {
      setBusy(null);
    }
  }

  const canSubmit = email.trim().length > 3 && password.length >= 8;
  const submit = () => void run("password", () => signIn("password", { email: email.trim(), password, flow: mode }));

  return (
    // The safe-area padding is on the frame, not the scrolling content, so the
    // title can't slide up under the Dynamic Island when the keyboard opens.
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        ref={scrollRef}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="interactive"
        contentContainerStyle={[
          styles.scroll,
          sideways && styles.scrollSideways,
          { paddingTop: 12, paddingBottom: insets.bottom + 12, paddingLeft: insets.left + 20, paddingRight: insets.right + 20 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.welcome, sideways && styles.half]}>
          <Text style={styles.brand} accessibilityRole="header">
            Pet Village
          </Text>
          <Text style={styles.lede}>Walk the snowy village, look after your pet, and play with friends.</Text>

          <Crew />
        </View>

        <Panel style={[styles.card, sideways && styles.half]}>
          {/* Both groups stay mounted and one is hidden. Taking a filled password
            field off the screen makes iOS ask "Save Password?", which is wrong
            when someone only went back. */}
          <View
            style={[styles.actions, !emailOpen && styles.hidden]}
            accessibilityElementsHidden={!emailOpen}
            importantForAccessibility={emailOpen ? "auto" : "no-hide-descendants"}
          >
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
              placeholderTextColor={colors.soft}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
              accessibilityLabel="Email"
            />
            <TextInput
              ref={passwordRef}
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder={mode === "signUp" ? "Password (8+ characters)" : "Password"}
              placeholderTextColor={colors.soft}
              secureTextEntry
              autoComplete={mode === "signUp" ? "new-password" : "current-password"}
              textContentType={mode === "signUp" ? "newPassword" : "password"}
              returnKeyType="go"
              onFocus={() => {
                passwordFocused.current = true;
                // Arriving from Email, the keyboard is already up and won't
                // announce itself again: scroll Sign in clear of it now.
                if (Keyboard.isVisible()) scrollRef.current?.scrollToEnd({ animated: true });
              }}
              onBlur={() => {
                passwordFocused.current = false;
              }}
              onSubmitEditing={() => canSubmit && submit()}
              accessibilityLabel="Password"
            />
            {error && emailOpen ? (
              <Text style={styles.error} accessibilityRole="alert">
                {error}
              </Text>
            ) : null}
            <Button
              label={mode === "signIn" ? "Sign in" : "Create account"}
              tone="primary"
              busy={busy === "password"}
              disabled={!canSubmit || busy !== null}
              onPress={submit}
            />
            <View style={styles.links}>
              <Pressable
                accessibilityRole="button"
                style={styles.link}
                onPress={() => {
                  setError(null);
                  // iOS offers to save a password when a filled password box
                  // loses focus or leaves the screen. Nobody signed in here, so
                  // empty the box first, while it still has focus, and only
                  // then put the keyboard and the form away.
                  passwordRef.current?.clear();
                  setPassword("");
                  setTimeout(() => {
                    Keyboard.dismiss();
                    setEmailOpen(false);
                  }, 200);
                }}
              >
                <Text style={styles.linkText}>‹ Back</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={styles.link}
                onPress={() => {
                  setError(null);
                  setMode(mode === "signIn" ? "signUp" : "signIn");
                }}
              >
                <Text style={styles.linkText}>{mode === "signIn" ? "Create an account" : "I have an account"}</Text>
              </Pressable>
            </View>
          </View>
          <View
            style={[styles.actions, emailOpen && styles.hidden]}
            accessibilityElementsHidden={emailOpen}
            importantForAccessibility={emailOpen ? "no-hide-descendants" : "auto"}
          >
            {error && !emailOpen ? (
              <Text style={styles.error} accessibilityRole="alert">
                {error}
              </Text>
            ) : null}
            <Button
              label="Continue with Google"
              tone="light"
              busy={busy === "google"}
              disabled={busy !== null}
              onPress={() => void run("google", googleSignIn)}
              icon={<Text style={styles.googleG}>G</Text>}
            />
            <Button
              label="Continue with email"
              disabled={busy !== null}
              onPress={() => {
                setError(null);
                setEmailOpen(true);
              }}
            />
            <Button
              label="Play as guest"
              disabled={busy !== null}
              onPress={() => {
                void setPlayMode("guest");
                router.replace("/play");
              }}
              accessibilityHint="Your village is saved on this phone only"
            />
            <Text style={styles.note}>A guest village stays on this phone.</Text>
          </View>
        </Panel>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.sky },
  scroll: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 18 },
  scrollSideways: { flexDirection: "row" },
  half: { flex: 1, maxWidth: 440 },
  welcome: { width: "100%", alignItems: "center", gap: 4 },
  brand: {
    fontFamily: fonts.head,
    fontSize: 40,
    color: colors.deep,
    textShadowColor: colors.white,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 0,
  },
  lede: { fontFamily: fonts.body, fontSize: 16, lineHeight: 21, color: colors.ink, textAlign: "center", maxWidth: 330 },
  crewBox: { width: "100%", marginTop: 6 },
  crew: { width: "100%", aspectRatio: 1000 / 420 },
  card: { width: "100%", maxWidth: 400 },
  hidden: { display: "none" },
  actions: { width: "100%", gap: 10 },
  googleG: { fontFamily: fonts.head, fontSize: 18, color: "#4285F4" },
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
  links: { flexDirection: "row", justifyContent: "space-between" },
  // 44pt rows: the links are as easy to hit as the buttons above them.
  link: { minHeight: 44, justifyContent: "center", paddingHorizontal: 6 },
  linkText: { fontFamily: fonts.strong, fontSize: 15, color: colors.deep },
  note: { fontFamily: fonts.body, fontSize: 13, color: colors.soft, textAlign: "center" },
});
