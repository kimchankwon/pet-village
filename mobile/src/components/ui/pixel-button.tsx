import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { hapticSelect } from "@/lib/haptics";
import { colors, fonts } from "@/theme";

type Tone = "primary" | "ghost" | "danger" | "light";

const TONES: Record<Tone, { bg: string; border: string; text: string }> = {
  primary: { bg: colors.mintDeep, border: colors.mint, text: colors.mintSoft },
  ghost: { bg: colors.panel, border: colors.line, text: colors.text },
  danger: { bg: colors.danger, border: "#ff9a9a", text: "#2a0b0b" },
  light: { bg: colors.ice, border: "#ffffff", text: colors.night },
};

export function PixelButton({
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
        <View style={styles.wrap}>
          <View style={[styles.shadow, pressed && styles.shadowPressed]} />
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
        </View>
      )}
    </Pressable>
  );
}

const OFFSET = 4;

const styles = StyleSheet.create({
  hit: { alignSelf: "stretch" },
  wrap: { paddingRight: OFFSET, paddingBottom: OFFSET },
  shadow: { position: "absolute", left: OFFSET, top: OFFSET, right: 0, bottom: 0, backgroundColor: "#05080d" },
  shadowPressed: { left: OFFSET / 2, top: OFFSET / 2 },
  face: {
    minHeight: 52,
    borderWidth: 3,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 16,
  },
  facePressed: { transform: [{ translateX: OFFSET / 2 }, { translateY: OFFSET / 2 }] },
  faceDisabled: { opacity: 0.55 },
  label: { fontFamily: fonts.body, fontSize: 26, letterSpacing: 0.5 },
});
