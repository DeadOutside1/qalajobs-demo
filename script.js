/* QalaJobs — статическая лента рекламных объявлений в стиле Instagram.
   Данные грузятся из data/ads.json через fetch. Backend нет. */

(function () {
  "use strict";

  const state = { ads: [], filter: "Все", query: "" };

  const els = {
    posts: document.getElementById("posts"),
    stories: document.querySelector(".stories"),
    suggestions: document.getElementById("suggestions"),
    empty: document.getElementById("empty-state"),
    search: document.getElementById("search-input"),
    filters: document.querySelectorAll(".filter-chip"),
    modal: document.getElementById("modal"),
    modalContent: document.getElementById("modal-content"),
  };

  /* ---------- Загрузка ---------- */
  async function loadAds() {
    try {
      const res = await fetch("data/ads.json", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      state.ads = await res.json();
      renderStories();
      renderSuggestions();
      render();
    } catch (err) {
      console.error("Не удалось загрузить объявления:", err);
      els.posts.innerHTML =
        '<p class="empty-state">Не удалось загрузить ленту. ' +
        "Запустите сайт через локальный сервер (см. README).</p>";
    }
  }

  /* ---------- Утилиты ---------- */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function timeAgo(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    const days = Math.floor((Date.now() - d.getTime()) / 86400000);
    if (days <= 0) return "сегодня";
    if (days === 1) return "1 день назад";
    if (days < 5) return days + " дня назад";
    return days + " дней назад";
  }

  // Стабильный цвет аватара по строке
  function avatarColor(seed) {
    const colors = [
      "linear-gradient(135deg,#833ab4,#fd1d1d)",
      "linear-gradient(135deg,#0095f6,#00d4ff)",
      "linear-gradient(135deg,#00b894,#00cec9)",
      "linear-gradient(135deg,#fdcb6e,#e17055)",
      "linear-gradient(135deg,#6c5ce7,#a29bfe)",
      "linear-gradient(135deg,#e84393,#fd79a8)",
    ];
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    return colors[h % colors.length];
  }

  function handle(ad) {
    return ad.username || ad.contact.replace(/^@/, "") + "_ad";
  }

  function avatar(ad, cls) {
    const letter = escapeHtml(handle(ad).charAt(0).toUpperCase());
    return `<div class="avatar ${cls || ""}" style="background:${avatarColor(ad.id)}">${letter}</div>`;
  }

  function matchesFilters(ad) {
    const byCat = state.filter === "Все" || ad.category === state.filter;
    const q = state.query.trim().toLowerCase();
    const byQ =
      !q ||
      [ad.title, ad.description, ad.city, ad.category, ad.contact, handle(ad)]
        .join(" ").toLowerCase().includes(q);
    return byCat && byQ;
  }

  // Псевдо-число лайков, стабильное для каждого id
  function likeCount(id) {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 17 + id.charCodeAt(i)) >>> 0;
    return 120 + (h % 9800);
  }

  /* ---------- Сторис ---------- */
  function renderStories() {
    els.stories.innerHTML = state.ads
      .slice(0, 9)
      .map(
        (ad) => `
        <button class="story" data-id="${escapeHtml(ad.id)}" title="${escapeHtml(handle(ad))}">
          <span class="story-ring">${avatar(ad)}</span>
          <span class="story-name">${escapeHtml(handle(ad))}</span>
        </button>`
      )
      .join("");
  }

  /* ---------- Рекомендации в сайдбаре ---------- */
  function renderSuggestions() {
    els.suggestions.innerHTML = state.ads
      .slice(3, 8)
      .map(
        (ad) => `
        <li class="suggest-item">
          ${avatar(ad)}
          <div class="info">
            <div class="name">${escapeHtml(handle(ad))}</div>
            <div class="reason">Реклама · ${escapeHtml(ad.category)}</div>
          </div>
          <button class="follow" data-id="${escapeHtml(ad.id)}">Открыть</button>
        </li>`
      )
      .join("");
  }

  /* ---------- Пост ---------- */
  function postTemplate(ad) {
    const cat = escapeHtml(ad.category);
    const user = escapeHtml(handle(ad));
    return `
      <article class="post"
        data-ad-id="${escapeHtml(ad.id)}"
        data-title="${escapeHtml(ad.title)}"
        data-city="${escapeHtml(ad.city)}"
        data-contact="${escapeHtml(ad.contact)}"
        data-category="${cat}"
        data-source="${escapeHtml(ad.source)}">

        <header class="post-head">
          ${avatar(ad)}
          <div class="post-id">
            <span class="post-user">${user} <span class="verified" title="Промо-аккаунт">✔</span></span>
            <span class="post-sub">📍 ${escapeHtml(ad.city)}</span>
          </div>
          <span class="post-sponsored">Реклама</span>
        </header>

        <div class="post-media">
          <img src="${escapeHtml(ad.image)}" alt="${escapeHtml(ad.title)}" loading="lazy" />
        </div>

        <div class="post-actions">
          <span class="action-ic action-ic--like" role="button" aria-label="Нравится">♡</span>
          <span class="action-ic" role="button" aria-label="Комментировать" data-id="${escapeHtml(ad.id)}">💬</span>
          <span class="action-ic" role="button" aria-label="Поделиться">✈</span>
          <span class="action-ic action-ic--save" role="button" aria-label="Сохранить">🔖</span>
        </div>

        <div class="post-body">
          <div class="post-likes">${likeCount(ad.id).toLocaleString("ru-RU")} отметок «Нравится»</div>
          <div class="post-caption">
            <span class="post-user">${user}</span>${escapeHtml(ad.title)} — ${escapeHtml(ad.description)}
            <span class="cat-tag">#${cat}</span>
          </div>
          <button class="post-more" data-id="${escapeHtml(ad.id)}">… Подробнее</button>
          <div class="post-meta">
            <span class="salary">${escapeHtml(ad.salary)}</span>
            <span>✈ ${escapeHtml(ad.contact)}</span>
            <span>${escapeHtml(ad.source)}</span>
          </div>
          <div class="post-date">${timeAgo(ad.date)} · ${escapeHtml(ad.id)}</div>
        </div>
      </article>`;
  }

  function render() {
    const visible = state.ads.filter(matchesFilters);
    els.posts.innerHTML = visible.map(postTemplate).join("");
    els.empty.hidden = visible.length !== 0;
  }

  /* ---------- Модалка ---------- */
  function openModal(id) {
    const ad = state.ads.find((a) => a.id === id);
    if (!ad) return;
    const cat = escapeHtml(ad.category);
    const user = escapeHtml(handle(ad));

    els.modalContent.innerHTML = `
      <div class="modal-media"><img src="${escapeHtml(ad.image)}" alt="${escapeHtml(ad.title)}" /></div>
      <div class="modal-side">
        <div class="modal-side-head">
          ${avatar(ad)}
          <div class="post-id">
            <span class="post-user">${user} <span class="verified">✔</span></span>
            <span class="post-sub">Реклама · 📍 ${escapeHtml(ad.city)}</span>
          </div>
        </div>
        <div class="modal-body">
          <h2 id="modal-title">${escapeHtml(ad.title)}</h2>
          <div class="modal-tags">
            <span class="modal-tag">#${cat}</span>
            <span class="modal-tag modal-tag--salary">${escapeHtml(ad.salary)}</span>
          </div>
          <p class="modal-fulltext">${escapeHtml(ad.fullText)}</p>
          <dl class="modal-info">
            <div><dt>ID объявления</dt><dd>${escapeHtml(ad.id)}</dd></div>
            <div><dt>Город</dt><dd>${escapeHtml(ad.city)}</dd></div>
            <div><dt>Оплата</dt><dd>${escapeHtml(ad.salary)}</dd></div>
            <div><dt>Дата</dt><dd>${escapeHtml(ad.date)}</dd></div>
            <div><dt>Источник</dt><dd>${escapeHtml(ad.source)}</dd></div>
            <div><dt>Категория</dt><dd>${cat}</dd></div>
          </dl>
          <a class="modal-contact" href="#" onclick="return false;">✈ Написать ${escapeHtml(ad.contact)}</a>
        </div>
      </div>`;

    els.modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    els.modal.hidden = true;
    document.body.style.overflow = "";
  }

  /* ---------- События ---------- */
  els.posts.addEventListener("click", (e) => {
    const like = e.target.closest(".action-ic--like");
    if (like) {
      like.classList.toggle("liked");
      like.textContent = like.classList.contains("liked") ? "♥" : "♡";
      return;
    }
    const opener = e.target.closest("[data-id]");
    if (opener) openModal(opener.dataset.id);
  });

  els.stories.addEventListener("click", (e) => {
    const s = e.target.closest(".story");
    if (s) openModal(s.dataset.id);
  });

  els.suggestions.addEventListener("click", (e) => {
    const b = e.target.closest(".follow");
    if (b) openModal(b.dataset.id);
  });

  els.modal.addEventListener("click", (e) => {
    if (e.target.dataset.close === "true") closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.modal.hidden) closeModal();
  });

  els.filters.forEach((chip) => {
    chip.addEventListener("click", () => {
      els.filters.forEach((c) => c.classList.remove("is-active"));
      chip.classList.add("is-active");
      state.filter = chip.dataset.filter;
      render();
    });
  });

  els.search.addEventListener("input", (e) => {
    state.query = e.target.value;
    render();
  });

  /* ---------- Init ---------- */
  loadAds();
})();
