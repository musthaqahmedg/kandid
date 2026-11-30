import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { ID } from "react-native-appwrite";
import { account } from "@/lib/appwrite";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import TopBar from "@/lib/TopBar";

export default function Login() {
  const { c, s } = useTheme();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function sendCode() {
    setBusy(true); setError("");
    try { const t = await account.createEmailToken({ userId: ID.unique(), email: email.trim() }); setUserId(t.userId); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function verify() {
    setBusy(true); setError("");
    try { await account.createSession({ userId: userId!, secret: code.trim() }); await refresh(); router.back(); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  return (
    <View style={s.screen}>
    <TopBar title="Log in" back />
    <ScrollView keyboardShouldPersistTaps="handled" style={s.screen} contentContainerStyle={s.pad}>
      <Text style={s.h1}>Log in</Text>
      {!userId ? (<>
        <Text style={s.meta}>We'll email you a 6-digit code. No password needed.</Text>
        <TextInput style={s.input} placeholderTextColor={c.muted} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
        <Pressable style={[s.btn, busy && { opacity: 0.5 }]} disabled={busy || !email.includes("@")} onPress={sendCode}><Text style={s.btnText}>{busy ? "Sending…" : "Send code"}</Text></Pressable>
      </>) : (<>
        <Text style={s.meta}>Enter the code sent to {email}.</Text>
        <TextInput style={s.input} placeholderTextColor={c.muted} placeholder="123456" keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} value={code} onChangeText={setCode} />
        <Pressable style={[s.btn, busy && { opacity: 0.5 }]} disabled={busy || code.length < 6} onPress={verify}><Text style={s.btnText}>{busy ? "Checking…" : "Log in"}</Text></Pressable>
      </>)}
      {error ? <Text style={s.error}>{error}</Text> : null}
    </ScrollView>
    </View>
  );
}
