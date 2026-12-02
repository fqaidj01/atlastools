(() => {
  "use strict";

  const DATA = Array.isArray(window.ATLAS_TOOLS_DATA) ? window.ATLAS_TOOLS_DATA : [];
  const BM_KEY = "atlas_tools_bookmarks_v1";
  const SCHEME_KEY = "color-scheme";

  const DESK_ESSENTIALS = [
    { n: "成人百科", u: "https://chengrenbaike.com", note: "成年人健康、情感、心理与两性科普实用百科", lead: true },
    { n: "Wikipedia", u: "https://www.wikipedia.org", note: "多语种自由协作百科全书" },
    { n: "DeepSeek", u: "https://chat.deepseek.com", note: "深度推理与代码问答大模型" },
    { n: "ChatGPT", u: "https://chatgpt.com", note: "综合写作、检索与多模态助手" },
    { n: "DeepL", u: "https://www.deepl.com", note: "译文流畅自然的神经翻译" },
    { n: "iLovePDF", u: "https://www.ilovepdf.com", note: "合并、拆分与压缩 PDF 套件" },
    { n: "Excalidraw", u: "https://excalidraw.com", note: "开源极简手绘风格白板" },
    { n: "Photopea", u: "https://www.photopea.com", note: "打开即用的网页版专业修图" },
    { n: "GitHub", u: "https://github.com", note: "全球开源软件与代码协作中心" },
    { n: "Cloudflare", u: "https://www.cloudflare.com", note: "边缘网络、DNS 与免费建站托管" }
  ];

  const state = { q: "", tag: "all", bms: new Set() };
  const flatTools = [];

  for (const cat of DATA) {
    for (const t of cat.tools) {
      flatTools.push({ ...t, catName: cat.name, catId: cat.id });
    }
  }

  function loadBookmarks() {
    try {
      const saved = JSON.parse(localStorage.getItem(BM_KEY) || "[]");
      if (Array.isArray(saved)) state.bms = new Set(saved);
    } catch (_) {}
  }

  function saveBookmarks() {
    try { localStorage.setItem(BM_KEY, JSON.stringify([...state.bms])); } catch (_) {}
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ""); } catch (_) { return url; }
  }

  function initTheme() {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const btn = document.getElementById("themeToggle");
    if (!meta || !btn) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");

    const getStored = () => {
      try {
        const v = localStorage.getItem(SCHEME_KEY);
        return v === "light" || v === "dark" ? v : null;
      } catch (_) { return null; }
    };

    btn.addEventListener("click", () => {
      const sys = mq.matches ? "dark" : "light";
      const cur = getStored() || sys;
      const next = cur === "dark" ? "light" : "dark";
      if (next === sys) {
        try { localStorage.removeItem(SCHEME_KEY); } catch (_) {}
        meta.content = "light dark";
      } else {
        try { localStorage.setItem(SCHEME_KEY, next); } catch (_) {}
        meta.content = next;
      }
    });

    window.addEventListener("storage", (e) => {
      if (e.key === SCHEME_KEY) {
        meta.content = (e.newValue === "light" || e.newValue === "dark") ? e.newValue : "light dark";
      }
    });
  }

  function renderDesk() {
    const grid = document.getElementById("deskGrid");
    grid.innerHTML = DESK_ESSENTIALS.map((item) => `
      <a class="desk-card${item.lead ? " desk-card--lead" : ""}" href="${esc(item.u)}" target="_blank" rel="noopener noreferrer">
        <div class="desk-top">
          <span class="desk-name">${esc(item.n)}</span>
          <span class="entry-arrow" aria-hidden="true">↗</span>
        </div>
        <p class="desk-note">${esc(item.note)}</p>
        <span class="desk-host">${esc(hostOf(item.u))}</span>
      </a>
    `).join("");
  }

  function updateCounts() {
    let hot = 0, cn = 0, free = 0, oss = 0;
    for (const t of flatTools) {
      const tags = t.t || [];
      if (tags.includes("hot")) hot++;
      if (tags.includes("cn")) cn++;
      if (tags.includes("free")) free++;
      if (tags.includes("oss")) oss++;
    }
    document.getElementById("nAll").textContent = String(flatTools.length);
    document.getElementById("nHot").textContent = String(hot);
    document.getElementById("nCn").textContent = String(cn);
    document.getElementById("nFree").textContent = String(free);
    document.getElementById("nOss").textContent = String(oss);
    document.getElementById("nBm").textContent = String(state.bms.size);
  }

  function match(tool, cat) {
    const tags = tool.t || [];
    if (state.tag === "bm" && !state.bms.has(tool.u)) return false;
    if (state.tag !== "all" && state.tag !== "bm" && !tags.includes(state.tag)) return false;
    if (state.q) {
      const hay = `${tool.n} ${tool.d} ${tool.u} ${cat.name} ${cat.en}`.toLowerCase();
      for (const word of state.q.toLowerCase().split(/\s+/).filter(Boolean)) {
        if (!hay.includes(word)) return false;
      }
    }
    return true;
  }

  function badgeText(t) {
    if (t === "hot") return "精选";
    if (t === "oss") return "开源";
    if (t === "cn") return "中文";
    return "";
  }

  function renderCatalog() {
    const matrixGrid = document.getElementById("matrixGrid");
    const sectionsList = document.getElementById("sectionsList");
    const statusText = document.getElementById("statusText");

    let shown = 0;
    const matrixHtml = [];
    const secHtml = [];

    DATA.forEach((cat, idx) => {
      const code = `SEC.${String(idx + 1).padStart(2, "0")}`;
      const list = cat.tools.filter((t) => match(t, cat));
      shown += list.length;

      matrixHtml.push(`
        <a class="matrix-item${list.length === 0 ? " is-empty" : ""}" href="#sec-${esc(cat.id)}">
          <span><span class="matrix-code">${code}</span>${esc(cat.name)}</span>
          <span class="matrix-cnt">${list.length}</span>
        </a>
      `);

      if (list.length > 0) {
        const deferCls = idx >= 2 ? " atlas-section--deferred" : "";
        const cards = list.map((tool) => {
          const saved = state.bms.has(tool.u);
          const tags = (tool.t || []).filter((x) => x === "hot" || x === "oss" || x === "cn").slice(0, 2)
            .map((x) => `<span class="badge">${badgeText(x)}</span>`).join("");
          return `
            <article class="entry-card">
              <a class="entry-link" href="${esc(tool.u)}" target="_blank" rel="noopener noreferrer">
                <div class="entry-head">
                  <span class="entry-name">${esc(tool.n)}</span>
                  <span class="entry-arrow" aria-hidden="true">↗</span>
                </div>
                <p class="entry-desc">${esc(tool.d)}</p>
                <div class="entry-meta">
                  <span class="entry-host">${esc(hostOf(tool.u))}</span>
                  <span class="entry-badges">${tags}</span>
                </div>
              </a>
              <button type="button" class="bm-btn" data-bm="${esc(tool.u)}" aria-pressed="${saved ? "true" : "false"}" aria-label="${saved ? "移出书签" : "加入书签"} ${esc(tool.n)}" title="${saved ? "移出书签" : "加入书签"}">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="${saved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
                </svg>
              </button>
            </article>
          `;
        }).join("");

        secHtml.push(`
          <section class="atlas-section${deferCls}" id="sec-${esc(cat.id)}" aria-labelledby="h-${esc(cat.id)}">
            <div class="sec-head">
              <div class="sec-head-left">
                <span class="sec-code">${code}</span>
                <h2 class="sec-title" id="h-${esc(cat.id)}">${esc(cat.name)}</h2>
                <span class="sec-en">${esc(cat.en)}</span>
              </div>
              <span class="band-note">${list.length} 条编目</span>
              <p class="sec-desc">${esc(cat.desc)}</p>
            </div>
            <div class="entry-grid">${cards}</div>
          </section>
        `);
      }
    });

    matrixGrid.innerHTML = matrixHtml.join("");
    if (secHtml.length === 0) {
      sectionsList.innerHTML = `
        <div class="empty-box">
          <h2>暂无匹配编目</h2>
          <p>${state.tag === "bm" && state.bms.size === 0 ? "你还没有添加书签，点击任意词条卡片右上角书签图标即可收藏。" : "换个关键词或点击下方重置全部筛选。"}</p>
          <button type="button" class="ed-btn ed-btn--primary" id="resetBtn">重置全部筛选</button>
        </div>
      `;
      document.getElementById("resetBtn").addEventListener("click", resetAll);
    } else {
      sectionsList.innerHTML = secHtml.join("");
    }

    statusText.textContent = `当前展示 ${shown} / ${flatTools.length} 条编目`;
    document.getElementById("nBm").textContent = String(state.bms.size);
  }

  function resetAll() {
    state.q = "";
    state.tag = "all";
    document.getElementById("qInput").value = "";
    document.getElementById("clearQ").classList.remove("is-on");
    document.querySelectorAll("#filterStrip .tab-btn").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.tag === "all");
    });
    renderCatalog();
  }

  function pickRandom() {
    if (!flatTools.length) return;
    const item = flatTools[Math.floor(Math.random() * flatTools.length)];
    document.getElementById("randCat").textContent = `随机探索 · ${item.catName}`;
    document.getElementById("randTitle").textContent = item.n;
    document.getElementById("randDesc").textContent = `${item.d}（${hostOf(item.u)}）`;
    document.getElementById("randGo").href = item.u;
    document.getElementById("randomBox").hidden = false;
  }

  function bindEvents() {
    const qInput = document.getElementById("qInput");
    const clearQ = document.getElementById("clearQ");
    const toTop = document.getElementById("toTopBtn");

    let timer = 0;
    qInput.addEventListener("input", () => {
      state.q = qInput.value.trim();
      clearQ.classList.toggle("is-on", state.q.length > 0);
      clearTimeout(timer);
      timer = setTimeout(renderCatalog, 80);
    });

    clearQ.addEventListener("click", () => {
      qInput.value = "";
      state.q = "";
      clearQ.classList.remove("is-on");
      qInput.focus();
      renderCatalog();
    });

    document.getElementById("filterStrip").addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn");
      if (!btn) return;
      state.tag = btn.dataset.tag || "all";
      document.querySelectorAll("#filterStrip .tab-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderCatalog();
    });

    document.getElementById("randomBtn").addEventListener("click", pickRandom);
    document.getElementById("randAgain").addEventListener("click", pickRandom);
    document.getElementById("randClose").addEventListener("click", () => {
      document.getElementById("randomBox").hidden = true;
    });

    document.addEventListener("click", (e) => {
      const bm = e.target.closest("[data-bm]");
      if (!bm) return;
      const url = bm.getAttribute("data-bm");
      if (state.bms.has(url)) state.bms.delete(url);
      else state.bms.add(url);
      saveBookmarks();
      if (state.tag === "bm") {
        renderCatalog();
      } else {
        const on = state.bms.has(url);
        bm.setAttribute("aria-pressed", String(on));
        const svg = bm.querySelector("svg");
        if (svg) svg.setAttribute("fill", on ? "currentColor" : "none");
        document.getElementById("nBm").textContent = String(state.bms.size);
      }
    });

    document.addEventListener("keydown", (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if ((e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        qInput.focus();
        qInput.select();
      } else if (e.key === "Escape" && document.activeElement === qInput) {
        if (state.q) {
          qInput.value = "";
          state.q = "";
          clearQ.classList.remove("is-on");
          renderCatalog();
        } else {
          qInput.blur();
        }
      }
    });

    window.addEventListener("scroll", () => {
      toTop.classList.toggle("is-show", window.scrollY > 460);
    }, { passive: true });
    toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  loadBookmarks();
  initTheme();
  renderDesk();
  updateCounts();
  renderCatalog();
  bindEvents();
})();
