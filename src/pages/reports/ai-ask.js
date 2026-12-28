// Reads a request for a report, such as "top 5 customers by margin this quarter, compared with last year", and turns it into
// the settings of a custom report (newReport in custom-data.js). It looks for known words; nothing is sent anywhere.
const ASK_SOURCES = { // words that say what the report is about; the first list counts double
  Sales: [/\b(sales?|sell(ing)?|sold|revenue|turnover|customers?|clients?)\b/g, /\b(products?|invoices?|sales ?(person|people|man|men|reps?)|profits?|margins?)\b/g],
  "Purchase orders": [/\b(purchas(e|es|ing)|vendors?|suppliers?|p\.?o\.?s?)\b/g, /\b(orders?|buy(ing)?|bought|still to receive)\b/g],
  Expenses: [/\b(expenses?|spend(ing)?|spent|budgets?)\b/g, /\b(salar(y|ies)|rent|marketing|depreciation|costs?)\b/g],
  Stock: [/\b(stock|inventory|materials?)\b/g, /\b(items?|warehouses?|movements?)\b/g],
};
const ASK_ROWS = {
  Customer: /\b(customers?|clients?|buyers?)\b/, Product: /\bproducts?\b/, Category: /\bcategor(y|ies)\b/, Branch: /\b(branch(es)?|offices?|locations?)\b/, Salesperson: /\bsales ?(persons?|people|man|men|reps?)\b/,
  Vendor: /\b(vendors?|suppliers?)\b/, Warehouse: /\bwarehouses?\b/, Status: /\bstatus(es)?\b/, "Paid from": /\b(banks?|paid from)\b/, Item: /\b(items?|materials?)\b/, Month: /\bmonth(ly|s)?\b/, Quarter: /\bquarter(ly|s)?\b/,
};
const ASK_COLUMNS = {
  Sales: { Revenue: /\b(revenue|turnover)\b/, Cost: /\bcosts?\b/, "Gross profit": /\b(gross )?profits?\b/, Margin: /\bmargins?\b/, "Units sold": /\b(units?|quantity|qty|volume|pieces)\b/, Invoices: /\b(number of |how many )?invoices?\b/, "Average invoice": /\b(average|avg)\b/, "Share of revenue": /(\bshare\b|\bpercent(age)?\b|% of)/ },
  "Purchase orders": { "Order value": /\b(order value|value|amount|spend(ing)?|spent)\b/, Orders: /\b(number of|how many|count of) (purchase )?orders?\b/, "Value received": /\b(value )?received\b/, "Still to receive": /\b(still to receive|outstanding|to come|remaining)\b/, "Average order": /\b(average|avg)\b/, "Share of value": /(\bshare\b|\bpercent(age)?\b|% of)/ },
  Expenses: { Spending: /\b(spending|spent|spend)\b/, "Budget left": /\b(budget left|left over|remaining)\b/, "Budget used": /\b(budget used|used)\b/, Budget: /\bbudgets?\b/, Entries: /\b(entries|number of expenses)\b/, "Share of spending": /(\bshare\b|\bpercent(age)?\b|% of)/ },
  Stock: { "Value received": /\bvalue received\b/, "Value used": /\b(value used|value)\b/, Received: /\b(received|came in)\b/, Used: /\b(used?|usage|consumed|consumption)\b/, "Net change": /\b(net change|change)\b/ },
};
const MONTH_WORDS = SHORT_MONTHS.map((m, i) => `${m}(?:${["uary", "ruary", "ch", "il", "", "e", "y", "ust", "(?:t(?:ember)?)?", "ober", "ember", "ember"][i]})?`).join("|"); // "sep", "sept" and "september"
const NO_WORDS = /\b(remove|hide|without|no|drop|delete|turn off|don'?t|do not|take (out|away))\b/;

// The names in the records, for filters: "Gazipur" is Branch: Gazipur, or Warehouse: Gazipur WH
function askNames(source) {
  const { records, dims } = REPORT_SOURCES[source], all = records();
  return dims.flatMap((dim) => {
    const values = [...new Set(all.map((r) => r[dim]))];
    return values.flatMap((value) => {
      const plain = value.toLowerCase().replace(/ (wh|hq|ltd\.?)$/, ""), first = plain.split(/[ ,&]+/)[0];
      const alone = first !== plain && first.length > 3 && !["Product", "Item", "Status"].includes(dim) && values.filter((v) => v.toLowerCase().startsWith(first)).length === 1;
      return [[dim, value, plain, 1], ...(alone ? [[dim, value, first, 0]] : [])];
    });
  }).filter(([, , word]) => word !== "received").sort((a, b) => b[3] - a[3] || b[2].length - a[2].length); // whole names first: "Sylhet" is the branch, not Sylhet Superstore
}

// text: the request; now: the report so far, or null. Gives { def, did (what changed, in words), note } or { action } or { lost: true }
function readAsk(text, now) {
  let s = ` ${text.toLowerCase().replace(/[“”"]/g, '"').replace(/’/g, "'").replace(/\s+/g, " ")} `;
  const take = (re) => { const m = s.match(re); if (m) s = s.replace(m[0], " , "); return m; }; // read once, then out of the way
  if (now) {
    if (/\b(undo|go back|previous version)\b/.test(s)) return { action: "undo" };
    if (/^ (please |now |ok |okay )*(save|keep)( (it|this|the report|this report))?[ .!]*$/.test(s)) return { action: "save" };
    if (/^ (please |now )*(print)( (it|this|the report|this report))?[ .!]*$/.test(s)) return { action: "print" };
    if (/^ (please |now )*(export|download)( (it|this|the report|this report))?( (to|as) (excel|csv))?[ .!]*$/.test(s)) return { action: "export" };
  }
  if (/\b(profit (and|&) loss|p ?& ?l|income statement)\b/.test(s)) return { action: "standard" };

  // What it is about
  const points = Object.entries(ASK_SOURCES).map(([name, [main, more]]) => [name, 2 * (s.match(main)?.length ?? 0) + (s.match(more)?.length ?? 0), s.match(main)?.length ?? 0]).sort((a, b) => b[1] - a[1]);
  const own = now && [...Object.values(ASK_COLUMNS[now.source]), ...REPORT_SOURCES[now.source].dims.map((d) => ASK_ROWS[d])], words = s.match(ASK_SOURCES[points[0][0]][0]) ?? [];
  const fresh = !now || (points[0][0] !== now.source && !s.match(ASK_SOURCES[now.source][0]) && words.some((w) => !own.some((re) => re.test(w))) && !/\b(add|include|also|remove|hide)\b/.test(s)); // another subject starts another report
  if (fresh && !points[0][1]) return { lost: true };
  const source = fresh ? points[0][0] : now.source, def = fresh ? newReport(source) : structuredClone(now), did = [], { dims } = REPORT_SOURCES[source];
  let note = "";

  // Its name, before its words are read as something else
  const named = text.match(/\b(?:call it|name it|rename (?:it )?to|titled|title it)\s+["“]?([^"”]+?)["”]?[.!]?$/i);
  if (named) { def.name = named[1].slice(0, 80); did.push(`named it “${def.name}”`); s = s.replace(named[0].toLowerCase().replace(/[“”]/g, '"'), " "); }

  // Look
  const chart = take(/\b((?:remove|hide|without|no|drop|turn off)[a-z ]{0,12})?\b(charts?|graphs?)\b/);
  if (chart) { def.show.chart = !chart[1]; did.push(chart[1] ? "removed the chart" : "added a chart"); }
  const mark = take(/\b((?:remove|hide|without|no)[a-z ]{0,12})?\bwatermark\b/);
  if (mark) { def.show.mark = !mark[1]; did.push(mark[1] ? "removed the watermark" : "added a watermark"); }
  const logo = take(/\b((?:remove|hide|without|no)[a-z ]{0,12})?\blogo\b/);
  if (logo) { def.show.logo = !logo[1]; did.push(logo[1] ? "removed the logo" : "added the logo"); }
  const total = take(/\b((?:remove|hide|without|no)[a-z ]{0,12})\btotals?( row)?\b/);
  if (total) { def.show.total = false; did.push("removed the total row"); }
  const turn = take(/\b(landscape|portrait)\b/);
  if (turn) { def.turn = turn[1] === "landscape" ? "Landscape" : "Portrait"; did.push(`turned the paper to ${turn[1]}`); }
  const paper = take(/\b(a3|a4|letter|legal)( paper| size)?\b/);
  if (paper) { def.paper = Object.keys(PAPERS).find((p) => p.toLowerCase() === paper[1]); did.push(`changed the paper to ${def.paper}`); }
  const basis = REPORT_SOURCES[source].basis && take(/\b(cash|accrual)( basis)?\b/);
  if (basis) { def.basis = basis[1] === "cash" ? "Cash" : "Accrual"; did.push(`changed it to ${basis[1]} basis`); }

  // Compared with
  if (take(/\b(don'?t compare|do not compare|no comparison|without (the )?compar\w+|(stop|remove|hide)( the)? compar\w+)\b/)) { def.compare = COMPARES[0]; did.push("removed the comparison"); }
  const versus = take(/\b(?:compar\w+|vs\.?|versus|against|than|with|over)(?: (?:it|this|that))?(?: (?:with|to|against))?(?: the)? (last|previous|prior|same)(?: (?:time|period|months?|quarter))?(?: (?:last|previous))? ?(year|quarter|month|period|time)?\b/) ?? take(/\b(year over year|year on year|yoy|growth)\b/);
  if (versus) { def.compare = /year|yoy/.test(versus[0]) ? COMPARES[2] : COMPARES[1]; did.push(`compared it with the ${def.compare === COMPARES[2] ? "same time last year" : "previous period"}`); }

  // Period
  const year = +REPORT_TODAY.slice(0, 4), dates = (from, to) => { def.period = "Custom dates"; def.from = from; def.to = to > REPORT_TODAY ? REPORT_TODAY : to; did.push(`set the period to ${shortDate(def.from)} – ${shortDate(def.to)}`); };
  const thatYear = (given, m) => (given ? +given : `${year}-${String(m).padStart(2, "0")}` > REPORT_TODAY.slice(0, 7) ? year - 1 : year), monthAt = (word) => SHORT_MONTHS.indexOf(word.slice(0, 3)) + 1;
  let m;
  if ((m = take(/\b(this|current|last|previous) (month|quarter|year)\b/))) { def.period = `${/this|current/.test(m[1]) ? "This" : "Last"} ${m[2]}`; did.push(`set the period to ${def.period.toLowerCase()}`); }
  else if ((m = take(/\b(?:last|past) (\d+|two|three|six|twelve) (day|week|month)s?\b/))) {
    const n = { two: 2, three: 3, six: 6, twelve: 12 }[m[1]] ?? Math.max(1, +m[1]);
    dates(m[2] === "month" ? addDays(shiftMonths(REPORT_TODAY, -n), 1) : addDays(REPORT_TODAY, 1 - n * (m[2] === "week" ? 7 : 1)), REPORT_TODAY);
  } else if ((m = take(/\bq([1-4])(?: (20\d\d))?\b/))) { const q = 3 * m[1] - 2, y = thatYear(m[2], q); dates(monthStart(y, q), monthEnd(y, q + 2)); }
  else if ((m = take(new RegExp(`\\b(${MONTH_WORDS})(?: (20\\d\\d))? ?(?:to|-|–|until|till|through) ?(${MONTH_WORDS})(?: (20\\d\\d))?\\b`)))) { const y = thatYear(m[4] ?? m[2], monthAt(m[1])); dates(monthStart(m[2] ? +m[2] : y, monthAt(m[1])), monthEnd(m[4] ? +m[4] : y, monthAt(m[3]))); }
  else if ((m = take(new RegExp(`\\b(${MONTH_WORDS})(?: (20\\d\\d))?\\b`)))) { const y = thatYear(m[2], monthAt(m[1])); dates(monthStart(y, monthAt(m[1])), monthEnd(y, monthAt(m[1]))); }
  else if ((m = take(/\b(20\d\d)\b/))) { if (+m[1] === year) { def.period = "This year"; did.push("set the period to this year"); } else dates(`${m[1]}-01-01`, `${m[1]}-12-31`); }
  else if (fresh && /^(quarter|month)$/.test(versus?.[2])) def.period = `This ${versus[2]}`; // "against last quarter" is about this one
  if (def.period === "Custom dates" && def.to < def.from) def.to = def.from;

  // Only some of the records
  if (take(/\b(remove|clear|no|without)( the| all)? filters?\b/)) { def.filters = []; did.push("removed the filters"); }
  for (const dim of dims) if (def.filters.some(([d]) => d === dim) && take(new RegExp(`\\ball (the )?${ASK_ROWS[dim].source.slice(2, -2)}\\b`))) { def.filters = def.filters.filter(([d]) => d !== dim); did.push(`show every ${dim.toLowerCase()} again`); }
  const found = new Set();
  for (const [dim, value, word] of askNames(source)) {
    const hit = take(new RegExp(`\\b(?:only |just |in |at |for |from )?(?:the )?${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?: (?:wh|hq|ltd\\.?|branch|warehouse|office|category))?(?![a-z])`));
    if (!hit) continue;
    if (found.has(dim)) { note = `A report can show one ${dim.toLowerCase()} at a time or all of them, so I used ${def.filters.find(([d]) => d === dim)[1]}.`; continue; }
    if (dims.filter((d) => found.has(d)).some((d) => def.filters.find(([x]) => x === d)[1].toLowerCase().startsWith(word))) continue;
    found.add(dim);
    def.filters = [...def.filters.filter(([d]) => d !== dim), [dim, value]];
    did.push(`kept only ${value}`);
  }

  // How many, and in which order
  const top = take(/\b(?:top|best|biggest|largest|highest) (\d+|five|ten|three)\b/);
  if (top) { def.top = Math.min(50, { three: 3, five: 5, ten: 10 }[top[1]] ?? Math.max(1, +top[1])); did.push(`kept the top ${def.top}`); }
  else if (now && take(/\b(show |all )(all|the) rows\b|\bshow all\b/)) { delete def.top; did.push("show all rows"); }
  const columns = ASK_COLUMNS[source], columnIn = (part) => Object.keys(columns).filter((name) => columns[name].test(part));
  const sort = take(/\b(?:sort(?:ed)?|order(?:ed)?|rank(?:ed)?)(?: it| them)? by ([a-z ]+)/);
  if (sort) {
    const [by] = columnIn(sort[1]);
    if (/\b(name|alphabet)/.test(sort[1])) { def.sort = "Name"; did.push("sorted it by name"); }
    else if (by) { def.sort = by; if (!def.cols.includes(by)) def.cols = inOrder(source, [...def.cols, by]); did.push(`sorted it by ${by.toLowerCase()}`); }
  }

  // Rows
  const rowIn = (part) => [...dims, ...Object.keys(TIME_ROWS)].map((d) => [d, part.search(ASK_ROWS[d])]).filter(([, at]) => at >= 0).sort((a, b) => a[1] - b[1]).map(([d]) => d);
  const wasRows = def.rows.join(), split = s.match(/\b(?:split|then|break(?: it)? down|also|and|each \w+)(?: \w+){0,2} by ([a-z ]+)/), per = s.match(/\b(?:by|per|for each|for every|each|every) ([a-z ,&]+)/);
  if (!fresh && /\b(remove|no|without|stop)( the)? split/.test(s)) def.rows = [def.rows[0]];
  else if (!fresh && split && rowIn(split[1]).length) def.rows = [def.rows[0], rowIn(split[1]).find((d) => d !== def.rows[0])].filter(Boolean);
  else {
    const first = per ? rowIn(per[1]) : [], others = (fresh || top) && !first.length ? rowIn(s) : fresh ? rowIn(s).filter((d) => TIME_ROWS[d]) : rowIn(s.match(/\b(?:which|top|every) ([a-z ]+)/)?.[1] ?? "");
    const rows = [...new Set([...first, ...others])].slice(0, 2);
    if (rows.length) def.rows = top && rows.length > 1 && !per ? [rows[0]] : rows;
  }
  if (def.rows.join() !== wasRows) did.push(def.rows.length > 1 ? `show it by ${def.rows[0].toLowerCase()}, then ${def.rows[1].toLowerCase()}` : `show it by ${def.rows[0].toLowerCase()}`);
  if (sort && def.rows.every((r) => TIME_ROWS[r])) { did.splice(did.findIndex((x) => x.startsWith("sorted")), 1); note ||= "Months and quarters always stay in order."; }
  if (top && TIME_ROWS[def.rows[0]]) { delete def.top; did.splice(did.findIndex((x) => x.startsWith("kept the top")), 1); note ||= "Months and quarters are always shown in full."; }
  else if (TIME_ROWS[def.rows[0]]) delete def.top;

  // Columns. The rows' own words are taken out first, so "by invoice" or "stock used" are not read twice.
  let rest = s;
  const wanted = Object.keys(columns).filter((name) => { const hit = rest.match(columns[name]); if (hit) rest = rest.replace(hit[0], " , "); return hit; });
  if (wanted.length) {
    const without = NO_WORDS.test(s), only = !fresh && /\b(only|just)\b/.test(s), was = def.cols.join();
    if (without && !fresh) { const left = def.cols.filter((c) => !wanted.includes(c)); if (left.length) def.cols = left; else note ||= "A report needs at least one column, so I kept it."; }
    else if (only) def.cols = inOrder(source, wanted);
    else def.cols = inOrder(source, fresh && wanted.length > 1 ? [def.cols[0], ...wanted] : [...def.cols, ...wanted]);
    if ((top || fresh) && !sort && wanted.length === 1 && !without && !/\b(with|against|versus|vs)\b/.test(s)) def.sort = wanted[0]; // "top 5 customers by margin", "stock used by item"
    if (def.cols.join() !== was) {
      const more = def.cols.filter((c) => !was.split(",").includes(c)), less = was.split(",").filter((c) => !def.cols.includes(c));
      if (more.length) did.push(`added ${andList(more)}`);
      if (less.length) did.push(`removed ${andList(less)}`);
    }
  }
  if (!def.cols.includes(def.sort) && def.sort !== "Name") def.sort = "";
  return fresh || did.length || note ? { def, did, note, fresh } : { lost: true };
}
const inOrder = (source, names) => Object.keys(REPORT_SOURCES[source].columns).filter((c) => names.includes(c)).slice(0, MOST_COLUMNS);

const STORY_WORDS = { "Still to receive": "amount still to receive", "Value received": "value received", Received: "quantity received", Used: "quantity used", Orders: "number of orders", Invoices: "number of invoices", "Units sold": "number of units sold", Entries: "number of entries" };
// What SIM AI says about the finished report: only what its figures show, one sentence each
function reportStory(def, result) {
  const name = mainColumn(def), at = def.cols.indexOf(name), [kind] = REPORT_SOURCES[def.source].columns[name], total = result.total[at], text = (n) => shortFigure(kind, n), word = STORY_WORDS[name] ?? name.toLowerCase();
  if (!result.rows.length) return ["There is nothing to show for these dates and filters. Try a longer period or remove a filter."];
  const rows = result.rows.filter((r) => !r.others), best = [...rows].sort((a, b) => (b.cells[at].now ?? -Infinity) - (a.cells[at].now ?? -Infinity))[0], out = [];
  if (rows.length > 1) {
    const share = kind !== "percent" && !name.startsWith("Average") && total.now > 0 ? `, ${((100 * best.cells[at].now) / total.now).toFixed(0)}% of the total ${text(total.now)}` : kind === "percent" && !name.startsWith("Share") ? `, against ${text(total.now)} overall` : "";
    out.push(`${best.name} has the highest ${word}: ${text(best.cells[at].now)}${share}.`);
  } else out.push(`The total ${word} is ${text(total.now)}.`);
  const change = result.before && changeOf(kind, total);
  if (change !== null && change !== undefined && change !== false) out.push(`${name} is ${Math.abs(change) < .05 ? "unchanged" : `${change > 0 ? "up" : "down"} ${Math.abs(change).toFixed(1)}${kind === "percent" ? " points" : "%"}`} compared with ${def.compare === COMPARES[2] ? "the same time last year" : "the previous period"}.`);
  return out.map((x) => x.replace(/৳ /g, "৳\u00a0")); // the sign stays with its number
}
