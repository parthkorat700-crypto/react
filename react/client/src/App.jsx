import React, { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { ShieldCheck, LockKeyhole, Copy, RefreshCw, LogOut, Save, Sparkles } from "lucide-react";

const supabase = import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
  ? createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY) : null;
const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const defaults = { length: 16, include_uppercase: true, include_lowercase: true, include_numbers: true, include_symbols: true };

function analyze(password) {
  if (!password) return { score: 0, label: "Not entered", tips: ["Enter a password to analyze it."] };
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  if (/(.)\1{2,}/.test(password)) score--;
  if (/password|123456|qwerty|admin/i.test(password)) score -= 2;
  score = Math.max(0, Math.min(5, score));
  const label = score <= 1 ? "Weak" : score <= 2 ? "Fair" : score <= 3 ? "Good" : score <= 4 ? "Strong" : "Very strong";
  const tips = [];
  if (password.length < 12) tips.push("Use at least 12 characters.");
  if (!/[A-Z]/.test(password)) tips.push("Add an uppercase letter.");
  if (!/[a-z]/.test(password)) tips.push("Add a lowercase letter.");
  if (!/[0-9]/.test(password)) tips.push("Add a number.");
  if (!/[^A-Za-z0-9]/.test(password)) tips.push("Add a symbol.");
  if (!tips.length) tips.push("Good work. Use a unique password for every account.");
  return { score, label, tips };
}

function secureGenerate(p) {
  const sets = [];
  if (p.include_uppercase) sets.push("ABCDEFGHJKLMNPQRSTUVWXYZ");
  if (p.include_lowercase) sets.push("abcdefghijkmnopqrstuvwxyz");
  if (p.include_numbers) sets.push("23456789");
  if (p.include_symbols) sets.push("!@#$%^&*()-_=+[]{};:,.?");
  if (!sets.length) throw new Error("Select at least one character type.");
  const all = sets.join("");
  const randomIndex = (max) => {
    const limit = Math.floor(256 / max) * max;
    const bytes = new Uint8Array(1);
    let value;
    do { crypto.getRandomValues(bytes); value = bytes[0]; } while (value >= limit);
    return value % max;
  };
  const chars = sets.map(s => s[randomIndex(s.length)]);
  while (chars.length < p.length) chars.push(all[randomIndex(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

export default function App() {
  const [password, setPassword] = useState("");
  const [prefs, setPrefs] = useState(defaults);
  const [generated, setGenerated] = useState("");
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const result = useMemo(() => analyze(password), [password]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => listener.subscription.unsubscribe();
  }, []);

  async function authenticate(mode) {
    if (!supabase) return setMessage("Add Supabase URL and anon key to client/.env first.");
    setBusy(true); setMessage("");
    const fn = mode === "signup" ? supabase.auth.signUp : supabase.auth.signInWithPassword;
    const { data, error } = await fn({ email, password: authPassword });
    setBusy(false);
    setMessage(error ? error.message : (mode === "signup" && !data.session ? "Account created. Check your email to confirm, then sign in." : "Signed in successfully."));
    if (data.session) setSession(data.session);
  }

  async function savePreferences() {
    if (!session) return setMessage("Sign in to save your generator preferences.");
    setBusy(true);
    try {
      const response = await fetch(`${API}/api/preferences`, {
        method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify(prefs)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save preferences.");
      setMessage("Generator preferences saved to Supabase.");
    } catch (e) { setMessage(e.message); }
    setBusy(false);
  }

  async function loadPreferences(s) {
    try {
      const r = await fetch(`${API}/api/preferences`, { headers: { Authorization: `Bearer ${s.access_token}` } });
      const d = await r.json();
      if (r.ok && d.preferences) setPrefs({
        length: d.preferences.length, include_uppercase: d.preferences.include_uppercase,
        include_lowercase: d.preferences.include_lowercase, include_numbers: d.preferences.include_numbers,
        include_symbols: d.preferences.include_symbols
      });
    } catch { /* API may not be configured yet */ }
  }
  useEffect(() => { if (session) loadPreferences(session); }, [session]);

  async function logout() { await supabase?.auth.signOut(); setSession(null); setMessage("Signed out."); }
  async function copy(value) { if (!value) return; await navigator.clipboard.writeText(value); setMessage("Copied to clipboard."); }
  function generate() { try { setGenerated(secureGenerate(prefs)); setMessage(""); } catch (e) { setMessage(e.message); } }

  return <main className="shell">
    <header className="top"><div className="brand"><span className="logo"><ShieldCheck size={25}/></span><div><b>SecurePass</b><small>Password Security Analyzer</small></div></div>
      {session ? <button className="ghost" onClick={logout}><LogOut size={16}/> Sign out</button> : <span className="tag">React · Express · Supabase</span>}
    </header>
    <section className="hero"><div className="eyebrow"><Sparkles size={15}/> PASSWORD PROTECTION TOOL</div><h1>Make every password<br/><em>stronger and safer.</em></h1><p>Analyze password strength and create secure passwords with practical security guidance.</p></section>
    <div className="columns">
      <section className="panel"><div className="panel-title"><div><span className="step">01 / ANALYZE</span><h2>Password strength</h2></div><LockKeyhole/></div>
        <label className="field-label">Enter a password</label><input className="text-input" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Type a password to test"/>
        <div className="strength"><div><b>{result.label}</b><span>{password ? `${result.score}/5 strength score` : "Waiting for input"}</span></div><div className="bars">{[1,2,3,4,5].map(n=><i key={n} className={n<=result.score && password ? "filled":""}/>)}</div></div>
        <div className="tips"><h3>Security recommendations</h3>{result.tips.map(t=><p key={t}><span>✓</span>{t}</p>)}</div>
        <p className="privacy">Your password is analyzed locally in this browser and is not sent to the server.</p>
      </section>
      <section className="panel"><div className="panel-title"><div><span className="step">02 / GENERATE</span><h2>Password generator</h2></div><RefreshCw/></div>
        <label className="field-label">Password length <b>{prefs.length}</b></label><input className="range" type="range" min="8" max="32" value={prefs.length} onChange={e=>setPrefs({...prefs,length:Number(e.target.value)})}/>
        <div className="checks">{[["include_uppercase","Uppercase (A–Z)"],["include_lowercase","Lowercase (a–z)"],["include_numbers","Numbers (0–9)"],["include_symbols","Symbols (!@#)"]].map(([k,l])=><label key={k}><input type="checkbox" checked={prefs[k]} onChange={e=>setPrefs({...prefs,[k]:e.target.checked})}/>{l}</label>)}</div>
        <button className="primary full" onClick={generate}><Sparkles size={17}/> Generate secure password</button>
        {generated && <div className="generated"><code>{generated}</code><button className="icon-btn" onClick={()=>copy(generated)} aria-label="Copy generated password"><Copy size={17}/></button></div>}
        <button className="save" onClick={savePreferences} disabled={busy}><Save size={16}/> Save preferences to account</button>
        <p className="privacy">Generated using the browser Web Crypto API.</p>
      </section>
    </div>
    <section className="auth panel"><div><span className="step">03 / ACCOUNT</span><h2>{session ? "Your account is connected" : "Save your preferences"}</h2><p>{session ? `Signed in as ${session.user.email}` : "Register or sign in using Supabase Authentication."}</p></div>
      {!session && <div className="auth-fields"><input className="text-input" type="email" placeholder="Email address" value={email} onChange={e=>setEmail(e.target.value)}/><input className="text-input" type="password" placeholder="Account password" value={authPassword} onChange={e=>setAuthPassword(e.target.value)}/><div className="auth-actions"><button className="primary" disabled={busy} onClick={()=>authenticate("signup")}>Create account</button><button className="secondary" disabled={busy} onClick={()=>authenticate("signin")}>Sign in</button></div></div>}
      {message && <p className="message">{message}</p>}
    </section>
    <footer>SECUREPASS <span>·</span> Passwords should be long, unique, and private.</footer>
  </main>;
}
