// Customize on Overview: turn snapshots and cards on or off, and drag them into order.
// The page shows every change at once. Apply keeps it in this browser; Cancel puts the page back.
const OVERVIEW_KEY = "mukut-overview";
const OVERVIEW_PARTS = [["kpis", "Snapshot"], ["cards", "Cards"]];
const copyLayout = (layout) => structuredClone(layout);
let overview = copyLayout(FIRST_OVERVIEW), overviewDraft = null;
try {
  const saved = JSON.parse(localStorage.getItem(OVERVIEW_KEY));
  for (const [part] of OVERVIEW_PARTS) {
    const first = FIRST_OVERVIEW[part], names = first.map(([name]) => name);
    const kept = Array.isArray(saved?.[part]) ? saved[part].filter((x, i, all) => names.includes(x?.[0]) && all.findIndex((y) => y?.[0] === x[0]) === i).map(([name, on]) => [name, on === true]) : [];
    overview[part] = [...kept, ...copyLayout(first.filter(([name]) => !kept.some(([n]) => n === name)))]; // anything new joins at the end
  }
  drawOverview(overview);
} catch { /* nothing saved, or not allowed: use the first ones */ }

function keepOverview(layout) {
  overview = layout;
  try { localStorage.setItem(OVERVIEW_KEY, JSON.stringify(overview)); } catch { /* then it lasts until the page is refreshed */ }
}

document.body.insertAdjacentHTML("beforeend", `<dialog class="sc pg ov" id="ov" aria-labelledby="ov-title">
  <header><h2 id="ov-title">Customize overview</h2><button type="button" class="os-close" data-ov-close aria-label="Close">${icon("close")}</button></header>
  <div class="cz"><div class="cz-body" id="ov-body"><p>Choose what to see, and drag to reorder.</p>${OVERVIEW_PARTS.map(([part, title]) => `<h3>${title}</h3><ul data-ov-part="${part}"></ul>`).join("")}</div></div>
  <footer class="cz-foot"><button type="button" class="tb-reset" data-ov-reset>Reset to default</button><button type="button" class="od-convert" data-ov-close>Cancel</button><button type="button" class="set-apply" id="ov-apply">Apply</button></footer></dialog>`);

function showOverviewDraft() {
  for (const ul of $("ov-body").querySelectorAll("ul")) {
    ul.innerHTML = overviewDraft[ul.dataset.ovPart].map(([name, on]) => `<li><button type="button" class="cz-grip" aria-label="Move ${esc(name)}: use the up and down arrow keys">${icon("oe-grip")}</button><span>${esc(name)}</span><button type="button" class="switch" role="switch" data-ov-item="${esc(name)}" aria-checked="${on}" aria-label="Show ${esc(name)}"></button></li>`).join("");
  }
  $("ov-apply").disabled = JSON.stringify(overviewDraft) === JSON.stringify(overview);
  drawOverview(overviewDraft);
}

$("page-primary").addEventListener("click", () => {
  if (currentView !== "Home" || document.querySelector(".snapshot").hidden) return; // Dashboard has the same button
  overviewDraft = copyLayout(overview);
  showOverviewDraft();
  openUnderHeader($("ov"), $("page-primary"));
  $("ov-body").scrollTop = 0;
});
$("ov").addEventListener("click", (e) => {
  const b = e.target.closest("button"), d = b?.dataset ?? {};
  if (e.target === $("ov") || "ovClose" in d) return $("ov").close(); // the dimmed page counts as the dialog itself
  if ("ovReset" in d) { overviewDraft = copyLayout(FIRST_OVERVIEW); return showOverviewDraft(); }
  if (b?.id === "ov-apply") {
    keepOverview(overviewDraft);
    return $("ov").close();
  }
  const li = e.target.closest("li");
  if (!li || e.target.closest(".cz-grip")) return; // the whole row turns it on or off
  const part = li.parentElement.dataset.ovPart, at = [...li.parentElement.children].indexOf(li), item = overviewDraft[part][at];
  item[1] = !item[1];
  showOverviewDraft();
  $("ov-body").querySelector(`[data-ov-part="${part}"]`).children[at].querySelector(".switch").focus({ preventScroll: true, focusVisible: e.detail === 0 });
});
$("ov").addEventListener("close", () => {
  drawOverview(overview); // Cancel, Esc and a click beside it put the page back
  $("page-primary").focus({ preventScroll: true, focusVisible: false });
});
for (const ul of $("ov-body").querySelectorAll("ul")) sortable(ul, "li", ".cz-grip", (from, to) => { moveIn(overviewDraft[ul.dataset.ovPart], from, to); showOverviewDraft(); });

/* ---------- The ⋮ on each snapshot ---------- */
const KPI_MENU = [["open", "View details"], ["ask", "Ask SIM AI"], ["export", "Export"], ["hide", "Hide"]];
function exportKpi(k) {
  const name = `${k.label}.csv`;
  saveFile(name, csvText([["Month", k.unit === "percent" ? `${k.label} (%)` : `${k.label} (lakh taka)`], ...MONTHS.map((month, i) => [month, k.series[i]])]));
  showToast(`${k.label} exported`, name);
}
function showKpi(label, on) {
  const layout = copyLayout(overview);
  layout.kpis.find(([name]) => name === label)[1] = on;
  keepOverview(layout);
  drawOverview(overview);
}
$("kpis").addEventListener("click", (e) => {
  const button = e.target.closest("[data-kpi]");
  if (!button) return;
  const k = KPIS.find((x) => x.label === button.dataset.kpi);
  popMenu(button, `Options for ${esc(k.label)}`, KPI_MENU, (what) => {
    if (what === "open") goTo(...k.open);
    else if (what === "export") exportKpi(k);
    else if (what === "ask") {
      setPrompt(`Why did ${k.label.toLowerCase()} change?`);
      document.querySelector(".body").scrollTop = 0;
    } else {
      showKpi(k.label, false);
      showToast(`${k.label} is hidden`, "Turn it on again in Customize.", ["Undo", () => showKpi(k.label, true)]);
    }
  }, e.detail === 0);
});
