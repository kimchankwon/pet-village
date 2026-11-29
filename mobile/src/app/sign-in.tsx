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
import { PixelButton } from "@/components/ui/pixel-button";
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

function Village({ small }: { small: boolean }) {
  const penguin = useBob(0);
  const pet = useBob(220);
  const puffle = useBob(440);
  return (
    <View style={[styles.village, small && styles.villageSmall]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.snowGround} />
      <View style={[styles.cast, small && styles.castSmall]}>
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
  const { height } = useWindowDimensions();
  const { isAuthenticated } = useConvexAuth();
  const { signIn } = useAuthActions();
  const googleSignIn = useGoogleSignIn();
  // Three ways in, one button each; the email fields open only when asked for,
  // so every choice fits one iPhone SE screen without scrolling.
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
  const short = height < 700;

  return (
    // The safe-area padding is on the frame, not the scrolling content, so the
    // title can't slide up under the Dynamic Island when the keyboard opens.
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        ref={scrollRef}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="interactive"
        contentContainerStyle={[styles.scroll, { paddingTop: short ? 12 : 24, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.brand} accessibilityRole="header">
          PET VILLAGE
        </Text>
        <Text style={styles.lede}>Walk the snowy village, look after your pet, and play with friends.</Text>

        {/* Smaller once the fields are open, so they and the keyboard both fit. */}
        <Village small={emailOpen || height < 620} />

        {/* Pushes the three buttons to the bottom of a tall screen, where thumbs
            are. The email fields stay up top, clear of the keyboard. */}
        {emailOpen ? null : <View style={styles.spacer} />}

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
              placeholderTextColor={colors.muted}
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
              placeholderTextColor={colors.muted}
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
            <PixelButton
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
            <PixelButton
              label="Continue with Google"
              tone="light"
              busy={busy === "google"}
              disabled={busy !== null}
              onPress={() => void run("google", googleSignIn)}
              icon={<Text style={styles.googleG}>G</Text>}
            />
            <PixelButton
              label="Continue with email"
              disabled={busy !== null}
              onPress={() => {
                setError(null);
                setEmailOpen(true);
              }}
            />
            <PixelButton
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
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.night },
  scroll: { flexGrow: 1, paddingHorizontal: 24, alignItems: "center", gap: 16 },
  brand: { fontFamily: fonts.pixel, fontSize: 22, color: colors.mint, textShadowColor: colors.mintDeep, textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0, marginTop: 8 },
  lede: { fontFamily: fonts.body, fontSize: 22, lineHeight: 24, color: colors.muted, textAlign: "center", maxWidth: 320 },
  village: { width: "100%", maxWidth: 420, height: 170, justifyContent: "flex-end", overflow: "hidden" },
  villageSmall: { height: 112 },
  snowGround: { position: "absolute", left: 0, right: 0, bottom: 0, height: 44, backgroundColor: colors.ice, borderTopWidth: 3, borderColor: "#ffffff" },
  cast: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 6, paddingBottom: 18 },
  // Scaled from the bottom edge so the feet stay on the snow.
  castSmall: { transform: [{ scale: 0.66 }], transformOrigin: "bottom" },
  penguin: { width: 122, height: 116 },
  pet: { width: 66, height: 78 },
  puffle: { width: 62, height: 60 },
  spacer: { flexGrow: 1 },
  hidden: { display: "none" },
  actions: { width: "100%", maxWidth: 420, gap: 12 },
  googleG: { fontFamily: fonts.pixel, fontSize: 16, color: "#4285F4" },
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
  error: { fontFamily: fonts.body, fontSize: 21, lineHeight: 23, color: colors.danger, textAlign: "center" },
  links: { flexDirection: "row", justifyContent: "space-between" },
  // 44pt rows: the links are as easy to hit as the buttons above them.
  link: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
  linkText: { fontFamily: fonts.body, fontSize: 22, color: colors.mintSoft },
  note: { fontFamily: fonts.body, fontSize: 20, color: colors.muted, textAlign: "center" },
});
