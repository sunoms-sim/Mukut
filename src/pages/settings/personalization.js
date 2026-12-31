// Personalization (#personalization), from the profile menu: the same rows as General Settings, for one person. What is saved lasts until the page is refreshed.
const PERSONAL = [
  ["Appearance", [
    ["Accent colour", "colour", "", "The colour of buttons, links and the open page in the menu. Only you see it."],
    ["Theme", "theme", "", "Minimal is plain white, Classic has grey menus and Cool has a soft blue background."],
    ["Appearance", "select", ["Light", "Dark", "Same as my device"], "Dark is easier on the eyes in a dim room."],
    ["Density", "select", ["Default", "Compact", "Comfortable"], "How much room there is between rows. Compact fits more on the screen."]]],
  ["Home & navigation", [
    ["Start page", "select", ["Home", "Dashboard", "My approvals", "SIM AI", "Purchase orders"], "The page that opens after you sign in."],
    ["Pinned apps", "pinned", "", "The apps in your Quick Access. Open it to add or remove some."],
    ["Show recent items in the side menu", "switch", true, "Your latest chats and records, under the menu of each page."],
    ["Collapse side menu by default", "switch", false, "Starts with the side menu closed, so pages have more room. You can still open it at any time."]]],
  ["Language & formats", [
    ["Language", "select", ["English", "বাংলা (Bangla)"], "The language of menus and messages. Documents keep the language of your organization."],
    ["Date format", "select", ["11 Nov 2026", "11/11/2026", "2026-11-11"]],
    ["Number format", "select", ["Lakh · 12,34,567", "Million · 1,234,567"], "How large numbers are grouped on your screen. Documents keep your organization’s format."],
    ["Time zone", "select", ["Asia/Dhaka · UTC+06:00", "Asia/Kolkata · UTC+05:30", "Asia/Dubai · UTC+04:00"]]]],
  ["AI assistant", [
    ["Response style", "select", ["Concise", "Balanced", "Detailed"], "How long the answers of SIM AI are."],
    ["Show AI suggestions on pages", "switch", false, "Small hints from SIM AI beside your records, such as a late order or a missing price."],
    ["Ask before AI takes an action", "switch", true, "SIM AI waits for your yes before it creates, sends or changes anything."],
    ["Remember my preferences", "switch", true, "SIM AI uses what you told it before, so you don’t have to repeat yourself."]]],
  ["", [["Reset personalization", "button", "Reset to default", "Puts everything on this page back to how it was at the start. Your records are not touched."]]],
];
let personal = {}; // what was saved: { label: value }
function drawPersonal(chosen) {
  $("ps-page").innerHTML = `<h2>Personalization</h2><p>Make SIM feel like yours. These settings only change what you see — your team and company settings stay as they are.</p>${settingBoxes(PERSONAL, chosen)}`;
  drawPinned();
}
function drawPinned() { // called by Quick Access too
  const box = $("set-pinned");
  if (box) box.querySelector("span").textContent = `${quickApps.length} app${quickApps.length === 1 ? "" : "s"} pinned`;
}
function readPersonal() {
  const chosen = {};
  for (const row of $("ps-page").querySelectorAll(".set-row")) {
    const select = row.querySelector("select"), toggle = row.querySelector('[role="switch"]'), radio = row.querySelector('[role="radio"][aria-checked="true"]');
    if (select || toggle || radio) chosen[row.dataset.set] = select ? select.value : toggle ? toggle.getAttribute("aria-checked") === "true" : radio.dataset.value;
  }
  return chosen;
}
$("ps-page").addEventListener("click", (e) => {
  if (e.target.closest("#set-pinned")) return showOverlay("Quick Access");
  if (!e.target.closest(".set-btn")) return;
  const was = readPersonal(), at = document.querySelector(".body").scrollTop;
  const redraw = (chosen) => { drawPersonal(chosen); document.querySelector(".body").scrollTop = at; };
  redraw({});
  showToast("Back to default", "Save to keep it this way", ["Undo", () => redraw(was)]);
});

let personalFrom = null; // the page it was opened from: Save and ✕ go back there
const leavePersonal = () => (personalFrom === null ? goTo("Home") : openCrumb({ hash: personalFrom }));
$("ps-save").addEventListener("click", () => {
  personal = readPersonal();
  leavePersonal();
  showToast("Personalization saved", "Only you see these changes");
});
$("ps-close").addEventListener("click", leavePersonal);

// Called by syncView whenever the address changes
function openPersonal(on) {
  const was = document.body.classList.contains("view-personal");
  document.body.classList.toggle("view-personal", on);
  $("expand").disabled = on;
  if (!on || was) return;
  personalFrom = window.leaveTrail && trail.length && !["#personalization", "#login"].includes(trail.at(-1).hash) ? trail.at(-1).hash : null;
  drawPersonal(personal);
}
openPersonal(location.hash === "#personalization");
