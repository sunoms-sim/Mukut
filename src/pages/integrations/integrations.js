// Integrations, opened from the profile menu: explore them (#integrations), the connected ones (#integrations/manage) and one of them (#integrations/stripe).
// A demo: connecting, changing and disconnecting last until the page is refreshed.
const IG_KINDS = ["Payments", "Banking", "E-commerce", "Accounting & tax", "Productivity"];
const connected = () => INTEGRATIONS.filter((x) => x.on);
const hasProblem = (x) => Array.isArray(x.on);
const lastSync = (x) => (x.last ? `${x.last} min ago` : "Just now");
const igTile = (x) => `<i class="ig-logo" aria-hidden="true">${x.logo ? `<img src="assets/images/integrations/${x.logo}" alt="" />` : esc(x.name[0].toUpperCase())}</i>`;
const igBadge = (x) => (x.on ? `<span class="ig-badge${hasProblem(x) ? " bad" : ""}">${hasProblem(x) ? "Needs attention" : "Connected"}</span>` : "");
const igPrice = (x) => ["Free", x.rating && `${x.rating} ★`, x.users && `${x.users} businesses`].filter(Boolean).join(" · ");
const igNote = (x) => (hasProblem(x) ? `<small class="bad">${x.on[0]} · ${x.on[1]}</small>` : `<small>${x.on ? `Last sync · ${lastSync(x)}` : igPrice(x)}</small>`);
const igButton = (x) => (hasProblem(x) ? `<button type="button" class="od-convert" data-ig="reconnect">Reconnect</button>` : x.on ? `<button type="button" class="od-convert" data-ig="open">Manage</button>` : `<button type="button" class="set-apply" data-ig="connect">Connect</button>`);

/* ---------- Side menu ---------- */
let igAt = null; // "", "manage", an integration's id, or null when another page is open
function drawIgNav() {
  const item = (to, content, on) => `<button type="button" class="side-item${on ? " active" : ""}" data-ig-go="${to}"${on ? ' aria-current="page"' : ""}>${content}</button>`, mine = connected(), open = mine.some((x) => x.id === igAt);
  $("ig-nav").innerHTML = item("", `${sideIcon("search-line")}<span class="row-label">Explore integrations</span>`, igAt !== "manage" && !open)
    + item("manage", `${sideIcon("list-view")}<span class="row-label">Manage integrations</span><small>${mine.length}</small>`, igAt === "manage")
    + (mine.length ? `<h2 class="group group-gap">Connected</h2>${mine.map((x) => item(x.id, `<span class="row-label">${esc(x.name)}</span><img class="ig-state" src="assets/icons/${hasProblem(x) ? "ig-error" : "toast-ok"}.svg" width="16" height="16" alt="${hasProblem(x) ? "Needs attention" : "Connected"}" />`, x.id === igAt)).join("")}` : "");
}
$("ig-nav").addEventListener("click", (e) => {
  const to = e.target.closest("[data-ig-go]")?.dataset.igGo;
  if (to === undefined) return;
  if (matchMedia("(max-width: 760px)").matches) setSidebar(false, false); // it covers the page on phones
  goTo("Integrations", to);
});

/* ---------- Explore and Manage ---------- */
let igKind = "", igFind = "";
const igCard = (x) => `<article class="ig-card" data-id="${x.id}"><header>${igTile(x)}<div><h3><button type="button" data-ig="open">${esc(x.name)}</button></h3><small>${x.kind}</small></div>${igBadge(x)}</header><p>${esc(x.about)}</p><footer>${igNote(x)}${igButton(x)}</footer></article>`;
const igRow = (x) => `<li data-id="${x.id}">${igTile(x)}<div><h3><button type="button" data-ig="open">${esc(x.name)}</button></h3><small>${x.kind}</small></div>${igNote(x)}${igButton(x)}</li>`;
function drawIgCards() {
  const find = igFind.trim().toLowerCase(), hits = INTEGRATIONS.filter((x) => `${x.name} ${x.kind} ${x.about}`.toLowerCase().includes(find)), list = hits.filter((x) => !igKind || x.kind === igKind);
  $("ig-title").textContent = find ? "Search results" : igKind || "Most popular";
  $("ig-kinds").innerHTML = ["", ...IG_KINDS].map((kind) => `<button type="button" aria-pressed="${kind === igKind}" data-ig-kind="${esc(kind)}">${esc(kind || "All")}<span>${hits.filter((x) => !kind || x.kind === kind).length}</span></button>`).join("");
  $("ig-cards").innerHTML = list.map(igCard).join("") || `<div class="ig-none"><p>${find ? `No integration matches “${esc(igFind.trim())}”${igKind ? ` in ${esc(igKind)}` : ""}.` : "Nothing here yet."}</p><button type="button" class="od-convert" data-ig="request">Request an integration</button></div>`;
}
function drawIgList() {
  $("ig-page").innerHTML = `<div class="ig-head"><div><h2 id="ig-title"></h2><p>Connect the tools your business already runs on. Data syncs both ways.</p></div><label>${icon("search")}<input id="ig-find" type="search" autocomplete="off" aria-label="Search integrations" placeholder="Search integrations" value="${esc(igFind)}" /></label></div>
    <div class="ig-kinds" id="ig-kinds" role="group" aria-label="Kind"></div><div class="ig-cards" id="ig-cards"></div>`;
  drawIgCards();
}
function drawIgMine() {
  const mine = connected(), part = (title, list) => (list.length ? `<h3 class="group">${title}</h3><ul class="ig-rows">${list.map(igRow).join("")}</ul>` : "");
  $("ig-page").innerHTML = mine.length ? `<div class="ig-head"><div><h2>Connected integrations</h2><p>What is connected to SIM, and when it last synced.</p></div></div>${part("Needs attention", mine.filter(hasProblem))}${part("Connected", mine.filter((x) => !hasProblem(x)))}`
    : '<div class="ig-none"><p>Nothing is connected yet.</p><button type="button" class="set-apply" data-ig="explore">Explore integrations</button></div>';
}

/* ---------- One integration ---------- */
function drawIgOne(x) {
  const pairs = (title, rows) => `<section><h3>${title}</h3><dl>${rows.map(([name, value, tone = ""]) => `<div><dt>${esc(name)}</dt><dd class="${tone}">${esc(value)}</dd></div>`).join("")}</dl></section>`, bad = hasProblem(x);
  const at = new Date(Date.now() - (x.last ?? 0) * 6e4), when = bad ? x.on[1] : `${dayOf(at)}, ${timeOf(at)}`;
  $("ig-page").innerHTML = `<div class="ig-hero">${igTile(x)}<div><h2>${esc(x.name)}${igBadge(x)}</h2><small>${esc([x.kind, `Built by ${x.by}`, igPrice(x)].join(" · "))}</small><p>${esc(`${x.about} ${x.more}`)}</p></div></div>
    ${bad ? `<p class="ig-problem">${icon("info")}${esc(x.on[2])}</p>` : ""}
    ${x.on ? `<div class="ig-stats">${[...x.stats ?? [["Records synced", "0"], ["Needs review", "None"], ["Sync frequency", x.every]], ["Last sync", bad ? x.on[1] : lastSync(x)]].map(([name, value]) => `<p><span>${esc(name)}</span><b>${esc(value)}</b></p>`).join("")}</div>` : ""}
    <div class="ig-about">${pairs(x.on ? "What syncs" : "What it can sync", x.syncs.map(([what, to, tone]) => (x.off.includes(what) ? [what, "Off", "off"] : [what, to, tone])))}
      ${x.on ? pairs("Connection", [["Account", x.account], ["Status", bad ? x.on[0] : "Live", bad ? "bad" : "good"], ["Connected by", x.who], ["Connected on", x.since], ["Sync frequency", x.every], ["Last sync", when, "off"]]) : ""}</div>
    ${x.on ? `<div class="ig-end"><div><h3>Disconnect ${esc(x.name)}</h3><p>${esc(x.stop)}</p></div><button type="button" class="od-convert" data-ig="disconnect">Disconnect</button></div>` : ""}`;
  $("ig-main").textContent = bad ? "Reconnect" : x.on ? "Manage" : "Connect";
}

/* ---------- What the buttons do ---------- */
function drawIg() {
  drawIgNav();
  if (igAt === null) return;
  const one = INTEGRATIONS.find((x) => x.id === igAt);
  if (one) drawIgOne(one); else if (igAt === "manage") drawIgMine(); else drawIgList();
}
const igView = (x) => (igAt === x.id ? undefined : ["View", () => goTo("Integrations", x.id)]);
function igConnect(x, { off, every }) { // the first time
  Object.assign(x, { on: true, last: 0, off, every, account: "XYZ Builders", who: ME, since: dayOf(new Date()), stop: "Nothing new will sync. What is already in SIM stays as it is." });
  drawIg();
  showToast(`${x.name} connected`, `It syncs ${every.toLowerCase()}`, igView(x));
}
function igReconnect(x) {
  Object.assign(x, { on: true, last: 0, stats: x.stats.map(([name, value]) => [name, name.startsWith("Waiting") ? "None" : value]) });
  drawIg();
  showToast(`${x.name} reconnected`, "Everything that was waiting is synced", igView(x));
}
function igDisconnect(x) {
  askFirst({ title: `Disconnect ${x.name}?`, note: `${x.kind} · connected since ${x.since}`, text: x.stop, yes: "Disconnect", danger: true }, () => {
    const was = x.on;
    x.on = false;
    drawIg();
    showToast(`${x.name} disconnected`, "You can connect it again any time", ["Undo", () => { x.on = was; drawIg(); }]);
  });
}
function igAct(what, x, from) {
  if (what === "open") goTo("Integrations", x.id);
  else if (what === "explore") goTo("Integrations");
  else if (what === "reconnect") igReconnect(x);
  else if (what === "disconnect") igDisconnect(x);
  else openIgForm(x, from); // connect, change or request
}
$("ig-page").addEventListener("click", (e) => {
  const b = e.target.closest("button"), id = e.target.closest("[data-id]")?.dataset.id ?? igAt, x = INTEGRATIONS.find((i) => i.id === id);
  if (b && "igKind" in b.dataset) {
    igKind = b.dataset.igKind;
    drawIgCards();
    $("ig-kinds").querySelector('[aria-pressed="true"]').focus({ preventScroll: true, focusVisible: false });
  } else if (b) igAct(b.dataset.ig, x, b);
  else if (e.target.closest(".ig-card, .ig-rows li")) igAct("open", x); // anywhere on it
});
$("ig-page").addEventListener("input", (e) => { if (e.target.id === "ig-find") { igFind = e.target.value; drawIgCards(); } });
$("ig-main").addEventListener("click", () => { const x = INTEGRATIONS.find((i) => i.id === igAt); igAct(hasProblem(x) ? "reconnect" : "change", x, $("ig-main")); });
$("ig-close").addEventListener("click", () => closePage());
$("page-primary").addEventListener("click", () => { if (currentView === "Integrations") openIgForm(null, $("page-primary")); });
$("me-menu").addEventListener("click", (e) => { if (e.target.closest('[data-me="Integrations"]')) goTo("Integrations"); });

/* ---------- Pop-up: connect one, change what it syncs, or request one that is missing ---------- */
document.body.insertAdjacentHTML("beforeend", '<dialog class="ad" id="ig-form" aria-labelledby="ig-form-title"></dialog>');
const igSwitches = (x) => x.syncs.filter(([what]) => what !== "Currency"); // how it converts is not something to turn off
let igForm = null; // { x (nothing for a request), from: the button it goes back to, first: what it opened with }
const igChoices = () => (igForm.x ? { off: [...$("ig-form").querySelectorAll('.switch[aria-checked="false"]')].map((b) => b.dataset.igSync), every: $("ig-every").value } : { app: $("ig-app").value.trim(), site: $("ig-site").value.trim(), why: $("ig-why").value.trim() });
function openIgForm(x, from) {
  igForm = { x, from };
  const title = x ? `${x.on ? "Manage" : "Connect"} ${x.name}` : "Request an integration";
  $("ig-form").innerHTML = `<form novalidate><header><h2 id="ig-form-title">${esc(title)}</h2><button type="submit" class="set-apply">${x ? (x.on ? "Save" : "Connect") : "Send"}</button><button type="button" class="set-close" data-ig-shut aria-label="Close">${icon("close-red")}</button></header>
    <div class="ad-body"><div>${x ? `<div class="oe-field"><span>What to sync</span><div class="ig-syncs">${igSwitches(x).map(([what, to]) => `<div><p><b>${esc(what)}</b><small>${esc(to)}</small></p><button type="button" class="switch" role="switch" data-ig-sync="${esc(what)}" aria-checked="${!x.off.includes(what)}" aria-label="${esc(what)}"></button></div>`).join("")}</div></div>
      ${editBox("Sync frequency", formSelect('id="ig-every"', "Sync frequency", SYNC_TIMES.map((t) => [t, t]), x.every))}`
      : `${editBox("App name <i>*</i>", '<input class="oe-box" id="ig-app" type="text" maxlength="60" autocomplete="off" aria-label="App name" placeholder="Which app do you need?" />')}
      ${editBox("Website", '<input class="oe-box" id="ig-site" type="text" inputmode="url" maxlength="120" autocomplete="off" aria-label="Website" placeholder="example.com" />')}
      ${editBox("What should it do?", '<textarea class="oe-box" id="ig-why" rows="4" maxlength="500" aria-label="What should it do?" placeholder="For example: send approved bills to our bank"></textarea>')}`}</div></div></form>`;
  igForm.first = JSON.stringify(igChoices());
  checkIgForm();
  $("ig-form").showModal();
  if (!x) $("ig-app").focus({ preventScroll: true });
}
function checkIgForm() { // something to connect, something changed, or a name to ask for
  const { x, first } = igForm, now = igChoices();
  $("ig-form").querySelector("[type=submit]").disabled = x ? now.off.length === igSwitches(x).length || Boolean(x.on && JSON.stringify(now) === first) : !now.app;
}
function closeIgForm() {
  const { from } = igForm;
  igForm = null;
  $("ig-form").close();
  if (from?.isConnected) from.focus({ preventScroll: true, focusVisible: false });
}
function askToCloseIgForm() {
  if (JSON.stringify(igChoices()) === igForm.first) return closeIgForm();
  askFirst({ title: `Close “${$("ig-form-title").textContent}”?`, note: "This is not saved yet.", text: "If you close now, your changes will be lost.", yes: "Close", no: "Keep editing" }, closeIgForm);
}
$("ig-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if ($("ig-form").querySelector("[type=submit]").disabled) return;
  const { x } = igForm, now = igChoices();
  closeIgForm();
  if (!x) return showToast("Request sent", `We'll let you know when ${now.app} is ready`);
  if (!x.on) return igConnect(x, now);
  Object.assign(x, now);
  drawIg();
  showToast("Changes saved", x.name);
});
$("ig-form").addEventListener("input", checkIgForm);
$("ig-form").addEventListener("change", (e) => {
  if (e.target.id === "ig-every") e.target.parentElement.querySelector("span").textContent = e.target.value;
  checkIgForm();
});
$("ig-form").addEventListener("click", (e) => {
  const flip = e.target.closest("[data-ig-sync]");
  if (e.target === $("ig-form") || e.target.closest("[data-ig-shut]")) return askToCloseIgForm();
  if (!flip) return;
  flip.setAttribute("aria-checked", flip.getAttribute("aria-checked") !== "true");
  checkIgForm();
});
$("ig-form").addEventListener("cancel", (e) => { e.preventDefault(); askToCloseIgForm(); });
$("ig-form").addEventListener("keydown", (e) => { if (e.key === "Escape" && !document.querySelector(".fp")) { e.preventDefault(); e.stopPropagation(); askToCloseIgForm(); } });
addEventListener("popstate", () => { if (igForm) closeIgForm(); });

/* ---------- Which one is open. Called by syncView whenever the address changes. ---------- */
function openIntegrations(sub) {
  const was = igAt, one = INTEGRATIONS.find((x) => x.id === sub);
  igAt = sub === null ? null : one || sub === "manage" ? sub : "";
  document.body.classList.toggle("view-integrations", igAt !== null);
  $("ig-actions").hidden = !one;
  if (igAt === null) { igKind = igFind = ""; return; }
  drawIg();
  $("page-title").textContent = one ? one.name : igAt ? "Manage integrations" : "Explore integrations";
  document.title = `${$("page-title").textContent} · Mukut`;
  $("page-primary").hidden = Boolean(one);
  $("page-action").innerHTML = 'Request<span class="en-long"> an integration</span>';
  if (was !== igAt) document.querySelector(".body").scrollTop = 0;
}
{ const [page, sub = ""] = route(); openIntegrations(page === "#integrations" ? sub : null); }
