"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Header from "../Header";
import { account } from "@/lib/appwrite";
import { useUser } from "@/lib/useUser";
import { useI18n } from "@/lib/i18n";

type Msg = { role: "user" | "assistant"; content: string };

export default function Assistant() {
  const { t, lang } = useI18n();
  const { user, loading } = useUser();
  const [reportId, setReportId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setReportId(p.get("report"));
    const ask = p.get("ask");
    if (ask === "letter") setInput(t("bot.letterPrompt"));
  }, [t]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);

  async function send(text?: string) {
    const content = (text ?? input).trim();
    if (!content || busy) return;
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next); setInput(""); setBusy(true); setError("");
    try {
      const { jwt } = await account.createJWT();
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-appwrite-jwt": jwt },
        body: JSON.stringify({ messages: next, lang, reportId }),
      });
      if (!res.ok) throw new Error();
      const { reply } = await res.json();
      setMessages([...next, { role: "assistant", content: reply }]);
    } catch {
      setError(t("bot.error"));
    } finally {
      setBusy(false);
    }
  }

  async function copy(i: number, text: string) {
    try { await navigator.clipboard.writeText(text); setCopied(i); setTimeout(() => setCopied(null), 2000); } catch {}
  }

  const examples = [t("bot.ex1"), t("bot.ex2"), t("bot.ex3")];

  return (
    <>
      <Header />
      <Link href={reportId ? `/r/${reportId}` : "/"} className="meta back">{reportId ? t("bot.backReport") : t("common.allIssues")}</Link>
      <h1 style={{ margin: "8px 0 4px" }}>🤖 {t("bot.title")}</h1>
      <p className="meta" style={{ marginTop: 0 }}>{reportId ? t("bot.aboutReport") : t("bot.subtitle")}</p>

      {loading ? <p className="meta">{t("common.loading")}</p> : !user ? (
        <><p>{t("bot.login")}</p><Link href="/login" className="btn">{t("nav.login")}</Link></>
      ) : (
        <>
          <div className="chat">
            {messages.length === 0 && (
              <div className="chips">
                {(reportId ? [t("bot.letterPrompt"), t("bot.whereFile")] : examples).map((ex) => (
                  <button key={ex} className="chip" onClick={() => send(ex)}>{ex}</button>
                ))}
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`bubble ${m.role}`}>
                <div className="bubble-text">{m.content}</div>
                {m.role === "assistant" && (
                  <button className="linklike tiny" onClick={() => copy(i, m.content)}>{copied === i ? t("share.copied") : t("bot.copy")}</button>
                )}
              </div>
            ))}
            {busy && <div className="bubble assistant"><div className="bubble-text meta">{t("bot.thinking")}</div></div>}
            {error && <p className="error">{error}</p>}
            <div ref={endRef} />
          </div>

          <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <textarea value={input} maxLength={2000} rows={2} placeholder={t("bot.placeholder")} onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
            <button className="btn" disabled={busy || !input.trim()}>{t("bot.send")}</button>
          </form>
          <p className="hint">{t("bot.disclaimer")}</p>
        </>
      )}
    </>
  );
}
