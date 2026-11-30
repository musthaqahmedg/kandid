import { getVercelOidcToken } from "@vercel/oidc";

export const runtime = "nodejs";

const CATEGORIES = ["road", "garbage", "water", "streetlight", "drainage", "other"] as const;
const MODEL = "google/gemini-2.5-flash-lite";
const MAX_IMAGE_BYTES = 400_000; // the app sends a ~512px JPEG

const PROMPT = `You look at a photo taken by a citizen in Kerala, India, for a civic-issue reporting app.
Reply with ONLY a JSON object, no other text:
{"category": one of ${JSON.stringify(CATEGORIES)}, "is_issue": true|false, "severity": "low"|"medium"|"high", "summary": "max 12 words, factual, no people's names"}
- road: potholes, broken or damaged road, missing slabs
- garbage: dumped waste, overflowing bins, litter heaps
- water: pipe leaks, burst mains, stagnant drinking-water spills
- streetlight: broken or non-working street lights or poles
- drainage: blocked or overflowing drains, open gutters, waterlogging
- other: any other public civic problem
Set is_issue to false if the photo does not show a public civic problem.`;

/** Only signed-in Kandid users may use this (protects the AI budget). */
async function isSignedIn(jwt: string | null) {
  if (!jwt) return false;
  const res = await fetch("https://sgp.cloud.appwrite.io/v1/account", {
    headers: { "X-Appwrite-Project": "6ae438bd00244ec90e73", "X-Appwrite-JWT": jwt },
    cache: "no-store",
  });
  return res.ok;
}

export async function POST(req: Request) {
  try {
    if (!(await isSignedIn(req.headers.get("x-appwrite-jwt")))) return Response.json({ error: "login required" }, { status: 401 });

    const { image } = (await req.json()) as { image?: string };
    if (!image?.startsWith("data:image/jpeg;base64,") || image.length > MAX_IMAGE_BYTES * 1.4) {
      return Response.json({ error: "bad image" }, { status: 400 });
    }

    const apiKey = process.env.AI_GATEWAY_API_KEY ?? (await getVercelOidcToken());
    const ai = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0,
        max_tokens: 120,
        messages: [{ role: "user", content: [{ type: "text", text: PROMPT }, { type: "image_url", image_url: { url: image } }] }],
      }),
    });
    if (!ai.ok) return Response.json({ error: "ai unavailable" }, { status: 503 });

    const data = await ai.json();
    const text: string = data?.choices?.[0]?.message?.content ?? "";
    const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    const category = CATEGORIES.includes(json.category) ? json.category : "other";
    return Response.json({
      category,
      is_issue: json.is_issue !== false,
      severity: ["low", "medium", "high"].includes(json.severity) ? json.severity : "medium",
      summary: String(json.summary ?? "").slice(0, 120),
    });
  } catch {
    return Response.json({ error: "ai unavailable" }, { status: 503 });
  }
}
