// The breadcrumb in the page header: … / the page before / this page.
// Every page opened from another page joins the trail. Choosing a page in the primary nav (and its panels) or the secondary nav starts a new one.
// Going to a page that is already in the trail goes back to it. A refresh starts with the page and the list it belongs to.
let trail = []; // [{ hash, title }], this page last
const samePage = (a, b) => a.replace("#home/", "#") === b.replace("#home/", "#"); // the same page, with or without the Home menu beside it
const isForm = (hash) => hash === "#ai" || hash.endsWith("/new"); // a new entry or a new chat is over once you leave it, so nobody can go back to it

// The list a record, report or form belongs to, or nothing
function parentPage(hash) {
  const home = hash.startsWith("#home/"), [page, sub, detail] = (home ? `#${hash.slice(6)}` : hash).split("/");
  const at = (label, own, title) => ({ hash: addressOf(label, own, home), title });
  if (page === "#apps" && detail && APP_PAGES[sub]) return at("Apps", sub === FIRST_PAGE ? "" : sub, sub === "purchase-orders" ? "Purchase Order" : APP_PAGES[sub].name);
  if (page === "#ai" && detail && AI_PAGES[sub]) return at("SIM AI", sub, AI_PAGES[sub].title);
  if (page === "#report" && sub === "custom" && detail) return at("Report", "custom", "Custom reports");
  if (page === "#help" && sub) return at("Help Center", "", "Help Center");
  if (page === "#integrations" && INTEGRATIONS.some((x) => x.id === sub)) return at("Integrations", "", "Explore integrations");
  if (page === "#report" && STATEMENTS[sub]) return at("Report", "", "Standard reports");
}
// Deleted chats, tasks, prompts and reports leave the trail
function pageExists({ hash }) {
  const [page, sub, detail] = hash.replace("#home/", "#").split("/");
  if (page === "#ai" && sub) return AI_PAGES[sub] ? !detail || AI_PAGES[sub].items.some((x) => x.id.toLowerCase() === detail) : Boolean(chats[sub]);
  return !(page === "#report" && sub === "custom" && detail) || customReports.some((r) => r.id.toLowerCase() === detail);
}
const ownTrail = (hash) => [parentPage(hash), { hash, title: "" }].filter(Boolean);

// Called by syncView (base/router.js) before and after the page changes
const chatTitle = () => (currentView === "SIM AI" && chat ? chat.title : $("page-title").textContent);
function leaveTrail() {
  if (trail.length) trail.at(-1).title = chatTitle(); // as it is called now: a report can be renamed while it is open
}
function moveTrail({ fresh, kept } = {}) {
  const { hash } = location;
  if (trail.at(-1)?.hash === "#companies") { fresh = true; kept = null; } // coming back from My Organizations always starts a new one
  if (kept) trail = kept; // the browser's Back and Forward
  else if (fresh || !trail.length) trail = ownTrail(hash);
  else {
    const at = trail.findIndex((x) => samePage(x.hash, hash));
    if (at >= 0) trail = trail.slice(0, at + 1);
    else trail = [...trail.filter((x) => !isForm(x.hash) && pageExists(x)), { hash, title: "" }];
    if (trail.length === 1) trail = ownTrail(hash);
  }
  // "Entry" is enough beside its own list, but not beside another page
  const own = parentPage(hash), [page, sub] = route();
  if (own && isForm(hash) && !(trail.length > 1 && samePage(trail.at(-2).hash, own.hash)) && page !== "#report") {
    const name = page === "#ai" ? AI_PAGES[sub].noun : APP_PAGES[sub].name.replace(/s$/, "");
    $("page-title").textContent = `${name[0].toUpperCase()}${name.slice(1)} entry`;
    document.title = `${$("page-title").textContent} · Mukut`;
  }
  history.replaceState({ trail, signedIn }, "");
  drawTrail();
}

// The pages before this one, oldest first; the menu under the dots lists the latest first. In the AI report builder a report being made comes after the builder's first page, which has the same address.
const trailBefore = () => [...trail.slice(0, -1), ...(making && location.hash.endsWith("#report/ai") ? [{ title: "AI report builder", run: startAiOver }] : [])];
function drawTrail() {
  const before = trailBefore(), last = before.at(-1);
  $("crumb").hidden = !last;
  $("crumb").innerHTML = last ? `${before.length > 1 ? `<button type="button" class="bc-more" aria-label="Earlier pages" aria-haspopup="menu" aria-expanded="false">…</button><span aria-hidden="true">/</span>` : ""}<button type="button" class="bc-last" title="${esc(last.title)}">${esc(last.title)}</button><span aria-hidden="true">/</span>` : "";
}
function openCrumb({ hash, run }) {
  if (run) return run();
  leaveFirst(() => {
    history.pushState({ trail }, "", hash || location.pathname + location.search);
    syncView();
  });
}
// ✕ on a record, a report or a form: back to the page before it
function closePage() {
  const before = trailBefore().at(-1);
  if (before) openCrumb(before);
}
$("crumb").addEventListener("click", (e) => {
  const b = e.target.closest("button"), before = trailBefore();
  if (b?.matches(".bc-last")) openCrumb(before.at(-1));
  else if (b) popMenu(b, "Earlier pages", before.slice(0, -1).map((x, i) => [i, esc(x.title)]).reverse(), (i) => openCrumb(before[i]), e.detail === 0, "at-start bc-menu");
});
moveTrail({ fresh: true });
