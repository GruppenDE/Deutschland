/**
 * GruppenDE – Vorschau beim Teilen (Open Graph por grupo), como groupio.app
 *
 * Rutas (configúralas en Cloudflare → Workers Routes):
 *   gruppende.de/group/join/*   → vista previa de un grupo
 *   gruppende.de/og/group/*     → imagen del grupo (decodifica el base64 de Firestore)
 *
 * Por qué hace falta: WhatsApp/Telegram NO ejecutan JavaScript. Solo leen el HTML
 * que devuelve el servidor, así que las metaetiquetas deben venir ya puestas.
 */

const PROJECT_ID = "gruppende-94f00";
const API_KEY = "AIzaSyA3GpW1N7i9YNdw7KtZXx5VFgWyWoyoBYM"; // la misma clave web pública de tu index.html
const SITE = "https://gruppende.de";
const FALLBACK_IMG = SITE + "/icon-512x512.png?v=3";

/* ── Mismas funciones que en tu index.html (deben dar el mismo resultado) ── */
function generarSlug(nombre) {
  return nombre
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/\uFE0F/g, "")
    .replace(/[\u{1F1E6}-\u{1F1FF}]/gu, "")
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase();
}
function _normSlug(s) { return (s || "").toLowerCase().replace(/-+/g, "-").replace(/^-|-$/g, ""); }
function codigoGrupo(nombre) {
  let h = 7;
  for (const ch of nombre) h = (Math.imul(h, 31) + ch.codePointAt(0)) >>> 0;
  return String(10000 + (h % 90000));
}

/* ── Leer grupos de Firestore (REST, sin SDK) ── */
async function cargarGrupos() {
  const grupos = [];
  let pageToken = "";
  do {
    const u =
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/grupos_extra` +
      `?pageSize=300&key=${API_KEY}` + (pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : "");
    const r = await fetch(u, { cf: { cacheTtl: 300, cacheEverything: true } });
    if (!r.ok) break;
    const j = await r.json();
    for (const d of j.documents || []) {
      const f = d.fields || {};
      const s = (k) => (f[k] && f[k].stringValue) || "";
      grupos.push({
        nombre: s("nombre"),
        plataforma: s("plataforma"),
        categoria: s("categoria"),
        descripcion: s("descripcion"),
        img: s("img"),
      });
    }
    pageToken = j.nextPageToken || "";
  } while (pageToken);
  return grupos;
}

function buscarGrupo(grupos, token) {
  const m = (token || "").match(/^(.*)-(\d{5})$/);
  if (m) {
    const porCodigo = grupos.filter((g) => g.nombre && codigoGrupo(g.nombre) === m[2]);
    return (
      porCodigo.find((g) => _normSlug(generarSlug(g.nombre)) === _normSlug(m[1])) ||
      grupos.find((g) => _normSlug(generarSlug(g.nombre)) === _normSlug(m[1])) ||
      (porCodigo.length === 1 ? porCodigo[0] : null)
    );
  }
  return grupos.find((g) => _normSlug(generarSlug(g.nombre)) === _normSlug(token)) || null;
}

/* ── Imagen: /og/group/<token>.jpg ── */
async function servirImagen(token) {
  const g = buscarGrupo(await cargarGrupos(), token);
  if (!g || !g.img) return Response.redirect(FALLBACK_IMG, 302);
  if (/^https?:\/\//i.test(g.img)) return Response.redirect(g.img, 302);
  const m = g.img.match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i);
  if (!m) return Response.redirect(FALLBACK_IMG, 302);
  const bin = atob(m[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, {
    headers: { "content-type": m[1], "cache-control": "public, max-age=86400" },
  });
}

/* ── Página: index.html con las metaetiquetas del grupo ── */
async function servirPagina(request, token) {
  // Siempre pedimos "/" (index.html) al origen para no recibir un 404 del hosting
  const origen = await fetch(SITE + "/", { headers: request.headers });
  const g = buscarGrupo(await cargarGrupos(), token);
  if (!g) return new Response(origen.body, { status: 200, headers: origen.headers });

  const plat = g.plataforma || "WhatsApp";
  const adult = /\+?18|adult/i.test(g.categoria || "");
  const titulo = `${g.nombre}${adult ? " 🔞" : ""} – ${plat} Gruppe beitreten`;
  const desc =
    `${plat} Gruppe ${g.nombre} beitreten.` +
    (g.descripcion ? ` So beschreibt sich die Gruppe: ${g.descripcion}` : "");
  const url = `${SITE}/group/join/${token}`;
  const imagen = `${SITE}/og/group/${encodeURIComponent(token)}.jpg`;

  const setContent = (v) => ({ element: (el) => el.setAttribute("content", v) });
  const quitar = { element: (el) => el.remove() };

  const resp = new HTMLRewriter()
    .on("title", { element: (el) => el.setInnerContent(titulo) })
    .on('meta[name="description"]', setContent(desc))
    .on('meta[property="og:title"]', setContent(titulo))
    .on('meta[property="og:description"]', setContent(desc))
    .on('meta[property="og:image"]', setContent(imagen))
    .on('meta[property="og:image:width"]', quitar)
    .on('meta[property="og:image:height"]', quitar)
    .on('meta[property="og:url"]', setContent(url))
    .on('meta[property="og:type"]', setContent("article"))
    .on('meta[name="twitter:card"]', setContent("summary_large_image"))
    .on('meta[name="twitter:title"]', setContent(titulo))
    .on('meta[name="twitter:description"]', setContent(desc))
    .on('meta[name="twitter:image"]', setContent(imagen))
    .on('link[rel="canonical"]', { element: (el) => el.setAttribute("href", url) })
    .transform(new Response(origen.body, { status: 200, headers: origen.headers }));

  const h = new Headers(resp.headers);
  h.set("cache-control", "public, max-age=300");
  return new Response(resp.body, { status: 200, headers: h });
}

export default {
  async fetch(request) {
    const { pathname } = new URL(request.url);

    let m = pathname.match(/^\/og\/group\/(.+)\.jpg$/i);
    if (m) return servirImagen(decodeURIComponent(m[1]));

    m = pathname.match(/^\/group\/join\/([^/?#]+)\/?$/i);
    if (m) return servirPagina(request, decodeURIComponent(m[1]));

    return fetch(request);
  },
};
