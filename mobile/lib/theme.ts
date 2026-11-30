import { StyleSheet } from "react-native";

export const c = { brand: "#0f766e", ink: "#0f172a", muted: "#64748b", line: "#e2e8f0", bg: "#f8fafc", card: "#ffffff", red: "#b91c1c", amber: "#b45309", green: "#15803d" };
export const statusColor = { open: c.red, acknowledged: c.amber, fixed: c.green } as const;

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  pad: { padding: 16, gap: 12 },
  h1: { fontSize: 24, fontWeight: "800", color: c.ink },
  meta: { color: c.muted, fontSize: 13 },
  card: { backgroundColor: c.card, borderRadius: 14, borderWidth: 1, borderColor: c.line, overflow: "hidden" },
  photo: { width: "100%", aspectRatio: 4 / 3, backgroundColor: c.line },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  pill: { color: "#fff", fontSize: 12, fontWeight: "700", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: "hidden" },
  btn: { backgroundColor: c.brand, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  ghost: { borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingVertical: 12, alignItems: "center", backgroundColor: c.card },
  ghostText: { color: c.ink, fontWeight: "600" },
  input: { borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 12, fontSize: 16, backgroundColor: c.card, color: c.ink },
  error: { color: c.red },
  chip: { borderWidth: 1, borderColor: c.line, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: c.card },
  chipOn: { borderColor: c.brand, backgroundColor: "#ccfbf1" },
});
