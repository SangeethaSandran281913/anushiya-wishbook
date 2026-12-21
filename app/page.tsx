"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type Wish = { id: string; name: string; link: string; notes: string; created: string; updated: string };
type Tab = "wishes" | "collection" | "letter";

const KEY = "anushiya-wishbook-v1";
const BIRTHDAY = new Date("2027-01-17T00:00:00");
const fmt = (t: string) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : "");

function Bow({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 70" aria-hidden="true">
      <path d="M60 35C40 6 8 2 6 26c-1 20 30 20 54 9z" fill="#eaa0b3" stroke="#c97a92" strokeWidth="1.5" />
      <path d="M60 35C80 6 112 2 114 26c1 20-30 20-54 9z" fill="#eaa0b3" stroke="#c97a92" strokeWidth="1.5" />
      <path d="M22 20c10-6 24-2 34 12M98 20c-10-6-24-2-34 12" stroke="#fff8" strokeWidth="2" fill="none" />
      <path d="M52 40 40 66l12-6 6 8zM68 40l12 26-12-6-6 8z" fill="#d9879d" stroke="#c97a92" strokeWidth="1.5" />
      <ellipse cx="60" cy="35" rx="9" ry="11" fill="#f3b8c7" stroke="#c97a92" strokeWidth="1.5" />
    </svg>
  );
}

function burst(n = 24) {
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    s.className = "fx";
    s.textContent = ["♡", "✦", "✧", "🎀", "🤍"][i % 5];
    s.style.cssText = `left:${Math.random() * 100}vw;bottom:-20px;font-size:${12 + Math.random() * 18}px;color:var(--rose);animation-delay:${Math.random() * 1.2}s`;
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 5000);
  }
}

export default function Home() {
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [entered, setEntered] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [tab, setTab] = useState<Tab>("wishes");
  const [now, setNow] = useState<number | null>(null);
  const [ambient, setAmbient] = useState<{ pearls: number[][]; stars: number[][] }>({ pearls: [], stars: [] });
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", link: "", notes: "" });
  const [formErr, setFormErr] = useState("");
  const [delTarget, setDelTarget] = useState<Wish | null>(null);
  const [storageErr, setStorageErr] = useState(false);
  const formRef = useRef<HTMLDialogElement>(null);
  const delRef = useRef<HTMLDialogElement>(null);

  // load saved wishes + ambient decoration (client only, avoids hydration mismatch)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setWishes(JSON.parse(raw));
    } catch { setStorageErr(true); }
    setLoaded(true);
    setAmbient({
      pearls: Array.from({ length: 14 }, () => [6 + Math.random() * 12, Math.random() * 100, 18 + Math.random() * 22, Math.random() * 30]),
      stars: Array.from({ length: 18 }, () => [Math.random() * 100, Math.random() * 100, 8 + Math.random() * 10, Math.random() * 3]),
    });
    burst(14);
  }, []);

  // countdown
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // sync to Google Sheets (debounced, flushed when leaving the page)
  const pending = useRef<{ wishes: Wish[]; change: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flush = useCallback(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    const body = JSON.stringify(p);
    if (navigator.sendBeacon && navigator.sendBeacon("/api/sync", new Blob([body], { type: "application/json" }))) return;
    fetch("/api/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  }, []);
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") flush(); };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => { document.removeEventListener("visibilitychange", onHide); window.removeEventListener("pagehide", flush); };
  }, [flush]);

  function commit(list: Wish[], change: string) {
    setWishes(list);
    try { localStorage.setItem(KEY, JSON.stringify(list)); setStorageErr(false); } catch { setStorageErr(true); }
    const prev = pending.current?.change;
    pending.current = { wishes: list, change: prev ? `${prev}; ${change}` : change };
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 2500);
  }

  function enter() {
    burst(30);
    setLeaving(true);
    setTimeout(() => { setEntered(true); window.scrollTo(0, 0); }, 750);
  }

  function openAdd() {
    setEditId(null); setForm({ name: "", link: "", notes: "" }); setFormErr("");
    formRef.current?.showModal();
  }
  function openEdit(w: Wish) {
    setEditId(w.id); setForm({ name: w.name, link: w.link, notes: w.notes }); setFormErr("");
    formRef.current?.showModal();
  }
  function save() {
    const name = form.name.trim();
    const link = form.link.trim();
    if (!name) { setFormErr("Please give your wish a name."); return; }
    if (link && !safeUrl(link)) { setFormErr("Links should start with http:// or https://"); return; }
    const t = new Date().toISOString();
    if (editId) {
      commit(wishes.map((w) => (w.id === editId ? { ...w, name, link, notes: form.notes.trim(), updated: t } : w)), `Edited: ${name}`);
    } else {
      commit([...wishes, { id: crypto.randomUUID(), name, link, notes: form.notes.trim(), created: t, updated: t }], `Added: ${name}`);
      burst(18);
    }
    formRef.current?.close();
  }
  function move(i: number, d: number) {
    const j = i + d;
    if (j < 0 || j >= wishes.length) return;
    const l = [...wishes];
    [l[i], l[j]] = [l[j], l[i]];
    commit(l, `Reordered: ${l[j].name}`);
  }
  function confirmDelete() {
    if (delTarget) commit(wishes.filter((w) => w.id !== delTarget.id), `Deleted: ${delTarget.name}`);
    setDelTarget(null);
    delRef.current?.close();
  }

  // countdown parts
  let d = now === null ? 0 : Math.max(0, BIRTHDAY.getTime() - now);
  const parts = ([["Days", 864e5], ["Hours", 36e5], ["Mins", 6e4], ["Secs", 1e3]] as const).map(([l, m]) => {
    const v = Math.floor(d / m); d -= v * m; return [l, String(v).padStart(2, "0")] as const;
  });
  const lastUpdated = wishes.length ? fmt(wishes.reduce((a, w) => (w.updated > a ? w.updated : a), wishes[0].updated)) : "—";

  return (
    <>
      <div aria-hidden="true">
        {ambient.pearls.map(([s, x, dur, delay], i) => (
          <i key={"p" + i} className="pearl" style={{ width: s, height: s, left: `${x}vw`, animationDuration: `${dur}s`, animationDelay: `-${delay}s`, opacity: 0.7 }} />
        ))}
        {ambient.stars.map(([x, y, s, delay], i) => (
          <i key={"s" + i} className="star" style={{ left: `${x}vw`, top: `${y}vh`, fontSize: s, animationDelay: `${delay}s` }}>✦</i>
        ))}
      </div>

      <main>
        {!entered && (
          <div id="landing" className={leaving ? "out" : ""}>
            <div className="invite">
              <Bow className="bow" />
              <div className="garland" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>
              <div className="eyebrow">Anushiya’s Little Wishbook ♡</div>
              <h1 className="script gold">Once Upon a Wishlist...</h1>
              <svg className="cake" viewBox="0 0 150 130" aria-hidden="true">
                <g className="flame"><path d="M75 8c6 8 5 14 0 16-5-2-6-8 0-16z" fill="#f6c766" /></g>
                <rect x="72" y="22" width="6" height="20" rx="3" fill="#f6cdd6" stroke="#d98ea0" />
                <path d="M38 62q0-18 37-18t37 18v22H38z" fill="#fde7ec" stroke="#d98ea0" strokeWidth="1.5" />
                <path d="M38 62q9 12 18 0t19 0 19 0 18 0" fill="#f3b3c2" />
                <path d="M20 112q0-28 55-28t55 28v8H20z" fill="#fff4f0" stroke="#d98ea0" strokeWidth="1.5" />
                <path d="M20 112q10 12 20 0t20 0 20 0 20 0 20 0 10 0" fill="#f3b3c2" />
                <g fill="#fff" stroke="#d9bcb6"><circle cx="48" cy="96" r="4" /><circle cx="75" cy="99" r="4" /><circle cx="102" cy="96" r="4" /></g>
                <path d="M75 70l-9-5v10zm0 0 9-5v10z" fill="#e48aa0" /><circle cx="75" cy="70" r="3" fill="#c79d5b" />
                <rect x="14" y="120" width="122" height="6" rx="3" fill="#c79d5b" />
              </svg>
              <p>Welcome to your little corner of wishes, Princess Anushiya. ♡</p>
              <p style={{ color: "var(--soft)" }}>Thirty looks beautiful on you already! Your birthday is approaching, and every princess deserves a little magic. So tell us, what has your heart been dreaming about?</p>
              <div className="date">17 JANUARY 2027</div>
              <div className="cd" aria-label="Countdown to 17 January 2027">
                {parts.map(([l, v]) => <div key={l}><b>{v}</b><span>{l}</span></div>)}
              </div>
              <button className="btn" onClick={enter}>Enter My Wishbook ♡</button>
            </div>
          </div>
        )}

        {entered && (
          <div id="book">
            <div className="tabs" role="tablist">
              {([["wishes", "Wishes"], ["collection", "Collection"], ["letter", "Letter"]] as const).map(([k, l]) => (
                <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>
              ))}
            </div>

            {tab === "wishes" && (
              <div className="page">
                <h2 className="script gold">Things My Heart Desires ♡</h2>
                <p className="sub">A little collection of things I&apos;m currently dreaming about.</p>
                <button className="btn" onClick={openAdd}>+ Add a Little Wish 🎀</button>
                {storageErr && <p className="err">Your browser isn&apos;t saving wishes (private mode?). They may be lost when you close this page.</p>}
                {!loaded ? (
                  <div className="loader" role="status" aria-label="Loading"><Bow /></div>
                ) : wishes.length === 0 ? (
                  <div className="empty">Your wishbook is waiting for a little magic. Add your first wish, Princess! ♡</div>
                ) : (
                  wishes.map((w, i) => (
                    <div className="wish" key={w.id}>
                      <h3><i>✦</i>{w.name}</h3>
                      {w.notes && <div className="note">{w.notes}</div>}
                      {safeUrl(w.link) && <div><a href={w.link} target="_blank" rel="noopener noreferrer">View link ↗</a></div>}
                      <small>Added {fmt(w.created)}{w.updated !== w.created ? ` · updated ${fmt(w.updated)}` : ""}</small>
                      <div className="acts">
                        <button aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
                        <button aria-label="Move down" onClick={() => move(i, 1)} disabled={i === wishes.length - 1}>↓</button>
                        <button onClick={() => openEdit(w)}>Edit</button>
                        <button onClick={() => { setDelTarget(w); delRef.current?.showModal(); }}>Delete</button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === "collection" && (
              <div className="page">
                <h2 className="script gold">Her Little Collection ✨</h2>
                <div className="stats">
                  <div><b>{wishes.length}</b><span>Wishes added</span></div>
                  <div><b>{wishes.length}</b><span>Still on her list</span></div>
                  <div className="wide"><b style={{ fontSize: "1.6rem" }}>{lastUpdated}</b><span>Last updated</span></div>
                </div>
                {wishes.length > 0 && (
                  <>
                    <p className="sub" style={{ marginTop: 18 }}>Recently added</p>
                    {wishes.slice(-3).reverse().map((w) => <span className="recent" key={w.id}>✦ {w.name}</span>)}
                  </>
                )}
                <p className="quote">“Dream big, wish freely and never stop romanticising your life.”</p>
              </div>
            )}

            {tab === "letter" && (
              <div className="page letter">
                <p><i>To my favourite girl,</i></p>
                <p>May this new chapter bring you everything you&apos;ve been dreaming of, everything you&apos;ve been wishing for and a million little reasons to smile.</p>
                <p>Here&apos;s to another year of being fabulous, making memories and getting spoiled.</p>
                <p className="script gold" style={{ fontSize: "2.4rem", margin: "18px 0 0" }}>With love, always. ♡</p>
                <p className="script gold" style={{ fontSize: "2.6rem", margin: 0 }}>Sangeetha</p>
              </div>
            )}

            <p className="quote">Your dreams deserve a place to live.</p>
            <footer>Made with love, for a princess who deserves the world. ♡</footer>
          </div>
        )}
      </main>

      <dialog ref={formRef} aria-labelledby="ft" onClose={() => setFormErr("")}>
        <h2 id="ft" className="script gold" style={{ fontSize: "2.4rem", margin: 0 }}>{editId ? "Edit Wish" : "A Little Wish"}</h2>
        <label>Item name *<input value={form.name} maxLength={120} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label>Shopping link<input type="url" inputMode="url" placeholder="https://" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} /></label>
        <label>Notes<textarea rows={3} maxLength={600} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
        {formErr && <p className="err" role="alert">{formErr}</p>}
        <div className="row">
          <button className="btn ghost" onClick={() => formRef.current?.close()}>Cancel</button>
          <button className="btn" onClick={save}>Save ♡</button>
        </div>
      </dialog>

      <dialog ref={delRef} aria-labelledby="dt">
        <h2 id="dt" className="script gold" style={{ fontSize: "2.2rem", margin: 0 }}>Remove this wish?</h2>
        <p style={{ color: "var(--soft)" }}>“{delTarget?.name}” will be taken off your wishbook.</p>
        <div className="row">
          <button className="btn ghost" onClick={() => { setDelTarget(null); delRef.current?.close(); }}>Keep it</button>
          <button className="btn" onClick={confirmDelete}>Remove</button>
        </div>
      </dialog>
    </>
  );
}
