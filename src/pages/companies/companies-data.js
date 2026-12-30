// The organizations this person works in, each with its own workspaces. A demo: every company shows the same sample records.
const letterLogo = (name) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" rx="16" fill="#eef2f5"/><text x="48" y="65" text-anchor="middle" font-family="Lato, Arial, sans-serif" font-size="48" font-weight="700" fill="#304858">${esc(name[0].toUpperCase())}</text></svg>`)}`;
const COMPANIES = [
  { id: "881204516", name: "XYZ builder", full: "XYZ Builders", logo: "assets/images/logo.png", large: "assets/images/logo-large.png", plan: "Premium", created: "11 Apr 2025", country: "Bangladesh", currency: "BDT · ৳", role: "Purchase Manager",
    spaces: [["Dhaka HQ", "Procurement · Purchase Manager"], ["Gazipur Factory", "Inventory · Store Supervisor"]] },
  { id: "920173384", name: "ABC Builders", full: "ABC Builders", logo: "assets/images/logo-abc.svg", plan: "Premium trial", created: "13 May 2026", country: "Bangladesh", currency: "BDT · ৳", role: "Admin",
    spaces: [["Chattogram Office", "All apps · Admin"], ["Sylhet Site", "Projects · Admin"]] },
];
// Companies this person supplies to: they see only their own orders and bills there
const PORTALS = [{ id: "VEN-00184", name: "Karim Enterprise", role: "Vendor", country: "Bangladesh", since: "21 Aug 2026", contact: "Rafiq Ahmed", orders: "4 purchase orders", bills: "2 bills · ৳ 1,86,400" }];
let company = COMPANIES[0], firstCompany = COMPANIES[0]; // the open one, and the one that opens after signing in
