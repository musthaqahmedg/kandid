import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "./theme";

/** Kandid's own header, always below the notch / status bar. */
export default function TopBar({ title, back, right }: { title?: string; back?: boolean; right?: ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 6, paddingBottom: 10, paddingHorizontal: 16, backgroundColor: c.bg, borderBottomWidth: 1, borderBottomColor: c.line, flexDirection: "row", alignItems: "center", gap: 12 }}>
      {back ? (
        <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}>
          <Text style={{ color: c.brand, fontSize: 17, fontWeight: "600" }}>‹ Back</Text>
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        {title ? (
          <Text numberOfLines={1} style={{ color: c.ink, fontSize: 18, fontWeight: "700", textAlign: back ? "center" : "left", marginRight: back ? 56 : 0 }}>{title}</Text>
        ) : (
          <Text style={{ fontSize: 24, fontWeight: "800", letterSpacing: -0.5, color: c.ink }}>Kan<Text style={{ color: c.brand }}>did</Text></Text>
        )}
      </View>
      {right}
    </View>
  );
}
