// The organizations this person works in, each with its own workspaces. A demo: every company shows the same sample records.
const letterLogo = (name) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" rx="16" fill="#eef2f5"/><text x="48" y="65" text-anchor="middle" font-family="Lato, Arial, sans-serif" font-size="48" font-weight="700" fill="#304858">${esc(name[0].toUpperCase())}</text></svg>`)}`;
const COMPANIES = [
  { id: "881204516", name: "XYZ builder", full: "XYZ Builders", logo: "assets/images/logo.png", large: "assets/images/logo-large.png", plan: "Business", created: "11 Apr 2025", country: "Bangladesh", currency: "BDT · ৳", role: "Purchase Manager",
    spaces: [["Dhaka HQ", "Procurement · Purchase Manager"], ["Gazipur Factory", "Inventory · Store Supervisor"]] },
  { id: "920173384", name: "ABC Builders", full: "ABC Builders", logo: "assets/images/logo-abc.svg", plan: "Business trial", created: "13 May 2026", country: "Bangladesh", currency: "BDT · ৳", role: "Admin",
    spaces: [["Chattogram Office", "All apps · Admin"], ["Sylhet Site", "Projects · Admin"]] },
];
// Companies this person audits: they can look at the books there, not change them
const PORTALS = [{ id: "AUD-2026-014", name: "Karim Enterprise", role: "Auditor", country: "Bangladesh", year: "FY 2025–26", contact: "Rafiq Ahmed", until: "31 Mar 2027", open: "3 questions" }];
let company = COMPANIES[0], firstCompany = COMPANIES[0]; // the open one, and the one that opens after signing in
