import { useCallback, useEffect, useState } from "react";
import { FlatList, Image, Pressable, RefreshControl, Text, View } from "react-native";
import { Link, router, Stack } from "expo-router";
import { Query } from "react-native-appwrite";
import { ageLabel, categoryLabel, config, photoUrl, tablesDB, type Report } from "@/lib/appwrite";
import { useAuth } from "@/lib/auth";
import { c, s, statusColor } from "@/lib/theme";

export default function Feed() {
  const { user, logout } = useAuth();
  const [reports, setReports] = useState<Report[] | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await tablesDB.listRows({ databaseId: config.databaseId, tableId: config.reportsTableId, queries: [Query.equal("hidden", false), Query.orderDesc("$createdAt"), Query.limit(100)] });
      setReports(res.rows as unknown as Report[]); setError("");
    } catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <View style={s.screen}>
      <Stack.Screen options={{ headerRight: () => (
        <Pressable onPress={() => (user ? logout() : router.push("/login"))}><Text style={{ color: c.brand, fontWeight: "600" }}>{user ? "Log out" : "Log in"}</Text></Pressable>
      ) }} />
      <FlatList
        data={reports ?? []}
        keyExtractor={(r) => r.$id}
        contentContainerStyle={[s.pad, { paddingBottom: 110 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        ListHeaderComponent={<View style={{ gap: 4 }}>
          <Text style={s.h1}>Issues near you</Text>
          <Text style={s.meta}>See it. Report it. Every report stays public until people confirm it's fixed.</Text>
          {error ? <Text style={s.error}>{error}</Text> : null}
          {!reports && !error ? <Text style={s.meta}>Loading…</Text> : null}
        </View>}
        ListEmptyComponent={reports ? <Text style={[s.meta, { textAlign: "center", marginTop: 40 }]}>No reports yet. Be the first!</Text> : undefined}
        renderItem={({ item: r }) => (
          <Link href={`/r/${r.$id}`} asChild>
            <Pressable style={s.card}>
              <Image source={{ uri: photoUrl(r.fixed_photo_id ?? r.photo_id) }} style={s.photo} />
              <View style={{ padding: 12, gap: 4 }}>
                <View style={s.row}>
                  <Text style={{ fontWeight: "700", fontSize: 16, color: c.ink }}>{categoryLabel(r.category)}</Text>
                  <Text style={[s.pill, { backgroundColor: statusColor[r.status] }]}>{r.status}</Text>
                </View>
                <Text style={{ color: statusColor[r.status], fontWeight: "600" }}>{ageLabel(r)}</Text>
                {r.note ? <Text style={{ color: c.ink }} numberOfLines={2}>{r.note}</Text> : null}
                <Text style={s.meta} numberOfLines={1}>📍 {r.address ?? `${r.location[1].toFixed(4)}, ${r.location[0].toFixed(4)}`}</Text>
                <Text style={s.meta}>👍 {r.upvote_count} saw this too</Text>
              </View>
            </Pressable>
          </Link>
        )}
      />
      <Pressable style={[s.btn, { position: "absolute", left: 16, right: 16, bottom: 32 }]} onPress={() => router.push(user ? "/report" : "/login")}>
        <Text style={s.btnText}>📷 Report an issue</Text>
      </Pressable>
    </View>
  );
}
