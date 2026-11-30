"use client";

import { account, type Category } from "./appwrite";

export type Suggestion = { category: Category; is_issue: boolean; severity: "low" | "medium" | "high"; summary: string };

/** Downscale the (already blurred) photo and ask the AI for a category. Returns null on any failure. */
export async function suggestCategory(canvas: HTMLCanvasElement): Promise<Suggestion | null> {
  try {
    const scale = Math.min(1, 512 / Math.max(canvas.width, canvas.height));
    const small = document.createElement("canvas");
    small.width = Math.round(canvas.width * scale);
    small.height = Math.round(canvas.height * scale);
    small.getContext("2d")!.drawImage(canvas, 0, 0, small.width, small.height);
    const image = small.toDataURL("image/jpeg", 0.7);
    const { jwt } = await account.createJWT();
    const res = await fetch("/api/classify", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-appwrite-jwt": jwt },
      body: JSON.stringify({ image }),
    });
    if (!res.ok) return null;
    return (await res.json()) as Suggestion;
  } catch {
    return null;
  }
}
