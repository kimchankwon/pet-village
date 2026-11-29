import { useConvexAuth } from "convex/react";
import { Redirect } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { usePlayMode } from "@/lib/play-mode";
import { colors } from "@/theme";

export default function Index() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { mode } = usePlayMode();

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.mint} />
      </View>
    );
  }
  if (isAuthenticated || mode === "guest") return <Redirect href="/play" />;
  return <Redirect href="/sign-in" />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.night },
});
