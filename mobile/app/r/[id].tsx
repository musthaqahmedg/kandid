import { useEffect, useState } from "react";
import { Image, Linking, Pressable, ScrollView, Share, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ID, Permission, Query, Role } from "react-native-appwrite";
import { ageLabel, categoryLabel, config, photoUrl, tablesDB, type Report } from "@/lib/appwrite";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import TopBar from "@/lib/TopBar";

export default function Detail() {
  const { c, s, status } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [r, setR] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [mine, setMine] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const webUrl = `${config.web}/r/${id}`;

  useEffect(() => {
    tablesDB.getRow({ databaseId: config.databaseId, tableId: config.reportsTableId, rowId: id })
      .then((row) => { setR(row as unknown as Report); setCount((row as unknown as Report).upvote_count); })
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    if (!user) return setMine(null);
    tablesDB.listRows({ databaseId: config.databaseId, tableId: config.upvotesTableId, queries: [Query.equal("report_id", id), Query.equal("user_id", user.$id), Query.limit(1)] })
      .then((res) => setMine(res.rows[0]?.$id ?? null)).catch(() => {});
  }, [id, user]);

  async function toggleUpvote() {
    if (!user) return router.push("/login");
    setBusy(true);
    try {
      if (mine) {
        await tablesDB.deleteRow({ databaseId: config.databaseId, tableId: config.upvotesTableId, rowId: mine });
        setMine(null); setCount((n) => Math.max(0, n - 1));
      } else {
        const row = await tablesDB.createRow({ databaseId: config.databaseId, tableId: config.upvotesTableId, rowId: ID.unique(), data: { report_id: id, user_id: user.$id }, permissions: [Permission.read(Role.any()), Permission.delete(Role.user(user.$id))] });
        setMine(row.$id); setCount((n) => n + 1);
      }
    } catch {} finally { setBusy(false); }
  }

  if (error) return <View style={s.screen}><TopBar title="Issue" back /><View style={s.pad}><Text style={s.error}>{error}</Text></View></View>;
  if (!r) return <View style={s.screen}><TopBar title="Issue" back /><View style={s.pad}><Text style={s.meta}>Loading…</Text></View></View>;
  const [lng, lat] = r.location;
  const isReporter = user?.$id === r.reporter_id;

  return (
    <View style={s.screen}>
    <TopBar title="Issue" back />
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Image source={{ uri: photoUrl(r.photo_id) }} style={[s.photo, { borderRadius: 12 }]} />
      {r.fixed_photo_id ? <><Text style={s.meta}>After</Text><Image source={{ uri: photoUrl(r.fixed_photo_id) }} style={[s.photo, { borderRadius: 12 }]} /></> : null}
      <View style={s.row}>
        <Text style={{ fontWeight: "800", fontSize: 20, color: c.ink }}>{categoryLabel(r.category)}</Text>
        <Text style={[s.pill, { color: status(r.status), borderColor: status(r.status) }]}>{r.status}</Text>
      </View>
      <Text style={{ color: status(r.status), fontWeight: "700" }}>{ageLabel(r)}</Text>
      {r.note ? <Text style={{ color: c.ink, fontSize: 16 }}>{r.note}</Text> : null}
      <Pressable onPress={() => Linking.openURL(`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`)}>
        <Text style={{ color: c.brand }}>📍 {r.address ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`}</Text>
      </Pressable>
      {r.constituency ? <Text style={s.meta}>🏛️ {r.constituency} constituency</Text> : null}

      <Pressable style={[isReporter ? s.ghost : mine ? s.ghost : s.btn, busy && { opacity: 0.5 }]} disabled={busy || isReporter} onPress={toggleUpvote}>
        <Text style={isReporter || mine ? s.ghostText : s.btnText}>👍 {isReporter ? `${count} saw this too` : mine ? `You saw this too · ${count}` : `I saw this too · ${count}`}</Text>
      </Pressable>
      <Pressable style={s.ghost} onPress={() => Share.share({ message: `${categoryLabel(r.category)} — ${ageLabel(r)}${r.address ? ` at ${r.address}` : ""}. See it on Kandid: ${webUrl}` })}>
        <Text style={s.ghostText}>📤 Share</Text>
      </Pressable>
      <Pressable style={s.ghost} onPress={() => Linking.openURL(webUrl)}>
        <Text style={s.ghostText}>Verify fix, file complaint, AI letter → open on web</Text>
      </Pressable>
    </ScrollView>
    </View>
  );
}
