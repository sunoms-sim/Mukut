// My Organizations (#companies), opened with Manage beside Workspaces in the profile menu: switch to another one, or add one. It stands on its own, without the menus.
// Switching changes the name, the logo and the workspaces everywhere. A refresh starts with the first company again.
function drawCompany() { // wherever the open company shows
  for (const el of document.querySelectorAll("[data-company-name]")) el.textContent = company.name;
  for (const img of document.querySelectorAll("[data-company-logo]")) img.src = company.logo;
  $("expand").setAttribute("aria-label", `${company.name}: expand sidebar`);
  workspace = 0;
  drawWorkspaces();
  drawSettings();
}
function switchCompany(to, space = 0) { // space: which of its workspaces to open
  leaveFirst(() => { // unsaved changes are asked about first
    const other = to !== company, moved = other || space !== workspace;
    company = to;
    if (other) {
      drawCompany();
      loadedPages.clear(); // every page loads once more, for the new company
    }
    workspace = space;
    drawWorkspaces();
    fromNav = true; // a new breadcrumb: the pages before belong to the other company
    goTo("Home");
    if (moved) showToast(`You are now in ${to.name}`, to.spaces[space][0]);
  });
}

/* ---------- The page ---------- */
const coFacts = (facts) => `<dl>${facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>`;
// Opens straight away, or asks which workspace when there are more
const coOpen = (c) => `<button type="button" class="${c === company ? "od-convert" : "set-apply"}" data-co-do="open"${c.spaces.length > 1 ? ' aria-haspopup="menu" aria-expanded="false"' : ""}>${c === company ? "Go to" : "Switch"} organization${c.spaces.length > 1 ? icon("oe-chevron") : ""}</button>`;
const coCard = (c) => `<li class="co-card" data-co="${c.id}"><img class="co-logo" src="${c.large ?? c.logo}" alt="" />
    <div><h3>${esc(c.name)}${c === company ? '<span class="co-tag here">Current</span>' : ""}${c === firstCompany ? '<span class="co-tag">Default</span>' : ""}</h3>
      ${coFacts([["Plan", c.plan], ["Organization ID", c.id], ["Country", c.country], ["Created on", c.created], ["Your role", c.role], ["Workspaces", c.spaces.map(([name]) => name).join(", ")]])}</div>
    <p>${coOpen(c)}<button type="button" class="set-close" data-co-do="more" aria-label="More options for ${esc(c.name)}" aria-haspopup="menu" aria-expanded="false">${icon("more-dark")}</button></p></li>`;
const portalCard = (c) => `<li class="co-card"><img class="co-logo" src="${letterLogo(c.name)}" alt="" />
    <div><h3>${esc(c.name)}<span class="co-tag">${c.role}</span></h3>${coFacts([["Audit ID", c.id], ["Fiscal year", c.year], ["Country", c.country], ["Contact person", c.contact], ["Access until", c.until], ["Waiting for an answer", c.open]])}</div>
    <p><button type="button" class="od-convert">Go to portal</button></p></li>`;
function drawCompanies() {
  drawWorkspaces();
  $("co-page").innerHTML = `<header><div><h2>My Organizations<span>${COMPANIES.length}</span></h2><p>Choose the organization you want to work in.</p></div><button type="button" class="primary" id="co-new">${icon("plus-inverse")}New Organization</button></header><ul>${COMPANIES.map(coCard).join("")}</ul>
    <header><div><h2>Audit Portal<span>${PORTALS.length}</span></h2><p>Companies you audit. You can view their books, but not change them.</p></div></header><ul>${PORTALS.map(portalCard).join("")}</ul>`;
}
$("co-page").addEventListener("click", (e) => {
  const b = e.target.closest("[data-co-do]"), c = COMPANIES.find((x) => x.id === e.target.closest("[data-co]")?.dataset.co);
  if (e.target.closest("#co-new")) return openCompanyForm();
  if (!b) return;
  if (b.dataset.coDo === "open") {
    if (c.spaces.length < 2) return switchCompany(c);
    return popMenu(b, `Workspaces of ${esc(c.name)}`, c.spaces.map(([name, role], i) => [i, `<b>${esc(name)}</b><small>${esc(role)}</small>`, c === company && i === workspace ? "here" : ""]), (i) => switchCompany(c, +i), e.detail === 0, "co-menu");
  }
  popMenu(b, `Options for ${esc(c.name)}`, [...(c === firstCompany ? [] : [["first", "Set as default"]]), ["settings", "Organization settings"], ...(c === company ? [] : [["leave", "Leave organization", "danger"]])], (what) => {
    if (what === "first") {
      firstCompany = c;
      drawCompanies();
      showToast(`${c.name} is your default`, "It opens first when you sign in");
    } else if (what === "settings") {
      if (c !== company) switchCompany(c);
      goTo("Setting");
    } else askFirst({ title: `Leave ${c.name}?`, note: `${c.role} · organization ID ${c.id}`, text: "You will no longer see its records. An admin has to invite you to come back.", yes: "Leave", danger: true }, () => {
      const at = COMPANIES.indexOf(c), was = firstCompany;
      COMPANIES.splice(at, 1);
      if (firstCompany === c) firstCompany = company;
      drawCompanies();
      showToast(`You left ${c.name}`, "Undo to stay in it", ["Undo", () => { COMPANIES.splice(at, 0, c); firstCompany = was; drawCompanies(); }]);
    });
  }, e.detail === 0, "wide");
});
$("me").addEventListener("click", (e) => { if (e.target.closest('[data-me="Manage workspaces"]')) goTo("Companies"); });
let companiesFrom = null; // the page it was opened from: the M goes back there
$("co-home").addEventListener("click", () => (companiesFrom === null ? goTo("Home") : openCrumb({ hash: companiesFrom })));

$("co-me").addEventListener("click", (e) => popMenu($("co-me"), "Your account", [["out", "Log out", "danger"]], signOut, e.detail === 0));

/* ---------- New organization ---------- */
const COMPANY_PLACES = { Bangladesh: "BDT · ৳", India: "INR · ₹", "United Arab Emirates": "AED · د.إ", "United Kingdom": "GBP · £", "United States": "USD · $" };
document.body.insertAdjacentHTML("beforeend", '<dialog class="ad" id="co-form" aria-labelledby="co-form-title"></dialog>');
function openCompanyForm() {
  const places = Object.keys(COMPANY_PLACES);
  $("co-form").innerHTML = `<form novalidate><header><h2 id="co-form-title">New Organization</h2><button type="submit" class="set-apply" disabled>Create</button><button type="button" class="set-close" data-co-shut aria-label="Close">${icon("close-red")}</button></header>
    <div class="ad-body"><div>${editBox("Organization name <i>*</i>", '<input class="oe-box" id="co-name" type="text" maxlength="60" autocomplete="off" aria-label="Organization name" placeholder="As it should show in SIM" />')}
      ${editBox("Country", formSelect('id="co-place"', "Country", places.map((p) => [p, p]), places[0]))}
      ${editBox("Currency", `<input class="oe-box" id="co-money" type="text" aria-label="Currency" value="${COMPANY_PLACES[places[0]]}" disabled />`)}
      ${editBox("First workspace", '<input class="oe-box" id="co-space" type="text" maxlength="60" autocomplete="off" aria-label="First workspace" placeholder="Head office" />')}</div></div></form>`;
  $("co-form").showModal();
  $("co-name").focus({ preventScroll: true });
}
function closeCompanyForm() {
  $("co-form").close();
  $("co-new").focus({ preventScroll: true, focusVisible: false });
}
function askToCloseCompanyForm() {
  if (!$("co-name").value.trim() && !$("co-space").value.trim()) return closeCompanyForm();
  askFirst({ title: "Close “New Organization”?", note: "This organization is not created yet.", text: "If you close now, what you entered will be lost.", yes: "Close", no: "Keep editing" }, closeCompanyForm);
}
$("co-form").addEventListener("input", () => { $("co-form").querySelector("[type=submit]").disabled = !$("co-name").value.trim(); });
$("co-form").addEventListener("change", (e) => {
  if (e.target.id !== "co-place") return;
  e.target.parentElement.querySelector("span").textContent = e.target.value;
  $("co-money").value = COMPANY_PLACES[e.target.value];
});
function addCompany(name, country, space) { // also for a new account (pages/login)
  const made = { id: String(930000000 + Math.floor(Math.random() * 9999999)), name, full: name, logo: letterLogo(name), plan: "Business trial", created: dayOf(new Date()), country, currency: COMPANY_PLACES[country], role: "Admin", spaces: [[space || "Head office", "All apps · Admin"]] };
  COMPANIES.push(made);
  return made;
}
$("co-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("co-name").value.trim(), country = $("co-place").value;
  if (!name) return;
  const made = addCompany(name, country, $("co-space").value.trim());
  closeCompanyForm();
  drawCompanies();
  showToast(`${name} created`, "Your trial starts today", ["Switch", () => switchCompany(made)]);
});
$("co-form").addEventListener("click", (e) => { if (e.target === $("co-form") || e.target.closest("[data-co-shut]")) askToCloseCompanyForm(); });
$("co-form").addEventListener("cancel", (e) => { e.preventDefault(); askToCloseCompanyForm(); });
$("co-form").addEventListener("keydown", (e) => { if (e.key === "Escape" && !document.querySelector(".fp")) { e.preventDefault(); e.stopPropagation(); askToCloseCompanyForm(); } });
addEventListener("popstate", () => $("co-form").close());

// Called by syncView whenever the address changes
function openCompanies(on) {
  const was = document.body.classList.contains("view-companies");
  document.body.classList.toggle("view-companies", on);
  if (was && !on) placeRail(false); // the menus were hidden, so the highlight had no place to go to
  if (!on) return;
  if (!was) companiesFrom = window.leaveTrail && trail.length && trail.at(-1).hash !== "#companies" ? trail.at(-1).hash : null;
  drawCompanies();
}
openCompanies(location.hash === "#companies");
