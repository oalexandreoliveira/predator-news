(() => {
  const root = document.documentElement;
  const one = (s) => document.querySelector(s);
  const all = (s) => Array.from(document.querySelectorAll(s));
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  const themes = all("[data-theme-choice]");
  function setTheme(theme) {
    root.dataset.theme = theme;
    for (const button of themes) {
      const active = theme === button.dataset.themeChoice;
      button.classList.toggle("on", active);
      button.setAttribute("aria-pressed", String(active));
    }
  }
  setTheme(root.dataset.theme || "light");
  for (const button of themes) button.addEventListener("click", () => {
    setTheme(button.dataset.themeChoice);
    save("litigante-theme", root.dataset.theme);
  });

  const collapse = one(".lt-collapse");
  function updateRail() {
    const mini = root.classList.contains("lt-mini");
    collapse.setAttribute("aria-expanded", String(!mini));
    collapse.title = mini ? "Expandir menu" : "Recolher menu";
    collapse.setAttribute("aria-label", collapse.title);
  }
  collapse.addEventListener("click", () => {
    const mini = root.classList.toggle("lt-mini");
    save("litigante-mini", mini ? "1" : "0");
    updateRail();
  });
  updateRail();

  const mobile = matchMedia("(max-width: 900px)");
  const open = one(".lt-open");
  const close = one(".lt-close");
  function drawer(shown) {
    root.classList.toggle("lt-opened", shown);
    open.setAttribute("aria-expanded", String(shown));
    one(".lt-main").inert = shown;
    if (shown) close.focus();
    else if (mobile.matches) open.focus({ preventScroll: true });
  }
  open.addEventListener("click", () => drawer(true));
  close.addEventListener("click", () => drawer(false));
  one(".lt-overlay").addEventListener("click", () => drawer(false));
  one(".lt-rail").addEventListener("click", (e) => {
    if (mobile.matches && e.target.closest("a")) drawer(false);
  });
  mobile.addEventListener("change", () => drawer(false));
  document.addEventListener("keydown", (e) => {
    if (!root.classList.contains("lt-opened")) return;
    if (e.key === "Escape") drawer(false);
    if (e.key === "Tab") {
      const items = all(".lt-rail a, .lt-close");
      const first = items[0], last = items.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  const search = one("#search");
  const toSearch = one(".lt-search");
  if (search) {
    const category = one("#category");
    const cards = all(".edition-card");
    function apply() {
      const term = search.value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      let count = 0;
      cards.forEach((card) => {
        card.hidden = Boolean((category.value && card.dataset.category !== category.value)
          || (term && !card.dataset.search.includes(term)));
        if (!card.hidden) count++;
      });
      one("#archive-count").textContent = count === 1 ? "1 edição" : count + " edições";
      one("#empty").hidden = count !== 0;
    }
    search.addEventListener("input", apply);
    category.addEventListener("change", apply);
    window.addEventListener("pageshow", apply);
    const sections = ["edicao-atual", "na-pratica", "edicoes", "sobre"].map(id => document.getElementById(id));
    const navigation = all(".lt-nav-item").filter(a => a.hash);
    function markCurrent() {
      const current = (scrollY + innerHeight >= document.documentElement.scrollHeight - 4)
        ? "sobre" : sections.filter(s => s.getBoundingClientRect().top <= 125).at(-1)?.id || "edicao-atual";
      for (const a of navigation) {
        if (a.hash === "#" + current) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      }
    }
    markCurrent();
    window.addEventListener("scroll", markCurrent, { passive: true });
    toSearch.addEventListener("click", () => search.focus({ preventScroll: true }));
    if (location.hash === "#edicoes") search.focus({ preventScroll: true });
  }

  let timer;
  async function copy(value, message) {
    const status = one(".lt-toast");
    try { await navigator.clipboard.writeText(value); status.textContent = message; }
    catch { status.textContent = "Não foi possível copiar. Selecione o texto para copiar."; }
    clearTimeout(timer);
    timer = setTimeout(() => status.textContent = "", 2600);
  }
  one("[data-copy-link]").addEventListener("click", () => copy(location.href, "Link copiado"));
  all("[data-copy-quote]").forEach(button => button.addEventListener("click", () => {
    const text = button.closest("[data-editorial-statement]").querySelector(".editorial-statement-text");
    copy(text.textContent.trim(), "Frase copiada");
  }));
  one(".lt-print")?.addEventListener("click", () => window.print());
  const progress = one(".lt-progress");
  if (progress) {
    const update = () => {
      const total = root.scrollHeight - innerHeight;
      progress.style.transform = `scaleX(${total ? Math.min(1, Math.max(0, scrollY / total)) : 1})`;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("load", update);
  }
})();
