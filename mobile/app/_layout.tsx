import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "@/lib/auth";

export default function Layout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerTintColor: "#0f766e", contentStyle: { backgroundColor: "#f8fafc" } }}>
        <Stack.Screen name="index" options={{ title: "Kandid" }} />
        <Stack.Screen name="report" options={{ title: "Report an issue" }} />
        <Stack.Screen name="login" options={{ title: "Log in", presentation: "modal" }} />
        <Stack.Screen name="r/[id]" options={{ title: "Issue" }} />
      </Stack>
    </AuthProvider>
  );
}
