"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Query } from "appwrite";
import Header from "../Header";
import { config, photoUrl, tablesDB, type Report } from "@/lib/appwrite";
import { useUser } from "@/lib/useUser";
import { ageText, agoText, categoryText, statusText, useI18n } from "@/lib/i18n";

export default function MyReports() {
  const { t } = useI18n();
  const { user, loading } = useUser();
  const [reports, setReports] = useState<Report[] | null>(null);

  useEffect(() => {
    if (!user) return;
    tablesDB
      .listRows({
        databaseId: config.databaseId,
        tableId: config.reportsTableId,
        queries: [Query.equal("reporter_id", user.$id), Query.orderDesc("$createdAt"), Query.limit(100)],
      })
      .then((res) => setReports(res.rows as unknown as Report[]))
      .catch(() => setReports([]));
  }, [user]);

  const fixed = reports?.filter((r) => r.status === "fixed").length ?? 0;

  return (
    <>
      <Header />
      <Link href="/" className="meta back">{t("common.allIssues")}</Link>
      <h1 style={{ margin: "8px 0 4px" }}>{t("my.title")}</h1>

      {loading || (user && !reports) ? (
        <p className="meta">{t("common.loading")}</p>
      ) : !user ? (
        <Link href="/login" className="btn">{t("nav.login")}</Link>
      ) : reports!.length === 0 ? (
        <div className="empty">{t("my.empty")}<br /><br /><Link href="/report" className="btn">{t("home.report")}</Link></div>
      ) : (
        <>
          <p className="meta" style={{ marginTop: 0 }}>{t("my.summary", { all: reports!.length, open: reports!.length - fixed, fixed })}</p>
          {reports!.map((r) => (
            <Link key={r.$id} href={`/r/${r.$id}`} className="card my-item">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl(r.fixed_photo_id ?? r.photo_id)} alt="" loading="lazy" />
              <div className="body">
                <div className="row">
                  <strong>{categoryText(t, r.category)}</strong>
                  <span className={`pill ${r.status}`}>{statusText(t, r.status)}</span>
                </div>
                <p className={`age ${r.status}`}>{ageText(t, r)}</p>
                <div className="meta">
                  {agoText(t, r.captured_at)} · 👍 {r.upvote_count} · ✅ {r.fixed_votes ?? 0}
                  {r.hidden && <> · 🚩 {t("my.hidden")}</>}
                </div>
                {r.address && <div className="meta">📍 {r.address}</div>}
              </div>
            </Link>
          ))}
        </>
      )}
    </>
  );
}
