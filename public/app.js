const btn = document.getElementById("btnLoad");
const content = document.getElementById("content");
const statusEl = document.getElementById("status");

function setStatus(msg, isError = false) {
  statusEl.textContent = msg || "";
  statusEl.className = isError ? "status error" : "status";
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "2-digit" });
}

function render(data) {
  const u = data.user;
  const c = data.country;
  const r = data.rates;
  const news = data.news || [];

  const userCard = `
    <section class="card">
      <div class="card-header">
        <h2>User</h2>
      </div>
      <div class="user-grid">
        <div class="avatar-wrap">
          <img class="avatar" src="${escapeHtml(u.profilePicture)}" alt="Profile picture" />
        </div>
        <div class="fields">
          <div class="field"><span class="label">First name</span><span class="value">${escapeHtml(u.firstName)}</span></div>
          <div class="field"><span class="label">Last name</span><span class="value">${escapeHtml(u.lastName)}</span></div>
          <div class="field"><span class="label">Gender</span><span class="value">${escapeHtml(u.gender)}</span></div>
          <div class="field"><span class="label">Age</span><span class="value">${escapeHtml(u.age)}</span></div>
          <div class="field"><span class="label">Date of birth</span><span class="value">${escapeHtml(formatDate(u.dateOfBirth))}</span></div>
          <div class="field"><span class="label">City</span><span class="value">${escapeHtml(u.city)}</span></div>
          <div class="field"><span class="label">Country</span><span class="value">${escapeHtml(u.country)}</span></div>
          <div class="field"><span class="label">Full address</span><span class="value">${escapeHtml(u.fullAddress)}</span></div>
        </div>
      </div>
    </section>
  `;

  const countryCard = `
    <section class="card">
      <div class="card-header">
        <h2>Country info</h2>
      </div>
      <div class="country-grid">
        <div class="flag-wrap">
          ${c.flagPng ? `<img class="flag" src="${escapeHtml(c.flagPng)}" alt="Flag of ${escapeHtml(c.name)}" />` : ""}
        </div>
        <div class="fields">
          <div class="field"><span class="label">Country</span><span class="value">${escapeHtml(c.name)}</span></div>
          <div class="field"><span class="label">Capital</span><span class="value">${escapeHtml(c.capital || "—")}</span></div>
          <div class="field"><span class="label">Official language(s)</span><span class="value">${escapeHtml((c.languages || []).join(", ") || "—")}</span></div>
          <div class="field"><span class="label">Currency</span><span class="value">${escapeHtml(c.currencyCode ? `${c.currencyCode}${c.currencyName ? " — " + c.currencyName : ""}` : "—")}</span></div>
        </div>
      </div>
    </section>
  `;

  const ratesCard = `
    <section class="card">
      <div class="card-header">
        <h2>Exchange rates</h2>
      </div>
      <p class="muted">
        Showing how <b>1 ${escapeHtml(r.base)}</b> compares to <b>USD</b> and <b>KZT</b>.
      </p>
      <div class="rates">
        <div class="rate">${escapeHtml(`1 ${r.base} = ${r.usd} USD`)}</div>
        <div class="rate">${escapeHtml(`1 ${r.base} = ${r.kzt} KZT`)}</div>
      </div>
    </section>
  `;

  const newsItems = news.map(n => `
    <article class="news-card">
      ${n.image ? `<img class="news-img" src="${escapeHtml(n.image)}" alt="News image" />` : `<div class="news-img placeholder"></div>`}
      <div class="news-body">
        <h3 class="news-title">${escapeHtml(n.title)}</h3>
        <p class="news-desc">${escapeHtml(n.description || "")}</p>
        <a class="news-link" href="${escapeHtml(n.url)}" target="_blank" rel="noreferrer">Open article</a>
      </div>
    </article>
  `).join("");

  const newsCard = `
    <section class="card">
      <div class="card-header">
        <h2>Top headlines (English)</h2>
        <span class="pill">${escapeHtml(data.newsQuery || "")}</span>
      </div>
      <div class="news-grid">
        ${newsItems || `<p class="muted">No news found for this country right now.</p>`}
      </div>
    </section>
  `;

  content.innerHTML = userCard + countryCard + ratesCard + newsCard;
}

async function load() {
  setStatus("Loading data from server...");
  content.innerHTML = "";

  try {

    const res = await fetch(`/api/data?ts=${Date.now()}`,
      { headers: { "Accept": "application/json" }, cache: "no-store" }
    );
    const payload = await res.json();

    if (!res.ok) {
      throw new Error(payload?.error || "Server error");
    }

    render(payload);
    setStatus("");
  } catch (err) {
    setStatus(err.message || "Failed to load data.", true);
  }
}

btn.addEventListener("click", load);
