// Cloudflare Worker „familien-standort“ (Henning 11.12.2026): Empfänger für OwnTracks (HTTP-Modus) auf den Kinder-iPhones.
// Speichert nur den LETZTEN Standort je Kind (KV-Bindung ORTE), keine Historie.
// Einstellungen im Worker (Variablen und Geheimnisse):  OT_PASSWORT = Passwort, das in OwnTracks eingetragen wird
//                                                      LESE_SCHLUESSEL = Schlüssel, mit dem das Dashboard liest
// OwnTracks:  Modus HTTP, URL https://<worker>.workers.dev/pub, Benutzer-ID anna bzw. felix, Passwort = OT_PASSWORT
// Dashboard:  GET https://<worker>.workers.dev/orte?k=<LESE_SCHLUESSEL>
const KINDER = ["anna", "felix"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Cache-Control": "no-store" };

function gleich(a, b) { // Vergleich ohne Zeitverrat
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });

    if (url.pathname === "/pub" && req.method === "POST") {
      const auth = req.headers.get("Authorization") || "";
      let user = "", pass = "";
      try { [user, pass] = atob(auth.replace(/^Basic\s+/i, "")).split(":"); } catch (e) {}
      user = (user || req.headers.get("X-Limit-U") || "").toLowerCase();
      if (!KINDER.includes(user) || !gleich(pass || "", env.OT_PASSWORT || "")) return new Response("nein", { status: 401 });
      let p = null;
      try { p = await req.json(); } catch (e) {}
      if (p && p._type === "location" && typeof p.lat === "number" && typeof p.lon === "number") {
        const alt = JSON.parse((await env.ORTE.get(user)) || "null");
        if (!alt || (p.tst || 0) >= (alt.tst || 0)) {
          await env.ORTE.put(user, JSON.stringify({
            lat: p.lat, lon: p.lon, tst: p.tst || Math.floor(Date.now() / 1000), acc: p.acc || null,
            batt: p.batt ?? null, inregions: Array.isArray(p.inregions) ? p.inregions : [], vel: p.vel ?? null
          }));
        }
      }
      return new Response("[]", { headers: { "Content-Type": "application/json" } });
    }

    if (url.pathname === "/orte" && req.method === "GET") {
      if (!gleich(url.searchParams.get("k") || "", env.LESE_SCHLUESSEL || "")) return new Response("nein", { status: 401, headers: CORS });
      const aus = {};
      for (const k of KINDER) aus[k] = JSON.parse((await env.ORTE.get(k)) || "null");
      return new Response(JSON.stringify(aus), { headers: { ...CORS, "Content-Type": "application/json" } });
    }
    return new Response("ok", { headers: CORS });
  }
};
