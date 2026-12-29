// What every opened report shares (Profit & loss and Custom reports): the sheet of paper with its zoom, the chart on it,
// and the actions in the ⋮ menu: send by email, and the activity panel beside the report.
const PAPERS = { A4: [210, 297], A3: [297, 420], Letter: [216, 279], Legal: [216, 356] }, MM = 96 / 25.4; // millimetres; pixels in one

/* ---------- The paper ---------- */
// el gets a bar (tools on the left, zoom on the right) and the paper under it.
// Rows with others under them can be closed by a click: foldName() makes their name, and data-in on a row lists what it is under. What is closed stays closed until fit().
// show(html, { paper, turn, margins }) draws the report and says if its table is too wide; fit() goes back to the zoom it opens with
function paperView(el, label, tools) {
  el.innerHTML = `<div class="rb-bar">${tools}<button type="button" class="pg-link rb-all" hidden></button><span class="op-zoom"><button type="button" data-paper-zoom="-10" aria-label="Zoom out">${icon("op-minus")}</button><b></b><button type="button" data-paper-zoom="10" aria-label="Zoom in">${icon("op-plus")}</button></span></div>
    <div class="rb-canvas" tabindex="0" role="region" aria-label="${label}"><div class="rb-paper"></div></div>`;
  const canvas = el.querySelector(".rb-canvas"), paper = el.querySelector(".rb-paper"), size = el.querySelector(".op-zoom b");
  const all = el.querySelector(".rb-all"), closed = new Set();
  const folds = () => [...paper.querySelectorAll("[data-fold]")];
  const drawFolds = () => {
    for (const b of folds()) b.setAttribute("aria-expanded", !closed.has(b.dataset.fold));
    for (const tr of paper.querySelectorAll("tr[data-in]")) tr.hidden = tr.dataset.in.split("|").some((id) => closed.has(id));
    all.hidden = !folds().length;
    all.textContent = folds().every((b) => closed.has(b.dataset.fold)) ? "Expand all" : "Collapse all";
  };
  let zoom = null, width = 0; // null: the paper fills the width, up to 150%
  const drawZoom = () => {
    if (!width || !canvas.clientWidth) return;
    const now = zoom ?? Math.min(150, Math.max(20, ((canvas.clientWidth - 2 * parseFloat(getComputedStyle(canvas).paddingLeft)) / width) * 100));
    paper.style.zoom = now / 100;
    size.textContent = `${Math.round(now)}%`;
  };
  el.querySelector(".op-zoom").addEventListener("click", (e) => {
    const step = +e.target.closest("[data-paper-zoom]")?.dataset.paperZoom;
    if (!step) return;
    zoom = Math.min(300, Math.max(30, Math.round((parseInt(size.textContent) + step) / 10) * 10));
    drawZoom();
  });
  paper.addEventListener("click", (e) => { // anywhere on the row, unless its text is being selected
    const id = e.target.closest("tr")?.querySelector("[data-fold]")?.dataset.fold;
    if (!id || String(getSelection())) return;
    if (!closed.delete(id)) closed.add(id);
    drawFolds();
  });
  all.addEventListener("click", () => {
    const open = all.textContent === "Expand all";
    for (const b of folds()) if (open) closed.delete(b.dataset.fold); else closed.add(b.dataset.fold);
    drawFolds();
  });
  new ResizeObserver(drawZoom).observe(canvas);
  return {
    canvas, paper,
    fit() { zoom = null; closed.clear(); drawFolds(); drawZoom(); canvas.scrollTo(0, 0); },
    show(html, { paper: name, turn, margins: { Top, Right, Bottom, Left } }) {
      const [w, h] = turn === "Portrait" ? PAPERS[name] : [...PAPERS[name]].reverse();
      width = w * MM;
      paper.innerHTML = html;
      drawFolds();
      paper.style.setProperty("--page", `${h * MM}px`);
      Object.assign(paper.style, { width: `${width}px`, minHeight: `${h * MM}px`, padding: [Top, Right, Bottom, Left].map((n) => `${n * MM}px`).join(" ") });
      drawZoom();
      return (paper.querySelector(".rb-table")?.offsetWidth ?? 0) > Math.ceil((w - Left - Right) * MM) + 1;
    },
  };
}
const foldName = (id, name) => `<button type="button" class="rb-fold" data-fold="${esc(id)}">${icon("rep-chevron")}${esc(name)}</button>`;
// Prints what is on the screen, so closed rows stay closed
function printPaper(view, { paper, turn, margins: { Top, Right, Bottom, Left } }) {
  const [w, h] = PAPERS[paper];
  printPage(`${w}mm ${h}mm`, turn.toLowerCase(), `${Top}mm ${Right}mm ${Bottom}mm ${Left}mm`, `<div class="rb-print">${view.paper.innerHTML}</div>`);
}
const paperTime = () => new Date().toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).replace(/ [ap]m$/, (s) => s.toUpperCase());
const paperTop = ({ logo = true, org = true, time = true } = {}) => (logo || org || time ? `<div class="rb-top">${logo ? '<img src="assets/images/logo.png" width="28" height="28" alt="" />' : ""}${org ? "<strong>XYZ builder</strong>" : ""}${time ? `<time>${paperTime()}</time>` : ""}</div>` : "");
// bars: [name, value, value before or null]; text and short write a value; up: standing bars, for months and quarters
function paperChart(title, bars, { text, short, up = false, compared = false, note = "" }) {
  const most = Math.max(0, ...bars.flatMap(([, now, was]) => [now ?? 0, was ?? 0])), part = (n) => `${Math.max(0, (100 * (n ?? 0)) / most).toFixed(1)}%`;
  if (!most) return "";
  return `<figure class="rb-chart ${up ? "up" : ""}"><figcaption><b>${esc(title)}</b>${compared ? '<span class="now">This period</span><span>Compared with</span>' : ""}${note ? `<span class="most">${note}</span>` : ""}</figcaption><div>${bars.map(([name, now, was]) => `<p title="${esc(name)}: ${text(now)}"><span>${esc(name)}</span><i>${compared ? `<s style="--part:${part(was)}"></s>` : ""}<u style="--part:${part(now)}"></u></i><b>${short(now ?? 0)}</b></p>`).join("")}</div></figure>`;
}

/* ---------- Activity: who did what with a report. The same panel as beside an order. ---------- */
const reportLogs = {}; // a report's id → days, as timeline() in order-panels.js wants them
function logReport(id, text) { // text: what was done, or a whole entry
  const days = reportLogs[id] ??= [];
  if (days.at(-1)?.[0] !== "Today") days.push(["Today", []]);
  days.at(-1)[1].push(Array.isArray(text) ? text : ["event", "os-check", `Mustak Hossain ${text}`, clock()]);
  document.querySelectorAll(`.ra[data-report-id="${id}"]`).forEach(drawReportLog);
}
function drawReportLog(side) {
  const log = side.querySelector(".os-log");
  log.innerHTML = timeline(reportLogs[side.dataset.reportId] ?? []);
  log.scrollTop = log.scrollHeight;
}
function reportActivity(split, id) { // id: opens it for that report; null closes it
  let side = split.querySelector(".ra");
  if (!side && id) {
    split.insertAdjacentHTML("beforeend", `<aside class="oa ra" aria-label="Activity"><div class="os-title"><h2>Activity</h2><button type="button" class="os-close" data-ra-close aria-label="Close activity">${icon("close")}</button></div><div class="os-body os-log"></div>
      <form class="os-write"><textarea rows="2" aria-label="Write a comment" placeholder="Write a comment… type @ to mention"></textarea><div><button type="button" data-ra-mention aria-label="Mention someone">${icon("os-mention")}</button><button type="submit" class="od-convert">Post</button></div></form></aside>`);
    side = split.querySelector(".ra");
    const write = side.querySelector("textarea");
    side.addEventListener("click", (e) => {
      if (e.target.closest("[data-ra-close]")) reportActivity(split, null);
      else if (e.target.closest("[data-ra-mention]")) { write.setRangeText("@", write.selectionStart, write.selectionEnd, "end"); write.focus(); }
    });
    side.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = write.value.trim();
      if (text) logReport(side.dataset.reportId, ["note", "MH", "Mustak Hossain", clock(), text]);
      write.value = "";
      write.focus();
    });
    side.offsetWidth; // so it slides in the first time too
  }
  split.classList.toggle("ra-open", Boolean(id));
  if (id) { side.dataset.reportId = id; drawReportLog(side); }
}

/* ---------- Send by email. A demo: nothing is sent. ---------- */
document.body.insertAdjacentHTML("beforeend", `<dialog class="sc pg" id="re-mail" aria-labelledby="re-title"><header><h2 id="re-title">Send by email</h2><button type="button" class="os-close" data-re-close aria-label="Close">${icon("close")}</button></header>
  <form class="pg-body" id="re-form" novalidate><label class="oe-field"><span>To</span><input class="oe-box" id="re-to" type="text" inputmode="email" autocomplete="off" placeholder="name@company.com" /><small id="re-note">Use a comma between addresses</small></label>
    <label class="oe-field"><span>Subject</span><input class="oe-box" id="re-subject" autocomplete="off" /></label>
    <label class="oe-field"><span>Message</span><textarea class="oe-box" id="re-text" placeholder="Add a short message (optional)"></textarea></label>
    <div class="oe-field"><span>Attach as</span><div class="cz-seg" id="re-kind" role="radiogroup" aria-label="Attach as">${["PDF", "Excel"].map((k) => `<button type="button" role="radio" aria-checked="${k === "PDF"}">${k}</button>`).join("")}</div></div></form>
  <footer class="cz-foot"><button type="button" class="od-convert" data-re-close>Cancel</button><button type="submit" class="set-apply" form="re-form" id="re-send">Send</button></footer></dialog>`);
let mailing = null; // { id, name, button }
const addresses = (text) => text.split(/[,;\s]+/).filter(Boolean), badAddress = (list) => list.find((a) => !/^[^@\s]+@[^@\s]+\.[^@\s.]{2,}$/.test(a));
const mailTo = () => addresses($("re-to").value);
function openMail(button, id, name) {
  mailing = { id, name, button };
  $("re-form").reset();
  $("re-subject").value = name;
  checkMail();
  openUnderHeader($("re-mail"), button);
  $("re-to").focus();
}
function checkMail(left) { // left: the box was left, so a mistake can be pointed out
  const wrong = badAddress(mailTo());
  $("re-send").disabled = !mailTo().length || Boolean(wrong);
  if (!wrong || left) {
    $("re-note").textContent = wrong ? `Check this address: ${wrong}` : "Use a comma between addresses";
    $("re-note").classList.toggle("bad", Boolean(wrong));
  }
}
$("re-to").addEventListener("input", () => checkMail());
$("re-to").addEventListener("change", () => checkMail(true));
$("re-kind").addEventListener("click", (e) => { if (e.target.matches("button")) for (const b of $("re-kind").children) b.setAttribute("aria-checked", b === e.target); });
$("re-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if ($("re-send").disabled) return checkMail(true);
  const { id, name } = mailing, to = mailTo(), kind = $("re-kind").querySelector('[aria-checked="true"]').textContent;
  $("re-mail").close();
  logReport(id, `sent this report to ${to.join(", ")} (${kind})`);
  showToast("Report sent", `${name} · ${to.length === 1 ? to[0] : `${to.length} people`}`);
});
$("re-mail").addEventListener("close", () => mailing.button.focus({ preventScroll: true, focusVisible: false }));
$("re-mail").addEventListener("click", (e) => { if (e.target === $("re-mail") || e.target.closest("[data-re-close]")) $("re-mail").close(); });
