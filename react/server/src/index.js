import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config();
const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, PORT = 5000 } = process.env;
const supabase = SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
  : null;

app.get("/api/health", (_req, res) => res.json({ status: "ok", app: "Password Security API" }));

app.get("/api/preferences", async (req, res) => {
  try {
    if (!supabase) return res.status(503).json({ error: "Configure Supabase server environment first." });
    const token = (req.headers.authorization || "").replace("Bearer ", "");
    if (!token) return res.status(401).json({ error: "Missing access token." });
    const { data: userData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !userData.user) return res.status(401).json({ error: "Invalid session." });
    const { data, error } = await supabase.from("generator_preferences")
      .select("*").eq("user_id", userData.user.id).maybeSingle();
    if (error) throw error;
    res.json({ preferences: data });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put("/api/preferences", async (req, res) => {
  try {
    if (!supabase) return res.status(503).json({ error: "Configure Supabase server environment first." });
    const token = (req.headers.authorization || "").replace("Bearer ", "");
    if (!token) return res.status(401).json({ error: "Missing access token." });
    const { data: userData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !userData.user) return res.status(401).json({ error: "Invalid session." });
    const p = req.body || {};
    const row = {
      user_id: userData.user.id,
      length: Math.min(32, Math.max(8, Number(p.length) || 16)),
      include_uppercase: !!p.include_uppercase,
      include_lowercase: !!p.include_lowercase,
      include_numbers: !!p.include_numbers,
      include_symbols: !!p.include_symbols,
      updated_at: new Date().toISOString()
    };
    if (![row.include_uppercase, row.include_lowercase, row.include_numbers, row.include_symbols].some(Boolean)) {
      return res.status(400).json({ error: "Select at least one character type." });
    }
    const { data, error } = await supabase.from("generator_preferences")
      .upsert(row, { onConflict: "user_id" }).select().single();
    if (error) throw error;
    res.json({ preferences: data });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
