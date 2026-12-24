// Shortcuts in the Home menu. Each one opens the list view of its page, with the Home menu still beside it. Edit opens a pop-up with every page, to search, add, remove and reorder.
// The choice is remembered in this browser.
const SHORTCUT_KEY = "mukut-shortcuts";
const FIRST_SHORTCUTS = ["requests-for-quote", "purchase-orders", "vendors", "sales-orders", "customers"];
// Every page that can be a shortcut: [group, icon, pages], and a page is { id, name, open: [view, page] }
const SHORTCUT_GROUPS = [
  ...APPS.flat().map(([app, img, pages]) => [app, img, pages.map((name) => ({ id: pageSlug(name), name, open: ["Apps", pageSlug(name) === FIRST_PAGE ? "" : pageSlug(name)] }))]),
  ["SIM AI", "ai-new-chat", [{ id: "ai-scheduled", name: "Scheduled tasks", open: ["SIM AI", "scheduled"] }, { id: "ai-prompts", name: "Prompt library", open: ["SIM AI", "prompts"] }]],
  ["Report", "payables", [{ id: "standard-reports", name: "Standard reports", open: ["Report", ""] }]],
];
const SHORTCUT_PAGES = Object.fromEntries(SHORTCUT_GROUPS.flatMap(([group, , pages]) => pages.map((p) => [p.id, { ...p, group }])));
let shortcuts = FIRST_SHORTCUTS, shortcutDraft = [];
try {
  const saved = JSON.parse(localStorage.getItem(SHORTCUT_KEY));
  if (Array.isArray(saved)) shortcuts = [...new Set(saved)].filter((id) => Object.hasOwn(SHORTCUT_PAGES, id));
} catch { /* nothing saved, or not allowed: use the first ones */ }

function drawShortcuts() {
  $("side-shortcuts").innerHTML = shortcuts.map((id) => `<button type="button" class="side-item" data-shortcut="${id}"><span class="row-label">${esc(SHORTCUT_PAGES[id].name)}</span></button>`).join("") || '<p class="sc-none">No shortcuts yet</p>';
  markShortcut();
}
// Highlights the shortcut that is open. Called whenever the address changes.
function markShortcut() {
  for (const b of $("side-shortcuts").querySelectorAll("[data-shortcut]")) {
    const on = isShortcutPage(...SHORTCUT_PAGES[b.dataset.shortcut].open);
    b.classList.toggle("active", on);
    if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  }
}
drawShortcuts();
$("side-shortcuts").addEventListener("click", (e) => {
  const id = e.target.closest("[data-shortcut]")?.dataset.shortcut;
  if (!id) return;
  if (phoneTable.matches) setSidebar(false, false); // it covers the page on phones
  goTo(...SHORTCUT_PAGES[id].open, true);
});

/* ---------- The pop-up. Nothing changes until Apply. ---------- */
document.body.insertAdjacentHTML("beforeend", `<dialog class="sc" id="sc" aria-labelledby="sc-title">
  <header><h2 id="sc-title">Edit shortcuts</h2><button type="button" class="os-close" data-sc-close aria-label="Close">${icon("close")}</button></header>
  <div class="sc-main">
    <section class="sc-pages" aria-label="All pages"><label class="ap-find sc-find"><input type="search" id="sc-find" autocomplete="off" aria-label="Search pages" placeholder="Search pages…" />${icon("search-line")}</label>
      <div class="sc-list" id="sc-list"></div></section>
    <section class="sc-mine cz" aria-labelledby="sc-mine-title"><h3 id="sc-mine-title">Your shortcuts <span id="sc-count"></span></h3><p>Drag to reorder.</p><ul id="sc-mine"></ul></section>
  </div>
  <footer class="cz-foot"><button type="button" class="tb-reset" data-sc-reset>Reset to default</button><button type="button" class="od-convert" data-sc-close>Cancel</button><button type="button" class="set-apply" id="sc-apply">Apply</button></footer></dialog>`);

function drawShortcutPages() {
  const text = $("sc-find").value.trim(), find = text.toLowerCase();
  $("sc-list").innerHTML = SHORTCUT_GROUPS.map(([group, img, pages]) => {
    const hits = group.toLowerCase().includes(find) ? pages : pages.filter((p) => p.name.toLowerCase().includes(find));
    return hits.length ? `<div role="group" aria-label="${esc(group)}"><h4>${sideIcon(img)}${esc(group)}</h4>${hits.map((p) => {
      const on = shortcutDraft.includes(p.id);
      return `<button type="button" class="sc-page" data-sc-page="${p.id}" aria-pressed="${on}" title="${on ? "Remove from shortcuts" : "Add to shortcuts"}"><span>${esc(p.name)}</span>${on ? `<small>Added</small>${icon("me-check")}` : icon("qa-plus")}</button>`;
    }).join("")}</div>` : "";
  }).join("") || `<p class="sc-empty">No page matches “${esc(text)}”.</p>`;
}
function drawMyShortcuts() {
  $("sc-count").textContent = shortcutDraft.length;
  $("sc-mine").innerHTML = shortcutDraft.map((id) => {
    const { name, group } = SHORTCUT_PAGES[id];
    return `<li><button type="button" class="cz-grip" aria-label="Move ${esc(name)}: use the up and down arrow keys">${icon("oe-grip")}</button><span>${esc(name)}<small>${esc(group)}</small></span><button type="button" class="os-close" data-sc-remove="${id}" aria-label="Remove ${esc(name)}" title="Remove">${icon("close")}</button></li>`;
  }).join("") || '<li class="sc-empty">Nothing here yet. Add a page from the list.</li>';
  $("sc-apply").disabled = shortcutDraft.join() === shortcuts.join();
}
function setShortcutDraft(list) {
  const top = $("sc-list").scrollTop;
  shortcutDraft = list;
  drawShortcutPages();
  drawMyShortcuts();
  $("sc-list").scrollTop = top;
}
const toggleShortcut = (id) => setShortcutDraft(shortcutDraft.includes(id) ? shortcutDraft.filter((x) => x !== id) : [...shortcutDraft, id]);

$("side-edit").addEventListener("click", () => {
  $("sc-find").value = "";
  setShortcutDraft([...shortcuts]);
  $("sc").showModal();
  $("sc-list").scrollTop = $("sc-mine").scrollTop = 0;
  if (matchMedia("(hover: hover)").matches) $("sc-find").focus({ preventScroll: true });
});
$("sc-find").addEventListener("input", () => { drawShortcutPages(); $("sc-list").scrollTop = 0; });
$("sc").addEventListener("click", (e) => {
  const b = e.target.closest("button"), { scPage, scRemove } = b?.dataset ?? {};
  if (e.target === $("sc") || (b && "scClose" in b.dataset)) return $("sc").close(); // the dimmed page counts as the dialog itself
  if (scPage) {
    toggleShortcut(scPage);
    $("sc-list").querySelector(`[data-sc-page="${scPage}"]`).focus({ preventScroll: true });
    if (shortcutDraft.includes(scPage)) $("sc-mine").scrollTop = $("sc-mine").scrollHeight;
  } else if (scRemove) {
    const at = shortcutDraft.indexOf(scRemove);
    toggleShortcut(scRemove);
    const left = $("sc-mine").querySelectorAll("[data-sc-remove]");
    (left[Math.min(at, left.length - 1)] ?? $("sc-find")).focus({ preventScroll: true });
  } else if (b && "scReset" in b.dataset) setShortcutDraft([...FIRST_SHORTCUTS]);
  else if (b?.id === "sc-apply") {
    shortcuts = shortcutDraft;
    try { localStorage.setItem(SHORTCUT_KEY, JSON.stringify(shortcuts)); } catch { /* then it lasts until the page is refreshed */ }
    drawShortcuts();
    $("sc").close();
  }
});
$("sc").addEventListener("close", () => $("side-edit").focus({ preventScroll: true, focusVisible: false }));
sortable($("sc-mine"), "li", ".cz-grip", (from, to) => { const list = [...shortcutDraft]; moveIn(list, from, to); setShortcutDraft(list); });
