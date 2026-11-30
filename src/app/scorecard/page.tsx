"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Query } from "appwrite";
import Header from "../Header";
import { config, tablesDB, type Report } from "@/lib/appwrite";
import { useI18n } from "@/lib/i18n";
import MLA from "@/data/mla-2026.json";

const MLAS = MLA.mla as Record<string, { name: string; party: string }>;
type Sort = "open" | "fastest";

type Row = {
  ac_no: number;
  name: string;
  open: number;
  fixed: number;
  avgDays: number | null; // average days to fix
  oldestOpen: number | null; // days the oldest open issue has waited
};

const days = (a: string, b: string | number) => Math.max(0, (new Date(b).getTime() - new Date(a).getTime()) / 86400000);

/** Group reports by constituency and compute the numbers. */
export function scorecard(reports: Report[], now = Date.now()): Row[] {
  const by = new Map<number, Report[]>();
  for (const r of reports) {
    if (!r.ac_no) continue;
    by.set(r.ac_no, [...(by.get(r.ac_no) ?? []), r]);
  }
  return [...by.entries()].map(([ac_no, rs]) => {
    const fixed = rs.filter((r) => r.status === "fixed" && r.fixed_at);
    const open = rs.filter((r) => r.status !== "fixed");
    return {
      ac_no,
      name: rs.find((r) => r.constituency)?.constituency ?? `#${ac_no}`,
      open: open.length,
      fixed: fixed.length,
      avgDays: fixed.length ? fixed.reduce((s, r) => s + days(r.captured_at, r.fixed_at!), 0) / fixed.length : null,
      oldestOpen: open.length ? Math.max(...open.map((r) => days(r.captured_at, now))) : null,
    };
  });
}

async function loadAll(): Promise<Report[]> {
  const out: Report[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < 20; page++) {
    const queries = [Query.equal("hidden", false), Query.isNotNull("ac_no"), Query.limit(100)];
    if (cursor) queries.push(Query.cursorAfter(cursor));
    const res = await tablesDB.listRows({ databaseId: config.databaseId, tableId: config.reportsTableId, queries });
    out.push(...(res.rows as unknown as Report[]));
    if (res.rows.length < 100) break;
    cursor = res.rows[res.rows.length - 1].$id;
  }
  return out;
}

export default function Scorecard() {
  const { t } = useI18n();
  const [reports, setReports] = useState<Report[] | null>(null);
  const [error, setError] = useState("");
  const [sort, setSort] = useState<Sort>("open");

  useEffect(() => { loadAll().then(setReports).catch((e) => setError(e.message)); }, []);

  const rows = useMemo(() => {
    const r = scorecard(reports ?? []);
    if (sort === "open") return r.sort((a, b) => b.open - a.open || (b.oldestOpen ?? 0) - (a.oldestOpen ?? 0));
    return r.filter((x) => x.avgDays !== null).sort((a, b) => a.avgDays! - b.avgDays! || b.fixed - a.fixed);
  }, [reports, sort]);

  const totals = useMemo(() => {
    const r = reports ?? [];
    const fixed = r.filter((x) => x.status === "fixed").length;
    return { all: r.length, fixed, open: r.length - fixed };
  }, [reports]);

  const fmt = (n: number | null) => (n === null ? "–" : n < 1 ? "<1" : String(Math.round(n)));

  return (
    <>
      <Header />
      <Link href="/" className="meta back">{t("common.allIssues")}</Link>
      <h1 style={{ margin: "8px 0 4px" }}>{t("score.title")}</h1>
      <p className="meta" style={{ marginTop: 0 }}>{t("score.subtitle")}</p>

      {error && <p className="error">{error}</p>}
      {!reports && !error && <p className="meta">{t("common.loading")}</p>}

      {reports && (
        <>
          <div className="stats">
            <div><strong>{totals.all}</strong><span>{t("score.reports")}</span></div>
            <div><strong>{totals.open}</strong><span>{t("status.open")}</span></div>
            <div><strong>{totals.fixed}</strong><span>{t("status.fixed")}</span></div>
          </div>

          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={sort === "open"} className={sort === "open" ? "on" : ""} onClick={() => setSort("open")}>{t("score.mostOpen")}</button>
            <button role="tab" aria-selected={sort === "fastest"} className={sort === "fastest" ? "on" : ""} onClick={() => setSort("fastest")}>{t("score.fastest")}</button>
          </div>

          {rows.length === 0 ? (
            <div className="empty">{t("score.empty")}</div>
          ) : (
            <ol className="board">
              {rows.map((r, i) => (
                <li key={r.ac_no} className="card">
                  <div className="body">
                    <div className="row">
                      <strong>{i + 1}. {r.name}</strong>
                      <span className="meta">No. {r.ac_no}</span>
                    </div>
                    {MLAS[String(r.ac_no)] && <div className="meta">{t("ac.mla", { name: MLAS[String(r.ac_no)].name })}</div>}
                    <div className="board-nums">
                      <span><b>{r.open}</b> {t("status.open")}</span>
                      <span><b>{r.fixed}</b> {t("status.fixed")}</span>
                      <span><b>{fmt(r.avgDays)}</b> {t("score.avgDays")}</span>
                      <span><b>{fmt(r.oldestOpen)}</b> {t("score.oldest")}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
          <p className="hint">{t("score.note")}</p>
        </>
      )}
    </>
  );
}
