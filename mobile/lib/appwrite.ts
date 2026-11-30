import "react-native-url-polyfill/auto";
import { Client, Account, TablesDB, Storage } from "react-native-appwrite";

export const config = {
  endpoint: "https://sgp.cloud.appwrite.io/v1",
  projectId: "6ae438bd00244ec90e73",
  databaseId: "kandid",
  reportsTableId: "reports",
  upvotesTableId: "upvotes",
  photosBucketId: "report-photos",
  web: "https://kandid-vert.vercel.app",
};

export const client = new Client().setEndpoint(config.endpoint).setProject(config.projectId).setPlatform("com.maginfosystems.kandid");
export const account = new Account(client);
export const tablesDB = new TablesDB(client);
export const storage = new Storage(client);

export const CATEGORIES = [
  { value: "road", label: "Road / pothole", icon: "🕳️" },
  { value: "garbage", label: "Garbage", icon: "🗑️" },
  { value: "water", label: "Water leak", icon: "💧" },
  { value: "streetlight", label: "Streetlight", icon: "💡" },
  { value: "drainage", label: "Drainage", icon: "🌊" },
  { value: "other", label: "Other", icon: "📌" },
] as const;

export type Report = {
  $id: string;
  photo_id: string;
  fixed_photo_id?: string | null;
  category: string;
  note?: string | null;
  location: [number, number];
  address?: string | null;
  status: "open" | "acknowledged" | "fixed";
  upvote_count: number;
  reporter_id: string;
  captured_at: string;
  fixed_at?: string | null;
  constituency?: string | null;
  ac_no?: number | null;
};

export const photoUrl = (id: string) =>
  `${config.endpoint}/storage/buckets/${config.photosBucketId}/files/${id}/view?project=${config.projectId}`;

export const categoryLabel = (c: string) => {
  const x = CATEGORIES.find((k) => k.value === c);
  return x ? `${x.icon} ${x.label}` : c;
};

const DAY = 86400000;
export function ageLabel(r: Report) {
  if (r.status === "fixed" && r.fixed_at) {
    const d = Math.max(0, Math.round((+new Date(r.fixed_at) - +new Date(r.captured_at)) / DAY));
    return `Fixed in ${d} day${d === 1 ? "" : "s"}`;
  }
  const d = Math.floor((Date.now() - +new Date(r.captured_at)) / DAY);
  return d < 1 ? "Reported today" : `Open for ${d} day${d === 1 ? "" : "s"}`;
}
