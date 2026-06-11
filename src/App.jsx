import { useState, useEffect, useCallback } from "react";

// ── Supabase client (datos compartidos en tiempo real) ────────────────────
const SUPA_URL = "https://jwxldbsgkzmdohergqls.supabase.co";
const SUPA_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp3eGxkYnNna3ptZG9oZXJncWxzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExODg1MTUsImV4cCI6MjA5Njc2NDUxNX0.0SwR9rLKHQyU5COf22cdxbi7B2vuLctQjRtDhhTvzes";

async function supaFetch(path, options = {}) {
  const res = await fetch(`${SUPA_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPA_KEY,
      Authorization: `Bearer ${SUPA_KEY}`,
      "Content-Type": "application/json",
      Prefer: options.prefer || "return=representation",
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Supabase ${res.status}: ${err}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : [];
}

// localStorage solo para myId (es local por diseño)
const storage = {
  async get(key) {
    try { const v = localStorage.getItem(key); return v ? { value: v } : null; } catch { return null; }
  },
  async set(key, value) {
    try { localStorage.setItem(key, value); return { key, value }; } catch { return null; }
  },
};


// ─── Ecuador está en UTC-5, igual que ET (Eastern Time sin DST en verano)
// Todos los horarios ET de la fuente = hora Ecuador exacta
// Formato: { id, date:"YYYY-MM-DD", timeEC:"HH:MM", home, away, group, phase, label? }

const SCHEDULE = [
  // ── JUNIO 11 ──
  { id:"GA1", date:"2026-06-11", timeEC:"14:00", group:"A", home:"México",       away:"Sudáfrica",   phase:"grupos" },
  { id:"GA2", date:"2026-06-11", timeEC:"21:00", group:"A", home:"Corea del Sur",away:"Rep. Checa",   phase:"grupos" },
  // ── JUNIO 12 ──
  { id:"GB1", date:"2026-06-12", timeEC:"14:00", group:"B", home:"Canadá",       away:"Bosnia-Herzegovina", phase:"grupos" },
  { id:"GD1", date:"2026-06-12", timeEC:"20:00", group:"D", home:"EE.UU.",       away:"Paraguay",    phase:"grupos" },
  // ── JUNIO 13 ──
  { id:"GB2", date:"2026-06-13", timeEC:"14:00", group:"B", home:"Qatar",        away:"Suiza",       phase:"grupos" },
  { id:"GC1", date:"2026-06-13", timeEC:"17:00", group:"C", home:"Brasil",       away:"Marruecos",   phase:"grupos" },
  { id:"GC2", date:"2026-06-13", timeEC:"20:00", group:"C", home:"Haití",        away:"Escocia",     phase:"grupos" },
  { id:"GD2", date:"2026-06-13", timeEC:"23:00", group:"D", home:"Australia",    away:"Turquía",     phase:"grupos" },
  // ── JUNIO 14 ──
  { id:"GE1", date:"2026-06-14", timeEC:"12:00", group:"E", home:"Alemania",     away:"Curazao",     phase:"grupos" },
  { id:"GF1", date:"2026-06-14", timeEC:"15:00", group:"F", home:"Países Bajos", away:"Japón",       phase:"grupos" },
  { id:"GE2", date:"2026-06-14", timeEC:"18:00", group:"E", home:"Costa de Marfil", away:"Ecuador",  phase:"grupos" },
  { id:"GF2", date:"2026-06-14", timeEC:"21:00", group:"F", home:"Túnez",        away:"Suecia",      phase:"grupos" },
  // ── JUNIO 15 ──
  { id:"GH1", date:"2026-06-15", timeEC:"11:00", group:"H", home:"España",       away:"Cabo Verde",  phase:"grupos" },
  { id:"GG1", date:"2026-06-15", timeEC:"14:00", group:"G", home:"Bélgica",      away:"Egipto",      phase:"grupos" },
  { id:"GH2", date:"2026-06-15", timeEC:"17:00", group:"H", home:"Arabia Saudita",away:"Uruguay",    phase:"grupos" },
  { id:"GG2", date:"2026-06-15", timeEC:"20:00", group:"G", home:"Irán",         away:"Nueva Zelanda",phase:"grupos" },
  // ── JUNIO 16 ──
  { id:"GI1", date:"2026-06-16", timeEC:"14:00", group:"I", home:"Francia",      away:"Senegal",     phase:"grupos" },
  { id:"GI2", date:"2026-06-16", timeEC:"17:00", group:"I", home:"Irak",         away:"Noruega",     phase:"grupos" },
  { id:"GJ1", date:"2026-06-16", timeEC:"20:00", group:"J", home:"Argentina",    away:"Algeria",     phase:"grupos" },
  { id:"GJ2", date:"2026-06-16", timeEC:"23:00", group:"J", home:"Austria",      away:"Jordania",    phase:"grupos" },
  // ── JUNIO 17 ──
  { id:"GK1", date:"2026-06-17", timeEC:"12:00", group:"K", home:"Portugal",     away:"DR Congo",    phase:"grupos" },
  { id:"GL1", date:"2026-06-17", timeEC:"15:00", group:"L", home:"Inglaterra",   away:"Croacia",     phase:"grupos" },
  { id:"GL2", date:"2026-06-17", timeEC:"18:00", group:"L", home:"Ghana",        away:"Panamá",      phase:"grupos" },
  { id:"GK2", date:"2026-06-17", timeEC:"21:00", group:"K", home:"Uzbekistán",   away:"Colombia",    phase:"grupos" },
  // ── JUNIO 18 ──
  { id:"GA3", date:"2026-06-18", timeEC:"11:00", group:"A", home:"Rep. Checa",   away:"Sudáfrica",   phase:"grupos" },
  { id:"GB3", date:"2026-06-18", timeEC:"14:00", group:"B", home:"Suiza",        away:"Bosnia-Herzegovina",phase:"grupos" },
  { id:"GB4", date:"2026-06-18", timeEC:"17:00", group:"B", home:"Canadá",       away:"Qatar",       phase:"grupos" },
  { id:"GA4", date:"2026-06-18", timeEC:"20:00", group:"A", home:"México",       away:"Corea del Sur",phase:"grupos" },
  // ── JUNIO 19 ──
  { id:"GD3", date:"2026-06-19", timeEC:"14:00", group:"D", home:"EE.UU.",       away:"Australia",   phase:"grupos" },
  { id:"GC3", date:"2026-06-19", timeEC:"14:00", group:"C", home:"Escocia",      away:"Marruecos",   phase:"grupos" },
  { id:"GC4", date:"2026-06-19", timeEC:"19:30", group:"C", home:"Brasil",       away:"Haití",       phase:"grupos" },
  { id:"GD4", date:"2026-06-19", timeEC:"22:00", group:"D", home:"Turquía",      away:"Paraguay",    phase:"grupos" },
  // ── JUNIO 20 ──
  { id:"GF3", date:"2026-06-20", timeEC:"12:00", group:"F", home:"Países Bajos", away:"Suecia",      phase:"grupos" },
  { id:"GE3", date:"2026-06-20", timeEC:"14:00", group:"E", home:"Alemania",     away:"Costa de Marfil",phase:"grupos" },
  { id:"GE4", date:"2026-06-20", timeEC:"17:00", group:"E", home:"Ecuador",      away:"Curazao",     phase:"grupos" },
  { id:"GF4", date:"2026-06-20", timeEC:"23:00", group:"F", home:"Túnez",        away:"Japón",       phase:"grupos" },
  // ── JUNIO 21 ──
  { id:"GH3", date:"2026-06-21", timeEC:"11:00", group:"H", home:"España",       away:"Arabia Saudita",phase:"grupos" },
  { id:"GG3", date:"2026-06-21", timeEC:"14:00", group:"G", home:"Bélgica",      away:"Irán",        phase:"grupos" },
  { id:"GH4", date:"2026-06-21", timeEC:"17:00", group:"H", home:"Uruguay",      away:"Cabo Verde",  phase:"grupos" },
  { id:"GG4", date:"2026-06-21", timeEC:"20:00", group:"G", home:"Nueva Zelanda",away:"Egipto",      phase:"grupos" },
  // ── JUNIO 22 ──
  { id:"GJ3", date:"2026-06-22", timeEC:"12:00", group:"J", home:"Argentina",    away:"Austria",     phase:"grupos" },
  { id:"GI3", date:"2026-06-22", timeEC:"16:00", group:"I", home:"Francia",      away:"Irak",        phase:"grupos" },
  { id:"GI4", date:"2026-06-22", timeEC:"19:00", group:"I", home:"Noruega",      away:"Senegal",     phase:"grupos" },
  { id:"GJ4", date:"2026-06-22", timeEC:"22:00", group:"J", home:"Jordania",     away:"Algeria",     phase:"grupos" },
  // ── JUNIO 23 ──
  { id:"GK3", date:"2026-06-23", timeEC:"12:00", group:"K", home:"Portugal",     away:"Uzbekistán",  phase:"grupos" },
  { id:"GL3", date:"2026-06-23", timeEC:"15:00", group:"L", home:"Inglaterra",   away:"Ghana",       phase:"grupos" },
  { id:"GL4", date:"2026-06-23", timeEC:"18:00", group:"L", home:"Panamá",       away:"Croacia",     phase:"grupos" },
  { id:"GK4", date:"2026-06-23", timeEC:"21:00", group:"K", home:"Colombia",     away:"DR Congo",    phase:"grupos" },
  // ── JUNIO 24 ──
  { id:"GB5", date:"2026-06-24", timeEC:"14:00", group:"B", home:"Suiza",        away:"Qatar",       phase:"grupos" },
  { id:"GC5", date:"2026-06-24", timeEC:"17:00", group:"C", home:"Marruecos",    away:"Haití",       phase:"grupos" },
  { id:"GC6", date:"2026-06-24", timeEC:"17:00", group:"C", home:"Escocia",      away:"Brasil",      phase:"grupos" },
  { id:"GB6", date:"2026-06-24", timeEC:"20:00", group:"B", home:"Bosnia-Herzegovina",away:"Canadá", phase:"grupos" },
  // ── JUNIO 25 ──
  { id:"GE5", date:"2026-06-25", timeEC:"15:00", group:"E", home:"Ecuador",      away:"Alemania",    phase:"grupos" },
  { id:"GE6", date:"2026-06-25", timeEC:"15:00", group:"E", home:"Curazao",      away:"Costa de Marfil",phase:"grupos" },
  { id:"GF5", date:"2026-06-25", timeEC:"18:00", group:"F", home:"Japón",        away:"Suecia",      phase:"grupos" },
  { id:"GF6", date:"2026-06-25", timeEC:"18:00", group:"F", home:"Túnez",        away:"Países Bajos",phase:"grupos" },
  // ── JUNIO 26 ──
  { id:"GG5", date:"2026-06-26", timeEC:"14:00", group:"G", home:"Egipto",       away:"Irán",        phase:"grupos" },
  { id:"GH5", date:"2026-06-26", timeEC:"17:00", group:"H", home:"España",       away:"Uruguay",     phase:"grupos" },
  { id:"GG6", date:"2026-06-26", timeEC:"22:00", group:"G", home:"Nueva Zelanda",away:"Bélgica",     phase:"grupos" },
  { id:"GH6", date:"2026-06-26", timeEC:"22:00", group:"H", home:"Cabo Verde",   away:"Arabia Saudita",phase:"grupos" },
  // ── JUNIO 27 ──
  { id:"GI5", date:"2026-06-27", timeEC:"14:00", group:"I", home:"Senegal",      away:"Irak",        phase:"grupos" },
  { id:"GJ5", date:"2026-06-27", timeEC:"14:00", group:"J", home:"Algeria",      away:"Austria",     phase:"grupos" },
  { id:"GJ6", date:"2026-06-27", timeEC:"21:00", group:"J", home:"Jordania",     away:"Argentina",   phase:"grupos" },
  { id:"GI6", date:"2026-06-27", timeEC:"21:00", group:"I", home:"Francia",      away:"Noruega",     phase:"grupos" },
  { id:"GK5", date:"2026-06-27", timeEC:"22:00", group:"K", home:"DR Congo",     away:"Uzbekistán",  phase:"grupos" },
  { id:"GL5", date:"2026-06-27", timeEC:"22:00", group:"L", home:"Panamá",       away:"Inglaterra",  phase:"grupos" },
  { id:"GA5", date:"2026-06-27", timeEC:"14:00", group:"A", home:"Sudáfrica",    away:"Corea del Sur",phase:"grupos" },
  { id:"GA6", date:"2026-06-27", timeEC:"14:00", group:"A", home:"México",       away:"Rep. Checa",  phase:"grupos" },
  { id:"GK6", date:"2026-06-27", timeEC:"22:00", group:"K", home:"Portugal",     away:"Colombia",    phase:"grupos" },
  { id:"GL6", date:"2026-06-27", timeEC:"22:00", group:"L", home:"Croacia",      away:"Ghana",       phase:"grupos" },
  // ── ELIMINACIÓN (sin hora fija aún) ──
  ...Array.from({length:16},(_,i)=>({ id:`R32_${i+1}`, date:"2026-07-01", timeEC:"", label:`Ronda 32 - P${i+1}`, home:"TBD", away:"TBD", phase:"eliminacion" })),
  ...Array.from({length:8},(_,i)=>({ id:`R16_${i+1}`, date:"2026-07-05", timeEC:"", label:`Octavos - P${i+1}`, home:"TBD", away:"TBD", phase:"eliminacion" })),
  ...Array.from({length:4},(_,i)=>({ id:`QF_${i+1}`, date:"2026-07-10", timeEC:"", label:`Cuartos - P${i+1}`, home:"TBD", away:"TBD", phase:"eliminacion" })),
  { id:"SF_1", date:"2026-07-14", timeEC:"14:00", label:"Semifinal 1", home:"TBD", away:"TBD", phase:"eliminacion" },
  { id:"SF_2", date:"2026-07-15", timeEC:"14:00", label:"Semifinal 2", home:"TBD", away:"TBD", phase:"eliminacion" },
  { id:"3RD",  date:"2026-07-18", timeEC:"14:00", label:"3er Puesto 🥉", home:"TBD", away:"TBD", phase:"eliminacion" },
  { id:"FINAL",date:"2026-07-19", timeEC:"14:00", label:"Gran Final 🏆", home:"TBD", away:"TBD", phase:"eliminacion" },
];

const FLAGS = {
  "México":"🇲🇽","Sudáfrica":"🇿🇦","Corea del Sur":"🇰🇷","Rep. Checa":"🇨🇿",
  "Canadá":"🇨🇦","Suiza":"🇨🇭","Qatar":"🇶🇦","Bosnia-Herzegovina":"🇧🇦",
  "Brasil":"🇧🇷","Marruecos":"🇲🇦","Escocia":"🏴󠁧󠁢󠁳󠁣󠁴󠁿","Haití":"🇭🇹",
  "EE.UU.":"🇺🇸","Paraguay":"🇵🇾","Turquía":"🇹🇷","Australia":"🇦🇺",
  "Alemania":"🇩🇪","Ecuador":"🇪🇨","Costa de Marfil":"🇨🇮","Curazao":"🇨🇼",
  "Países Bajos":"🇳🇱","Japón":"🇯🇵","Suecia":"🇸🇪","Túnez":"🇹🇳",
  "Bélgica":"🇧🇪","Egipto":"🇪🇬","Irán":"🇮🇷","Nueva Zelanda":"🇳🇿",
  "España":"🇪🇸","Uruguay":"🇺🇾","Arabia Saudita":"🇸🇦","Cabo Verde":"🇨🇻",
  "Francia":"🇫🇷","Senegal":"🇸🇳","Noruega":"🇳🇴","Irak":"🇮🇶",
  "Argentina":"🇦🇷","Algeria":"🇩🇿","Austria":"🇦🇹","Jordania":"🇯🇴",
  "Portugal":"🇵🇹","Colombia":"🇨🇴","DR Congo":"🇨🇩","Uzbekistán":"🇺🇿",
  "Inglaterra":"🏴󠁧󠁢󠁥󠁮󠁧󠁿","Croacia":"🇭🇷","Ghana":"🇬🇭","Panamá":"🇵🇦",
  "TBD":"🏳️",
};
const gf = t => FLAGS[t] || "🏳️";

const EN_ES = {
  "Mexico":"México","South Africa":"Sudáfrica","South Korea":"Corea del Sur","Czech Republic":"Rep. Checa","Czechia":"Rep. Checa",
  "Canada":"Canadá","Switzerland":"Suiza","Qatar":"Qatar","Bosnia Herzegovina":"Bosnia-Herzegovina","Bosnia and Herzegovina":"Bosnia-Herzegovina",
  "Brazil":"Brasil","Morocco":"Marruecos","Scotland":"Escocia","Haiti":"Haití",
  "USA":"EE.UU.","United States":"EE.UU.","Paraguay":"Paraguay","Turkey":"Turquía","Türkiye":"Turquía","Australia":"Australia",
  "Germany":"Alemania","Ecuador":"Ecuador","Ivory Coast":"Costa de Marfil","Côte d'Ivoire":"Costa de Marfil","Curacao":"Curazao",
  "Netherlands":"Países Bajos","Japan":"Japón","Sweden":"Suecia","Tunisia":"Túnez",
  "Belgium":"Bélgica","Egypt":"Egipto","Iran":"Irán","New Zealand":"Nueva Zelanda",
  "Spain":"España","Uruguay":"Uruguay","Saudi Arabia":"Arabia Saudita","Cape Verde":"Cabo Verde",
  "France":"Francia","Senegal":"Senegal","Norway":"Noruega","Iraq":"Irak",
  "Argentina":"Argentina","Algeria":"Algeria","Austria":"Austria","Jordan":"Jordania",
  "Portugal":"Portugal","Colombia":"Colombia","DR Congo":"DR Congo","Congo DR":"DR Congo","Uzbekistan":"Uzbekistán",
  "England":"Inglaterra","Croatia":"Croacia","Ghana":"Ghana","Panama":"Panamá",
};
const toEs = n => EN_ES[n] || n;

// ── Cloudflare Worker proxy (resuelve CORS, oculta API key) ─────────────
const PROXY = "https://wc26-proxy.david-sandoval.workers.dev";

async function canCallAPI() {
  try {
    const r = await storage.get("qm_last_api_call");
    if (!r?.value) return true;
    const today = new Date().toISOString().slice(0, 10);
    return r.value !== today;
  } catch { return true; }
}

async function markAPICall() {
  try {
    await storage.set("qm_last_api_call", new Date().toISOString().slice(0, 10));
  } catch {}
}

async function fetchLive(force = false) {
  if (!force) {
    const allowed = await canCallAPI();
    if (!allowed) return { ok: false, map: {}, limited: true };
  }

  try {
    // Estrategia: llamar livescores + matches por liga (WC leagueId=77)
    // Llamamos ambos en paralelo y combinamos
    const [liveRes, matchRes] = await Promise.allSettled([
      fetch(`${PROXY}/football-get-livescores-scores`, { signal: AbortSignal.timeout(12000) }),
      fetch(`${PROXY}/football-current-season-matches-by-league-id?leagueid=77`, { signal: AbortSignal.timeout(12000) }),
    ]);

    const map = {};

    // Procesar livescores (filtrando solo Mundial leagueId=77)
    if (liveRes.status === "fulfilled" && liveRes.value.ok) {
      const raw = await liveRes.value.json();
      const games = raw.response?.live || raw.live || (Array.isArray(raw) ? raw : []);
      games.forEach(g => {
        if (g.leagueId !== 77) return; // solo Mundial
        const st = g.status || {};
        if (!st.finished) return; // solo partidos terminados
        const home = toEs(g.home?.name || g.home?.longName || "");
        const away = toEs(g.away?.name || g.away?.longName || "");
        const hs = g.home?.score ?? "";
        const as_ = g.away?.score ?? "";
        if (home && away && hs !== "" && hs !== null)
          map[`${home}|${away}`] = { h: String(hs), a: String(as_) };
      });
    }

    // Procesar matches por liga (por si livescores no los tiene)
    if (matchRes.status === "fulfilled" && matchRes.value.ok) {
      const raw2 = await matchRes.value.json();
      const games2 = raw2.response?.matches || raw2.matches || raw2.response || (Array.isArray(raw2) ? raw2 : []);
      games2.forEach(g => {
        const st = g.status || g.fixture?.status || {};
        const finished = st.finished === true ||
          ["FT","AET","PEN"].includes(st.short || "") ||
          ["finished","ended","complete"].includes(String(st.long || st || "").toLowerCase());
        if (!finished) return;
        const home = toEs(g.home?.name || g.teams?.home?.name || g.homeTeam || "");
        const away = toEs(g.away?.name || g.teams?.away?.name || g.awayTeam || "");
        const hs  = g.home?.score ?? g.goals?.home ?? g.homeScore ?? "";
        const as_ = g.away?.score ?? g.goals?.away ?? g.awayScore ?? "";
        if (home && away && hs !== "" && hs !== null && !map[`${home}|${away}`])
          map[`${home}|${away}`] = { h: String(hs), a: String(as_) };
      });
    }

    await markAPICall();
    return { ok: true, map, count: Object.keys(map).length };
  } catch(e) {
    return { ok: false, map: {}, error: e.message };
  }
}

function getRes(h, a) { return +h > +a ? "L" : +h < +a ? "V" : "E"; }
function calcPts(pred, real) {
  if (!pred || pred.h === "" || pred.a === "" || !real || real.h === "" || real.h === undefined) return 0;
  if (+pred.h === +real.h && +pred.a === +real.a) return 3;
  if (getRes(pred.h, pred.a) === getRes(real.h, real.a)) return 1;
  return 0;
}

function fmtDate(d) {
  const [,m,day] = d.split("-");
  const meses = ["","Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
  return `${parseInt(day)} ${meses[parseInt(m)]}`;
}

export default function App() {
  const [tab, setTab] = useState("tabla");
  const [participants, setParticipants] = useState([]);
  const [results, setResults] = useState({});
  const [preds, setPreds] = useState({});
  const [loading, setLoading] = useState(true);
  const [adminMode, setAdminMode] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [passIn, setPassIn] = useState("");
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  const [liveStatus, setLiveStatus] = useState("idle");
  const [lastSync, setLastSync] = useState(null);
  const [myId, setMyId] = useState(null);
  const [regName, setRegName] = useState("");
  const [regDone, setRegDone] = useState(null);
  const PASS = "fernial30";

  const t$ = m => { setToast(m); setTimeout(() => setToast(""), 2800); };

  useEffect(() => {
    (async () => {
      try {
        const [parts, ress, predss, mi] = await Promise.allSettled([
          supaFetch("participants?select=*&order=created_at"),
          supaFetch("results?select=*"),
          supaFetch("predictions?select=*"),
          storage.get("qm_mi"),
        ]);
        if (parts.status === "fulfilled") setParticipants(parts.value || []);
        if (ress.status === "fulfilled") {
          const rmap = {};
          (ress.value || []).forEach(r => { rmap[r.match_id] = { h: r.home_score, a: r.away_score }; });
          setResults(rmap);
        }
        if (predss.status === "fulfilled") {
          const pmap = {};
          (predss.value || []).forEach(p => {
            if (!pmap[p.participant_id]) pmap[p.participant_id] = {};
            pmap[p.participant_id][p.match_id] = { h: p.home_score, a: p.away_score };
          });
          setPreds(pmap);
        }
        if (mi.value?.value) setMyId(mi.value.value);
      } catch (e) { t$("⚠️ Error cargando datos"); console.error(e); }
      setLoading(false);
    })();
  }, []);

  const save = useCallback(async () => {}, []);

  const syncLive = useCallback(async (force = false) => {
    setLiveStatus("fetching");
    const res = await fetchLive(force);
    if (res.limited) {
      setLiveStatus("ok");
      t$("Ya se sincronizo hoy — vuelve manana");
      return;
    }
    if (res.ok && res.count > 0) {
      setResults(prev => {
        const u = { ...prev };
        SCHEDULE.forEach(m => { if (res.map[`${m.home}|${m.away}`]) u[m.id] = res.map[`${m.home}|${m.away}`]; });
        save(null, u, null);
        return u;
      });
      setLastSync(new Date()); setLiveStatus("ok");
      t$(`Sincronizados: ${res.count} partido(s)`);
    } else if (res.ok && res.count === 0) {
      setLiveStatus("ok");
      t$("Sin partidos finalizados aun");
    } else {
      setLiveStatus("error");
      t$(`Error API: ${res.error || "sin respuesta"}`);
    }
  }, [save]);

  const board = participants.map(p => {
    const pr = preds[p.id] || {}; let pt = 0, ex = 0, co = 0;
    SCHEDULE.forEach(m => { const real = results[m.id]; if (!real) return; const e = calcPts(pr[m.id], real); pt += e; if (e === 3) ex++; else if (e === 1) co++; });
    return { ...p, pts: pt, exact: ex, correct: co };
  }).sort((a, b) => b.pts - a.pts || b.exact - a.exact);

  const paid = participants.filter(p => p.paid).length;
  const prz = paid > 0 ? { f: Math.floor(paid * .5), s: Math.floor(paid * .25), t: Math.floor(paid * .15), q: Math.floor(paid * .10) } : null;

  const register = async () => {
    const name = regName.trim();
    if (!name) { t$("Escribe tu nombre"); return; }
    if (participants.find(p => p.name.toLowerCase() === name.toLowerCase())) { t$("Ese nombre ya existe"); return; }
    const newP = { id: Date.now().toString(), name, paid: false };
    try {
      await supaFetch("participants", {
        method: "POST",
        body: JSON.stringify(newP),
        prefer: "return=representation",
      });
      setParticipants(prev => [...prev, newP]);
      setRegDone(newP);
    } catch (e) { t$("⚠️ Error al registrar"); console.error(e); }
  };

  const confirmMe = async id => {
    setMyId(id); await storage.set("qm_mi", id);
    setRegDone(null); setRegName(""); setTab("pronosticos");
    t$("✅ Registrado. Ingresa tus pronósticos");
  };

  const setResult = async (mid, field, val) => {
    const current = results[mid] || {};
    const updated = { ...current, [field]: val };
    setResults(prev => ({ ...prev, [mid]: updated }));
    try {
      await supaFetch("results", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify({ match_id: mid, home_score: updated.h ?? "", away_score: updated.a ?? "" }),
        prefer: "resolution=merge-duplicates",
      });
    } catch (e) { console.error("setResult error:", e); }
  };
  const setPred = async (pid, mid, field, val) => {
    const current = (preds[pid] || {})[mid] || {};
    const updated = { ...current, [field]: val };
    setPreds(prev => ({ ...prev, [pid]: { ...(prev[pid] || {}), [mid]: updated } }));
    try {
      await supaFetch("predictions", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify({ participant_id: pid, match_id: mid, home_score: updated.h ?? "", away_score: updated.a ?? "" }),
        prefer: "resolution=merge-duplicates",
      });
    } catch (e) { console.error("setPred error:", e); }
  };
  const togglePaid = async id => {
    const p = participants.find(x => x.id === id);
    if (!p) return;
    const newPaid = !p.paid;
    setParticipants(prev => prev.map(x => x.id === id ? { ...x, paid: newPaid } : x));
    try {
      await supaFetch(`participants?id=eq.${id}`, {
        method: "PATCH",
        body: JSON.stringify({ paid: newPaid }),
        prefer: "return=representation",
      });
    } catch (e) { console.error("togglePaid error:", e); }
  };
  const removePart = async id => {
    setParticipants(prev => prev.filter(p => p.id !== id));
    setPreds(prev => { const n = { ...prev }; delete n[id]; return n; });
    try {
      await supaFetch(`participants?id=eq.${id}`, { method: "DELETE", prefer: "" });
    } catch (e) { console.error("removePart error:", e); }
  };

  const me = participants.find(p => p.id === myId);

  if (loading) return <div style={S.loader}><span style={{ fontSize: 60 }}>⚽</span><p style={{ color: "#fff", marginTop: 12 }}>Cargando…</p></div>;

  const TABS = [
    { k: "tabla", l: "🏆 Tabla" },
    { k: "inscribirse", l: "✋ Inscribirse" },
    { k: "pronosticos", l: "✏️ Pronósticos" },
    { k: "calendario", l: "📅 Calendario" },
    ...(adminMode ? [{ k: "admin", l: "⚙️ Admin" }] : []),
  ];

  return (
    <div style={S.app}>
      <header style={S.hdr}>
        <div style={S.hRow}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 28 }}>⚽</span>
              <div>
                <h1 style={S.ttl}>Quiniela Mundialista</h1>
                <p style={S.sub}>Mundial 2026 · $1 por participante{paid > 0 ? ` · $${paid} en bote` : ""}</p>
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {saving && <span title="Guardando…">💾</span>}
            <button style={S.livBtn} onClick={syncLive} title="Sincronizar con API oficial">
              {liveStatus === "fetching" ? "⏳" : liveStatus === "ok" ? "🟢" : "🔄"} Live
            </button>
            <button style={S.admBtn} onClick={() => adminMode ? (setAdminMode(false), t$("Admin cerrado")) : setShowLogin(true)}>
              {adminMode ? "🔓" : "🔒"}
            </button>
          </div>
        </div>
        {lastSync && <p style={S.sync}>Sync: {lastSync.toLocaleTimeString("es-EC")}</p>}
        <nav style={S.nav}>
          {TABS.map(t => (
            <button key={t.k} onClick={() => setTab(t.k)} style={{ ...S.tab, ...(tab === t.k ? S.tabOn : {}) }}>
              {t.l}
            </button>
          ))}
        </nav>
      </header>

      <main style={S.main}>
        {tab === "tabla" && <Tabla board={board} prz={prz} paid={paid} count={participants.length} />}
        {tab === "inscribirse" && <Inscribirse regName={regName} setRegName={setRegName} register={register} regDone={regDone} confirmMe={confirmMe} me={me} setTab={setTab} />}
        {tab === "pronosticos" && <Pronosticos participants={participants} myId={myId} results={results} preds={preds} setPred={setPred} setTab={setTab} />}
        {tab === "calendario" && <Calendario results={results} adminMode={adminMode} setResult={setResult} syncLive={syncLive} liveStatus={liveStatus} />}
        {tab === "admin" && adminMode && <Admin participants={participants} results={results} togglePaid={togglePaid} removePart={removePart} setResult={setResult} syncLive={syncLive} liveStatus={liveStatus} />}
      </main>

      {showLogin && (
        <div style={S.ov}>
          <div style={S.modal}>
            <h3 style={{ margin: "0 0 14px", color: "#1e3a8a" }}>🔐 Acceso Admin</h3>
            <input type="password" placeholder="Contraseña" value={passIn} onChange={e => setPassIn(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") tryLogin(); }}
              style={{ ...S.inp, width: "100%", boxSizing: "border-box" }} autoFocus />
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button style={S.btnP} onClick={() => {
                if (passIn === PASS) { setAdminMode(true); setShowLogin(false); setPassIn(""); setTab("admin"); t$("✅ Admin activado"); }
                else t$("❌ Contraseña incorrecta");
              }}>Entrar</button>
              <button style={S.btnG} onClick={() => { setShowLogin(false); setPassIn(""); }}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div style={S.toast}>{toast}</div>}
    </div>
  );
}

// ── TABLA ─────────────────────────────────────────────────────────────────
function Tabla({ board, prz, paid, count }) {
  if (!count) return <Empty icon="⚽" text="Aún no hay participantes. ¡Usa Inscribirse para registrarte!" />;
  return (
    <div>
      {prz && (
        <div style={S.prizes}>
          {[["🥇", "1° lugar", prz.f], ["🥈", "2° lugar", prz.s], ["🥉", "3° lugar", prz.t], ["🎖️", "Quiniela", prz.q], ["💰", "Bote", paid]].map(([e, l, v]) => (
            <div key={l} style={{ flex: 1, textAlign: "center" }}>
              <div style={{ fontSize: 22 }}>{e}</div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,.7)" }}>{l}</div>
              <div style={{ fontWeight: 800, fontSize: 18, color: "#fff" }}>${v}</div>
            </div>
          ))}
        </div>
      )}
      <div style={S.card}>
        <h2 style={S.cardH}>📊 Clasificación</h2>
        <div style={{ overflowX: "auto" }}>
          <table style={S.tbl}>
            <thead><tr>
              <th style={S.th}>#</th>
              <th style={{ ...S.th, textAlign: "left" }}>Jugador</th>
              <th style={S.th}>Pts</th>
              <th style={S.th}>⚽</th>
              <th style={S.th}>✓</th>
              <th style={S.th}>$</th>
            </tr></thead>
            <tbody>
              {board.map((p, i) => (
                <tr key={p.id} style={{ background: i % 2 === 0 ? "#f8faff" : "#fff" }}>
                  <td style={{ ...S.td, fontWeight: 700, color: i < 3 ? ["#FFD700", "#C0C0C0", "#CD7F32"][i] : "#888" }}>
                    {i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}
                  </td>
                  <td style={{ ...S.td, textAlign: "left", fontWeight: 600 }}>{p.name}</td>
                  <td style={{ ...S.td, fontWeight: 800, color: "#1e40af", fontSize: 17 }}>{p.pts}</td>
                  <td style={S.td}>{p.exact}</td>
                  <td style={S.td}>{p.correct}</td>
                  <td style={S.td}>{p.paid ? "✅" : "⏳"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: 11, color: "#94a3b8", textAlign: "center", marginTop: 8, marginBottom: 0 }}>
          ⚽ marcador exacto = 3 pts · ✓ resultado correcto = 1 pt
        </p>
      </div>
    </div>
  );
}

// ── INSCRIPCIÓN ─────────────────────────────────────────────────────────
function Inscribirse({ regName, setRegName, register, regDone, confirmMe, me, setTab }) {
  if (me) return (
    <div style={S.card}>
      <div style={{ textAlign: "center", padding: "20px 0" }}>
        <span style={{ fontSize: 52 }}>✅</span>
        <h2 style={{ color: "#1e3a8a", margin: "12px 0 4px" }}>¡Ya estás inscrito!</h2>
        <p style={{ color: "#64748b", marginBottom: 8 }}>Jugando como: <strong>{me.name}</strong></p>
        <p style={{ color: me.paid ? "#16a34a" : "#f59e0b", fontWeight: 700 }}>
          {me.paid ? "✅ $1 pagado — ¡participas en el bote!" : "⏳ Pendiente de pago — habla con el admin"}
        </p>
        <button style={{ ...S.btnP, marginTop: 16 }} onClick={() => setTab("pronosticos")}>✏️ Ir a mis pronósticos</button>
      </div>
    </div>
  );
  if (regDone) return (
    <div style={S.card}>
      <div style={{ textAlign: "center", padding: "16px 0" }}>
        <span style={{ fontSize: 52 }}>🎉</span>
        <h2 style={{ color: "#1e3a8a", margin: "12px 0 8px" }}>¡Registrado!</h2>
        <p style={{ fontSize: 22, fontWeight: 800, color: "#1e3a8a", margin: "8px 0 16px" }}>{regDone.name}</p>
        <div style={{ background: "#fef3c7", borderRadius: 10, padding: 14, marginBottom: 16, textAlign: "left" }}>
          <p style={{ margin: 0, fontSize: 13, color: "#92400e" }}>
            💰 Paga <strong>$1</strong> al admin para entrar al bote.<br />
            Cuando lo confirme, tu estado pasará a ✅.
          </p>
        </div>
        <button style={S.btnP} onClick={() => confirmMe(regDone.id)}>Entendido → ir a pronósticos</button>
      </div>
    </div>
  );
  return (
    <div>
      <div style={S.card}>
        <h2 style={S.cardH}>✋ Inscríbete</h2>
        <p style={{ color: "#64748b", fontSize: 13, marginBottom: 14 }}>
          Ingresa tu nombre para participar. Luego paga $1 al admin para entrar al bote.
        </p>
        <input value={regName} onChange={e => setRegName(e.target.value)}
          onKeyDown={e => e.key === "Enter" && register()}
          placeholder="Tu nombre completo"
          style={{ ...S.inp, width: "100%", boxSizing: "border-box", marginBottom: 10 }} />
        <button style={{ ...S.btnP, width: "100%" }} onClick={register}>Registrarme →</button>
      </div>
      <div style={{ ...S.card, background: "#f0fdf4", border: "1px solid #bbf7d0" }}>
        <h3 style={{ color: "#15803d", margin: "0 0 10px", fontSize: 14 }}>📋 Cómo funciona</h3>
        <ul style={{ margin: 0, paddingLeft: 18, color: "#166534", fontSize: 13, lineHeight: 2 }}>
          <li>Regístrate con tu nombre aquí</li>
          <li>Paga $1 al admin (te activa en el bote)</li>
          <li>Ingresa tu pronóstico antes de cada partido</li>
          <li><strong>3 pts</strong> si adivinas el marcador exacto</li>
          <li><strong>1 pt</strong> si adivinas el resultado sin marcador</li>
          <li>El bote: <strong>50%</strong> 1° · <strong>25%</strong> 2° · <strong>15%</strong> 3° · <strong>10%</strong> Quiniela</li>
        </ul>
      </div>
    </div>
  );
}

// ── PRONÓSTICOS ─────────────────────────────────────────────────────────
function Pronosticos({ participants, myId, results, preds, setPred, setTab }) {
  const [selId, setSelId] = useState(myId || null);
  const [phase, setPhase] = useState("grupos");
  const [dateFilter, setDateFilter] = useState("all");

  useEffect(() => { if (myId && !selId) setSelId(myId); }, [myId]);

  if (!participants.length) return <Empty icon="✏️" text="Aún no hay jugadores. ¡Inscríbete primero!" />;

  const active = participants.find(p => p.id === selId);
  const pr = active ? (preds[active.id] || {}) : {};

  const grouped = SCHEDULE.filter(m => m.phase === phase);
  const dates = phase === "grupos" ? [...new Set(grouped.map(m => m.date))].sort() : [];
  const filtered = phase === "grupos" && dateFilter !== "all"
    ? grouped.filter(m => m.date === dateFilter)
    : grouped;

  return (
    <div>
      <div style={S.card}>
        <h2 style={S.cardH}>✏️ Pronósticos</h2>
        {!myId && <p style={{ fontSize: 12, color: "#f59e0b", marginBottom: 8 }}>💡 <button style={S.lnk} onClick={() => setTab("inscribirse")}>Inscríbete primero</button></p>}
        <div style={S.chips}>
          {participants.map(p => (
            <button key={p.id} onClick={() => setSelId(p.id)}
              style={{ ...S.chip, ...(selId === p.id ? S.chipOn : {}) }}>
              {p.id === myId ? "🙋 " : ""}{p.name}
            </button>
          ))}
        </div>
      </div>

      {active && (
        <>
          <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
            {["grupos", "eliminacion"].map(ph => (
              <button key={ph} onClick={() => setPhase(ph)}
                style={{ ...S.chip, ...(phase === ph ? S.chipOn : {}), flex: 1, textAlign: "center" }}>
                {ph === "grupos" ? "📊 Fase de grupos" : "⚔️ Eliminación"}
              </button>
            ))}
          </div>

          {phase === "grupos" && (
            <div style={{ ...S.chips, marginBottom: 10, overflowX: "auto", flexWrap: "nowrap" }}>
              <button onClick={() => setDateFilter("all")} style={{ ...S.chip, ...(dateFilter === "all" ? S.chipOn : {}), whiteSpace: "nowrap", flexShrink: 0 }}>
                Todos
              </button>
              {dates.map(d => (
                <button key={d} onClick={() => setDateFilter(d)}
                  style={{ ...S.chip, ...(dateFilter === d ? S.chipOn : {}), whiteSpace: "nowrap", flexShrink: 0, padding: "7px 10px" }}>
                  {fmtDate(d)}
                </button>
              ))}
            </div>
          )}

          {filtered.map(m => {
            const pred = pr[m.id] || {};
            const real = results[m.id];
            const done = real?.h !== undefined && real?.h !== "";
            const p = done ? calcPts(pred, real) : null;
            return (
              <div key={m.id} style={{ ...S.mCard, ...(done ? S.mDone : {}) }}>
                <div style={S.mMeta}>
                  <span style={{ color: "#94a3b8", fontSize: 11 }}>
                    {m.group ? `Grupo ${m.group} · ` : ""}{fmtDate(m.date)}{m.timeEC ? ` · ${m.timeEC} (ECU)` : ""}
                  </span>
                  {p !== null && <span style={{ ...S.badge, background: p === 3 ? "#16a34a" : p === 1 ? "#ca8a04" : "#dc2626" }}>{p} pts</span>}
                </div>
                <div style={S.mRow}>
                  <span style={S.team}>{gf(m.home)} {m.home}</span>
                  <div style={S.scw}>
                    <input type="number" min="0" max="20" value={pred.h ?? ""} disabled={done}
                      onChange={e => setPred(active.id, m.id, "h", e.target.value)}
                      style={{ ...S.scIn, ...(done ? S.scLk : {}) }} />
                    <span style={{ color: "#94a3b8", fontWeight: 700 }}>–</span>
                    <input type="number" min="0" max="20" value={pred.a ?? ""} disabled={done}
                      onChange={e => setPred(active.id, m.id, "a", e.target.value)}
                      style={{ ...S.scIn, ...(done ? S.scLk : {}) }} />
                  </div>
                  <span style={{ ...S.team, textAlign: "right" }}>{m.away} {gf(m.away)}</span>
                </div>
                {done && <div style={{ fontSize: 11, color: "#64748b", textAlign: "center", marginTop: 5 }}>Real: <strong>{real.h}–{real.a}</strong></div>}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

// ── CALENDARIO ──────────────────────────────────────────────────────────
function Calendario({ results, adminMode, setResult, syncLive, liveStatus }) {
  const [dateFilter, setDateFilter] = useState("grupos");
  const groupDates = [...new Set(SCHEDULE.filter(m => m.phase === "grupos").map(m => m.date))].sort();
  const today = new Date().toISOString().slice(0, 10);
  const nearDate = groupDates.find(d => d >= today) || groupDates[groupDates.length - 1];
  const [selDate, setSelDate] = useState(nearDate);

  const shown = dateFilter === "elim"
    ? SCHEDULE.filter(m => m.phase === "eliminacion")
    : SCHEDULE.filter(m => m.phase === "grupos" && m.date === selDate);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <h2 style={{ margin: 0, color: "#1e3a8a", fontSize: 16 }}>📅 Calendario · Hora Ecuador</h2>
        <button style={S.livBtn} onClick={syncLive}>{liveStatus === "fetching" ? "⏳" : "🔄"} Live</button>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        {["grupos", "elim"].map(f => (
          <button key={f} onClick={() => setDateFilter(f)}
            style={{ ...S.chip, ...(dateFilter === f ? S.chipOn : {}), flex: 1, textAlign: "center" }}>
            {f === "grupos" ? "📊 Grupos" : "⚔️ Eliminación"}
          </button>
        ))}
      </div>

      {dateFilter === "grupos" && (
        <div style={{ ...S.chips, marginBottom: 12, overflowX: "auto", flexWrap: "nowrap" }}>
          {groupDates.map(d => {
            const hasLive = SCHEDULE.filter(m => m.phase === "grupos" && m.date === d).some(m => results[m.id]?.h !== undefined);
            return (
              <button key={d} onClick={() => setSelDate(d)}
                style={{ ...S.chip, ...(selDate === d ? S.chipOn : {}), whiteSpace: "nowrap", flexShrink: 0, padding: "6px 10px", position: "relative" }}>
                {fmtDate(d)}{hasLive ? " 🟢" : ""}
              </button>
            );
          })}
        </div>
      )}

      {shown.map(m => {
        const r = results[m.id] || {};
        const done = r.h !== undefined && r.h !== "";
        return (
          <div key={m.id} style={{ ...S.card, padding: "10px 12px", marginBottom: 8 }}>
            <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 5 }}>
              {m.group ? `Grupo ${m.group} · ` : (m.label + " · ")}
              {fmtDate(m.date)}{m.timeEC ? ` · ⏰ ${m.timeEC} (ECU)` : ""}
            </div>
            <div style={S.mRow}>
              <span style={S.team}>{gf(m.home)} {m.home}</span>
              {adminMode ? (
                <div style={S.scw}>
                  <input type="number" min="0" max="20" value={r.h ?? ""}
                    onChange={e => setResult(m.id, "h", e.target.value)} style={S.scSm} />
                  <span style={{ color: "#94a3b8", fontWeight: 700 }}>–</span>
                  <input type="number" min="0" max="20" value={r.a ?? ""}
                    onChange={e => setResult(m.id, "a", e.target.value)} style={S.scSm} />
                </div>
              ) : (
                <span style={{ ...S.badge, background: done ? "#1e40af" : "#e2e8f0", color: done ? "#fff" : "#64748b", minWidth: 46, textAlign: "center", fontSize: 13 }}>
                  {done ? `${r.h}–${r.a}` : "vs"}
                </span>
              )}
              <span style={{ ...S.team, textAlign: "right" }}>{m.away} {gf(m.away)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── ADMIN ────────────────────────────────────────────────────────────────
function Admin({ participants, results, togglePaid, removePart, setResult, syncLive, liveStatus }) {
  const [sec, setSec] = useState("jugadores");
  const groupDates = [...new Set(SCHEDULE.filter(m => m.phase === "grupos").map(m => m.date))].sort();
  const today = new Date().toISOString().slice(0, 10);
  const nearDate = groupDates.find(d => d >= today) || groupDates[groupDates.length - 1];
  const [selDate, setSelDate] = useState(nearDate);

  return (
    <div>
      <div style={S.chips}>
        {[["jugadores", "👥 Jugadores"], ["resultados", "⚽ Resultados"], ["elim", "⚔️ Eliminación"]].map(([k, l]) => (
          <button key={k} onClick={() => setSec(k)} style={{ ...S.chip, ...(sec === k ? S.chipOn : {}) }}>{l}</button>
        ))}
      </div>

      {sec === "jugadores" && (
        <div style={S.card}>
          <h2 style={S.cardH}>👥 Participantes ({participants.length})</h2>
          <div style={{ ...S.card, background: "#eff6ff", border: "1px solid #bfdbfe", padding: 12, marginBottom: 10 }}>
            <p style={{ margin: 0, fontSize: 12, color: "#1e40af" }}>
              💡 Los jugadores se inscriben solos desde <strong>"✋ Inscribirse"</strong>. Tú solo confirmas el pago con ✅.
            </p>
          </div>
          {!participants.length && <p style={{ color: "#999", textAlign: "center" }}>Sin participantes aún</p>}
          {participants.map(p => (
            <div key={p.id} style={S.pRow}>
              <span style={{ flex: 1, fontWeight: 600 }}>{p.name}</span>
              <button style={{ ...S.btnSm, background: p.paid ? "#16a34a" : "#f59e0b" }} onClick={() => togglePaid(p.id)}>
                {p.paid ? "✅ Pagó $1" : "⏳ Pendiente"}
              </button>
              <button style={{ ...S.btnSm, background: "#dc2626" }} onClick={() => removePart(p.id)}>✕</button>
            </div>
          ))}
          <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 10, marginBottom: 0 }}>
            Recaudado: ${participants.filter(p => p.paid).length} · Jugadores: {participants.length}
          </p>
        </div>
      )}

      {sec === "resultados" && (
        <div style={S.card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <h2 style={{ ...S.cardH, margin: 0 }}>⚽ Ingresar resultados grupos</h2>
            <div style={{display:"flex",gap:6,flexDirection:"column",alignItems:"flex-end"}}>
              <button style={S.livBtn} onClick={() => syncLive(false)}>{liveStatus === "fetching" ? "⏳" : liveStatus === "ok" ? "🟢" : "🔴"} Sync diario</button>
              <button style={{...S.livBtn,fontSize:10,padding:"3px 8px",opacity:.8}} onClick={() => syncLive(true)}>⚡ Forzar ahora</button>
            </div>
          </div>
          <div style={{ ...S.chips, marginBottom: 12, overflowX: "auto", flexWrap: "nowrap" }}>
            {groupDates.map(d => (
              <button key={d} onClick={() => setSelDate(d)}
                style={{ ...S.chip, ...(selDate === d ? S.chipOn : {}), whiteSpace: "nowrap", flexShrink: 0, padding: "6px 10px" }}>
                {fmtDate(d)}
              </button>
            ))}
          </div>
          {SCHEDULE.filter(m => m.phase === "grupos" && m.date === selDate).map(m => {
            const r = results[m.id] || {};
            return (
              <div key={m.id} style={S.aRow}>
                <span style={{ fontSize: 11, color: "#94a3b8", width: 60, flexShrink: 0 }}>G{m.group} {m.timeEC}</span>
                <span style={{ fontSize: 12, fontWeight: 600, flex: 1 }}>{gf(m.home)} {m.home}</span>
                <div style={S.scw}>
                  <input type="number" min="0" max="20" value={r.h ?? ""}
                    onChange={e => setResult(m.id, "h", e.target.value)} style={S.scSm} />
                  <span style={{ color: "#94a3b8", fontWeight: 700 }}>–</span>
                  <input type="number" min="0" max="20" value={r.a ?? ""}
                    onChange={e => setResult(m.id, "a", e.target.value)} style={S.scSm} />
                </div>
                <span style={{ fontSize: 12, fontWeight: 600, flex: 1, textAlign: "right" }}>{gf(m.away)} {m.away}</span>
              </div>
            );
          })}
        </div>
      )}

      {sec === "elim" && (
        <div style={S.card}>
          <h2 style={S.cardH}>⚔️ Fase eliminatoria</h2>
          {SCHEDULE.filter(m => m.phase === "eliminacion").map(m => {
            const r = results[m.id] || {};
            return (
              <div key={m.id} style={S.aRow}>
                <span style={{ fontSize: 11, color: "#94a3b8", width: 90, flexShrink: 0 }}>{m.label}</span>
                <span style={{ fontSize: 12, flex: 1 }}>{gf(m.home)} {m.home}</span>
                <div style={S.scw}>
                  <input type="number" min="0" max="20" value={r.h ?? ""}
                    onChange={e => setResult(m.id, "h", e.target.value)} style={S.scSm} />
                  <span style={{ color: "#94a3b8", fontWeight: 700 }}>–</span>
                  <input type="number" min="0" max="20" value={r.a ?? ""}
                    onChange={e => setResult(m.id, "a", e.target.value)} style={S.scSm} />
                </div>
                <span style={{ fontSize: 12, flex: 1, textAlign: "right" }}>{gf(m.away)} {m.away}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Empty({ icon, text }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 20px" }}>
      <span style={{ fontSize: 52 }}>{icon}</span>
      <p style={{ color: "#64748b", textAlign: "center", maxWidth: 280, marginTop: 12 }}>{text}</p>
    </div>
  );
}

const S = {
  app: { minHeight: "100vh", background: "#eef2ff", fontFamily: "'Segoe UI',system-ui,sans-serif" },
  loader: { minHeight: "100vh", background: "#1e3a8a", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" },
  hdr: { background: "linear-gradient(135deg,#1e3a8a 0%,#2563eb 100%)", color: "#fff", padding: "14px 14px 0" },
  hRow: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 },
  ttl: { margin: 0, fontSize: 19, fontWeight: 800, letterSpacing: -0.5 },
  sub: { margin: "2px 0 0", fontSize: 11, opacity: .75 },
  sync: { margin: "2px 0 6px", fontSize: 10, opacity: .6 },
  livBtn: { background: "rgba(255,255,255,.2)", border: "1px solid rgba(255,255,255,.3)", borderRadius: 8, color: "#fff", padding: "5px 10px", cursor: "pointer", fontSize: 12, fontWeight: 600 },
  admBtn: { background: "rgba(255,255,255,.15)", border: "none", borderRadius: 8, color: "#fff", padding: "5px 10px", cursor: "pointer", fontSize: 16 },
  nav: { display: "flex", gap: 1, marginTop: 4, overflowX: "auto" },
  tab: { background: "none", border: "none", color: "rgba(255,255,255,.65)", padding: "10px 11px", cursor: "pointer", fontSize: 12, borderBottom: "2px solid transparent", fontWeight: 500, whiteSpace: "nowrap", flexShrink: 0 },
  tabOn: { color: "#fff", borderBottom: "2px solid #fff", fontWeight: 700 },
  main: { padding: "14px", maxWidth: 680, margin: "0 auto" },
  prizes: { display: "flex", gap: 8, marginBottom: 14, background: "linear-gradient(135deg,#1e3a8a,#2563eb)", borderRadius: 12, padding: "12px 14px" },
  card: { background: "#fff", borderRadius: 12, padding: 14, marginBottom: 14, boxShadow: "0 1px 4px rgba(0,0,0,.07)" },
  cardH: { margin: "0 0 12px", fontSize: 15, fontWeight: 700, color: "#1e3a8a" },
  tbl: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  th: { padding: "7px 5px", textAlign: "center", fontSize: 11, color: "#64748b", borderBottom: "2px solid #e2e8f0", fontWeight: 600 },
  td: { padding: "9px 5px", textAlign: "center", borderBottom: "1px solid #f1f5f9" },
  chips: { display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 4 },
  chip: { padding: "7px 12px", borderRadius: 20, border: "2px solid #e2e8f0", background: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 500, color: "#475569" },
  chipOn: { border: "2px solid #1d4ed8", background: "#eff6ff", color: "#1d4ed8", fontWeight: 700 },
  mCard: { background: "#fff", borderRadius: 10, padding: "11px 12px", marginBottom: 9, boxShadow: "0 1px 3px rgba(0,0,0,.06)" },
  mDone: { background: "#f8faff", opacity: .92 },
  mMeta: { display: "flex", alignItems: "center", gap: 8, marginBottom: 5 },
  badge: { fontSize: 11, color: "#fff", borderRadius: 4, padding: "2px 7px", fontWeight: 700 },
  mRow: { display: "flex", alignItems: "center", gap: 8 },
  team: { flex: 1, fontSize: 12, fontWeight: 600, color: "#1e293b" },
  scw: { display: "flex", alignItems: "center", gap: 4 },
  scIn: { width: 38, textAlign: "center", border: "2px solid #e2e8f0", borderRadius: 6, padding: "5px 3px", fontSize: 15, fontWeight: 700, color: "#1e3a8a", outline: "none" },
  scLk: { background: "#f1f5f9", color: "#94a3b8", border: "2px solid #f1f5f9" },
  scSm: { width: 32, textAlign: "center", border: "2px solid #e2e8f0", borderRadius: 6, padding: "4px 2px", fontSize: 13, fontWeight: 700, color: "#1e3a8a", outline: "none" },
  aRow: { display: "flex", alignItems: "center", gap: 6, padding: "5px 0", borderBottom: "1px solid #f8faff" },
  pRow: { display: "flex", alignItems: "center", gap: 8, padding: "8px 0", borderBottom: "1px solid #f8faff" },
  btnP: { padding: "10px 16px", background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: 14 },
  btnG: { padding: "10px 16px", background: "#f1f5f9", color: "#475569", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: 14 },
  btnSm: { padding: "6px 10px", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600, fontSize: 12 },
  inp: { padding: "10px 12px", border: "2px solid #e2e8f0", borderRadius: 8, fontSize: 14, outline: "none" },
  ov: { position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 },
  modal: { background: "#fff", borderRadius: 16, padding: 24, width: 300, boxShadow: "0 20px 60px rgba(0,0,0,.3)" },
  toast: { position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)", background: "#1e3a8a", color: "#fff", padding: "11px 22px", borderRadius: 50, fontSize: 13, fontWeight: 600, zIndex: 200, boxShadow: "0 4px 20px rgba(0,0,0,.3)", whiteSpace: "nowrap" },
  lnk: { background: "none", border: "none", color: "#1d4ed8", cursor: "pointer", fontWeight: 600, textDecoration: "underline", padding: 0 },
};
