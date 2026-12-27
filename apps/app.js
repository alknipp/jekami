"use strict";

/* Die Liste. Neue App: Zeile ergänzen. Die Nummer steht im App-Store-Link hinter "id". */
const APPS = [
  [6473753684, "Claude"],
  [1125420102, "Nextcloud"],
  [828889166,  "DIE ZEIT – Nachrichten"],
  [583275390,  "DIE ZEIT E-Paper"],
  [874139669,  "Signal"],
  [686449807,  "Telegram"],
  [310633997,  "WhatsApp"],
  [363590051,  "Netflix"],
  [1057750338, "UniFi"],
  [1392492235, "UniFi Protect"],
  [414834813,  "Pocket Casts"],
  [544007664,  "YouTube"],
  [1557175442, "Obsidian"],
  [1527048638, "CrewLine"],
  [1231996198, "OffBlock"],
  [585027354,  "Google Maps"],
  [581508432,  "Pilots Atlas"],
  [1161387262, "Windy.com"],
  [6752891443, "Onleihe 3"],
  [422554835,  "Onleihe (alte App)"],
  [633263810,  "DWD FlugWetter"],
  [299219152,  "Lufthansa"],
  [1063273316, "Eurowings"],
  [1137397744, "Bitwarden"],
  [288429040,  "LinkedIn"],
];

const LAND = "de";
const link = id => `https://apps.apple.com/${LAND}/app/id${id}`;
const $ = s => document.querySelector(s);

/* Speicher: haken = {id: abgehakte Version}, weg = [ids], stand = letzte Abfrage */
const speicher = {
  lies(name, sonst) {
    try { return JSON.parse(localStorage.getItem("applinks." + name)) ?? sonst; } catch { return sonst; }
  },
  schreib(name, wert) {
    try { localStorage.setItem("applinks." + name, JSON.stringify(wert)); } catch { /* ohne Speicher geht es auch */ }
  },
};
let haken = speicher.lies("haken", {});
let weg = speicher.lies("weg", []);
let daten = speicher.lies("daten", {});
let zeit = speicher.lies("zeit", null);
let bearbeiten = false;

/* Apples öffentliche Abfrage, als Skript geladen, weil sie so von jeder Seite aus erlaubt ist */
function abfragen() {
  return new Promise((ok, nein) => {
    const name = "appstore" + Date.now();
    const s = document.createElement("script");
    const ende = f => { clearTimeout(uhr); delete window[name]; s.remove(); f(); };
    const uhr = setTimeout(() => ende(() => nein(new Error("Zeit"))), 15000);
    window[name] = a => ende(() => ok(a.results || []));
    s.onerror = () => ende(() => nein(new Error("Netz")));
    s.src = `https://itunes.apple.com/lookup?id=${APPS.map(a => a[0]).join(",")}&country=${LAND}&callback=${name}`;
    document.head.append(s);
  });
}

async function laden() {
  $("#neu").disabled = true;
  $("#stand").textContent = "Versionen werden abgefragt …";
  $("#fehler").hidden = true;
  try {
    const treffer = await abfragen();
    if (!treffer.length) throw new Error("leer");
    const frisch = {};
    for (const t of treffer) {
      frisch[t.trackId] = { v: String(t.version), d: t.currentVersionReleaseDate, b: t.artworkUrl100 };
    }
    daten = frisch;
    zeit = Date.now();
    speicher.schreib("daten", daten);
    speicher.schreib("zeit", zeit);
  } catch {
    $("#fehler").textContent = zeit
      ? "Apple ist gerade nicht erreichbar. Du siehst die Versionen der letzten Abfrage, die Links funktionieren trotzdem."
      : "Apple ist gerade nicht erreichbar, deshalb fehlen die Versionen. Die Links funktionieren trotzdem.";
    $("#fehler").hidden = false;
  }
  $("#neu").disabled = false;
  zeichnen();
}

const tag = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short", year: "numeric" });
const tagKurz = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short" });
const uhrzeit =new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const relativ = new Intl.RelativeTimeFormat("de-DE", { numeric: "auto" });
function alter(iso) {
  const mitternacht = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const d = new Date(iso);
  const tage = Math.round((mitternacht(new Date()) - mitternacht(d)) / 864e5);
  if (tage < 14) return relativ.format(-tage, "day");
  return "am " + (d.getFullYear() === new Date().getFullYear() ? tagKurz : tag).format(d);
}

function el(art, klasse, text) {
  const e = document.createElement(art);
  if (klasse) e.className = klasse;
  if (text != null) e.textContent = text;
  return e;
}

function karte([id, name], zustand) {
  const info = daten[id];
  const li = el("li", "app" + (zustand === "update" ? " update" : ""));

  const a = el("a");
  a.href = link(id);
  a.rel = "noopener noreferrer";
  const bild = el("div", "bild", name[0]);
  bild.setAttribute("aria-hidden", "true");
  if (info?.b && /^https:\/\/[a-z0-9-]+\.mzstatic\.com\//.test(info.b)) {
    const img = new Image();
    img.alt = "";
    img.onload = () => bild.replaceChildren(img);
    img.src = info.b.replace("100x100bb", "200x200bb");
  }
  const angaben = el("div", "angaben");
  angaben.append(el("div", "name", name));
  if (info) {
    angaben.append(
      el("div", "version", zustand === "update" ? `${haken[id]} → ${info.v}` : `Version ${info.v}`),
      el("div", "datum", `erschienen ${alter(info.d)}`));
  } else {
    angaben.append(el("div", "version", zeit ? "Nicht im deutschen App Store gefunden" : "Version unbekannt"));
  }
  a.append(bild, angaben);
  li.append(a);

  if (bearbeiten) {
    const versteckt = weg.includes(id);
    const b = el("button", "haken weg", versteckt ? "Einblenden" : "Ausblenden");
    b.type = "button";
    b.setAttribute("aria-label", `${name} ${versteckt ? "einblenden" : "ausblenden"}`);
    b.onclick = () => {
      weg = versteckt ? weg.filter(x => x !== id) : [...weg, id];
      speicher.schreib("weg", weg);
      zeichnen();
    };
    li.append(b);
  } else {
    const b = el("button", "haken");
    b.type = "button";
    b.disabled = !info;
    b.setAttribute("aria-pressed", String(zustand === "aktuell"));
    b.setAttribute("aria-label", `${name} ist aktuell`);
    const kreis = el("span");
    kreis.innerHTML = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5l3.4 3.4L14 5.8"/></svg>';
    b.append(kreis);
    b.onclick = () => {
      if (zustand === "aktuell") delete haken[id]; else haken[id] = info.v;
      speicher.schreib("haken", haken);
      zeichnen();
    };
    li.append(b);
  }
  return li;
}

function zeichnen() {
  const gruppen = { update: [], offen: [], aktuell: [], weg: [] };
  for (const app of APPS) {
    const id = app[0], v = daten[id]?.v;
    if (weg.includes(id)) gruppen.weg.push(app);
    else if (!haken[id]) gruppen.offen.push(app);
    else if (v && haken[id] !== v) gruppen.update.push(app);
    else gruppen.aktuell.push(app);
  }
  const neueste = (a, b) => (daten[b[0]]?.d || "").localeCompare(daten[a[0]]?.d || "");
  const abc = (a, b) => a[1].localeCompare(b[1], "de");
  gruppen.update.sort(neueste);
  gruppen.offen.sort(neueste);
  gruppen.aktuell.sort(abc);
  gruppen.weg.sort(abc);

  for (const [name, apps] of Object.entries(gruppen)) {
    const s = $("#s-" + name);
    s.hidden = !apps.length || (name === "weg" && !bearbeiten);
    s.querySelector(".zahl").textContent = apps.length;
    s.querySelector("ul").replaceChildren(...apps.map(app => karte(app, name)));
  }

  const n = gruppen.update.length;
  $("#start").hidden = Object.keys(haken).length > 0;
  $("#alle").disabled = !zeit || !(gruppen.update.length + gruppen.offen.length);
  if (zeit) {
    const was = n === 1 ? "1 Update verfügbar" : n ? `${n} Updates verfügbar`
      : gruppen.offen.length ? `${gruppen.offen.length} noch nicht abgehakt` : "Alles aktuell";
    $("#stand").textContent = `${was} · Stand ${uhrzeit.format(zeit)} Uhr`;
  } else {
    $("#stand").textContent = "Versionen noch nicht abgefragt";
  }
}

$("#neu").onclick = laden;
$("#alle").onclick = () => {
  for (const [id] of APPS) if (!weg.includes(id) && daten[id]) haken[id] = daten[id].v;
  speicher.schreib("haken", haken);
  zeichnen();
};
$("#bearbeiten").onclick = () => {
  bearbeiten = !bearbeiten;
  $("#bearbeiten").setAttribute("aria-pressed", String(bearbeiten));
  $("#bearbeiten").textContent = bearbeiten ? "Fertig" : "Ausblenden";
  zeichnen();
};
/* Beim Zurückkommen nach längerer Pause neu abfragen */
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && Date.now() - (zeit || 0) > 36e5) laden();
});

zeichnen();
laden();
