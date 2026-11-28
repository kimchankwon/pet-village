import { Platform } from "react-native";

export const colors = {
  night: "#0e1a28",
  ground: "#152030",
  panel: "#1a2838",
  panelRaised: "#241f35",
  line: "#2e4258",
  lineSoft: "#3a3352",
  ice: "#d8e6f2",
  text: "#efe8ff",
  muted: "#a89bc4",
  coin: "#ffe066",
  mint: "#7ed6a8",
  mintSoft: "#a8e6cf",
  mintDeep: "#0d3d2a",
  rose: "#ffb3d1",
  danger: "#ff6b6b",
  scrim: "rgba(8, 12, 20, 0.72)",
} as const;

export const fonts = {
  pixel: "PressStart2P_400Regular",
  body: "VT323_400Regular",
} as const;

export const spacing = { half: 2, one: 4, two: 8, three: 12, four: 16, five: 24, six: 32 } as const;

export const shadow = Platform.select({
  web: { boxShadow: "4px 4px 0 #05080d" },
  default: { shadowColor: "#05080d", shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 6 },
});
