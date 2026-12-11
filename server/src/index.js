// Online-Server für Kahvehane Batak.
//  /api/v3/tisch/<code>?rolle=host|gast[&warte=1]  WebSocket: vermittelt zwischen Gastgeber und bis zu 3 Gästen (wie früher PeerJS).
//                                                   Das Spiel selbst rechnet weiter der Gastgeber im Handy.
//  /api/v3/zentrale                                 WebSocket: Profil ohne Anmeldung, Freunde, online/spielt, Einladungen,
//                                                   Schnelles Spiel mit Fremden, Blockieren, Melden, Profil löschen.
import { DurableObject } from "cloudflare:workers";
import { pruefeName } from "./namen.js";
import { APP } from "./app.gen.js";   // die App selbst (werkzeug/app-in-worker.js)

const MAX_NACHRICHT = 64 * 1024;
const MODI = ["ihaleli", "esli", "kozmaca"];
const CODE_ZEICHEN = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const TAG = 24 * 3600 * 1000;
// Datenschutz: Fristen müssen zu datenschutz.html passen
const PROFIL_INAKTIV = 365 * TAG;   // Profile ohne Anmeldung seit 12 Monaten werden gelöscht
const MELDUNG_FRIST = 180 * TAG;    // Meldungen werden nach 180 Tagen gelöscht
// Missbrauchsschutz: neue Profile je IP und Stunde, Meldungen je Profil und Tag
const MAX_PROFILE_JE_IP = 5, MAX_MELDUNGEN_JE_TAG = 20;

const zufall = (n, zeichen = CODE_ZEICHEN) => {
  const b = crypto.getRandomValues(new Uint8Array(n));
  return [...b].map(x => zeichen[x % zeichen.length]).join("");
};
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const sha = async s => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const json = m => JSON.stringify(m);
const leseAnhang = ws => { try { return ws.deserializeAttachment() || {}; } catch { return {}; } };
const sende = (ws, m) => { try { ws.send(json(m)); } catch {} };

function wsPaar() {
  const p = new WebSocketPair();
  return [p[0], p[1]];
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const teile = url.pathname.split("/").filter(Boolean);
    if (teile[0] !== "api") return datei(url.pathname);
    if (teile[1] !== "v3") return new Response("unbekannt", { status: 404 });
    if (teile[2] === "ping") return new Response("ok", { headers: { "access-control-allow-origin": "*" } });
    if (req.headers.get("upgrade") !== "websocket") return new Response("WebSocket erwartet", { status: 426 });
    if (teile[2] === "tisch" && /^[A-Za-z0-9]{4,12}$/.test(teile[3] || "")) return env.TISCH.get(env.TISCH.idFromName("v3-" + teile[3])).fetch(req);
    if (teile[2] === "zentrale") return env.ZENTRALE.get(env.ZENTRALE.idFromName("haupt")).fetch(req);
    return new Response("unbekannt", { status: 404 });
  },
  // Cron (wrangler.toml [triggers]): einmal täglich alte Profile und Meldungen löschen
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(env.ZENTRALE.get(env.ZENTRALE.idFromName("haupt")).aufraeumen());
  },
};

/* ---------------- App-Dateien ausliefern ---------------- */
const roh = {};
function datei(pfad) {
  const f = APP[pfad] || APP[pfad.replace(/\/$/, "") + "/index.html"];
  if (!f) return new Response("Nicht gefunden", { status: 404 });
  if (!roh[pfad]) roh[pfad] = Uint8Array.from(atob(f.b64), c => c.charCodeAt(0));
  const frisch = /\/$|\.(html|js|webmanifest|json)$/.test(pfad);
  return new Response(roh[pfad], { headers: { "content-type": f.typ, "cache-control": frisch ? "no-cache" : "public, max-age=604800",
    "x-content-type-options": "nosniff", ...(pfad.includes("assetlinks") ? { "access-control-allow-origin": "*" } : {}) } });
}

/* ---------------- Tisch: ein Spielcode, ein Gastgeber, bis zu 3 Gäste ---------------- */
export class Tisch extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  host() { return this.ctx.getWebSockets("host").find(w => { const a = leseAnhang(w); return a.rolle === "host" && !a.weg; }) || null; }
  gaeste() { return this.ctx.getWebSockets("gast").filter(w => { const a = leseAnhang(w); return a.id && !a.weg; }); }

  async fetch(req) {
    const url = new URL(req.url);
    const rolle = url.searchParams.get("rolle") === "host" ? "host" : "gast";
    const [client, server] = wsPaar();
    const host = this.host();
    if (rolle === "host") {
      this.ctx.acceptWebSocket(server, ["host"]);
      if (host) { sende(server, { sys: "vergeben" }); server.close(1000, "vergeben"); return new Response(null, { status: 101, webSocket: client }); }
      server.serializeAttachment({ rolle: "host" });
      sende(server, { sys: "bereit" });
      for (const g of this.gaeste()) { sende(server, { sys: "dazu", id: leseAnhang(g).id }); sende(g, { sys: "offen" }); }
    } else {
      this.ctx.acceptWebSocket(server, ["gast"]);
      if (this.gaeste().length >= 3) { sende(server, { sys: "voll" }); server.close(1000, "voll"); }
      else if (!host && url.searchParams.get("warte") !== "1") { sende(server, { sys: "keinHost" }); server.close(1000, "kein Host"); }
      else {
        const id = "g" + zufall(8);
        server.serializeAttachment({ rolle: "gast", id });
        if (host) { sende(host, { sys: "dazu", id }); sende(server, { sys: "offen" }); }
      }
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, roh) {
    if (typeof roh !== "string" || roh.length > MAX_NACHRICHT) return;
    let d; try { d = JSON.parse(roh); } catch { return; }
    const a = leseAnhang(ws);
    if (a.rolle === "host") {
      const g = this.gaeste().find(x => leseAnhang(x).id === d.an);
      if (g) sende(g, { sys: "n", m: d.m });
    } else if (a.rolle === "gast") {
      const h = this.host();
      if (h) sende(h, { sys: "n", id: a.id, m: d.m });
    }
  }
  async webSocketClose(ws) { this.weg(ws); }
  async webSocketError(ws) { this.weg(ws); }
  weg(ws) {
    const a = leseAnhang(ws);
    if (a.weg) return;
    try { ws.serializeAttachment({ ...a, weg: true }); } catch {}
    if (a.rolle === "host") for (const g of this.gaeste()) { sende(g, { sys: "zu" }); try { g.close(1000, "Gastgeber weg"); } catch {} }
    else if (a.rolle === "gast") { const h = this.host(); if (h) sende(h, { sys: "weg", id: a.id }); }
    try { ws.close(1000, "tschüss"); } catch {}
  }
}

/* ---------------- Zentrale: Profile, Freunde, Einladungen, Schnelles Spiel ---------------- */
export class Zentrale extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS spieler (id TEXT PRIMARY KEY, hash TEXT NOT NULL, name TEXT NOT NULL, code TEXT UNIQUE NOT NULL, erstellt INTEGER, gesehen INTEGER);
      CREATE TABLE IF NOT EXISTS freunde (a TEXT NOT NULL, b TEXT NOT NULL, PRIMARY KEY (a, b));
      CREATE TABLE IF NOT EXISTS block (a TEXT NOT NULL, b TEXT NOT NULL, PRIMARY KEY (a, b));
      CREATE TABLE IF NOT EXISTS meldung (von TEXT, ueber TEXT, name TEXT, grund TEXT, zeit INTEGER);`);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  async fetch(req) {
    const [client, server] = wsPaar();
    this.ctx.acceptWebSocket(server);
    // Nur eine Prüfsumme der IP, nur an der Verbindung (für das Limit beim Profil-Anlegen), nie in der Datenbank
    // (Lokal bei wrangler dev kommt 127.0.0.1/::1 – dort kein Limit, sonst scheitern die Tests; bei Cloudflare nie.)
    const ip = (req.headers.get("cf-connecting-ip") || "").replace(/^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/, "");
    server.serializeAttachment(ip ? { ip: (await sha("batak-ip:" + ip)).slice(0, 16) } : {});
    return new Response(null, { status: 101, webSocket: client });
  }

  zeile(q, ...p) { return this.sql.exec(q, ...p).toArray()[0] || null; }
  socketsVon(id) { return this.ctx.getWebSockets().filter(w => leseAnhang(w).id === id); }
  anAlle(id, m) { for (const w of this.socketsVon(id)) sende(w, m); }
  zustand(id) {
    const s = this.socketsVon(id);
    return !s.length ? "aus" : s.some(w => leseAnhang(w).spielt) ? "spielt" : "online";
  }
  blockiert(a, b) { return !!this.zeile("SELECT 1 AS x FROM block WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)", a, b, b, a); }
  freundesliste(id) {
    return this.sql.exec("SELECT s.id, s.name, s.code FROM freunde f JOIN spieler s ON s.id = f.b WHERE f.a = ? ORDER BY s.name", id).toArray()
      .map(f => ({ ...f, zustand: this.zustand(f.id) }));
  }
  sendeFreunde(id) { if (this.socketsVon(id).length) this.anAlle(id, { k: "freunde", liste: this.freundesliste(id) }); }
  meldeFreunden(id) { for (const f of this.sql.exec("SELECT b FROM freunde WHERE a = ?", id).toArray()) this.sendeFreunde(f.b); }
  profil(id) { const s = this.zeile("SELECT id, name, code FROM spieler WHERE id = ?", id); return s && { k: "profil", ...s }; }

  async webSocketMessage(ws, roh) {
    if (typeof roh !== "string" || roh.length > 4096) return;
    let d; try { d = JSON.parse(roh); } catch { return; }
    if (!d || typeof d !== "object") return;
    const a = leseAnhang(ws), jetzt = Date.now();
    const antwort = m => sende(ws, { ...m, r: d.r });

    if (d.k === "neu") {
      const name = pruefeName(d.name);
      if (!name) return antwort({ k: "fehler", f: "name" });
      if (a.ip && !this.zaehle("profil:" + a.ip, MAX_PROFILE_JE_IP, 3600 * 1000, jetzt)) return antwort({ k: "fehler", f: "zuviel" });
      const id = crypto.randomUUID(), geheim = hex(crypto.getRandomValues(new Uint8Array(24)));
      let code; do code = zufall(6); while (this.zeile("SELECT 1 AS x FROM spieler WHERE code = ?", code));
      this.sql.exec("INSERT INTO spieler (id, hash, name, code, erstellt, gesehen) VALUES (?, ?, ?, ?, ?, ?)", id, await sha(geheim), name, code, jetzt, jetzt);
      ws.serializeAttachment({ id, ip: a.ip });
      antwort({ ...this.profil(id), geheim });
      return this.sendeFreunde(id);
    }
    if (d.k === "anmelden") {
      const s = this.zeile("SELECT hash FROM spieler WHERE id = ?", String(d.id || ""));
      if (!s || s.hash !== await sha(String(d.geheim || ""))) return antwort({ k: "fehler", f: "unbekannt" });
      ws.serializeAttachment({ id: d.id, ip: a.ip });
      this.sql.exec("UPDATE spieler SET gesehen = ? WHERE id = ?", jetzt, d.id);
      antwort(this.profil(d.id));
      this.sendeFreunde(d.id);
      return this.meldeFreunden(d.id);
    }
    const ich = a.id;
    if (!ich) return antwort({ k: "fehler", f: "anmelden" });

    switch (d.k) {
      case "name": {
        const name = pruefeName(d.name);
        if (!name) return antwort({ k: "fehler", f: "name" });
        this.sql.exec("UPDATE spieler SET name = ? WHERE id = ?", name, ich);
        antwort(this.profil(ich)); this.anAlle(ich, this.profil(ich));
        return this.meldeFreunden(ich);
      }
      case "freundDazu": {
        const f = this.zeile("SELECT id FROM spieler WHERE code = ?", String(d.code || "").toUpperCase().replace(/[^A-Z0-9]/g, ""));
        if (!f || this.blockiert(ich, f.id)) return antwort({ k: "fehler", f: "code" });
        if (f.id === ich) return antwort({ k: "fehler", f: "selbst" });
        this.sql.exec("INSERT OR IGNORE INTO freunde (a, b) VALUES (?, ?), (?, ?)", ich, f.id, f.id, ich);
        antwort({ k: "ok" });
        this.sendeFreunde(ich); return this.sendeFreunde(f.id);
      }
      case "freundWeg": {
        this.sql.exec("DELETE FROM freunde WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)", ich, d.id, d.id, ich);
        antwort({ k: "ok" });
        this.sendeFreunde(ich); return this.sendeFreunde(String(d.id));
      }
      case "blockieren": {
        if (!this.zeile("SELECT 1 AS x FROM spieler WHERE id = ?", String(d.id || "")) || d.id === ich) return antwort({ k: "fehler", f: "code" });
        this.sql.exec("INSERT OR IGNORE INTO block (a, b) VALUES (?, ?)", ich, d.id);
        this.sql.exec("DELETE FROM freunde WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)", ich, d.id, d.id, ich);
        antwort({ k: "ok" });
        this.sendeFreunde(ich); return this.sendeFreunde(d.id);
      }
      case "melden": {
        const s = this.zeile("SELECT name FROM spieler WHERE id = ?", String(d.id || ""));
        const heute = this.zeile("SELECT COUNT(*) AS n FROM meldung WHERE von = ? AND zeit > ?", ich, jetzt - TAG);
        if (heute && heute.n >= MAX_MELDUNGEN_JE_TAG) return antwort({ k: "fehler", f: "zuviel" });
        if (s) this.sql.exec("INSERT INTO meldung (von, ueber, name, grund, zeit) VALUES (?, ?, ?, ?, ?)", ich, d.id, s.name, String(d.grund || "").slice(0, 40), jetzt);
        return antwort({ k: "ok" });
      }
      case "status": {
        ws.serializeAttachment({ ...a, spielt: !!d.spielt });
        return this.meldeFreunden(ich);
      }
      case "einladen": {
        const f = String(d.id || "");
        if (!this.zeile("SELECT 1 AS x FROM freunde WHERE a = ? AND b = ?", ich, f)) return antwort({ k: "fehler", f: "code" });
        const tisch = String(d.tisch || ""), modus = MODI.includes(d.modus) ? d.modus : "ihaleli";
        if (!/^[A-Za-z0-9]{4,12}$/.test(tisch)) return antwort({ k: "fehler", f: "tisch" });
        const s = this.zeile("SELECT name FROM spieler WHERE id = ?", ich);
        this.anAlle(f, { k: "einladung", von: { id: ich, name: s.name }, tisch, modus });
        return antwort({ k: "ok", online: this.socketsVon(f).length > 0 });
      }
      case "suche": {
        if (!MODI.includes(d.modus)) return antwort({ k: "fehler", f: "modus" });
        ws.serializeAttachment({ ...a, sucht: { modus: d.modus, seit: jetzt } });
        antwort({ k: "ok" });
        await this.gruppieren();
        return this.weckerStellen();
      }
      case "sucheAbbrechen": {
        ws.serializeAttachment({ ...a, sucht: null });
        return antwort({ k: "ok" });
      }
      case "loeschen": {
        const freunde = this.entferne(ich);
        for (const w of this.socketsVon(ich)) { sende(w, { k: "geloescht", r: w === ws ? d.r : undefined }); w.serializeAttachment({}); try { w.close(1000, "gelöscht"); } catch {} }
        for (const f of freunde) this.sendeFreunde(f);
        return;
      }
    }
  }

  // Ein Profil samt allem, was daran hängt, löschen. Gibt die Freunde zurück (deren Liste neu schicken).
  entferne(id) {
    const freunde = this.sql.exec("SELECT b FROM freunde WHERE a = ?", id).toArray().map(x => x.b);
    this.sql.exec("DELETE FROM freunde WHERE a = ? OR b = ?", id, id);
    this.sql.exec("DELETE FROM block WHERE a = ? OR b = ?", id, id);
    this.sql.exec("DELETE FROM meldung WHERE von = ? OR ueber = ?", id, id);
    this.sql.exec("DELETE FROM spieler WHERE id = ?", id);
    return freunde;
  }

  // Einfaches Limit im Arbeitsspeicher (festes Zeitfenster). Geht beim Schlafen des Objekts verloren – reicht als Bremse.
  zaehle(schluessel, max, fenster, jetzt) {
    if (!this.limits) this.limits = new Map();
    if (this.limits.size > 5000) for (const [k, v] of this.limits) if (jetzt - v.seit >= fenster) this.limits.delete(k);
    const x = this.limits.get(schluessel);
    if (!x || jetzt - x.seit >= fenster) { this.limits.set(schluessel, { seit: jetzt, n: 1 }); return true; }
    if (x.n >= max) return false;
    x.n++; return true;
  }

  // Täglich vom Cron gerufen: Profile ohne Anmeldung seit 12 Monaten und Meldungen älter als 180 Tage löschen.
  // Wer gerade verbunden ist, bleibt (gilt als aktiv). Ergebnis nur als Anzahl, nie mit Namen oder Kennungen.
  async aufraeumen(jetzt = Date.now()) {
    const verbunden = new Set(this.ctx.getWebSockets().map(w => leseAnhang(w).id).filter(Boolean));
    const alt = this.sql.exec("SELECT id FROM spieler WHERE COALESCE(gesehen, erstellt, 0) < ?", jetzt - PROFIL_INAKTIV).toArray()
      .map(x => x.id).filter(id => !verbunden.has(id));
    const benachrichtigen = new Set();
    for (const id of alt) for (const f of this.entferne(id)) benachrichtigen.add(f);
    for (const f of benachrichtigen) this.sendeFreunde(f);
    const vorher = this.zeile("SELECT COUNT(*) AS n FROM meldung").n;
    this.sql.exec("DELETE FROM meldung WHERE zeit IS NULL OR zeit < ?", jetzt - MELDUNG_FRIST);
    const meldungen = vorher - this.zeile("SELECT COUNT(*) AS n FROM meldung").n;
    return { profile: alt.length, meldungen };
  }

  // Schnelles Spiel: bis zu 4 Suchende derselben Spielart an einen Tisch. Zu viert sofort,
  // sonst nach 12 s mit 2–3 Menschen (Rest Computer). Wer nach 30 s allein ist, bekommt „keiner“.
  async gruppieren() {
    const jetzt = Date.now();
    for (const modus of MODI) {
      const suchend = this.ctx.getWebSockets().filter(w => { const x = leseAnhang(w); return x.id && x.sucht && x.sucht.modus === modus; })
        .sort((p, q) => leseAnhang(p).sucht.seit - leseAnhang(q).sucht.seit);
      const frei = [...suchend];
      while (frei.length) {
        const gruppe = [frei.shift()];
        for (let i = 0; i < frei.length && gruppe.length < 4;) {
          const id = leseAnhang(frei[i]).id;
          if (gruppe.some(g => { const gid = leseAnhang(g).id; return gid === id || this.blockiert(gid, id); })) i++;
          else gruppe.push(frei.splice(i, 1)[0]);
        }
        const wartet = jetzt - leseAnhang(gruppe[0]).sucht.seit;
        if (gruppe.length === 4 || (gruppe.length >= 2 && wartet >= 12000)) this.bilde(gruppe, modus);
        else if (gruppe.length === 1 && wartet >= 30000) {
          gruppe[0].serializeAttachment({ ...leseAnhang(gruppe[0]), sucht: null });
          sende(gruppe[0], { k: "keiner" });
        }
      }
    }
  }
  bilde(gruppe, modus) {
    const tisch = "m" + zufall(8, "abcdefghijkmnpqrstuvwxyz23456789");
    const spieler = gruppe.map(w => { const id = leseAnhang(w).id; return { id, name: (this.zeile("SELECT name FROM spieler WHERE id = ?", id) || {}).name || "" }; });
    gruppe.forEach((w, i) => {
      w.serializeAttachment({ ...leseAnhang(w), sucht: null });
      sende(w, { k: "gefunden", rolle: i === 0 ? "host" : "gast", tisch, modus, spieler });
    });
  }
  async weckerStellen() {
    const sucht = this.ctx.getWebSockets().some(w => leseAnhang(w).sucht);
    if (sucht && !(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 3000);
  }
  async alarm() { await this.gruppieren(); await this.weckerStellen(); }

  async webSocketClose(ws) { this.weg(ws); }
  async webSocketError(ws) { this.weg(ws); }
  weg(ws) {
    const a = leseAnhang(ws);
    try { ws.serializeAttachment({}); } catch {}
    try { ws.close(1000, "tschüss"); } catch {}
    if (a.id) this.meldeFreunden(a.id);
  }
}
