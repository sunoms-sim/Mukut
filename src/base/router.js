// Pages opened from the left rail. The address keeps track (#ai), so Back and refresh work.
const railButton = (label) => document.querySelector(`.rail button[aria-label="${label}"]`);
const VIEWS = {
  Home: { hash: "", title: "Overview", action: "Customize", icon: "nav-home-default", activeIcon: "nav-home" },
  "SIM AI": { hash: "#ai", title: "New chat", action: "Temporary chat", icon: "nav-ai", activeIcon: "nav-ai-active" },
  Apps: { hash: "#apps", title: "Chart of accounts", action: "Add", icon: "nav-apps", activeIcon: "nav-apps-active" },
  Report: { hash: "#report", title: "Standard reports", action: "Custom", icon: "nav-report", activeIcon: "nav-report-active" },
  Integrations: { hash: "#integrations", title: "Explore integrations", action: "Request an integration" }, // opened from the profile menu, so it has no icon in the rail
  Profile: { hash: "#profile", title: "Profile", action: "" }, // these six are in the profile menu too, and have no sidebar (pages/settings/own-settings.js)
  Personalization: { hash: "#personalization", title: "Personalization", action: "" },
  "Keyboard shortcuts": { hash: "#shortcuts", title: "Keyboard shortcuts", action: "" },
  Accessibility: { hash: "#accessibility", title: "Accessibility", action: "" },
  Subscription: { hash: "#subscription", title: "Subscription", action: "" },
  "Help Center": { hash: "#help", title: "Help Center", action: "" },
  Companies: { hash: "#companies", title: "My Organizations", action: "" }, // Manage in the profile menu
  Login: { hash: "#login", title: "Sign in", action: "" }, // pages/login
  Setting: { hash: "#settings", title: "Setting", action: "", icon: "nav-settings", activeIcon: "nav-settings-active" },
};
let currentView = "Home";
// The site opens with the sign-in page. A refresh, and a link to one of its pages, go straight on.
if (!location.hash && !history.state?.signedIn) history.replaceState(null, "", "#login");
let signedIn = location.hash !== "#login";

// A page opened from Shortcuts keeps the Home menu beside it. Its address starts with #home: #home/apps/purchase-orders is #apps/purchase-orders inside Home.
const inHome = () => location.hash.startsWith("#home/");
const route = () => (inHome() ? `#${location.hash.slice(6)}` : location.hash).split("/"); // [view, page, detail]
const menuView = () => (inHome() ? "Home" : currentView); // the rail icon and sidebar that belong to the open page
// True for the shortcut's own list and what opens from it: its records and forms
function isShortcutPage(label, sub) {
  const [page, list = ""] = route(), first = sub.split("/")[0];
  if (!inHome() || VIEWS[label].hash !== page) return false;
  return label === "Report" || (label === "Apps" ? (first || FIRST_PAGE) === (list || FIRST_PAGE) : first === list);
}
function addressOf(label, sub, home) {
  const own = label === "Home" ? sub && `#${sub}` : VIEWS[label].hash + (sub && `/${sub}`); // Home has no name of its own in the address
  return home ? `#home/${own.slice(1)}` : own;
}

// Highlight the open panel if there is one, otherwise the current page.
function paintRail(panel) {
  for (const [label, v] of Object.entries(VIEWS)) {
    if (!railButton(label)) continue;
    const on = !panel && label === menuView();
    railButton(label).classList.toggle("active", on);
    railButton(label).querySelector("img").src = `assets/icons/${on ? v.activeIcon : v.icon}.svg`;
    if (label === menuView()) railButton(label).setAttribute("aria-current", "page");
    else railButton(label).removeAttribute("aria-current");
  }
  if (window.placeRail) placeRail();
  window.drawPhoneBars?.();
}

// The main button of the page header as a secondary one, with another icon, or pressed (true or false) when it turns something on
function quietAction(quiet, img = "plus-inverse", pressed = null) {
  const button = $("page-primary");
  button.classList.toggle("quiet", quiet);
  button.querySelector("img").src = `assets/icons/${img}.svg`;
  if (pressed === null) button.removeAttribute("aria-pressed"); else button.setAttribute("aria-pressed", pressed);
}
function showView(label) {
  const view = VIEWS[label], changed = label !== currentView, side = $("side").getAttribute("aria-label");
  currentView = label;
  document.querySelectorAll("[data-view]").forEach((el) => { el.hidden = !el.dataset.view.split(",").includes(el.parentElement === $("side") ? menuView() : label); });
  document.body.classList.toggle("view-ai", label === "SIM AI");
  document.body.classList.toggle("view-setting", label === "Setting");
  document.body.classList.toggle("view-report", label === "Report");
  document.body.classList.toggle("view-apps", label === "Apps");
  document.title = `${label === "SIM AI" ? "SIM AI" : view.title} · Mukut`;
  $("page-title").textContent = view.title;
  $("page-title").removeAttribute("title");
  $("page-action").textContent = view.action;
  $("page-primary").hidden = !view.action;
  quietAction(label === "Home");
  $("side").setAttribute("aria-label", menuView());
  paintRail(openOverlay);
  if (side !== menuView()) {
    document.querySelectorAll(".side > [data-view], #app-list").forEach((el) => { el.scrollTop = 0; });
    if (window.revealMenu) revealMenu();
  }
  if (changed) {
    document.querySelector(".body").scrollTop = 0;
  }
}

// "sub" is a page inside a view, such as a chat: #ai/reorder
// home: beside the Home menu. Without it, only a page of the open shortcut stays there.
function goTo(label, sub = "", home = label !== "Home" && isShortcutPage(label, sub)) {
  const hash = addressOf(label, sub, home), fresh = fromNav || Boolean(openOverlay); // a new breadcrumb (components/breadcrumb)
  if (hash === location.hash) return syncView({ fresh });
  leaveFirst(() => {
    history.pushState(null, "", hash || location.pathname + location.search);
    syncView({ fresh });
  });
}
// Was the last click in the primary or the secondary nav?
let fromNav = false;
document.addEventListener("click", (e) => { fromNav = Boolean(e.target.closest(".rail, .side")); }, true);
document.addEventListener("keydown", () => { fromNav = false; }, true); // a button pressed with Enter still sends its click after this
// Runs what leaves the page. With something unsaved on it (components/confirm/unsaved.js) it asks first.
let leaving = false, goingBack = false, shownHash = location.hash;
function leaveFirst(run) {
  const question = !leaving && window.unsavedWork?.();
  if (!question) return run();
  showOverlay(null);
  askFirst(question, () => {
    leaving = true;
    try { run(); } finally { leaving = false; }
  });
}
function syncView(move) {
  if (!signedIn) history.replaceState(null, "", "#login"); // Back after logging out
  signedIn = location.hash !== "#login";
  window.leaveTrail?.();
  shownHash = location.hash;
  const [page, sub, detail] = route();
  showOverlay(null);
  showView(Object.keys(VIEWS).find((label) => VIEWS[label].hash === page) || "Home");
  openChat(page === "#ai" ? sub : null, detail);
  if (window.openDashboard) openDashboard(page);
  if (window.openApprovals) openApprovals(page === "#approvals");
  if (window.openAppPage) openAppPage(page === "#apps" ? sub : ""); // these load later and open themselves the first time
  if (window.openPrint) openOrder(page === "#apps" ? detail : "");
  if (window.openReport) openReport(page === "#report" ? sub : "");
  if (window.openIntegrations) openIntegrations(page === "#integrations" ? sub ?? "" : null);
  if (window.openCompanies) openCompanies(page === "#companies");
  window.openOwn?.(currentView, sub);
  window.openLogin?.(page === "#login");
  if (window.markShortcut) markShortcut();
  window.moveTrail?.(move);
  if (onPhone()) setSidebar(false, false); // a choice in the menu closes it
  window.markExpand?.();
  window.pageChosen?.();
  window.drawPhoneBars?.();
  if (window.showLoading) showLoading();
}
window.addEventListener("popstate", ({ state }) => { // the browser's Back and Forward
  if (goingBack || location.hash === shownHash || !window.unsavedWork?.()) { goingBack = false; return syncView({ kept: state?.trail }); }
  history.pushState({ trail }, "", shownHash || location.pathname + location.search); // stay here until it is answered
  leaveFirst(() => { goingBack = true; history.back(); });
});
// A page's rail icon also brings back its collapsed sidebar. Phones have tabs instead (components/mobile-nav).
for (const label of Object.keys(VIEWS)) railButton(label)?.addEventListener("click", () => {
  if (label !== "Setting") setSidebar(true, false);
  goTo(label, "", false);
});
