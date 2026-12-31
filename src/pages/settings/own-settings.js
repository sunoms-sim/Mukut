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
const PROFILE = [
  ["Personal details", [
    ["Photo", "photo", "", "Shown beside your name on records, comments and chats."],
    ["Full name", "input", "Mustak Hossain"], ["Email", "input", "mustak@xyzbuilders.com", "You sign in with this email, and messages from SIM go to it."], ["Mobile number", "input", "+880 1700-000000", "Used for sign-in codes. Only admins can see it."]]],
  ["Work", [
    ["Employee ID", "locked", "EMP-0148"], ["Department", "locked", "Procurement"], ["Role", "locked", "Purchase Manager", "Your role decides what you can open and change. Only an admin can change it."],
    ["Reports to", "locked", "Mahmudul Hasan"], ["Joined on", "locked", "11 Apr 2025"]]],
  ["Sign-in & security", [
    ["Password", "button", "Change password", "Use at least 8 characters, and a password you don’t use anywhere else."],
    ["Two-step verification", "switch", true, "Asks for a code from your phone when you sign in on a new device."],
    ["Tell me about new sign-ins", "switch", true, "Sends an email when someone signs in to your account on a new device."],
    ["Signed-in devices", "button", "Sign out others", "Signs you out everywhere except here. Use it if you lost a phone or used a shared computer."]]],
  ["Availability", [
    ["Out of office", "switch", false, "Others see that you are away when they send you something to approve."],
    ["Approvals while I’m away", "select", ["Keep them for me", "Send to Mahmudul Hasan", "Send to Fatema Begum"], "Who gets your approval requests while Out of office is on."]]],
];
// The pages opened from the profile menu, all without a sidebar. A settings page has sections and what was saved: { label: value }; the others draw themselves (pages/account).
const OWN_PAGES = {
  Profile: { sections: PROFILE, about: "Your details, how you sign in and when you are away.", saved: {} },
  Personalization: { sections: PERSONAL, about: "Make SIM feel like yours. These settings only change what you see — your team and company settings stay as they are.", saved: {} },
  "Keyboard shortcuts": { draw: () => drawKeys() },
  Accessibility: { sections: ACCESSIBLE, about: "Adjust colour, text, motion and input so SIM is comfortable for you. Changes apply only to your account, on every device.", saved: {} },
  Subscription: { draw: () => drawPlan() },
  "Help Center": { draw: (sub) => drawHelp(sub) },
};
let ownPage = null, ownSub = "", ownFrom = null; // the open one and what is open in it (an article of the Help Center), and the page it was opened from: Save and ✕ go back there
function drawOwn(chosen) {
  $("ps-page").setAttribute("aria-label", ownPage);
  newPhoto = null;
  if (OWN_PAGES[ownPage].draw) return OWN_PAGES[ownPage].draw(ownSub);
  $("ps-page").innerHTML = `<h2>${ownPage}</h2><p>${OWN_PAGES[ownPage].about}</p>${settingBoxes(OWN_PAGES[ownPage].sections, chosen)}`;
  drawPinned();
  window.applyLook?.(); // base/appearance.js
}
function drawPinned() { // called by Quick Access too
  const box = $("set-pinned");
  if (box) box.querySelector("span").textContent = `${quickApps.length} app${quickApps.length === 1 ? "" : "s"} pinned`;
}
function readOwn() {
  const chosen = {};
  for (const row of $("ps-page").querySelectorAll(".set-row")) {
    const select = row.querySelector("select"), toggle = row.querySelector('[role="switch"]'), radio = row.querySelector('[role="radio"][aria-checked="true"]'), text = row.querySelector(":scope > input:enabled");
    if (select || toggle || radio || text) chosen[row.dataset.set] = select ? select.value : toggle ? toggle.getAttribute("aria-checked") === "true" : radio ? radio.dataset.value : text.value.trim();
  }
  return chosen;
}
$("ps-page").addEventListener("click", (e) => {
  if (e.target.closest("#set-pinned")) return showOverlay("Quick Access");
  const button = e.target.closest(".set-btn"), row = button?.closest(".set-row")?.dataset.set;
  if (row === "Photo") return button.matches(".plain") ? setPhoto("") : photoFile.click();
  if (row === "Password") return changePassword(button);
  if (row === "Signed-in devices") return askFirst({ title: "Sign out of other devices?", note: "2 other devices are signed in", text: "You stay signed in here. On the others you will have to sign in again.", yes: "Sign out others" }, () => showToast("Signed out of 2 devices", "You are still signed in here"));
  if (row === "Need something else?") return goTo("Help Center");
  if (row !== "Reset personalization") return;
  const was = readOwn(), at = document.querySelector(".body").scrollTop;
  const redraw = (chosen) => { if (ownPage !== "Personalization") return; drawOwn(chosen); document.querySelector(".body").scrollTop = at; };
  redraw({});
  showToast("Back to default", "Save to keep it this way", ["Undo", () => redraw(was)]);
});

// Your photo: shown in this page at once, and everywhere else after Save
const MY_PHOTO = "assets/images/photo.png", photoFile = Object.assign(document.createElement("input"), { type: "file", accept: "image/png,image/jpeg,image/webp" });
const photosOfMe = document.querySelectorAll(`img[src="${MY_PHOTO}"]`);
const noPhoto = () => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><rect width="56" height="56" fill="#304858"/><text x="28" y="35" text-anchor="middle" font-family="Lato, sans-serif" font-size="20" font-weight="700" fill="#fff">${esc((OWN_PAGES.Profile.saved["Full name"] ?? ME).split(/\s+/).slice(0, 2).map((w) => w[0]).join(""))}</text></svg>`)}`;
let myPhoto = MY_PHOTO, newPhoto = null; // newPhoto: chosen, not saved yet
function setPhoto(src) {
  newPhoto = src || noPhoto();
  $("ps-page").querySelector(".set-logo").src = newPhoto;
}
function usePhoto(src) {
  myPhoto = src;
  for (const img of photosOfMe) img.src = src;
  const img = new Image(); // the one in the Primary nav has a green ring
  img.onload = () => {
    const c = Object.assign(document.createElement("canvas"), { width: 160, height: 160 }), pen = c.getContext("2d"), side = Math.min(img.width, img.height);
    pen.arc(80, 80, 74, 0, 7);
    pen.lineWidth = 9;
    pen.strokeStyle = "#1f9d55";
    pen.stroke();
    pen.beginPath();
    pen.arc(80, 80, 64, 0, 7);
    pen.clip();
    pen.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 16, 16, 128, 128);
    overlays["Your profile"].src = railButton("Your profile").querySelector("img").src = c.toDataURL();
  };
  img.src = src;
}
photoFile.addEventListener("change", () => {
  const [file] = photoFile.files;
  photoFile.value = "";
  if (file?.type.startsWith("image/")) setPhoto(URL.createObjectURL(file));
  else if (file) showToast("Choose a picture", "PNG, JPG or WebP", null, "info");
});

function changePassword(from) {
  openForm({ title: "Change password", button: "Save", from,
    fields: [["old", "Current password", "password", { need: true }], ["fresh", "New password", "password", { need: true, note: "At least 8 characters" }], ["again", "New password again", "password", { need: true }]],
    check: ({ old, fresh, again }) => (fresh.length < 8 ? ["fresh", "Use at least 8 characters"] : fresh === old ? ["fresh", "Choose a password you haven’t used"] : fresh !== again && ["again", "The two new passwords are not the same"]),
    done: () => showToast("Password changed", "Use the new one the next time you sign in") });
}
// Your name and email wherever they show
function drawMe() {
  const { "Full name": name = ME, Email: email = "mustak@xyzbuilders.com" } = OWN_PAGES.Profile.saved;
  for (const el of document.querySelectorAll(".me-id, .co-me > span")) { el.querySelector("strong").textContent = name; el.querySelector("small").textContent = email; }
}
const leaveOwn = () => (trailBefore().length ? closePage() : ownFrom === null ? goTo("Home") : openCrumb({ hash: ownFrom }));
$("ps-save").addEventListener("click", () => {
  const name = ownPage, chosen = readOwn();
  if (name === "Profile") { // a name and an email are needed
    const wrong = !chosen["Full name"] ? "Full name" : !isEmail(chosen.Email) && "Email", box = wrong && $("ps-page").querySelector(`[data-set="${wrong}"] > input`);
    if (box) { box.classList.add("bad"); box.focus(); return showToast(wrong === "Email" ? "Check your email" : "Enter your name", wrong === "Email" ? "It should look like name@company.com" : "Others need it to find you", null, "info"); }
  }
  OWN_PAGES[name].saved = chosen;
  if (newPhoto) usePhoto(newPhoto);
  drawMe();
  leaveOwn();
  showToast(`${name} saved`, name === "Profile" ? "Others see your new details too" : "Only you see these changes");
});
$("ps-close").addEventListener("click", leaveOwn);

$("ps-page").addEventListener("input", (e) => e.target.classList.remove("bad"));

// Called by syncView whenever the address changes. sub: what is open in the page
function openOwn(name, sub = "") {
  const was = ownPage, wasSub = ownSub;
  ownPage = OWN_PAGES[name] ? name : null;
  ownSub = ownPage ? sub : "";
  document.body.classList.toggle("view-own", Boolean(ownPage));
  $("expand").disabled = Boolean(ownPage);
  window.closeTalk?.();
  if (!ownPage) return window.applyLook?.(); // what was not saved goes back
  $("ps-save").hidden = !OWN_PAGES[ownPage].sections;
  $("hc-new").hidden = ownPage !== "Help Center";
  if (!was) ownFrom = window.leaveTrail && trail.length && !["#login"].includes(trail.at(-1).hash) && !trail.at(-1).hash.startsWith(VIEWS[ownPage].hash) ? trail.at(-1).hash : null;
  if (ownPage === was && ownSub === wasSub && !OWN_PAGES[ownPage].draw) return;
  drawOwn(OWN_PAGES[ownPage].saved);
  window.applyLook?.();
  if (ownPage !== was || ownSub !== wasSub) document.querySelector(".body").scrollTop = 0;
}
