// The Payment details tab of a new purchase order: one or more ways to pay. The accounts are samples.
const PAY_ACCOUNTS = { // where the money is paid from -> [account number, routing number]
  "ISB Bank Ltd": [["IB00124354363", "5532467"], ["IB00124359910", "5532467"]],
  "City Bank": [["1402554821", "2252617"]],
  "BRAC Bank": [["1501203366", "0602713"], ["1501208840", "0602726"]],
};
const PAY_WALLETS = { bKash: [["01700-000181"]], Nagad: [["01800-000294"]], Rocket: [["01900-000303"]] };
const PAY_METHODS = { // [what the money comes from, its accounts, with a routing number]
  Bank: ["Bank name", PAY_ACCOUNTS, true], Cheque: ["Bank name", PAY_ACCOUNTS], "Mobile banking": ["Provider", PAY_WALLETS], Cash: [],
};
const blankPayment = () => ({ method: "", from: "", account: "", routing: "" });
const accountsOf = (pay) => PAY_METHODS[pay.method]?.[1]?.[pay.from] ?? [];

function paymentTab() {
  const { payments } = orderDraft, same = (list) => [...new Set(list)].map((x) => [x, x]);
  const block = (pay, at) => { // the account and routing number wait for the bank
    const [source, places, routed] = PAY_METHODS[pay.method] ?? [], list = accountsOf(pay);
    const field = (key, label, choices, none) => editBox(label, formSelect(`data-pay="${key}" data-at="${at}"${choices.length ? "" : " disabled"}`, label, same(choices), pay[key], none));
    return `<div class="pay-one"><div class="oe-row">${field("method", "Payment method", Object.keys(PAY_METHODS), "Select method")}
        ${places ? field("from", source, Object.keys(places), `Select ${source.toLowerCase().replace(" name", "")}`) : ""}
        ${places ? field("account", "Account number", list.map(([number]) => number), "Select account") : ""}
        ${routed ? field("routing", "Routing number", list.map(([, routing]) => routing), "Select routing number") : ""}</div>
      ${payments.length > 1 ? `<button type="button" class="pay-remove" data-pay-remove="${at}" aria-label="Remove payment method ${at + 1}">${icon("oe-trash")}</button>` : ""}</div>`;
  };
  return `<div class="od-pad">${payments.map(block).join("")}<div><button type="button" class="od-convert" id="pay-add"${payments.at(-1).method ? "" : " disabled"}>Add payment method</button></div></div>`;
}
$("od-panel").addEventListener("change", (e) => {
  const { pay: key, at } = e.target.dataset, pay = orderDraft?.payments?.[at], { value } = e.target;
  if (!key || !pay) return;
  if (key === "method") Object.assign(pay, blankPayment()); // other fields belong to the old method
  pay[key] = value;
  if (key === "from") pay.account = accountsOf(pay).length === 1 ? accountsOf(pay)[0][0] : ""; // the only one is chosen
  if (key === "from" || key === "account") pay.routing = PAY_METHODS[pay.method][2] ? accountsOf(pay).find(([number]) => number === pay.account)?.[1] ?? "" : "";
  showOrderTab(orderTab);
  $("od-panel").querySelector(`[data-pay="${key}"][data-at="${at}"]`).focus({ preventScroll: true });
});
$("od-panel").addEventListener("click", (e) => {
  const remove = e.target.closest("[data-pay-remove]"), add = e.target.closest("#pay-add");
  if (!remove && !add) return;
  const { payments } = orderDraft;
  if (add) payments.push(blankPayment()); else payments.splice(+remove.dataset.payRemove, 1);
  showOrderTab(orderTab);
  $("od-panel").querySelector(add ? `[data-pay="method"][data-at="${payments.length - 1}"]` : '[data-pay="method"]').focus({ preventScroll: true });
  if (add) $("pay-add").scrollIntoView({ block: "nearest", behavior: "smooth" });
});
