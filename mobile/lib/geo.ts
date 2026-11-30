import { config } from "./appwrite";

/** Place name from OpenStreetMap Nominatim. Never throws. */
export async function placeName(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&addressdetails=1&accept-language=en&lat=${lat}&lon=${lng}`, {
      headers: { Accept: "application/json", "User-Agent": "Kandid/1.0 (maginfosystems@gmail.com)" },
    });
    if (!res.ok) return null;
    const a = (await res.json())?.address ?? {};
    const parts = [a.road ?? a.pedestrian, a.neighbourhood ?? a.suburb ?? a.hamlet, a.village ?? a.town ?? a.city, a.state_district ?? a.county].filter(Boolean) as string[];
    const u = parts.filter((p, i) => parts.indexOf(p) === i);
    return u.length ? u.join(", ").slice(0, 255) : null;
  } catch {
    return null;
  }
}

export type Constituency = { ac_no: number; ac: string; pc: string };
type Ring = [number, number][];
type Feature = { properties: Constituency; geometry: { type: "Polygon" | "MultiPolygon"; coordinates: Ring[] | Ring[][] } };
let features: Promise<Feature[]> | null = null;

function inRing([x, y]: [number, number], ring: Ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Assembly constituency for a point, using the same open boundaries as the website. */
export async function findConstituency(lat: number, lng: number): Promise<Constituency | null> {
  if (!features) features = fetch(`${config.web}/data/kerala-ac.geojson`).then((r) => r.json()).then((fc) => fc.features).catch(() => { features = null; return []; });
  const pt: [number, number] = [lng, lat];
  for (const f of await features!) {
    const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates as Ring[]] : (f.geometry.coordinates as Ring[][]);
    if (polys.some((rings) => inRing(pt, rings[0]) && !rings.slice(1).some((h) => inRing(pt, h)))) return f.properties;
  }
  return null;
}
