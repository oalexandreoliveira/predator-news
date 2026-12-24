(() => {
  const root = document.documentElement;
  const one = (s) => document.querySelector(s);
  const all = (s) => Array.from(document.querySelectorAll(s));
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  const toggle = one(".lt-theme");
  function setTheme(theme) {
    root.dataset.theme = theme;
    toggle.title = theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro";
    toggle.setAttribute("aria-label", toggle.title);
  }
  setTheme(root.dataset.theme || "light");
  toggle.addEventListener("click", () => {
    setTheme(root.dataset.theme === "dark" ? "light" : "dark");
    save("litigante-theme", root.dataset.theme);
  });

  const menu = one("#navigation");
  const open = one(".lt-open");
  open.addEventListener("click", () => {
    menu.showModal();
    open.setAttribute("aria-expanded", "true");
  });
  menu.addEventListener("close", () => open.setAttribute("aria-expanded", "false"));
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a, button") || e.clientX < menu.getBoundingClientRect().left) menu.close();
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
  all("[data-copy-link]").forEach(button => button.addEventListener("click", () => copy(location.href, "Link copiado")));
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
