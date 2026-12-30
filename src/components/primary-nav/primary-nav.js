// Primary nav: the icons in the rail on the far left. How they move is in primary-nav-motion.js.
const RAIL_TOP = [ // the panels first, then the pages after a gap
  ["Search", "nav-search"], ["Quick Add", "nav-quick-add"], ["Quick Access", "nav-quick-access"],
  ["Home", "nav-home", { active: true, gap: true }], ["Apps", "nav-apps"], ["SIM AI", "nav-ai"], ["Report", "nav-report"],
];
const RAIL_BOTTOM = [["Setting", "nav-settings"], ["Alerts", "nav-alerts", { badge: 2 }]];

const railItem = ([label, img, { active, badge, gap } = {}]) => `
  <button type="button" class="rail-item${active ? " active" : ""}${gap ? " rail-gap" : ""}" aria-label="${esc(label)}"${active ? ' aria-current="page"' : ""}>
    ${icon(img)}${badge ? `<span class="badge">${badge}</span>` : ""}
  </button>`;
$("rail-top").innerHTML = RAIL_TOP.map(railItem).join("");
$("rail-bottom").innerHTML = RAIL_BOTTOM.map(railItem).join("");
