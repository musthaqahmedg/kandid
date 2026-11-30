import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Text } from "react-native";
import { AuthProvider } from "@/lib/auth";
import { useTheme } from "@/lib/theme";

function Logo() {
  const { c } = useTheme();
  return <Text style={{ fontSize: 22, fontWeight: "800", letterSpacing: -0.5, color: c.ink }}>Kan<Text style={{ color: c.brand }}>did</Text></Text>;
}

export default function Layout() {
  const { c, dark } = useTheme();
  return (
    <AuthProvider>
      <StatusBar style={dark ? "light" : "dark"} />
      <Stack screenOptions={{
        headerTintColor: c.brand,
        headerStyle: { backgroundColor: c.bg },
        headerTitleStyle: { color: c.ink, fontWeight: "700" },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: c.bg },
      }}>
        <Stack.Screen name="index" options={{ headerTitle: () => <Logo />, title: "Kandid" }} />
        <Stack.Screen name="report" options={{ title: "Report an issue" }} />
        <Stack.Screen name="login" options={{ title: "Log in", presentation: "modal" }} />
        <Stack.Screen name="r/[id]" options={{ title: "Issue", headerBackTitle: "Back" }} />
      </Stack>
    </AuthProvider>
  );
}
