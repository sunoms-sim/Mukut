// Panels that open from the left rail (Search, Quick Add). Only one is open at a time.
const railButton = (label) => document.querySelector(`.rail-item[aria-label="${label}"]`);
const overlays = {}; // name -> { el, icon, light, onOpen }
let openOverlay = null;

function setRailItem(label, on, img) {
  railButton(label).classList.toggle("active", on);
  railButton(label).querySelector("img").src = `assets/${img}.svg`;
}

function showOverlay(name) {
  if (name === openOverlay) return;
  openOverlay = name;
  for (const [label, o] of Object.entries(overlays)) {
    const on = label === name;
    o.el.hidden = !on;
    setRailItem(label, on, on ? `${o.icon}-active` : o.icon);
    railButton(label).setAttribute("aria-expanded", on);
  }
  setRailItem("Home", !name, name ? "nav-home-default" : "nav-home");
  $("scrim").hidden = !name;
  $("scrim").classList.toggle("light", Boolean(name && overlays[name].light));
  $("side").inert = document.querySelector(".page").inert = Boolean(name);
  if (name) overlays[name].onOpen();
}

function closeOverlay() {
  const from = openOverlay;
  showOverlay(null);
  if (from) railButton(from).focus({ preventScroll: true });
}

function addOverlay(label, options) {
  overlays[label] = options;
  railButton(label).setAttribute("aria-expanded", "false");
  railButton(label).addEventListener("click", () => (openOverlay === label ? closeOverlay() : showOverlay(label)));
  options.el.querySelector("[data-close]").addEventListener("click", closeOverlay);
}

railButton("Home").addEventListener("click", () => showOverlay(null));
$("scrim").addEventListener("click", closeOverlay);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && openOverlay) closeOverlay(); });
