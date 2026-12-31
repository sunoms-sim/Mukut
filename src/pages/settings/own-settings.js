// Personalization (#personalization) and Accessibility (#accessibility), from the profile menu: the same rows as General Settings, for one person. What is saved lasts until the page is refreshed.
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
const ACCESSIBLE = [
  ["Colour vision", [
    ["Colour filter", "words", [["Off", "Standard"], ["Deuteranopia", "Green-weak"], ["Protanopia", "Red-weak"], ["Tritanopia", "Blue-weak"], ["Monochromacy", "No colour"]], "Changes colours that are hard to tell apart. Choose the one that matches how you see."],
    ["Filter strength", "select", ["Low", "*Medium", "High"], "How much the colour filter changes. Start with Medium and adjust it."],
    ["Show icons and text with every status", "switch", false, "Adds an icon and a word to every coloured status, so colour is never the only sign."],
    ["Patterns in charts", "switch", false, "Fills bars and areas with stripes and dots as well as colour."]]],
  ["Text & reading", [
    ["Font size", "words", [["90%", 12], ["100%", 14], ["112%", 16], ["125%", 18], ["150%", 20]], "The size of all text on your screen. Printed documents stay the same."],
    ["Line spacing", "select", ["Default", "Relaxed", "Wide"]],
    ["Dyslexia-friendly font", "switch", false, "Uses a font with letters that are easier to tell apart."],
    ["Underline links", "switch", true, "Underlines every link, so you can find it without its colour."],
    ["Amounts in words on hover", "switch", false, "Point at an amount to read it in words, such as Taka Four Lakh Eighty-Five Thousand."]]],
  ["Contrast & focus", [
    ["Increase contrast", "switch", false, "Darker text and stronger borders."],
    ["Strong focus outline", "switch", true, "A thick outline around the button or field you are on when you use the keyboard."],
    ["Reduce transparency", "switch", false, "Replaces see-through backgrounds with solid ones."]]],
  ["Motion", [
    ["Reduce motion", "select", ["Match my device", "Always", "Never"], "Panels and menus open at once instead of sliding."],
    ["Animate charts", "switch", true, "Charts draw themselves when a page opens."],
    ["Auto-play AI typing effect", "switch", true, "Answers of SIM AI appear word by word. Turn it off to see them all at once."]]],
  ["Screen reader & input", [
    ["Screen reader mode", "switch", false, "Reads out tables, charts and updates in more detail."],
    ["Single-letter shortcuts", "switch", true, "Work faster with one key. Turn it off if you use voice typing or press keys by accident."],
    ["Larger click targets", "switch", false, "Makes buttons, tick boxes and menu items bigger."]]],
  ["", [["Need something else?", "button", "Open Help Center", "Tell us what would make SIM easier for you to use."]]],
];
const OWN_PAGES = { // saved: { label: value }
  Personalization: { sections: PERSONAL, about: "Make SIM feel like yours. These settings only change what you see — your team and company settings stay as they are.", saved: {} },
  Accessibility: { sections: ACCESSIBLE, about: "Adjust colour, text, motion and input so SIM is comfortable for you. Changes apply only to your account, on every device.", saved: {} },
};
let ownPage = null, ownFrom = null; // the open one, and the page it was opened from: Save and ✕ go back there
function drawOwn(chosen) {
  $("ps-page").setAttribute("aria-label", ownPage);
  $("ps-page").innerHTML = `<h2>${ownPage}</h2><p>${OWN_PAGES[ownPage].about}</p>${settingBoxes(OWN_PAGES[ownPage].sections, chosen)}`;
  drawPinned();
}
function drawPinned() { // called by Quick Access too
  const box = $("set-pinned");
  if (box) box.querySelector("span").textContent = `${quickApps.length} app${quickApps.length === 1 ? "" : "s"} pinned`;
}
function readOwn() {
  const chosen = {};
  for (const row of $("ps-page").querySelectorAll(".set-row")) {
    const select = row.querySelector("select"), toggle = row.querySelector('[role="switch"]'), radio = row.querySelector('[role="radio"][aria-checked="true"]');
    if (select || toggle || radio) chosen[row.dataset.set] = select ? select.value : toggle ? toggle.getAttribute("aria-checked") === "true" : radio.dataset.value;
  }
  return chosen;
}
$("ps-page").addEventListener("click", (e) => {
  if (e.target.closest("#set-pinned")) return showOverlay("Quick Access");
  if (!e.target.closest('[data-set="Reset personalization"] .set-btn')) return;
  const was = readOwn(), at = document.querySelector(".body").scrollTop;
  const redraw = (chosen) => { if (ownPage !== "Personalization") return; drawOwn(chosen); document.querySelector(".body").scrollTop = at; };
  redraw({});
  showToast("Back to default", "Save to keep it this way", ["Undo", () => redraw(was)]);
});

const leaveOwn = () => (ownFrom === null ? goTo("Home") : openCrumb({ hash: ownFrom }));
$("ps-save").addEventListener("click", () => {
  const name = ownPage;
  OWN_PAGES[name].saved = readOwn();
  leaveOwn();
  showToast(`${name} saved`, "Only you see these changes");
});
$("ps-close").addEventListener("click", leaveOwn);

// Called by syncView whenever the address changes
function openOwn(name) {
  const was = ownPage;
  ownPage = OWN_PAGES[name] ? name : null;
  document.body.classList.toggle("view-own", Boolean(ownPage));
  $("expand").disabled = Boolean(ownPage);
  if (!ownPage || ownPage === was) return;
  if (!was) ownFrom = window.leaveTrail && trail.length && ![VIEWS[ownPage].hash, "#login"].includes(trail.at(-1).hash) ? trail.at(-1).hash : null;
  drawOwn(OWN_PAGES[ownPage].saved);
}
openOwn(currentView);
