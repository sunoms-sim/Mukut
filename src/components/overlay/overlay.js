// Panels that open from the left rail (Search, Quick Add, Quick Access, profile, alerts). Only one is open at a time.
const overlays = {}; // name -> { el, icon, ext, light, onOpen }
let openOverlay = null;

function showOverlay(name) {
  if (name === openOverlay) return;
  openOverlay = name;
  for (const [label, o] of Object.entries(overlays)) {
    const on = label === name;
    o.el.hidden = !on;
    railButton(label).classList.toggle("active", on);
    railButton(label).querySelector("img").src = `assets/${o.ext ? "images" : "icons"}/${o.icon}${on ? "-active" : ""}.${o.ext || "svg"}`;
    railButton(label).setAttribute("aria-expanded", on);
  }
  paintRail(name);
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

$("scrim").addEventListener("click", closeOverlay);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && openOverlay) closeOverlay(); });
