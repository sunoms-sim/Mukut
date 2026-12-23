// Alerts panel, opened from the bell in the left rail. Sample alerts from the design.
// Each alert: [title, details, unread, needsApproval]
const ALERTS = {
  All: [
    ["Today", [["Karim Hossain approved PO..", "Procurement · 10:12 AM", true], ["7 deliveries are running late", "Procurement Agent · 9:30 AM", true], ["INV-2026-0914 is overdue", "Finance Agent · 8:05 AM"]]],
    ["Yesterday", [["GRN posted for PO-2026-0445", "Gazipur Warehouse · 4:20 PM"], ["Nadia Akter mentioned you ...", "Procurement · 11:02 AM"]]],
    ["Earlier this week", [["October payroll is ready for approval", "HR & Payroll · Mon"], ["October payroll is under review by finance", "Finance · Tue"], ["Payroll adjustments for bonuses added", "HR & Payroll · Wed"], ["Payroll tax filings submitted to authorities", "Compliance · Thu"], ["Payroll discrepancies reported by employees", "HR Support · Fri"], ["November payroll preparation kickoff meeting", "HR & Payroll · Mon"]]],
  ],
  Inbox: [
    ["Today", [["Approve PO-2026-0416", "Approval request · 9:00 AM", false, true], ["Nadia Akter mentioned you", "PO-2026-0452 · 8:40 AM"]]],
    ["Yesterday", [["Rafiq Ahmed replied to your email", "Vendor · 5:15 PM"]]],
    ["Earlier this week", [["Approve October payroll", "Approved by you · Mon"], ["Review Q3 financial report", "Submitted by finance team · Tue"], ["Update employee handbook", "Draft in progress · Wed"], ["Schedule annual performance reviews", "Pending approval · Thu"], ["Finalize marketing strategy", "Reviewed by marketing · Fri"], ["Organize team building event", "Confirmed venue · Sat"], ["Conduct software security audit", "Audit ongoing · Sun"]]],
  ],
};
let alertTab = "All";
const alertsIn = (tab) => ALERTS[tab].flatMap(([, list]) => list);
const unreadIn = (tab) => alertsIn(tab).filter((a) => a[2]).length;

function drawAlerts() {
  $("alerts-tabs").innerHTML = Object.keys(ALERTS).map((tab) => `
    <button type="button" class="al-tab" role="tab" id="al-tab-${tab}" aria-controls="alerts-body" aria-selected="${tab === alertTab}" tabindex="${tab === alertTab ? 0 : -1}" data-tab="${tab}">${tab}<span>${unreadIn(tab)}</span></button>`).join("");
  let i = 0;
  $("alerts-body").setAttribute("aria-labelledby", `al-tab-${alertTab}`);
  $("alerts-body").innerHTML = `<div class="al-sum"><span>${unreadIn(alertTab)} unread</span>${unreadIn(alertTab) ? `<button type="button" data-read-all>${icon("mark-read")}Mark all as read</button>` : ""}</div>` +
    ALERTS[alertTab].map(([day, list]) => `<section><h3>${esc(day)}</h3>${list.map(([title, meta, unread, approve]) => `
      <div class="al-item${unread ? " unread" : ""}"><button type="button" class="al-open" data-alert="${i++}"><strong>${esc(title)}</strong><small>${esc(meta)}</small>${unread ? '<span class="sr">Unread</span>' : ""}</button>
      ${approve ? `<div class="al-do"><button type="button" class="main" data-approve="${i - 1}">Approve</button><button type="button" data-view="${i - 1}">View</button></div>` : ""}</div>`).join("")}</section>`).join("");
  // The number on the bell follows the unread alerts
  const total = unreadIn("All") + unreadIn("Inbox"), badge = railButton("Alerts").querySelector(".badge");
  badge.textContent = total;
  badge.hidden = !total;
}
drawAlerts();

$("alerts").addEventListener("click", (e) => {
  const el = e.target.closest("[data-tab], [data-read-all], [data-alert], [data-approve], [data-view]");
  if (!el) return;
  const list = alertsIn(alertTab), d = el.dataset;
  let note = "", focus = "";
  if (d.tab) { alertTab = d.tab; focus = `[data-tab="${d.tab}"]`; $("alerts").scrollTop = 0; }
  else if ("readAll" in d) { list.forEach((a) => { a[2] = false; }); focus = `[data-tab="${alertTab}"]`; }
  else if (d.approve) {
    const a = list[+d.approve];
    a[1] = "Approved by you · Just now"; a[2] = a[3] = false;
    note = "Marked as approved here only. No real order was changed.";
    focus = `[data-alert="${d.approve}"]`;
  } else {
    const n = d.alert || d.view;
    list[+n][2] = false;
    note = `“${list[+n][0].replace(/\s*\.+$/, "")}” doesn't have a page yet. This is a design preview.`;
    focus = `[data-${d.alert ? "alert" : "view"}="${n}"]`;
  }
  drawAlerts();
  $("alerts-note").textContent = note;
  $("alerts").querySelector(focus).focus({ preventScroll: true });
});
$("alerts-tabs").addEventListener("keydown", (e) => {
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  e.preventDefault();
  $("alerts-tabs").querySelector('[aria-selected="false"]').click();
});

addOverlay("Alerts", {
  el: $("alerts"), icon: "nav-alerts", light: true,
  onOpen() {
    alertTab = "All";
    drawAlerts();
    $("alerts-note").textContent = "";
    $("alerts").scrollTop = 0;
    $("alerts").focus({ preventScroll: true });
  },
});
