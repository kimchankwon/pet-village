import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, shadow } from "@/theme";

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.panel, shadow, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.paper,
    borderWidth: 2,
    borderColor: colors.rose,
    borderRadius: 26,
    padding: 18,
    gap: 10,
  },
});
