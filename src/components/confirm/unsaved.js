// What would be lost by leaving the page now, as the question to ask, or nothing. Asked by leaveFirst in base/router.js.
const orderText = (o) => JSON.stringify({ ...o, setup: 0, discount: o.discount.value ? o.discount : 0, lines: o.lines.filter((l) => l.item || l.qty || l.price || l.desc) }); // empty lines and how the table is set up don't count
function unsavedWork() {
  const ask = (note, tip = "") => ({ title: "Leave without saving?", note, text: `If you leave now, what you entered on this page will be lost.${tip}`, yes: "Leave", no: "Keep editing" });
  if (addFilled()) return ask(`The new ${adding.kind} and this order are not saved yet.`);
  if (sendFilled()) return ask("This email is not sent yet.");
  if (scheduleFilled()) return ask(scheduling.task ? "Your changes to this schedule are not saved yet." : "This schedule is not saved yet.");
  if (orderDraft && orderText(orderDraft) !== orderText(inEntry ? blankEntry() : order)) {
    return inEntry ? ask("This entry is not saved yet.", " To finish it later, use Save as Draft.") : ask(`Your changes to ${ORDER_NAME} are not saved yet.`, " To keep them, use Save.");
  }
  if (record?.draft && JSON.stringify(record.draft) !== JSON.stringify(record.item ?? AI_PAGES[record.key].start())) return ask(record.item ? `Your changes to ${record.item.id} are not saved yet.` : "This entry is not saved yet.");
}
