// Customize on Overview and Dashboard: turn snapshots, cards and charts on or off, and drag them into order.
// The page shows every change at once. Apply keeps it in this browser; Cancel puts the page back.
// Each page has parts: { part: [title, first list] }, and a list is [name, on] in order. now: what is kept.
const copyLayout = (layout) => structuredClone(layout);
const CUSTOM_PAGES = {
  overview: { title: "Customize overview", key: "mukut-overview", titles: { kpis: "Snapshot", cards: "Cards" }, first: FIRST_OVERVIEW, draw: drawOverview },
  dashboard: { title: "Customize dashboard", key: "mukut-dashboard", titles: Object.fromEntries(DASHBOARD.map(([name], s) => [s, name])), first: { ...FIRST_DASHBOARD }, draw: drawDashboard },
};
for (const page of Object.values(CUSTOM_PAGES)) {
  page.now = copyLayout(page.first);
  try {
    const saved = JSON.parse(localStorage.getItem(page.key));
    if (!saved) continue;
    for (const [part, first] of Object.entries(page.first)) {
      const names = first.map(([name]) => name);
      const kept = Array.isArray(saved[part]) ? saved[part].filter((x, i, all) => names.includes(x?.[0]) && all.findIndex((y) => y?.[0] === x[0]) === i).map(([name, on]) => [name, on === true]) : [];
      page.now[part] = [...kept, ...copyLayout(first.filter(([name]) => !kept.some(([n]) => n === name)))]; // anything new joins at the end
    }
    page.draw(page.now);
  } catch { /* nothing saved, or not allowed: use the first ones */ }
}

document.body.insertAdjacentHTML("beforeend", `<dialog class="sc pg ov" id="ov" aria-labelledby="ov-title">
  <header><h2 id="ov-title"></h2><button type="button" class="os-close" data-ov-close aria-label="Close">${icon("close")}</button></header>
  <div class="cz"><div class="cz-body" id="ov-body"></div></div>
  <footer class="cz-foot"><button type="button" class="tb-reset" data-ov-reset>Reset to default</button><button type="button" class="od-convert" data-ov-close>Cancel</button><button type="button" class="set-apply" id="ov-apply">Apply</button></footer></dialog>`);

let customPage = null, customDraft = null;
function showCustomDraft() {
  for (const ul of $("ov-body").querySelectorAll("ul")) {
    ul.innerHTML = customDraft[ul.dataset.ovPart].map(([name, on]) => `<li><button type="button" class="cz-grip" aria-label="Move ${esc(name)}: use the up and down arrow keys">${icon("oe-grip")}</button><span>${esc(name)}</span><button type="button" class="switch" role="switch" aria-checked="${on}" aria-label="Show ${esc(name)}"></button></li>`).join("");
  }
  $("ov-apply").disabled = JSON.stringify(customDraft) === JSON.stringify(customPage.now);
  customPage.draw(customDraft);
}

$("page-primary").addEventListener("click", () => {
  if (currentView !== "Home") return;
  customPage = CUSTOM_PAGES[document.body.classList.contains("in-dash") ? "dashboard" : "overview"];
  customDraft = copyLayout(customPage.now);
  $("ov-title").textContent = customPage.title;
  $("ov-body").innerHTML = `<p>Choose what to see, and drag to reorder.</p>${Object.entries(customPage.titles).map(([part, title]) => `<h3>${esc(title)}</h3><ul data-ov-part="${part}"></ul>`).join("")}`;
  for (const ul of $("ov-body").querySelectorAll("ul")) sortable(ul, "li", ".cz-grip", (from, to) => { moveIn(customDraft[ul.dataset.ovPart], from, to); showCustomDraft(); });
  showCustomDraft();
  openUnderHeader($("ov"), $("page-primary"));
  $("ov-body").scrollTop = 0;
});
$("ov").addEventListener("click", (e) => {
  const b = e.target.closest("button"), d = b?.dataset ?? {};
  if (e.target === $("ov") || "ovClose" in d) return $("ov").close(); // the dimmed page counts as the dialog itself
  if ("ovReset" in d) { customDraft = copyLayout(customPage.first); return showCustomDraft(); }
  if (b?.id === "ov-apply") {
    customPage.now = customDraft;
    try { localStorage.setItem(customPage.key, JSON.stringify(customDraft)); } catch { /* then it lasts until the page is refreshed */ }
    return $("ov").close();
  }
  const li = e.target.closest("li");
  if (!li || e.target.closest(".cz-grip")) return; // the whole row turns it on or off
  const part = li.parentElement.dataset.ovPart, at = [...li.parentElement.children].indexOf(li), item = customDraft[part][at];
  item[1] = !item[1];
  showCustomDraft();
  $("ov-body").querySelector(`[data-ov-part="${part}"]`).children[at].querySelector(".switch").focus({ preventScroll: true, focusVisible: e.detail === 0 });
});
$("ov").addEventListener("close", () => {
  customPage.draw(customPage.now); // Cancel, Esc and a click beside it put the page back
  $("page-primary").focus({ preventScroll: true, focusVisible: false });
});

/* ---------- The ⋮ on each snapshot and chart ---------- */
function popFigureMenu(e, button, name, open, ask) {
  popMenu(button, `Options for ${esc(name)}`, [["open", "View details"], ["ask", "Ask SIM AI"]], (what) => (what === "open" ? goTo(...open) : ask()), e.detail === 0);
}
$("kpis").addEventListener("click", (e) => {
  const button = e.target.closest("[data-kpi]");
  if (!button) return;
  const k = KPIS.find((x) => x.label === button.dataset.kpi);
  popFigureMenu(e, button, k.label, k.open, () => { // the chat box is on the page
    setPrompt(`Why did ${k.label.toLowerCase()} change?`);
    document.querySelector(".body").scrollTop = 0;
  });
});
$("dash-page").addEventListener("click", (e) => {
  const button = e.target.closest("[data-dash]");
  if (!button) return;
  const [s, i] = button.dataset.dash.split("-"), c = DASHBOARD[s][1][i];
  popFigureMenu(e, button, c.title, c.open, () => { // there is none here, so it opens a new chat
    goTo("SIM AI");
    setPrompt(`Explain this chart: ${c.title}`);
  });
});
