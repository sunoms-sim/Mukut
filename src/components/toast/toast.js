// Short message in the top right corner. It leaves by itself, unless the pointer or keyboard is on it.
document.body.insertAdjacentHTML("beforeend", '<div class="toasts" id="toasts" role="status"></div>');
function showToast(title, message, action, img = "toast-ok") { // action: [label, function]
  const el = document.createElement("div");
  let timer = 0;
  el.className = "toast";
  el.innerHTML = `<i class="${img}">${icon(img)}</i><div><strong>${esc(title)}</strong><p>${esc(message)}</p></div>${action ? `<button type="button" data-toast-do>${esc(action[0])}</button>` : ""}<button type="button" class="toast-close" aria-label="Close notification">${icon("close")}</button>`;
  const leave = () => {
    clearTimeout(timer);
    el.classList.add("leaving");
    setTimeout(() => el.remove(), 200);
  };
  const wait = () => { clearTimeout(timer); timer = setTimeout(leave, 5000); };
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    leave();
    if ("toastDo" in b.dataset) action[1]();
  });
  for (const type of ["pointerenter", "focusin"]) el.addEventListener(type, () => clearTimeout(timer));
  for (const type of ["pointerleave", "focusout"]) el.addEventListener(type, wait);
  $("toasts").replaceChildren(el); // one at a time
  wait();
}
