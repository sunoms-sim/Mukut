// Apps: the list. Every page in Apps shows this same sample list for now, with its own title.
// Sample data from the design. Changes to orders last until the page is refreshed. The table itself is in components/table.
// [number, vendor, order date, delivery date, warehouse, status, received %, total in taka]
const ORDERS = [
  ["PO-2026-0452", "Padma Packaging Ltd.", "2026-11-11", "2026-11-20", "Gazipur WH", "Pending approval", 0, 158700],
  ["PO-2026-0451", "Dhaka Steel Ltd.", "2026-11-10", "2026-11-18", "Tongi Plant", "Approved", 0, 421450],
  ["PO-2026-0450", "Karnaphuli Paper Mills", "2026-11-09", "2026-11-16", "Chattogram WH", "Partially received", 40, 286000],
  ["PO-2026-0449", "Meghna Logistics", "2026-11-08", "2026-11-12", "Gazipur WH", "Late", 0, 62400],
  ["PO-2026-0448", "Bengal Plastics Ltd.", "2026-11-07", "2026-11-14", "Tongi Plant", "Draft", 0, 98250],
  ["PO-2026-0447", "Rupsha Chemicals", "2026-11-06", "2026-11-15", "Gazipur WH", "Received", 100, 312800],
  ["PO-2026-0446", "Jamuna Electricals", "2026-11-05", "2026-11-13", "Chattogram WH", "Partially received", 75, 174500],
  ["PO-2026-0445", "Padma Packaging Ltd.", "2026-11-04", "2026-11-11", "Gazipur WH", "Received", 100, 85000],
  ["PO-2026-0444", "Teesta Textiles", "2026-11-03", "2026-11-10", "Tongi Plant", "Late", 20, 205300],
  ["PO-2026-0443", "Surma Hardware", "2026-11-02", "2026-11-09", "Gazipur WH", "Received", 100, 46900],
  ["PO-2026-0442", "Dhaka Steel Ltd.", "2026-11-01", "2026-11-12", "Tongi Plant", "Partially received", 50, 564000],
  ["PO-2026-0441", "Karnaphuli Paper Mills", "2026-10-31", "2026-11-08", "Chattogram WH", "Late", 0, 132600],
  ["PO-2026-0440", "Buriganga Polymers", "2026-10-30", "2026-11-06", "Gazipur WH", "Received", 100, 248750],
  ["PO-2026-0439", "Meghna Logistics", "2026-10-29", "2026-11-04", "Tongi Plant", "Cancelled", null, 38000],
  ["PO-2026-0438", "Bengal Plastics Ltd.", "2026-10-28", "2026-11-05", "Gazipur WH", "Received", 100, 116400],
  ["PO-2026-0437", "Rupsha Chemicals", "2026-10-27", "2026-11-03", "Chattogram WH", "Received", 100, 72300],
];
// 232 older ones made from these, so there are 248 orders to page through, filter and add up
{
  const people = [...new Map(ORDERS.map((o) => [o[1], o[4]]))];
  for (let i = 0; i < 232; i++) {
    const roll = (i * 7919 + 13) % 97, [vendor, place] = people[(i * 5 + roll) % people.length], day = (back) => new Date(Date.UTC(2026, 9, 26) - back * 864e5).toISOString().slice(0, 10);
    const status = i < 30 && roll % 7 === 0 ? "Late" : i < 45 && roll % 5 === 0 ? "Partially received" : roll % 19 === 0 ? "Cancelled" : "Received";
    ORDERS.push([`PO-2026-${String(436 - i).padStart(4, "0")}`, vendor, day(i), day(i - 6 - (roll % 6)), place, status, { Late: 0, "Partially received": 20 + (roll % 4) * 20, Cancelled: null, Received: 100 }[status], 18000 + ((i * i * 37 + roll * 977 + i * 3571) % 5600) * 100]);
  }
}
const ORDER_DOT = { "Pending approval": "#c97f0a", Approved: "var(--ink)", "Partially received": "#2f6feb", Late: "#d93b3b", Draft: "var(--edge)", Received: "#1f9d55", Cancelled: "var(--edge)" };
const NEWEST = { by: "Order date", up: false };

// Extra columns, off at first. Their values are worked out from the order's number.
const orderPick = (o, list) => list[(+o[0].slice(-4) * 7) % list.length];
const orderDue = (o) => new Date(Date.parse(o[3]) + orderPick(o, [15, 30, 45, 7]) * 864e5).toISOString().slice(0, 10);

/* ---------- Import: the sample file has other column names, a number that is already here and two mistakes, so every step has something to show ---------- */
const ORDER_IMPORT = {
  fields: [
    ["PO no.", "text", { need: true, unique: true, aka: ["PO number", "PO", "Order number", "Order no"], check: /^[a-z][a-z0-9 -]*\d{4}$/i, hint: "Write it like PO-2026-0453" }],
    ["Vendor", "text", { need: true, aka: ["Vendor name", "Supplier", "Supplier name"] }],
    ["Order date", "date", { need: true, aka: ["Date", "PO date", "Purchase order date"] }],
    ["Delivery", "date", { aka: ["Delivery date", "Expected delivery"] }],
    ["Warehouse", "pick", { aka: ["Ship to", "Location"], choices: [...new Set(ORDERS.map((o) => o[4]))] }],
    ["Status", "pick", { aka: ["Order status"], choices: Object.keys(ORDER_DOT), dot: ORDER_DOT }],
    ["Received", "number", { aka: ["Received %"] }],
    ["Total", "number", { need: true, money: true, aka: ["Amount", "Total amount", "Value"] }],
  ],
  make: (v) => {
    const status = v.Status ?? "Draft", later = new Date(Date.parse(v["Order date"]) + 7 * 864e5).toISOString().slice(0, 10);
    return [v["PO no."], v.Vendor, v["Order date"], v.Delivery ?? later, v.Warehouse ?? "Gazipur WH", status, status === "Cancelled" ? null : Math.min(100, v.Received ?? (status === "Received" ? 100 : 0)), v.Total];
  },
  sample: [
    ["Order Number", "Supplier Name", "Purchase Order Date", "Delivery Date", "Warehouse", "Order Status", "Total Amount", "Contact Person"],
    ["PO-2026-0464", "Padma Packaging Ltd.", "19/11/2026", "28/11/2026", "Gazipur WH", "Pending approval", "1,24,500.00", "Rafiq Ahmed"],
    ["PO-2026-0463", "Dhaka Steel Ltd.", "19/11/2026", "30/11/2026", "Tongi Plant", "Approved", "3,86,200.00", "Selim Reza"],
    ["PO-2026-0462", "Teesta Textiles", "18/11/2026", "26/11/2026", "Tongi Plant", "Draft", "92,750.00", "Mitu Akter"],
    ["sales@surma.example", "Surma Hardware", "18/11/2026", "25/11/2026", "Gazipur WH", "Draft", "48,300.00", "Jahid Hasan"],
    ["PO-2026-0460", "Rupsha Chemicals", "17/11/2026", "27/11/2026", "Chattogram WH", "Pending approval", "2,15,000.00", "Nasima Begum"],
    ["PO-2026-0459", "Jamuna Electricals", "31/11/2026", "24/11/2026", "Chattogram WH", "Approved", "1,68,900.00", "Arif Hossain"],
    ["PO-2026-0458", "Meghna Logistics", "16/11/2026", "20/11/2026", "Gazipur WH", "Approved", "54,000.00", "Shafiqul Islam"],
    ["PO-2026-0457", "Karnaphuli Paper Mills", "15/11/2026", "25/11/2026", "Chattogram WH", "Pending approval", "3,02,400.00", "Tania Sultana"],
    ["PO-2026-0456", "Bengal Plastics Ltd.", "14/11/2026", "22/11/2026", "Tongi Plant", "Draft", "76,850.00", "Imran Khan"],
    ["PO-2026-0455", "Buriganga Polymers", "13/11/2026", "21/11/2026", "Gazipur WH", "Approved", "2,48,000.00", "Farhana Yasmin"],
    ["PO-2026-0454", "Padma Packaging Ltd.", "12/11/2026", "19/11/2026", "Gazipur WH", "Draft", "63,200.00", "Rafiq Ahmed"],
    ["PO-2026-0452", "Padma Packaging Ltd.", "11/11/2026", "20/11/2026", "Gazipur WH", "Pending approval", "1,58,700.00", "Rafiq Ahmed"],
  ],
};

/* ---------- The list ---------- */
const orderGot = ([, , , , , status, got]) => `<span class="po-got"><i style="--got:${got ?? 0}%;--bar:var(${got === 100 ? "--success" : status === "Late" ? "--error" : "--brand"})"></i>${got === null ? "—" : `${got}%`}</span>`;
const orderList = makeTable($("po-page-view"), {
  id: "po", noun: "order", items: () => ORDERS, idOf: (o) => o[0], noteOf: (o) => `${o[1]} · ${taka(o[7])}`, text: (o) => `${o[0]} ${o[1]} ${o[4]} ${o[5]}`, page: () => shownPage, sum: (o) => o[7], none: () => "No orders yet. Click Add to create one.",
  tickWidth: [39, 38], actionColumn: { w: [107, 107] }, filters: ["Status", "Vendor", "Warehouse"], groups: ["Status", "Vendor", "Warehouse"], sort: NEWEST,
  columns: [
    column("PO no.", "text", (o) => o[0], { w: [111, 104] }),
    column("Vendor", "pick", (o) => o[1], { w: [190, 148], cls: "c-strong" }),
    column("Order date", "date", (o) => o[2], { show: (o) => shortDate(o[2]), w: [96, 94] }),
    column("Delivery", "date", (o) => o[3], { show: (o) => shortDate(o[3]), w: [126, 92] }),
    column("Warehouse", "pick", (o) => o[4], { w: [111, 110] }),
    column("Status", "pick", (o) => o[5], { show: (o) => `<span class="po-status" style="--dot:${ORDER_DOT[o[5]]}">${o[5]}</span>`, w: [139, 124] }),
    column("Received", "number", (o) => o[6], { show: orderGot, out: (o) => (o[6] === null ? "" : `${o[6]}%`), w: [111, 98] }),
    column("Total", "number", (o) => o[7], { show: (o) => taka(o[7]), w: [126, 104], cls: "c-amount" }),
    column("Due date", "date", orderDue, { show: (o) => shortDate(orderDue(o)), w: [110, 96], off: true }),
    column("Method", "pick", (o) => orderPick(o, ["Bank transfer", "Cheque", "bKash", "Cash", "Letter of credit"]), { w: [130, 116], off: true }),
    column("Buyer", "pick", (o) => orderPick(o, ["Rahim Uddin", "Nusrat Jahan", "Kamrul Islam", "Fatema Begum", "Sabbir Ahmed", "Tanvir Hasan"]), { w: [130, 112], off: true }),
    column("Reference", "text", (o) => `REF-${3000 + +o[0].slice(-4)}`, { w: [110, 92], off: true }),
  ],
  importing: ORDER_IMPORT, button: () => "View", open: (o) => openOrderRow(o[0]),
  more: () => [["edit", "Edit"], ["copy", "Clone"], ["delete", "Delete", "danger"], ["send", "Send"], ["print", "Print"]],
  act(o, what, row) {
    if (what === "edit") openOrderRow(o[0], true);
    else if (what === "send") sendOrder(o, row.querySelector(".po-dots"));
    else if (what === "print") openPrint(printedRow(o), row.querySelector(".po-dots"));
    else changeOrders([o], what);
  },
  bulk: (list) => [...(list.some((o) => o[5] === "Pending approval") ? [["approve", "Approve"]] : []), ["delete", "Delete", "danger"]],
  actAll: (list, what) => changeOrders(list, what),
});
function sendOrder([no, vendor, , due], from, then) {
  const mail = vendorCard(vendor).sections[0][1].find(([k]) => k === "Email")[1];
  openSend({ title: `Send ${no}`, to: mail.includes("@") ? [mail] : [], subject: `Purchase order ${no}`, pdf: `${no}.pdf`, from,
    text: `Dear ${vendor},\n\nPlease find our purchase order ${no} attached. Kindly confirm that you can deliver by ${shortDate(due)}.\n\nBest regards,\n${ME}`,
    sent(to) { then?.(to); showToast("Order sent", `${no} · ${sentTo(to)}`); } });
}
// Changes one or many orders. The message can take it back. shown: what the message calls them
function changeOrders(list, what, shown = list) {
  const before = ORDERS.map((o) => [...o]), waiting = list.filter((o) => o[5] === "Pending approval"), one = shown[0][0];
  let done = shown, title;
  if (what === "approve") {
    done = waiting;
    for (const o of done) o[5] = "Approved";
    title = "approved";
  } else if (what === "delete") {
    const gone = new Set(list);
    ORDERS.splice(0, ORDERS.length, ...ORDERS.filter((o) => !gone.has(o)));
    title = "deleted";
  } else { // a draft with the next number, on top of the list
    const no = `PO-2026-${String(Math.max(...ORDERS.map((o) => +o[0].slice(-4))) + 1).padStart(4, "0")}`, [, vendor, , due, place, , , total] = list[0], today = new Date().toLocaleDateString("en-CA");
    ORDERS.unshift([no, vendor, today, due > today ? due : today, place, "Draft", 0, total]);
    title = "cloned";
  }
  orderList.draw();
  const skipped = list.length - done.length;
  showToast(done.length === 1 ? `Order ${title}` : `${plural(done.length, "order")} ${title}`, what === "copy" ? `${ORDERS[0][0]} is a draft, cloned from ${one}` : skipped ? `${skipped} not waiting for approval, so left as they were` : done.length === 1 ? `${done[0][0]} · ${done[0][1]}` : "Undo to put them back", ["Undo", () => { ORDERS.splice(0, ORDERS.length, ...before); orderList.draw(); }]);
}

{ const [page, sub] = route(); openAppPage(page === "#apps" ? sub : ""); }
