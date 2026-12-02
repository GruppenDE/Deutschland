#!/usr/bin/env node
/* =====================================================================
   generar-seo.js — GruppenDE
   Genera: sitemap.xml, robots.txt y páginas HTML REALES (HTTP 200) para
   cada categoría/página y para cada grupo, para que Google las indexe.

   USO (Node 18+), desde la carpeta donde está index.html:
     node generar-seo.js                  → lee los grupos de Firebase (Firestore REST)
     node generar-seo.js --json grupos.json   → usa un JSON local (modo sin conexión)
     node generar-seo.js --out ./dist         → carpeta de salida (por defecto ".")

   Archivos que crea:
     sitemap.xml · robots.txt
     groups/<categoria>/page-<n>.html        → /groups/adult/page-1
     group/join/<nombre>-<codigo>.html       → /group/join/MiGrupo-12345
   ===================================================================== */
const fs=require("fs"), path=require("path");
const args=process.argv.slice(2);
const opt=(k,d)=>{const i=args.indexOf("--"+k);return i>-1&&args[i+1]?args[i+1]:d;};
const SITE="https://gruppende.de", POR_PAGINA=6;
const OUT=path.resolve(opt("out",".")), TPL=path.resolve(opt("template","index.html")), JSONF=opt("json",null);
const CATS=[
 {
  "key": "Viajes",
  "slug": "allgemein",
  "nombre": "Allgemein",
  "corto": "Chat, Austausch und Community",
  "desc": "Allgemeine WhatsApp-, Telegram- & Signal-Gruppen aus Deutschland: Chat, Austausch und Community. Aktuelle Gruppenlinks – kostenlos beitreten.",
  "intro": "In der Kategorie Allgemein findest du WhatsApp-, Telegram- und Signal-Gruppen zu ganz unterschiedlichen Themen: Smalltalk, Austausch, Tipps und Community. Die Gruppenlinks kommen von Nutzern aus Deutschland, Österreich und der Schweiz und sind kostenlos zugänglich.",
  "kw": [
   "WhatsApp Gruppen",
   "Telegram Gruppen",
   "Signal Gruppen",
   "Gruppenlinks Deutschland",
   "allgemeine Gruppen"
  ]
 },
 {
  "key": "+18",
  "slug": "adult",
  "nombre": "Adult",
  "corto": "Gruppen für Erwachsene ab 18",
  "desc": "Adult WhatsApp-, Telegram- & Signal-Gruppen (ab 18) aus Deutschland. Aktuelle Gruppenlinks für Erwachsene – nur für Volljährige.",
  "intro": "Hier findest du Adult-Gruppen auf WhatsApp, Telegram und Signal für Erwachsene ab 18 Jahren. Die Gruppenlinks stammen von Nutzern aus Deutschland, Österreich und der Schweiz. Der Beitritt ist ausschließlich für Volljährige gedacht – achte in jeder Gruppe auf die Regeln und auf deine Privatsphäre.",
  "kw": [
   "Adult WhatsApp Gruppen",
   "Adult Telegram Gruppen",
   "18+ Gruppen",
   "Erwachsene Gruppen Deutschland",
   "Gruppenlinks ab 18"
  ]
 },
 {
  "key": "Singles",
  "slug": "singles",
  "nombre": "Singles",
  "corto": "Neue Leute kennenlernen, flirten und chatten",
  "desc": "Singles WhatsApp-, Telegram- & Signal-Gruppen: Neue Leute kennenlernen, flirten und chatten. Aktuelle Gruppenlinks aus Deutschland.",
  "intro": "Neue Leute kennenlernen, flirten oder einfach chatten: In den Singles-Gruppen auf WhatsApp, Telegram und Signal triffst du Gleichgesinnte aus Deutschland, Österreich und der Schweiz. Wähle eine Gruppe aus der Liste und tritt kostenlos bei.",
  "kw": [
   "Singles WhatsApp Gruppen",
   "Singles Telegram Gruppen",
   "Dating Gruppen",
   "Leute kennenlernen",
   "Flirt Gruppen Deutschland"
  ]
 },
 {
  "key": "Gaming",
  "slug": "gaming",
  "nombre": "Gaming",
  "corto": "Zocker-Communitys und Mitspieler finden",
  "desc": "Gaming WhatsApp-, Telegram- & Signal-Gruppen: Zocker-Communitys, Mitspieler finden und Tipps austauschen. Gruppenlinks aus Deutschland.",
  "intro": "Du suchst Mitspieler oder eine Zocker-Community? Hier findest du Gaming-Gruppen auf WhatsApp, Telegram und Signal – für PC, Konsole und Mobile. Tausche dich mit anderen Spielern aus Deutschland, Österreich und der Schweiz aus.",
  "kw": [
   "Gaming WhatsApp Gruppen",
   "Gaming Telegram Gruppen",
   "Zocker Gruppen",
   "Mitspieler finden",
   "Gaming Community Deutschland"
  ]
 },
 {
  "key": "Programación",
  "slug": "freundschaft",
  "nombre": "Freundschaft",
  "corto": "Neue Freunde finden und chatten",
  "desc": "Freundschaft WhatsApp-, Telegram- & Signal-Gruppen: Neue Freunde finden und gemeinsam chatten. Aktuelle Gruppenlinks aus Deutschland.",
  "intro": "Neue Freunde finden und sich austauschen: In den Freundschafts-Gruppen auf WhatsApp, Telegram und Signal lernst du Menschen aus Deutschland, Österreich und der Schweiz kennen. Suche dir eine passende Gruppe aus und tritt kostenlos bei.",
  "kw": [
   "Freundschaft WhatsApp Gruppen",
   "Freunde finden",
   "Chat Gruppen Deutschland",
   "Telegram Freundschaft Gruppen"
  ]
 },
 {
  "key": "Estudio",
  "slug": "anime-manga",
  "nombre": "Anime & Manga",
  "corto": "Fans, Empfehlungen und Austausch",
  "desc": "Anime & Manga WhatsApp-, Telegram- & Signal-Gruppen: Fans, Empfehlungen und Austausch. Aktuelle Gruppenlinks aus Deutschland.",
  "intro": "Für alle Fans von Anime und Manga: In diesen WhatsApp-, Telegram- und Signal-Gruppen tauschst du Empfehlungen, Neuigkeiten und Meinungen mit anderen Fans aus dem deutschsprachigen Raum aus.",
  "kw": [
   "Anime WhatsApp Gruppen",
   "Manga Telegram Gruppen",
   "Anime Community Deutschland",
   "Anime Gruppenlinks"
  ]
 },
 {
  "key": "Empleo",
  "slug": "serien-filme",
  "nombre": "Serien & Filme",
  "corto": "Streaming-Tipps und Diskussionen",
  "desc": "Serien & Filme WhatsApp-, Telegram- & Signal-Gruppen: Streaming-Tipps und Diskussionen. Aktuelle Gruppenlinks aus Deutschland.",
  "intro": "Serien, Filme und Streaming-Tipps: In diesen Gruppen auf WhatsApp, Telegram und Signal diskutierst du Neuerscheinungen und Klassiker mit Film- und Serienfans aus Deutschland, Österreich und der Schweiz.",
  "kw": [
   "Serien WhatsApp Gruppen",
   "Filme Telegram Gruppen",
   "Streaming Tipps Gruppen",
   "Serien Community Deutschland"
  ]
 },
 {
  "key": "Música",
  "slug": "musik",
  "nombre": "Musik",
  "corto": "Playlists, Konzerte, DJs und Fans",
  "desc": "Musik WhatsApp-, Telegram- & Signal-Gruppen: Playlists, Konzerte, DJs und Fans. Aktuelle Gruppenlinks aus Deutschland.",
  "intro": "Playlists teilen, Konzerte besprechen und neue Musik entdecken: In den Musik-Gruppen auf WhatsApp, Telegram und Signal findest du Fans, DJs und Musikliebhaber aus dem deutschsprachigen Raum.",
  "kw": [
   "Musik WhatsApp Gruppen",
   "Musik Telegram Gruppen",
   "Playlist Gruppen",
   "DJ Gruppen Deutschland"
  ]
 }
];
const PLATAFORMAS=["WhatsApp","Telegram","Signal"];
const PAISES={DE:"Deutschland",CH:"Schweiz",AT:"Österreich",US:"USA",GB:"England"};
const ANIO=new Date().getFullYear();

/* ---- mismas funciones que usa la web para crear los enlaces de grupo ---- */
function generarSlug(n){return n.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/\p{Extended_Pictographic}/gu,"").replace(/\uFE0F/g,"").replace(/[\u{1F1E6}-\u{1F1FF}]/gu,"").replace(/[^a-zA-Z0-9\s-]/g,"").trim().replace(/\s+/g,"-").toLowerCase();}
function slugVisible(n){return generarSlug(n).length?n.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/\p{Extended_Pictographic}/gu,"").replace(/\uFE0F/g,"").replace(/[\u{1F1E6}-\u{1F1FF}]/gu,"").replace(/[^a-zA-Z0-9\s-]/g,"").trim().replace(/\s+/g,"-").replace(/-+/g,"-").replace(/^-|-$/g,""):"Gruppe";}
function codigoGrupo(n){let h=7;for(const ch of n)h=(Math.imul(h,31)+ch.codePointAt(0))>>>0;return String(10000+(h%90000));}
const rutaGrupo=n=>`/group/join/${slugVisible(n)}-${codigoGrupo(n)}`;
const rutaCat=(slug,p)=>`/groups/${slug}/page-${p}`;
const totalFav=g=>{const b=g.favoritosBase||0;const p=g.popularidad!==undefined?g.popularidad:b;return Math.max(p,b);};

const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const recorta=(s,n)=>{s=String(s||"").replace(/\s+/g," ").trim();return s.length>n?s.slice(0,n-1).replace(/\s+\S*$/,"")+"…":s;};

/* ---- lectura de datos ---- */
function dec(v){ if(v==null) return null;
  if("stringValue" in v) return v.stringValue; if("integerValue" in v) return Number(v.integerValue);
  if("doubleValue" in v) return v.doubleValue; if("booleanValue" in v) return v.booleanValue;
  if("timestampValue" in v) return Date.parse(v.timestampValue);
  if("arrayValue" in v) return (v.arrayValue.values||[]).map(dec);
  if("mapValue" in v) return decDoc(v.mapValue); return null; }
function decDoc(d){const o={};for(const k in (d.fields||{})) o[k]=dec(d.fields[k]);return o;}
async function cargar(){
  if(JSONF){const j=JSON.parse(fs.readFileSync(JSONF,"utf8"));return Array.isArray(j)?{grupos:j,pf:{}}:{grupos:j.grupos||[],pf:j.paginasFijas||{}};}
  const t=fs.readFileSync(TPL,"utf8");
  const key=(t.match(/apiKey:\s*"([^"]+)"/)||[])[1], pid=(t.match(/projectId:\s*"([^"]+)"/)||[])[1];
  if(!key||!pid) throw new Error("No encuentro apiKey/projectId en "+TPL);
  const base=`https://firestore.googleapis.com/v1/projects/${pid}/databases/(default)/documents`;
  const grupos=[]; let tok="";
  do{
    const r=await fetch(`${base}/grupos_extra?pageSize=300&key=${key}${tok?`&pageToken=${encodeURIComponent(tok)}`:""}`);
    if(!r.ok){const tx=await r.text();throw new Error(`Firestore respondió ${r.status}. Si es 403, tus reglas no permiten lectura pública: exporta los grupos a un JSON y usa --json.\n${tx.slice(0,300)}`);}
    const j=await r.json(); (j.documents||[]).forEach(d=>grupos.push(decDoc(d))); tok=j.nextPageToken||"";
  }while(tok);
  let pf={}; try{const r=await fetch(`${base}/config/paginas_fijas?key=${key}`); if(r.ok) pf=decDoc(await r.json());}catch(e){}
  return {grupos,pf};
}

/* ---- reparto en páginas: misma lógica que pintar() de la web ---- */
function repartir(arr,pf){
  const total=Math.max(1,Math.ceil(arr.length/POR_PAGINA)), slots=Array.from({length:total},()=>[]);
  arr.filter(g=>pf[g.nombre]).forEach(g=>slots[Math.min(pf[g.nombre],total)-1].push(g));
  let ptr=0; [...arr].filter(g=>!pf[g.nombre]).sort((a,b)=>totalFav(b)-totalFav(a)).forEach(g=>{
    while(ptr<total&&slots[ptr].length>=POR_PAGINA)ptr++; if(ptr<total)slots[ptr].push(g);});
  return slots;
}

/* ---- plantilla ---- */
const tpl=fs.readFileSync(TPL,"utf8");
function tituloCat(c,p){return `${c.nombre} WhatsApp, Telegram & Signal Gruppen ${ANIO}${p>1?` – Seite ${p}`:""} – GruppenDE`;}
function pagina({title,desc,canon,adult,ld,seo,kw,resumen}){
  let h=tpl;
  const sub=(re,rep,nombre)=>{ if(!re.test(h)) console.warn("⚠ plantilla: no encontré "+nombre); h=h.replace(re,()=>rep); };
  sub(/<title>[\s\S]*?<\/title>/,`<title>${esc(title)}</title>`,"title");
  sub(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${esc(desc)}">`,"description");
  if(kw) sub(/<meta name="keywords" content="[^"]*">/,`<meta name="keywords" content="${esc(kw)}">`,"keywords");
  sub(/<meta property="og:title" content="[^"]*">/,`<meta property="og:title" content="${esc(title)}">`,"og:title");
  sub(/<meta property="og:description" content="[^"]*">/,`<meta property="og:description" content="${esc(desc)}">`,"og:description");
  sub(/<meta property="og:url" content="[^"]*">/,`<meta property="og:url" content="${SITE}${canon}">`,"og:url");
  sub(/<meta name="twitter:title" content="[^"]*">/,`<meta name="twitter:title" content="${esc(title)}">`,"twitter:title");
  sub(/<meta name="twitter:description" content="[^"]*">/,`<meta name="twitter:description" content="${esc(desc)}">`,"twitter:description");
  // canonical + (adult) etiquetas de clasificación + JSON-LD, ANTES de cualquier script para que no se dupliquen
  const head=`<meta charset="UTF-8">\n <link rel="canonical" href="${SITE}${canon}">`+
    (adult?`\n <meta name="rating" content="adult">\n <meta name="rating" content="RTA-5042-1996-1400-1577-RTA">`:"")+
    (ld?`\n <script type="application/ld+json">${JSON.stringify(ld)}</script>`:"");
  sub(/<meta charset="UTF-8">/,head,"charset");
  sub(/<section id="seoContenido">[\s\S]*?<\/section>/,`<section id="seoContenido">\n  <details>\n  <summary>${esc(resumen||"Mehr erfahren")}</summary>\n${seo}\n  </details>\n </section>`,"seoContenido");
  return h;
}
function escribir(rel,contenido){const f=path.join(OUT,rel);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,contenido);}
const migas=items=>({"@type":"BreadcrumbList",itemListElement:items.map((x,i)=>({"@type":"ListItem",position:i+1,name:x[0],item:SITE+x[1]}))});
const navCats=()=>`  <h3>Alle Kategorien</h3>\n  <p>${CATS.map(c=>`<a href="${rutaCat(c.slug,1)}">${esc(c.nombre)}</a>`).join(" · ")} · <a href="/">Startseite</a></p>`;

/* ---- main ---- */
(async()=>{
  const {grupos:crudos,pf}=await cargar();
  const vistos=new Set(), grupos=[];
  for(const g of crudos){
    if(!g||!g.nombre||typeof g.nombre!=="string") continue;
    const ruta=rutaGrupo(g.nombre.trim()); if(vistos.has(ruta)) continue; vistos.add(ruta);
    grupos.push({...g,nombre:g.nombre.trim(),ruta,plataforma:PLATAFORMAS.includes(g.plataforma)?g.plataforma:"WhatsApp",
      pais:PAISES[g.pais]?g.pais:"DE",hashtags:Array.isArray(g.hashtags)?g.hashtags:[],
      mod:g.fechaAprobacion&&isFinite(g.fechaAprobacion)?new Date(g.fechaAprobacion).toISOString().slice(0,10):new Date().toISOString().slice(0,10)});
  }
  const hoy=new Date().toISOString().slice(0,10), urls=[{loc:"/",mod:hoy}];
  let nCatPag=0;

  for(const c of CATS){
    const delCat=grupos.filter(g=>g.categoria===c.key), slots=repartir(delCat,pf), total=slots.length;
    slots.forEach((visibles,i)=>{
      const p=i+1, canon=rutaCat(c.slug,p), adult=c.slug==="adult";
      const lista=visibles.length?`  <ul>\n${visibles.map(g=>`   <li><a href="${g.ruta}">${esc(g.nombre)}</a> – ${g.plataforma}-Gruppe${g.descripcion?`: ${esc(recorta(g.descripcion,110))}`:""}</li>`).join("\n")}\n  </ul>`:`  <p>In dieser Kategorie sind aktuell noch keine Gruppen eingetragen.</p>`;
      const pag=[p>1?`<a href="${rutaCat(c.slug,p-1)}">‹ Vorherige Seite</a>`:"",p<total?`<a href="${rutaCat(c.slug,p+1)}">Nächste Seite ›</a>`:""].filter(Boolean).join(" · ");
      const seo=`  <h2>${esc(c.nombre)} WhatsApp, Telegram &amp; Signal Gruppen – Seite ${p} von ${total}</h2>\n  <p>${esc(c.intro)}</p>\n${lista}\n${pag?`  <p>${pag}</p>\n`:""}${navCats()}`;
      const ld={"@context":"https://schema.org","@graph":[migas([["GruppenDE","/"],[`${c.nombre} Gruppen`,rutaCat(c.slug,1)],...(p>1?[[`Seite ${p}`,canon]]:[])])]};
      escribir(`groups/${c.slug}/page-${p}.html`,pagina({title:tituloCat(c,p),desc:c.desc+(p>1?` Seite ${p}.`:""),canon,adult,ld,seo,resumen:`Mehr über ${c.nombre} Gruppen`,kw:c.kw.concat(["Gruppenlinks","Gruppen beitreten"]).join(", ")}));
      urls.push({loc:canon,mod:hoy}); nCatPag++;
    });
  }

  for(const g of grupos){
    const c=CATS.find(x=>x.key===g.categoria), adult=c&&c.slug==="adult";
    // en qué página de su categoría aparece (para enlazarla)
    let enlaceCat=""; if(c){const sl=repartir(grupos.filter(x=>x.categoria===c.key),pf); const idx=sl.findIndex(s=>s.some(x=>x.ruta===g.ruta)); enlaceCat=`<a href="${rutaCat(c.slug,(idx<0?0:idx)+1)}">Alle ${esc(c.nombre)} Gruppen ansehen</a>`;}
    const title=`${g.nombre} – ${g.plataforma} Gruppe beitreten | GruppenDE`;
    const desc=recorta(`${g.plataforma}-Gruppe „${g.nombre}“${c?` in der Kategorie ${c.nombre}`:""} (${PAISES[g.pais]}). ${g.descripcion?g.descripcion.trim().replace(/[.!?…]*$/,". "):""}Jetzt kostenlos über GruppenDE beitreten.`,158);
    const seo=`  <h2>${esc(g.nombre)} – ${g.plataforma}-Gruppe</h2>\n  <p>${g.descripcion?esc(g.descripcion):`${esc(g.nombre)} ist eine ${g.plataforma}-Gruppe aus ${esc(PAISES[g.pais])}.`}</p>\n  <p>Plattform: ${g.plataforma}${c?` · Kategorie: ${esc(c.nombre)}`:""} · Land: ${esc(PAISES[g.pais])}${g.hashtags.length?` · ${g.hashtags.map(esc).join(" ")}`:""}</p>\n  <p>${enlaceCat}</p>\n${navCats()}`;
    const ld={"@context":"https://schema.org","@graph":[migas([["GruppenDE","/"],...(c?[[`${c.nombre} Gruppen`,rutaCat(c.slug,1)]]:[]),[g.nombre,g.ruta]])]};
    escribir(g.ruta.slice(1)+".html",pagina({title,desc,canon:g.ruta,adult,ld,seo,resumen:"Mehr über diese Gruppe",kw:[g.nombre,`${g.plataforma} Gruppe`,"Gruppenlink",...g.hashtags].join(", ")}));
    urls.push({loc:g.ruta,mod:g.mod});
  }

  if(urls.length>50000) console.warn("⚠ Más de 50.000 URLs: divide el sitemap en varios archivos.");
  const xml=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`+
    urls.map(u=>`  <url>\n    <loc>${esc(SITE+u.loc)}</loc>\n    <lastmod>${u.mod}</lastmod>\n  </url>`).join("\n")+`\n</urlset>\n`;
  escribir("sitemap.xml",xml);
  escribir("robots.txt",`User-agent: *\nAllow: /\nDisallow: /user/\n\nSitemap: ${SITE}/sitemap.xml\n`);
  console.log(`✔ ${grupos.length} grupos · ${nCatPag} páginas de categoría · ${urls.length} URLs en sitemap.xml\n  Salida: ${OUT}`);
})().catch(e=>{console.error("✖ "+e.message);process.exit(1);});
