import { Platform } from "react-native";

export const colors = {
  sky: "#b9cbf0",
  snow: "#f4f7ff",
  paper: "#fffaf6",
  blush: "#fdeeee",
  line: "#f0dfe4",
  rose: "#f7cac9",
  deep: "#c4456a",
  mist: "#e6ecf8",
  ink: "#4a3a5a",
  soft: "#6f5f82",
  gold: "#ffcf5a",
  leaf: "#2f8463",
  danger: "#c93f3f",
  white: "#ffffff",
  scrim: "rgba(74, 58, 90, 0.42)",
} as const;

export const fonts = {
  head: "Jua_400Regular",
  body: "Nunito_700Bold",
  strong: "Nunito_800ExtraBold",
} as const;

export const shadow = Platform.select({
  web: { boxShadow: "0 6px 18px rgba(74, 58, 90, 0.16)" },
  default: { shadowColor: "#4a3a5a", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.16, shadowRadius: 12, elevation: 6 },
});
