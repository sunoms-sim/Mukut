// A question before something is lost: askFirst({ title, note, text, yes, no, danger }, whatToDo). Closing it any other way means no.
// danger: true makes it red, for deleting; askDelete() asks that.
document.body.insertAdjacentHTML("beforeend", `<dialog class="cf" id="cf" role="alertdialog" aria-labelledby="cf-title" aria-describedby="cf-note cf-text">
  <header><i>${icon("info")}</i><div><h2 id="cf-title"></h2><p id="cf-note"></p></div><button type="button" class="os-close" data-cf-no aria-label="Close">${icon("close")}</button></header>
  <p id="cf-text"></p><footer><button type="button" class="od-convert" id="cf-no" data-cf-no></button><button type="button" class="set-apply" id="cf-yes"></button></footer></dialog>`);
let whenSure = null;
function askFirst({ title, note, text, yes, no = "Cancel", danger = false }, run) {
  $("cf").classList.toggle("danger", danger);
  $("cf").querySelector("header i").innerHTML = icon(danger ? "cf-danger" : "info");
  for (const [part, words] of Object.entries({ title, note, text, yes, no })) $(`cf-${part}`).textContent = words;
  whenSure = run;
  $("cf").showModal();
  $("cf-no").focus({ preventScroll: true, focusVisible: false }); // the safe one
}
const askDelete = (name, note, run, text = "You can undo this right after you delete it.") => askFirst({ title: `Delete ${name}?`, note, text, yes: "Delete", danger: true }, run);
$("cf").addEventListener("click", (e) => {
  if (e.target === $("cf") || e.target.closest("[data-cf-no]")) return $("cf").close(); // the dimmed page counts as the dialog itself
  if (!e.target.closest("#cf-yes")) return;
  $("cf").close();
  whenSure();
});
addEventListener("popstate", () => $("cf").close());
