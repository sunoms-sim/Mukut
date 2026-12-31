// Profile menu, opened from the photo in the left rail. Sample account from the design.
const ME_MENU = [["Profile", "me-profile"], ["Personalization", "me-personalization"], ["Keyboard shortcuts", "me-keyboard"], ["Accessibility", "me-accessibility"], ["Settings", "oe-gear"], ["Integrations", "set-integrations"], ["Subscription", "me-subscription", "Active"], ["Help Center", "me-help"]];
let workspace = 0;

$("me-menu").innerHTML = ME_MENU.map(([label, img, badge]) => `
  <button type="button" class="me-item" data-me="${esc(label)}"${label === "Settings" ? " data-phone" : ""}>${icon(img)}<span>${esc(label)}</span>${badge ? `<span class="me-badge">${esc(badge)}</span>` : ""}${icon("me-chevron")}</button>`).join("");

function drawWorkspaces() { // every organization with its workspaces
  $("me-spaces").innerHTML = COMPANIES.map((c) => `<h3>${esc(c.name)}</h3>${c.spaces.map(([name, role], i) => `
    <button type="button" class="me-space" role="radio" aria-checked="${c === company && i === workspace}" data-space="${i}" data-org="${c.id}" aria-label="${esc(`${name}, ${c.name}`)}">
      <img src="${c.logo}" width="24" height="24" alt="" /><span><strong>${esc(name)}</strong><small>${esc(role)}</small></span><img class="me-check" src="assets/icons/me-check.svg" alt="" /></button>`).join("")}`).join("");
}
drawWorkspaces();

$("me").addEventListener("click", (e) => {
  if (e.target.closest("[data-phone]")) return goTo("Setting"); // on a computer it is in the Primary nav
  const own = e.target.closest('[data-me="Personalization"], [data-me="Accessibility"]')?.dataset.me;
  if (own) return goTo(own);
  const el = e.target.closest("[data-space]");
  if (!el || el.getAttribute("aria-checked") === "true") return;
  switchCompany(COMPANIES.find((c) => c.id === el.dataset.org), +el.dataset.space);
});

addOverlay("Your profile", {
  el: $("me"), icon: "avatar", ext: "png", light: true,
  onOpen() {
    $("me-body").scrollTop = 0;
    $("me").focus({ preventScroll: true });
  },
});
