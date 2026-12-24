import { globalMenuLinks } from "../scripts/data/editorial-links.mjs";

const html = (value = "") => String(value)
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const day = (value) => new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit", month: "short", year: "numeric", timeZone: "UTC",
}).format(new Date(`${value}T00:00:00Z`));

export function createInterface({ base, latest, editions, metrics }) {
  const assets = html(`${base}/assets/mongarde`);
  const icon = (name, size = 18) => `<svg class="lt-icon" width="${size}" height="${size}" aria-hidden="true" focusable="false"><use href="${assets}/icons.svg#${name}"/></svg>`;
  const links = new Map(globalMenuLinks(base));
  const latestUrl = `${base}/edicoes/${latest.slug}/`;
  const home = `${base}/`;

  function navigation(section) {
    const item = (label, glyph, count) => {
      const href = links.get(label);
      const current = section === label ? ' aria-current="page"' : "";
      return `<a class="lt-nav-item" href="${html(href)}" aria-label="${html(label)}" title="${html(label)}"${current}>
        ${icon(glyph)}<span>${html(label)}</span>${count == null ? "" : `<small>${count}</small>`}</a>`;
    };
    const recent = editions.slice(1, 4).map((e) => `<a class="lt-recent" href="${html(home)}edicoes/${html(e.slug)}/">
      <span>Nº ${html(e.numero)}</span><strong>${html(e.titulo)}</strong></a>`).join("");
    return `<div class="lt-rail" id="navigation">
      <div class="lt-sidebar">
        <div class="lt-identity">
          <a aria-label="Litigante, início" href="${html(home)}">
            <img src="${html(home)}favicon.svg" alt="" width="40" height="40">
            <span><strong>Litigante</strong><small>Direito em perspectiva</small></span>
          </a>
          <button class="lt-close" aria-label="Fechar menu">${icon("x")}</button>
        </div>
        <nav aria-label="Principal">
          <p>Editorial</p>
          ${item("Edição atual", "layout-dashboard")}
          <a class="lt-nav-item" href="${html(home)}#na-pratica" title="Na prática" aria-label="Na prática">${icon("briefcase-business")}<span>Na prática</span></a>
          ${item("Edições", "archive", editions.length)}
          <p>Acervo jurídico</p>
          ${item("Jurisprudência", "landmark", metrics.decisions)}
          ${item("Teses", "scale", metrics.theses)}
          ${item("Fundamentos", "layers", metrics.foundations)}
        </nav>
        ${recent ? `<div class="lt-recents"><p>Últimas edições</p>${recent}</div>` : ""}
        <div class="lt-info">${item("Sobre", "compass")}</div>
      </div>
      <button class="lt-collapse" aria-expanded="true" aria-label="Recolher menu" aria-controls="navigation">${icon("chevron-left", 15)}</button>
    </div>`;
  }

  function shell({ title, description, section = "Edição atual", context = "Painel editorial", content, script = "", reading = false }) {
    const isHome = section === "Edição atual";
    return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${html(title)}</title><meta name="description" content="${html(description)}">
<script>try{const t=localStorage.getItem('litigante-theme')||localStorage.getItem('predator-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;if(localStorage.getItem('litigante-mini')==='1')document.documentElement.classList.add('lt-mini')}catch{}</script>
<link rel="icon" type="image/svg+xml" href="${html(home)}favicon.svg">
<link rel="preload" href="${assets}/plus-jakarta-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assets}/styles.css">
<link rel="stylesheet" href="${assets}/kit.css">
<link rel="stylesheet" href="${html(home)}assets/style.css?v=mongarde-2">
<script defer src="${assets}/site.js"></script></head>
<body>
<a class="lt-skip" href="#conteudo">Ir para o conteúdo</a>
<div class="lt-shell">
  ${navigation(section)}
  <div class="lt-overlay"></div>
  <div class="lt-main" id="conteudo">
    <header class="lt-top">
      <button class="lt-open topbar-circle-btn" aria-label="Abrir menu" aria-expanded="false" aria-controls="navigation">${icon("menu")}</button>
      <div class="lt-heading"><a class="lt-mobile-home" href="${html(home)}">Litigante</a><span class="titulo-tela">${html(context)}</span>
      ${isHome ? `<time class="topbar-pill-date" datetime="${html(latest.data)}">${icon("calendar-days",15)}${day(latest.data)}</time>` : ""}</div>
      <div class="topbar-theme-pill" role="group" aria-label="Aparência">
      ${[["dark","moon","Tema escuro"],["light","sun","Tema claro"]].map(([theme, glyph, label]) => `<button class="topbar-theme-btn" data-theme-choice="${theme}" aria-label="${label}" title="${label}">${icon(glyph,16)}</button>`).join("")}
      </div>
      <div class="lt-actions">
        <button type="button" class="topbar-circle-btn" data-copy-link title="Copiar link" aria-label="Copiar link">${icon("link-2",19)}</button>
        ${reading ? `<button class="topbar-circle-btn lt-print" title="Imprimir" aria-label="Imprimir">${icon("printer",17)}</button>` : ""}
        <a class="lt-btn lt-search" href="${html(links.get("Edições"))}" aria-label="Buscar edições">${icon("search",16)}<span>Buscar edições</span></a>
      </div>
    </header>
    ${reading ? '<div class="lt-progress" aria-hidden="true"></div>' : ""}
    ${content}
    <footer class="lt-bottom"><span>Litigante</span><p>Conteúdo jurídico informativo. Leitura crítica para decisões melhores.</p>
    <a href="#conteudo" aria-label="Voltar ao topo" title="Voltar ao topo">${icon("arrow-up")}</a></footer>
  </div>
</div>
<div class="lt-toast" role="status"></div>
${script}</body></html>`;
  }

  function cover(news) {
    return `<section class="ci lt-cover" id="edicao-atual">
      <div class="lt-feature">
        <div class="lt-lead">
          <div class="lt-meta"><span class="lt-issue">Edição nº ${html(latest.numero)}</span><span>${html(latest.categoria)}</span></div>
          <h1 class="ci-titulo">${html(latest.titulo)}</h1>
          <p>${html(latest.resumo)}</p>
          <div class="lt-read"><a class="lt-btn" href="${html(latestUrl)}">Ler edição completa ${icon("arrow-right",17)}</a>
          <span>${icon("clock-3",15)}${html(latest.tempo_leitura)} de leitura</span></div>
        </div>
        <div class="lt-art"><img alt="" src="${assets}/balanca.webp" width="824" height="824" fetchpriority="high"></div>
      </div>
      ${news.length ? `<div class="lt-digest" role="group" aria-label="Notícias desta edição">
        ${news.map((n) => `<a class="ci-cartao lt-news" href="${html(latestUrl)}#noticia-${html(n.number)}">
          <div><span>${html(n.number)}</span><small>${html(n.source.split(",")[0])}</small>${icon("arrow-up-right",17)}</div>
          <h2>${html(n.title)}</h2>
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

  return { shell, icon, cover, collection, latestUrl };
}
