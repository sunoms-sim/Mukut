// What a custom report can be made from: four sets of sample records, with the rows (dims) and columns (measures) each one offers.
// Sales and expenses add up to the figures in the Profit & loss report; purchase orders are the ones in Apps.
const REPORT_TODAY = (() => { const now = new Date().toLocaleDateString("en-CA"); return now < "2026-12-31" ? now : "2026-12-31"; })(); // the sample records end with 2026
const BRANCHES = ["Dhaka HQ", "Gazipur", "Chattogram", "Sylhet"], CRORE = 1e7;
const monthName = (iso) => shortDate(iso).slice(3);
const quarterName = (iso) => `Q${Math.ceil(iso.slice(5, 7) / 3)} ${iso.slice(0, 4)}`;
const addDays = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
const sampleRoll = (seed) => { const x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); }; // always the same "random" number, 0 to 1
const inQuarters = (now, previous, prior) => [prior * .82, prior * .87, prior * .91, prior * .95, prior, previous, now, now * 1.04]; // Q1 2025 to Q4 2026
const eachMonth = (make) => Array.from({ length: 24 }, (_, i) => make(`${2025 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`, i)).flat().filter((r) => r.date <= REPORT_TODAY);

const SALES = (() => {
  const customers = ["Meghna Traders", "Karim Enterprise", "Rahman Brothers", "Chattogram Mart", "Sylhet Superstore", "Padma Foods", "Jamuna Garments", "Nabila Fashion", "Green Valley Tea", "Dhaka Pharma"];
  const products = [["Corrugated box, 5-ply", "Boxes", 48], ["Carton, 3-ply", "Boxes", 31], ["Stretch film, 500 mm", "Films", 420], ["Packing tape, 48 mm", "Tapes", 62], ["Paper sack, 25 kg", "Bags", 27], ["Label roll, thermal", "Labels", 185]];
  const people = ["Rahim Uddin", "Nusrat Jahan", "Sabbir Ahmed", "Tanvir Hasan"], [, now, previous, prior] = PL.revenue[0], quarters = inQuarters(now, previous, prior);
  return eachMonth((month, m) => {
    const lines = Array.from({ length: 40 }, (_, i) => ({ seed: m * 40 + i + 1, weight: .3 + sampleRoll(m * 97 + i * 7 + 3) })), sum = lines.reduce((n, x) => n + x.weight, 0);
    return lines.map(({ seed, weight }, i) => {
      const [product, category, price] = products[Math.floor(sampleRoll(seed * 3) ** 1.5 * products.length)], c = Math.floor(sampleRoll(seed * 5) ** 1.7 * customers.length), revenue = (quarters[Math.floor(m / 3)] * CRORE / 3) * weight / sum;
      const date = `${month}-${String(1 + (i * 7) % 28).padStart(2, "0")}`;
      return { date, paid: addDays(date, 15 + Math.floor(sampleRoll(seed * 11) * 30)), Customer: customers[c], Product: product, Category: category, Branch: BRANCHES[Math.floor(sampleRoll(seed * 13) ** 1.5 * 4)], Salesperson: people[(c * 3) % 4], revenue, cost: revenue * (.52 + sampleRoll(seed * 17) * .1), qty: Math.round(revenue / price) };
    });
  });
})();
const EXPENSES = PL.expenses.flatMap(([category, now, previous, prior, budget], k) => {
  const quarters = inQuarters(now, previous, prior), share = [.42, .27, .19, .12];
  return eachMonth((month, m) => BRANCHES.map((branch, b) => {
    const date = `${month}-${String(5 + ((k * 5 + b * 3) % 22)).padStart(2, "0")}`;
    return { date, paid: addDays(date, 10 + b * 6), Category: category, Branch: branch, "Paid from": ["City Bank", "BRAC Bank", "Petty cash"][k === 5 ? 2 : (k + b) % 2], spent: quarters[Math.floor(m / 3)] * CRORE / 3 * (share[b] + (sampleRoll(m * 31 + k * 7 + b) - .5) * .02), budget: budget * (m < 12 ? .9 : 1) * CRORE / 3 * share[b] };
  }));
});
const STOCK = [["Kraft paper, 120 gsm", "Paper", 74, 9200], ["Corrugated sheet", "Paper", 38, 6400], ["LDPE granules", "Plastic", 142, 5100], ["Hot melt glue", "Chemicals", 310, 740], ["Printing ink, black", "Chemicals", 890, 260], ["Wooden pallet", "Packing", 1150, 180]].flatMap(([item, category, price, usual], k) =>
  eachMonth((month, m) => ["Gazipur WH", "Tongi Plant", "Chattogram WH"].map((warehouse, w) => {
    const size = usual * [.5, .3, .2][w] * (1 + m * .008);
    return { date: `${month}-${String(4 + ((k * 4 + w * 7) % 24)).padStart(2, "0")}`, Item: item, Category: category, Warehouse: warehouse, came: Math.round(size * (.85 + sampleRoll(m * 13 + k * 5 + w) * .35)), went: Math.round(size * (.8 + sampleRoll(m * 17 + k * 3 + w + 50) * .35)), price };
  })));

const sumOf = (key) => (list) => list.reduce((n, r) => n + r[key], 0);
const ratio = (a, b) => (b ? a / b : null);
const TIME_ROWS = { Month: monthName, Quarter: quarterName }; // offered by every set
// columns: name → [kind, (records, all records of the report) → number]. The first ones in `rows` and `cols` are what a new report starts with.
const REPORT_SOURCES = {
  Sales: {
    records: () => SALES, basis: true, noun: "invoice", dims: ["Customer", "Product", "Category", "Branch", "Salesperson"], rows: ["Customer"], cols: ["Revenue", "Gross profit", "Margin"],
    columns: { Revenue: ["money", sumOf("revenue")], Cost: ["money", sumOf("cost")], "Gross profit": ["money", (l) => sumOf("revenue")(l) - sumOf("cost")(l)], Margin: ["percent", (l) => ratio(100 * (sumOf("revenue")(l) - sumOf("cost")(l)), sumOf("revenue")(l))], "Units sold": ["number", sumOf("qty")], Invoices: ["number", (l) => l.length], "Average invoice": ["money", (l) => ratio(sumOf("revenue")(l), l.length)], "Share of revenue": ["percent", (l, all) => ratio(100 * sumOf("revenue")(l), sumOf("revenue")(all))] },
  },
  "Purchase orders": {
    records: () => ORDERS.map(([, vendor, date, , warehouse, status, got, total]) => ({ date, Vendor: vendor, Warehouse: warehouse, Status: status, total, came: total * (got ?? 0) / 100, due: status === "Cancelled" ? 0 : total * (1 - (got ?? 0) / 100) })),
    noun: "order", dims: ["Vendor", "Warehouse", "Status"], rows: ["Vendor"], cols: ["Order value", "Orders", "Still to receive"],
    columns: { "Order value": ["money", sumOf("total")], Orders: ["number", (l) => l.length], "Value received": ["money", sumOf("came")], "Still to receive": ["money", sumOf("due")], "Average order": ["money", (l) => ratio(sumOf("total")(l), l.length)], "Share of value": ["percent", (l, all) => ratio(100 * sumOf("total")(l), sumOf("total")(all))] },
  },
  Expenses: {
    records: () => EXPENSES, basis: true, noun: "expense", dims: ["Category", "Branch", "Paid from"], rows: ["Category"], cols: ["Spending", "Budget", "Budget left"],
    columns: { Spending: ["money", sumOf("spent")], Budget: ["money", sumOf("budget")], "Budget left": ["money", (l) => sumOf("budget")(l) - sumOf("spent")(l)], "Budget used": ["percent", (l) => ratio(100 * sumOf("spent")(l), sumOf("budget")(l))], Entries: ["number", (l) => l.length], "Share of spending": ["percent", (l, all) => ratio(100 * sumOf("spent")(l), sumOf("spent")(all))] },
  },
  Stock: {
    records: () => STOCK, noun: "movement", dims: ["Item", "Category", "Warehouse"], rows: ["Item"], cols: ["Received", "Used", "Value used"],
    columns: { Received: ["number", sumOf("came")], Used: ["number", sumOf("went")], "Net change": ["number", (l) => sumOf("came")(l) - sumOf("went")(l)], "Value received": ["money", (l) => l.reduce((n, r) => n + r.came * r.price, 0)], "Value used": ["money", (l) => l.reduce((n, r) => n + r.went * r.price, 0)] },
  },
};

/* ---------- Periods ---------- */
const PERIODS = ["This month", "Last month", "This quarter", "Last quarter", "This year", "Last year", "Custom dates"], COMPARES = ["Nothing", "Previous period", "Same time last year"];
const monthEnd = (y, m) => new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); // m: 1 to 12, or beyond
const monthStart = (y, m) => new Date(Date.UTC(y, m - 1, 1)).toISOString().slice(0, 10);
function shiftMonths(iso, n) { // the last day of a month stays the last day
  const [y, m, d] = iso.split("-").map(Number), end = monthEnd(y, m + n);
  return iso === monthEnd(y, m) || d > +end.slice(8) ? end : end.slice(0, 8) + iso.slice(8);
}
function periodOf({ period, from, to }) { // [first day, last day]
  const [y, m] = REPORT_TODAY.split("-").map(Number), q = Math.floor((m - 1) / 3) * 3 + 1;
  return { "This month": [monthStart(y, m), REPORT_TODAY], "Last month": [monthStart(y, m - 1), monthEnd(y, m - 1)], "This quarter": [monthStart(y, q), REPORT_TODAY], "Last quarter": [monthStart(y, q - 3), monthEnd(y, q - 1)], "This year": [`${y}-01-01`, REPORT_TODAY], "Last year": [`${y - 1}-01-01`, `${y - 1}-12-31`] }[period] ?? [from, to].sort();
}
function comparedPeriod(def) {
  const [from, to] = periodOf(def);
  if (def.compare === COMPARES[0]) return null;
  const step = def.compare === COMPARES[2] || def.period.endsWith("year") ? 12 : def.period.endsWith("quarter") ? 3 : def.period.endsWith("month") ? 1 : 0;
  if (step) return [shiftMonths(from, -step), shiftMonths(to, -step)];
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 864e5) + 1;
  return [addDays(from, -days), addDays(from, -1)];
}

/* ---------- The saved reports ---------- */
const newReport = (source = "Sales") => ({
  name: "", source, period: "This year", from: `${REPORT_TODAY.slice(0, 4)}-01-01`, to: REPORT_TODAY, basis: "Accrual", compare: COMPARES[0], filters: [], rows: [...REPORT_SOURCES[source].rows], cols: [...REPORT_SOURCES[source].cols], sort: "",
  show: { org: true, logo: true, time: true, mark: false, chart: false, total: true }, paper: "A4", turn: "Portrait", margins: { Top: 12, Bottom: 12, Left: 12, Right: 12 }, by: ME, date: REPORT_TODAY,
});
const customReports = [
  { name: "Sales by customer", source: "Sales", rows: ["Customer"], cols: ["Revenue", "Gross profit", "Margin", "Share of revenue"], date: "2026-12-21" },
  { name: "Quarterly sales by branch", source: "Sales", period: "This year", compare: COMPARES[2], rows: ["Quarter", "Branch"], cols: ["Revenue", "Gross profit"], by: "Rahim Uddin", date: "2026-12-17" },
  { name: "Vendor spend by warehouse", source: "Purchase orders", rows: ["Vendor", "Warehouse"], cols: ["Order value", "Orders", "Average order"], by: "Kamrul Islam", date: "2026-12-10" },
  { name: "Expenses against budget", source: "Expenses", period: "Last quarter", compare: COMPARES[1], rows: ["Category"], cols: ["Spending", "Budget", "Budget used"], by: "Fatema Begum", date: "2026-12-03" },
  { name: "Material use by month", source: "Stock", rows: ["Month"], cols: ["Received", "Used", "Value used"], by: "Nusrat Jahan", date: "2026-11-24" },
].map((r, i) => ({ ...newReport(r.source), ...r, id: `CR-${String(5 - i).padStart(4, "0")}` }));

/* ---------- Working a report out ---------- */
function readReport(def) {
  const source = REPORT_SOURCES[def.source], day = source.basis && def.basis === "Cash" ? "paid" : "date", before = comparedPeriod(def), [from, to] = periodOf(def);
  const kept = source.records().filter((r) => def.filters.every(([dim, value]) => !value || r[dim] === value)), between = ([a, z]) => kept.filter((r) => r[day] >= a && r[day] <= z);
  const all = between([from, to]), old = before && between(before), values = (list, was) => def.cols.map((name) => { const [, of] = source.columns[name]; return { now: of(list, all), was: was && was.length ? of(was, old) : null }; });
  const by = def.sort === "Name" ? -1 : Math.max(0, def.cols.indexOf(def.sort));
  const group = (list, was, level) => {
    const dim = def.rows[level], keyOf = TIME_ROWS[dim] ? (r) => TIME_ROWS[dim](r[day]) : (r) => r[dim], groups = new Map();
    const put = (r, at) => { const key = keyOf(r); if (!groups.has(key)) groups.set(key, [[], [], r[day]]); groups.get(key)[at].push(r); if (r[day] < groups.get(key)[2]) groups.get(key)[2] = r[day]; };
    for (const r of list) put(r, 0);
    if (was && !TIME_ROWS[dim]) for (const r of was) put(r, 1);
    if (was && TIME_ROWS[dim]) { // March is compared with the month as far back as the whole period is
      const back = Math.round((Date.parse(from) - Date.parse(before[0])) / (864e5 * 30.44)), names = new Map([...new Set(was.map((r) => r[day].slice(0, 7)))].map((m) => [m, TIME_ROWS[dim](shiftMonths(`${m}-01`, back))]));
      for (const r of was) groups.get(names.get(r[day].slice(0, 7)))?.[1].push(r);
    }
    const out = [...groups].map(([key, [a, b, first]]) => ({ name: key, level, first, cells: values(a, was && b), lists: [a, b], under: level + 1 < def.rows.length ? group(a, was && b, level + 1) : [] })).sort(TIME_ROWS[dim] ? (a, b) => (a.first < b.first ? -1 : 1) : by < 0 ? (a, b) => a.name.localeCompare(b.name) : (a, b) => (b.cells[by].now ?? -Infinity) - (a.cells[by].now ?? -Infinity));
    if (level || !def.top || TIME_ROWS[dim] || out.length <= def.top) return out;
    const rest = out.slice(def.top), all2 = (at) => rest.flatMap((r) => r.lists[at]); // the rows after the top ones, added up in one
    return [...out.slice(0, def.top), { name: `Others (${rest.length})`, others: true, level, cells: values(all2(0), was && all2(1)), under: [] }];
  };
  return { all, from, to, before, rows: all.length ? group(all, old, 0) : [], total: values(all, old) };
}
