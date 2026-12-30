// Small helpers every other file uses. Loaded first.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// Icon sizes are written out, so the page (and its skeleton) is laid out right before the pictures arrive. Icons not listed are 16 px.
const ICON_SIZES = {
  14: "add-filter ai-14 ai-avatar arrow-link cz-pin en-arrow en-card finding helpful mark-read not-helpful op-minus op-plus os-check os-ok os-open os-star os-warn page-next page-next-off page-prev-off regenerate remove select-chevron",
  12: "ai-small en-lock od-info open-link select-chevron-12 sort-down",
  18: "chat-send close-18 toast-ok",
  20: "im-upload nav-ai nav-ai-active nav-alerts nav-alerts-active nav-apps nav-apps-active nav-home nav-home-default nav-quick-access nav-quick-access-active nav-quick-add nav-quick-add-active nav-report nav-report-active nav-search nav-search-active nav-settings nav-settings-active",
};
const iconSize = Object.fromEntries(Object.entries(ICON_SIZES).flatMap(([size, names]) => names.split(" ").map((name) => [name, size])));
const icon = (name) => `<img src="assets/icons/${name}.svg" width="${iconSize[name] || 16}" height="${iconSize[name] || 16}" alt="" />`;
// An icon in the sidebar: grey, and in the brand color on hover and for the open page (apps-menu.css)
const sideIcon = (name) => `<i class="ap-icon" style="--icon:url(${new URL(`assets/icons/${name}.svg`, document.baseURI)})"></i>`;
const onPhone = () => matchMedia("(max-width: 760px)").matches;

// Money and dates
const taka = (n) => `৳ ${n.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
const shortDate = (d) => { const [y, m, day] = d.split("-"); return `${day} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${y}`; };
