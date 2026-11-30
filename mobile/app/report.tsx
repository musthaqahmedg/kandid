import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { ID, Permission, Role } from "react-native-appwrite";
import { CATEGORIES, config, storage, tablesDB } from "@/lib/appwrite";
import { useAuth } from "@/lib/auth";
import { findConstituency, placeName, type Constituency } from "@/lib/geo";
import { useTheme } from "@/lib/theme";
import TopBar from "@/lib/TopBar";

type Fix = { lat: number; lng: number; accuracy: number };

export default function NewReport() {
  const { c, s } = useTheme();
  const { user } = useAuth();
  const [photo, setPhoto] = useState<{ uri: string; size: number } | null>(null);
  const [capturedAt, setCapturedAt] = useState("");
  const [fix, setFix] = useState<Fix | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [ac, setAc] = useState<Constituency | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { if (!user) router.replace("/login"); }, [user]);

  async function takePhoto() {
    setError("");
    const cam = await ImagePicker.requestCameraPermissionsAsync();
    if (!cam.granted) return setError("Camera permission is needed to take a live photo.");
    const loc = await Location.requestForegroundPermissionsAsync();
    if (!loc.granted) return setError("Location permission is needed so others can find the issue.");

    const shot = await ImagePicker.launchCameraAsync({ mediaTypes: "images", quality: 1, exif: false });
    if (shot.canceled) return;
    setCapturedAt(new Date().toISOString());
    setStatus("Getting your location…");
    const small = await manipulateAsync(shot.assets[0].uri, [{ resize: { width: 1600 } }], { compress: 0.7, format: SaveFormat.JPEG });
    const info = await fetch(small.uri).then((r) => r.blob()).catch(() => null);
    setPhoto({ uri: small.uri, size: info?.size ?? 300000 });
    try {
      const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const f = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy ?? 0 };
      setFix(f); setStatus("Finding the place…");
      const [place, cons] = await Promise.all([placeName(f.lat, f.lng), findConstituency(f.lat, f.lng)]);
      setAddress(place); setAc(cons); setStatus("");
    } catch { setStatus(""); setError("Couldn't get your location. Turn on Location and try again."); }
  }

  async function post() {
    if (!user || !photo || !fix || !category) return;
    setBusy(true); setError("");
    try {
      const file = await storage.createFile({
        bucketId: config.photosBucketId, fileId: ID.unique(),
        file: { name: "photo.jpg", type: "image/jpeg", size: photo.size, uri: photo.uri },
        permissions: [Permission.read(Role.any()), Permission.delete(Role.user(user.$id))],
      });
      const row = await tablesDB.createRow({
        databaseId: config.databaseId, tableId: config.reportsTableId, rowId: ID.unique(),
        data: {
          photo_id: file.$id, category, note: note.trim() || null,
          location: [fix.lng, fix.lat], gps_accuracy: Math.round(fix.accuracy), address,
          ac_no: ac?.ac_no ?? null, constituency: ac?.ac ?? null, lok_sabha: ac?.pc ?? null,
          pin_adjusted: false, reporter_id: user.$id, captured_at: capturedAt,
        },
        permissions: [Permission.read(Role.any()), Permission.delete(Role.user(user.$id))],
      });
      router.replace(`/r/${row.$id}`);
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  return (
    <View style={s.screen}>
    <TopBar title="Report an issue" back />
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      {!photo ? (<>
        <Text style={s.meta}>Take a live photo at the spot. Your location and time are added automatically. Please avoid faces and number plates.</Text>
        <Pressable style={s.btn} onPress={takePhoto}><Text style={s.btnText}>📷 Take photo</Text></Pressable>
      </>) : (<>
        <Image source={{ uri: photo.uri }} style={[s.photo, { borderRadius: 12 }]} />
        <Pressable style={s.ghost} onPress={takePhoto}><Text style={s.ghostText}>Retake</Text></Pressable>
        {status ? <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}><ActivityIndicator /><Text style={s.meta}>{status}</Text></View> : null}
        {fix ? <View style={{ gap: 2 }}>
          <Text style={{ color: c.ink }}>📍 {address ?? `${fix.lat.toFixed(5)}, ${fix.lng.toFixed(5)}`}</Text>
          <Text style={s.meta}>Accuracy ±{Math.round(fix.accuracy)} m{ac ? ` · ${ac.ac} constituency` : ""}</Text>
        </View> : null}
        <Text style={{ fontWeight: "700", color: c.ink }}>What is it?</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {CATEGORIES.map((k) => (
            <Pressable key={k.value} style={[s.chip, category === k.value && s.chipOn]} onPress={() => setCategory(k.value)}>
              <Text style={{ color: c.ink }}>{k.icon} {k.label}</Text>
            </Pressable>
          ))}
        </View>
        <TextInput style={[s.input, { minHeight: 80 }]} multiline maxLength={500} placeholderTextColor={c.muted} placeholder="Add a note (optional)" value={note} onChangeText={setNote} />
        <Pressable style={[s.btn, (busy || !fix || !category) && { opacity: 0.5 }]} disabled={busy || !fix || !category} onPress={post}>
          <Text style={s.btnText}>{busy ? "Posting…" : "Post report"}</Text>
        </Pressable>
      </>)}
      {error ? <Text style={s.error}>{error}</Text> : null}
    </ScrollView>
    </View>
  );
}
