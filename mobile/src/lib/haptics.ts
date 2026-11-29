import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

import type { HapticStyle } from "../../../src/embed/protocol";

export function hapticSelect() {
  if (Platform.OS === "web") return;
  void Haptics.selectionAsync();
}

export function haptic(style: HapticStyle) {
  if (Platform.OS === "web") return;
  switch (style) {
    case "light":
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      return;
    case "medium":
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      return;
    case "success":
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return;
    case "warning":
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  }
}
