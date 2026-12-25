import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { hapticSelect } from "@/lib/haptics";
import { colors, fonts } from "@/theme";

type Tone = "primary" | "ghost" | "danger" | "light";

const TONES: Record<Tone, { bg: string; border: string; text: string }> = {
  primary: { bg: colors.deep, border: colors.deep, text: colors.white },
  ghost: { bg: colors.blush, border: colors.rose, text: colors.deep },
  danger: { bg: colors.danger, border: colors.danger, text: colors.white },
  light: { bg: colors.white, border: colors.line, text: colors.ink },
};

export function Button({
  label,
  onPress,
  tone = "ghost",
  disabled,
  busy,
  icon,
  style,
  accessibilityHint,
}: {
  label: string;
  onPress: () => void;
  tone?: Tone;
  disabled?: boolean;
  busy?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}) {
  const t = TONES[tone];
  const inactive = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={() => {
        hapticSelect();
        onPress();
      }}
      style={[styles.hit, style]}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.face,
            { backgroundColor: t.bg, borderColor: t.border },
            pressed && styles.facePressed,
            inactive && styles.faceDisabled,
          ]}
        >
          {busy ? <ActivityIndicator color={t.text} /> : icon}
          <Text style={[styles.label, { color: t.text }]} numberOfLines={1}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: { alignSelf: "stretch" },
  face: {
    minHeight: 46,
    borderWidth: 2,
    borderRadius: 23,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 18,
  },
  facePressed: { transform: [{ scale: 0.97 }], opacity: 0.88 },
  faceDisabled: { opacity: 0.5 },
  label: { fontFamily: fonts.strong, fontSize: 17 },
});
