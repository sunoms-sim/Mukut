// Sign in (#login): the email first, then the password. It is a demo, so any email and password will do; nothing is kept or sent.
let loginEmail = "", loginAsks = "email"; // or "password"
const loginField = (label, id, input) => `<div class="li-field"><label for="${id}">${label}</label>${input}<p class="li-error" id="li-error" role="alert"></p></div>`;
function drawLogin() {
  const email = loginAsks === "email";
  $("li-form").innerHTML = email ? `<h1>Sign in</h1>
    ${loginField("Email", "li-email", `<input class="oe-box" id="li-email" type="email" maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Enter your registered email" aria-describedby="li-error" value="${esc(loginEmail)}" />`)}
    <button type="button" class="li-link">Can’t access your account?</button>
    <button type="submit" class="primary">Next</button>
    <p class="li-or">OR</p>
    <button type="button" class="od-convert" data-li-with><img src="assets/images/integrations/google.png" width="18" height="18" style="object-fit: none" alt="" />Sign in with Google</button>
    <button type="button" class="od-convert" data-li-with><img src="assets/images/integrations/microsoft.png" width="24" height="24" style="margin: 0 -3px" alt="" />Sign in with Microsoft</button>
    <p class="li-new">Don’t have an account? <button type="button" class="li-link">Sign up now</button></p>`
    : `<h1>Enter your password</h1>
    <p class="li-as"><span title="${esc(loginEmail)}">${esc(loginEmail)}</span><button type="button" class="li-link" data-li-change>Change</button></p>
    ${loginField("Password", "li-password", `<span class="li-secret"><input class="oe-box" id="li-password" type="password" maxlength="80" autocomplete="off" placeholder="Enter your password" aria-describedby="li-error" /><button type="button" class="li-link" data-li-show aria-pressed="false">Show</button></span>`)}
    <button type="button" class="li-link">Forgot password?</button>
    <button type="submit" class="primary">Sign in</button>`;
  if (matchMedia("(hover: hover)").matches || !email) $("li-form").querySelector("input").focus({ preventScroll: true });
}
function wrongLogin(text) {
  const input = $("li-form").querySelector("input");
  $("li-error").textContent = text;
  input.classList.toggle("bad", Boolean(text));
  input.setAttribute("aria-invalid", Boolean(text));
  if (text) input.focus({ preventScroll: true });
}
$("li-form").addEventListener("input", () => wrongLogin(""));
$("li-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("li-form").querySelector("input").value;
  if (loginAsks === "password") return text ? signIn() : wrongLogin("Enter your password");
  loginEmail = text.trim();
  if (!loginEmail) return wrongLogin("Enter your email");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail)) return wrongLogin("Enter a full email, like name@company.com");
  loginAsks = "password";
  drawLogin();
});
$("li-form").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if ("liWith" in b.dataset) signIn();
  else if ("liChange" in b.dataset) { loginAsks = "email"; drawLogin(); }
  else if ("liShow" in b.dataset) {
    const input = $("li-password"), show = input.type === "password";
    input.type = show ? "text" : "password";
    b.textContent = show ? "Hide" : "Show";
    b.setAttribute("aria-pressed", show);
  }
});

// Opens Overview of the default organization
function signIn() {
  signedIn = true;
  if (company !== firstCompany) {
    company = firstCompany;
    drawCompany();
    loadedPages.clear();
  }
  history.replaceState(null, "", location.pathname + location.search); // Back does not lead to the sign-in page
  syncView({ fresh: true });
  endLoading?.();
  showBones([document.querySelector(".rail"), $("side"), document.querySelector(".page-head"), document.querySelector(".body")], FIRST_LOAD_TIME);
}
function signOut() { goTo("Login"); }
$("me").addEventListener("click", (e) => { if (e.target.closest('[data-me="Log out"]')) signOut(); });

// Called by syncView whenever the address changes
function openLogin(on) {
  const was = document.body.classList.contains("view-login");
  document.body.classList.toggle("view-login", on);
  if (was && !on) placeRail(false);
  if (!on) return $("li-form").replaceChildren(); // the password does not stay in the page
  if (was) return;
  loginEmail = "";
  loginAsks = "email";
  drawLogin();
}
if (!signedIn) {
  showView("Login");
  openLogin(true);
  addEventListener("load", () => { if (matchMedia("(hover: hover)").matches) $("li-email")?.focus({ preventScroll: true }); }); // the page was still hidden
}
