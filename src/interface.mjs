import { globalMenuLinks } from "../scripts/data/editorial-links.mjs";

const html = (value = "") => String(value)
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const day = (value) => new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit", month: "long", year: "numeric", timeZone: "UTC",
}).format(new Date(`${value}T00:00:00Z`));

// Aspas de fechamento. O mesmo desenho assina o jornal e o ícone da aba.
const quotes = "M2 1H18V13C18 22 11 28 1 30V25C7 22 9 19 9 16H2ZM23 1H39V13C39 22 32 28 22 30V25C28 22 30 19 30 16H23Z";
export const faviconMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
  <rect width="52" height="52" rx="9" fill="#bc3219"/>
  <path d="${quotes}" transform="translate(6 11)" fill="#fffaf1"/>
</svg>`;

function illustration(title) {
  if (/projeto|senado|câmara|congresso|legislat|deputad/i.test(title)) return "congresso";
  if (/dado|biometr|digital|fraude|golpe|senha|pix|identidade/i.test(title)) return "digital";
  if (/process|contrat|decis|ação |contest|julga|concilia|sentença|justiça|tribunal|prova/i.test(title)) return "pena";
  return "cartoes";
}

export function createInterface({ base, latest, editions, metrics }) {
  const assets = html(`${base}/assets/editorial`);
  const icon = (name, size = 18) => `<svg class="lt-icon" width="${size}" height="${size}" aria-hidden="true" focusable="false"><use href="${assets}/icons.svg#${name}"/></svg>`;
  const links = new Map(globalMenuLinks(base));
  const latestUrl = `${base}/edicoes/${latest.slug}/`;
  const home = `${base}/`;

  const brandStyle = `<link rel="stylesheet" href="${assets}/brand.css?v=1">`;
  const brand = `<a class="lt-brand" aria-label="Litigante, início" href="${html(home)}">
    <svg viewBox="0 0 40 31" aria-hidden="true" width="40" height="31"><path d="${quotes}" fill="currentColor"/></svg>Litigante</a>`;

  function navigation(section, expanded = false) {
    const counts = { "Edições": editions.length, "Jurisprudência": metrics.decisions, "Teses": metrics.theses, "Fundamentos": metrics.foundations };
    const items = [...links];
    if (expanded) items.splice(1, 0,
      ["Para consumidores", home + "#consumidor"], ["Para advogados", home + "#advocacia"],
      ["Na prática", home + "#na-pratica"], ["Ferramentas", home + "ferramentas/"],
      ["Litigante Explica", home + "explica/"], ["Litigante Radar", home + "radar/"],
      ["Litigante Alerta", home + "alerta/"]);
    return items.map(([label, href]) => `<a class="lt-nav-item" href="${html(href)}"${section === label ? ' aria-current="page"' : ""}>${html(label)}${expanded && counts[label] != null ? `<small>${counts[label]}</small>` : ""}</a>`).join("");
  }

  function shell({ title, description, section = "Edição atual", content, script = "", reading = false }) {
    const recent = editions.slice(0, 3).map((e) => `<a class="lt-recent" href="${html(home)}edicoes/${html(e.slug)}/">
      <span>Nº ${html(e.numero)}</span><strong>${html(e.titulo)}</strong></a>`).join("");
    return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${html(title)}</title><meta name="description" content="${html(description)}">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="Litigante"><meta property="og:title" content="${html(title)}"><meta property="og:description" content="${html(description)}"><meta property="og:image" content="https://oalexandreoliveira.github.io/predator-news/assets/editorial/capa.webp">
<script>try{const t=localStorage.getItem('litigante-theme')||localStorage.getItem('predator-theme');if(t==='dark')document.documentElement.dataset.theme=t}catch{}</script>
<link rel="icon" type="image/svg+xml" href="${html(home)}favicon.svg?v=aspas">
<link rel="preload" href="${assets}/newsreader.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${assets}/source-sans-3.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${html(home)}assets/style.css?v=capa-5">
${brandStyle}
<script defer src="${assets}/site.js?v=capa-4"></script></head>
<body id="inicio">
<a class="lt-skip" href="#conteudo">Ir para o conteúdo</a>
<header class="lt-top">
  <div class="lt-masthead lt-width">
    ${brand}
    <nav aria-label="Principal">${navigation(section)}</nav>
    <div class="lt-actions">
      <a class="lt-search" href="${html(links.get("Edições"))}" aria-label="Buscar edições" title="Buscar edições">${icon("search",21)}</a>
      <button class="lt-theme" aria-label="Alternar tema">${icon("moon",20)}${icon("sun",21)}</button>
      <button class="lt-open" aria-label="Abrir menu" aria-expanded="false" aria-controls="navigation" aria-haspopup="dialog">${icon("menu",24)}</button>
    </div>
  </div>
  ${reading ? '<div class="lt-progress" aria-hidden="true"></div>' : ""}
</header>
<dialog id="navigation" aria-label="Menu do Litigante">
  <div class="lt-menu-head">${brand}<button class="lt-close" aria-label="Fechar menu" autofocus>${icon("x",24)}</button></div>
  <nav aria-label="Todas as seções">${navigation(section,true)}</nav>
  <p class="signal">Últimas edições</p>${recent}
  <button class="lt-copy" data-copy-link>${icon("link-2",17)}Copiar link desta página</button>
</dialog>
<div class="lt-width" id="conteudo" tabindex="-1">
  ${content}
  <footer id="expediente">
    <div class="lt-colophon">
      <section aria-labelledby="professional-title">
        <h2 class="signal" id="professional-title">Expediente</h2>
        <p class="lt-credit">Alexandre Oliveira</p>
        <p>Advogado · OAB/MA 32.892</p>
        <div class="lt-profiles">
          <a href="https://alexandreoliveiraadv.com.br/" target="_blank" rel="noopener noreferrer">Site do escritório ${icon("arrow-up-right",15)}</a>
          <a href="https://www.instagram.com/alexandre.oliveira.adv/" target="_blank" rel="noopener noreferrer">Instagram ${icon("arrow-up-right",15)}</a>
        </div>
      </section>
      <section aria-labelledby="publicity-title">
        <h2 class="signal" id="publicity-title">Publicidade na advocacia</h2>
        <p class="lt-credit"><a href="https://www.oab.org.br/leisnormas/legislacao/provimentos/205-2021" target="_blank" rel="noopener noreferrer" title="Ler a íntegra no site do Conselho Federal da OAB">Provimento nº 205/2021 da OAB ${icon("arrow-up-right",19)}</a></p>
        <p>A publicidade profissional deve ser informativa, discreta e sóbria. São vedadas a captação de clientela e a mercantilização da advocacia.</p>
      </section>
    </div>
    <div class="lt-bottom">
      ${brand}<p>O conteúdo do Litigante é informativo. A orientação jurídica depende da análise de cada caso.</p>
      <a href="#inicio" aria-label="Voltar ao topo" title="Voltar ao topo">${icon("arrow-up",20)}</a>
    </div>
  </footer>
</div>
<div class="lt-toast" role="status"></div>
${script}</body></html>`;
  }

  function cover(news) {
    return `<section class="lt-cover" id="edicao-atual">
      <div class="lt-feature">
        <div class="lt-lead">
          <div class="lt-meta"><span class="lt-issue">Edição nº ${html(latest.numero)}</span><time datetime="${html(latest.data)}">${day(latest.data)}</time></div>
          <h1><a href="${html(latestUrl)}">${html(latest.titulo)}</a></h1>
          <p>${html(latest.resumo)}</p>
          <div class="lt-read"><a class="lt-btn" href="${html(latestUrl)}">Ler edição completa ${icon("arrow-right",19)}</a>
          <span>${icon("clock-3",16)}${html(latest.tempo_leitura)} de leitura</span></div>
        </div>
        <a class="lt-art" href="${html(latestUrl)}" tabindex="-1" aria-hidden="true"><img alt="" src="${assets}/capa.webp" width="1300" height="867" fetchpriority="high"></a>
      </div>
      ${news.length ? `<div class="lt-edition-head"><h2>Nesta edição</h2><span>${html(latest.categoria)}</span></div>
      <div class="lt-digest" role="group" aria-label="Notícias desta edição">
        ${news.map((n) => `<a class="lt-news" href="${html(latestUrl)}#noticia-${html(n.number)}">
          <span class="lt-thumb thumb-${illustration(n.title)}" aria-hidden="true"></span>
          <div><small>${html(n.source.split(",")[0])}</small><h3>${html(n.title)}</h3></div>
        </a>`).join("")}</div>` : ""}
    </section>`;
  }

  function collection(decisions) {
    const totals = new Map();
    for (const { identificacao: { tribunal } } of decisions) totals.set(tribunal, (totals.get(tribunal) || 0) + 1);
    const courts = [...totals].sort(([a],[b]) => a.localeCompare(b, "pt-BR"));
    const max = Math.max(1, ...totals.values());
    return `<section class="lt-collection lt-paper" aria-labelledby="collection-title">
      <div class="lt-row-title"><span>${icon("landmark")}</span><h2 id="collection-title">Acervo jurídico</h2>
      <a class="lt-round" href="${html(links.get("Jurisprudência"))}" aria-label="Explorar jurisprudência">${icon("arrow-up-right")}</a></div>
      <a class="lt-total" href="${html(links.get("Jurisprudência"))}"><strong>${metrics.decisions}</strong> decisões em ${courts.length} tribunais</a>
      <div class="lt-bars" role="group" aria-label="Decisões por tribunal">${courts.map(([name, count]) =>
        `<a href="${html(links.get("Jurisprudência"))}?tribunal=${encodeURIComponent(name)}" aria-label="${html(name)}, ${count} decisões" data-tip="${html(name)} · ${count}"><i class="${count === max ? "peak" : ""}" style="height:${100 * count / max}%"></i><small>${html(name)}</small></a>`).join("")}</div>
      <div class="lt-quantities">${[["Teses","scale",metrics.theses],["Fundamentos","layers",metrics.foundations]].map(([label,glyph,count]) =>
        `<a href="${html(links.get(label))}">${icon(glyph,16)}${label}<b>${count}</b>${icon("chevron-right",14)}</a>`).join("")}</div>
    </section>`;
  }

  return { brand, brandStyle, shell, icon, cover, collection, latestUrl };
}
