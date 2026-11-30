"use client";

import { Query } from "appwrite";
import { config, tablesDB, type Category, type Report } from "./appwrite";

export const DUPLICATE_RADIUS_M = 30;

/** Open, visible reports of the same category within 30 m: probably the same issue. */
export async function findSimilarNearby(lat: number, lng: number, category: Category): Promise<Report[]> {
  try {
    const res = await tablesDB.listRows({
      databaseId: config.databaseId,
      tableId: config.reportsTableId,
      queries: [
        Query.distanceLessThan("location", [lng, lat], DUPLICATE_RADIUS_M, true),
        Query.equal("category", category),
        Query.notEqual("status", "fixed"),
        Query.equal("hidden", false),
        Query.limit(3),
      ],
    });
    return res.rows as unknown as Report[];
  } catch {
    return [];
  }
}
