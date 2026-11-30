import { useMemo } from "react";
import { StyleSheet, useColorScheme } from "react-native";

// Same palette as the website (src/app/globals.css)
const light = { bg: "#f6f5f1", card: "#ffffff", ink: "#1c1b18", muted: "#6b675e", line: "#e4e1d8", brand: "#c2410c", brandInk: "#ffffff", open: "#b91c1c", acknowledged: "#b45309", fixed: "#15803d", chipOn: "#ffedd5" };
const dark = { bg: "#141412", card: "#1e1d1a", ink: "#f1efe8", muted: "#a39f94", line: "#2f2d28", brand: "#f97316", brandInk: "#1a0d03", open: "#f87171", acknowledged: "#fbbf24", fixed: "#4ade80", chipOn: "#431407" };
export type Colors = typeof light;

const make = (c: Colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  pad: { padding: 16, gap: 12 },
  h1: { fontSize: 26, fontWeight: "800", color: c.ink, letterSpacing: -0.5 },
  text: { color: c.ink, fontSize: 15, lineHeight: 21 },
  meta: { color: c.muted, fontSize: 13 },
  card: { backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line, overflow: "hidden" },
  photo: { width: "100%", aspectRatio: 4 / 3, backgroundColor: c.line },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  pill: { fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1, overflow: "hidden" },
  btn: { backgroundColor: c.brand, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnText: { color: c.brandInk, fontWeight: "700", fontSize: 16 },
  fab: { position: "absolute", alignSelf: "center", backgroundColor: c.brand, borderRadius: 999, paddingVertical: 15, paddingHorizontal: 28, shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  ghost: { borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingVertical: 12, alignItems: "center", backgroundColor: "transparent" },
  ghostText: { color: c.ink, fontWeight: "600" },
  input: { borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 12, fontSize: 16, backgroundColor: c.card, color: c.ink },
  error: { color: c.open },
  chip: { borderWidth: 1, borderColor: c.line, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: c.card },
  chipOn: { borderColor: c.brand, backgroundColor: c.chipOn },
  link: { color: c.brand, fontWeight: "600" },
});

export function useTheme() {
  const scheme = useColorScheme();
  return useMemo(() => {
    const c = scheme === "dark" ? dark : light;
    return { c, s: make(c), dark: scheme === "dark", status: (st: string) => c[st as "open"] ?? c.muted };
  }, [scheme]);
}
