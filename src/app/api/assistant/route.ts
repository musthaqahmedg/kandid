import { getVercelOidcToken } from "@vercel/oidc";
import MLA from "@/data/mla-2026.json";

export const runtime = "nodejs";

const MODEL = "google/gemini-2.5-flash-lite";
const APPWRITE = "https://sgp.cloud.appwrite.io/v1";
const PROJECT = "6ae438bd00244ec90e73";
const MLAS = MLA.mla as Record<string, { name: string; party: string }>;

type Msg = { role: "user" | "assistant"; content: string };

const SYSTEM = `You are "Kandid Assistant", a helpful guide inside Kandid, a citizen app for reporting civic problems in Kerala, India (made by MAG Infosystems, not a government service).
Help people report and follow up on civic issues: potholes and damaged roads, garbage, water leaks, streetlights, drainage.

How Kandid works (explain when useful):
- Report: take a live photo at the spot; location, time, place name, assembly constituency and MLA are added automatically; faces are blurred on the phone; AI suggests a category.
- Others tap "I saw this too". "Make it count" lets people share on WhatsApp/X and copy a ready-made complaint.
- An issue closes only when the reporter or 3 people within 200 m confirm with an "after" photo; it reopens if people say it's still broken.
- The Constituency scorecard ranks constituencies by open issues and fix speed.

Where to file officially (only these links may be given):
- State (PWD) roads: PWD 4U app (Android: https://play.google.com/store/apps/details?id=com.iroads.pwd.pwd4u , iPhone: https://apps.apple.com/in/app/pwd4u/id1571504236).
- Local roads, garbage, drainage, streetlights, other local issues: the panchayat/municipality via K-SMART (https://ksmart.lsgkerala.gov.in/), under PGR & Complaints.
- If nothing happens: the Chief Minister's Public Grievance Redressal Cell (https://complaints.cmo.kerala.gov.in/).
- Drinking-water pipe leaks are usually handled by the Kerala Water Authority; electric poles/lines by KSEB. Do not invent phone numbers or links; tell people to check the office's official website.

Rules:
- Reply in the user's language (English or Malayalam), short and practical. Use simple words.
- When asked to write a complaint or letter, write a polite, formal, factual letter (subject, To, body, place/date line) using only the report details given; leave clearly marked blanks like [Your name] for missing details.
- Stay strictly neutral about parties and politicians. Never accuse named people; describe facts (what, where, since when).
- If you are not sure, say so. Do not give legal advice; suggest a lawyer for legal questions.
- Politely decline topics unrelated to civic issues and Kandid.`;

async function isSignedIn(jwt: string | null) {
  if (!jwt) return false;
  const res = await fetch(`${APPWRITE}/account`, { headers: { "X-Appwrite-Project": PROJECT, "X-Appwrite-JWT": jwt }, cache: "no-store" });
  return res.ok;
}

/** Public facts about one report, to ground letters and answers. */
async function reportContext(id: string) {
  if (!/^[A-Za-z0-9._-]{1,36}$/.test(id)) return null;
  const res = await fetch(`${APPWRITE}/tablesdb/kandid/tables/reports/rows/${id}`, { headers: { "X-Appwrite-Project": PROJECT }, cache: "no-store" });
  if (!res.ok) return null;
  const r = await res.json();
  if (r.hidden) return null;
  const days = Math.floor((Date.now() - new Date(r.captured_at).getTime()) / 86400000);
  const mla = r.ac_no ? MLAS[String(r.ac_no)] : null;
  return [
    `Report details (from Kandid):`,
    `- Category: ${r.category}; status: ${r.status}; reported ${days} day(s) ago (${String(r.captured_at).slice(0, 10)})`,
    r.address ? `- Place: ${r.address}` : null,
    `- GPS: ${r.location?.[1]}, ${r.location?.[0]}`,
    r.constituency ? `- Assembly constituency: ${r.constituency} (No. ${r.ac_no})${mla ? `, MLA: ${mla.name}` : ""}` : null,
    r.note ? `- Reporter's note: ${String(r.note).slice(0, 500)}` : null,
    `- ${r.upvote_count ?? 0} other people confirmed seeing it`,
    `- Photo and live status: https://kandid-vert.vercel.app/r/${r.$id}`,
  ].filter(Boolean).join("\n");
}

export async function POST(req: Request) {
  try {
    if (!(await isSignedIn(req.headers.get("x-appwrite-jwt")))) return Response.json({ error: "login required" }, { status: 401 });
    const body = (await req.json()) as { messages?: Msg[]; lang?: string; reportId?: string };
    const messages = (body.messages ?? [])
      .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
    if (!messages.length || messages[messages.length - 1].role !== "user") return Response.json({ error: "bad request" }, { status: 400 });

    const context = body.reportId ? await reportContext(body.reportId) : null;
    const system = [SYSTEM, `The app is currently shown in ${body.lang === "ml" ? "Malayalam" : "English"}.`, context].filter(Boolean).join("\n\n");

    const apiKey = process.env.AI_GATEWAY_API_KEY ?? (await getVercelOidcToken());
    const ai = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, temperature: 0.3, max_tokens: 700, messages: [{ role: "system", content: system }, ...messages] }),
    });
    if (!ai.ok) return Response.json({ error: "ai unavailable" }, { status: 503 });
    const data = await ai.json();
    const reply: string = data?.choices?.[0]?.message?.content ?? "";
    return Response.json({ reply: reply.trim() || "…" });
  } catch {
    return Response.json({ error: "ai unavailable" }, { status: 503 });
  }
}
