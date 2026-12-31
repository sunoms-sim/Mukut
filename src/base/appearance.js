// Light, dark, or the same as the device: Appearance in Personalization. It shows as soon as it is chosen; Save keeps it, until the page is refreshed.
const deviceDark = matchMedia("(prefers-color-scheme: dark)");
function applyLook() {
  const row = ownPage === "Personalization" && $("ps-page").querySelector('[data-set="Appearance"] select'), look = row ? row.value : OWN_PAGES.Personalization.saved.Appearance;
  const dark = currentView !== "Login" && (look === "Dark" || look === "Same as my device" && deviceDark.matches), root = document.documentElement;
  if (root.classList.contains("dark") === dark) return;
  const change = () => {
    root.classList.toggle("dark", dark);
    document.querySelector('meta[name="theme-color"]').content = dark ? "#000000" : "#ffffff";
  };
  if (row && document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(change); // fades from one to the other
  else change();
}
deviceDark.addEventListener("change", applyLook);
$("ps-page").addEventListener("change", (e) => { if (e.target.closest('[data-set="Appearance"]')) applyLook(); });
