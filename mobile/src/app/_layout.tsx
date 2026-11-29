import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { PressStart2P_400Regular } from "@expo-google-fonts/press-start-2p";
import { VT323_400Regular } from "@expo-google-fonts/vt323";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { authStorage, convex } from "@/lib/convex";
import { loadPlayMode, usePlayMode } from "@/lib/play-mode";
import { colors, fonts } from "@/theme";

void SplashScreen.preventAutoHideAsync();
void SystemUI.setBackgroundColorAsync(colors.night);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ PressStart2P_400Regular, VT323_400Regular });
  const { loaded } = usePlayMode();

  useEffect(() => {
    void loadPlayMode();
  }, []);

  const ready = (fontsLoaded || fontError !== null) && loaded;
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  if (!convex) {
    return (
      <View style={styles.error}>
        <Text style={styles.errorTitle}>PET VILLAGE</Text>
        <Text style={styles.errorBody}>Set EXPO_PUBLIC_CONVEX_URL to run the app.</Text>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ConvexAuthProvider client={convex} storage={authStorage}>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.night },
              animation: "fade",
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="sign-in" />
            <Stack.Screen name="play" options={{ gestureEnabled: false }} />
            <Stack.Screen
              name="menu"
              options={{ presentation: "transparentModal", animation: "fade", contentStyle: { backgroundColor: "transparent" } }}
            />
          </Stack>
        </ConvexAuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.night },
  error: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.night, padding: 24, gap: 12 },
  errorTitle: { fontFamily: fonts.pixel, color: colors.mint, fontSize: 16 },
  errorBody: { fontFamily: fonts.body, color: colors.muted, fontSize: 22, textAlign: "center" },
});
