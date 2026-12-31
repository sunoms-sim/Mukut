// Sign in (#login), a new password and a new account. One card, one step at a time.
// It is a demo: any email, password and code will do, and nothing is kept or sent.
let loginStep = "email", loginEmail = "", codeFor = "", newAccount = null; // codeFor: "password" or "account", what the code is for
const isEmail = (text) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
const loginInput = (id, type, placeholder, more = "") => `<input class="oe-box" id="${id}" type="${type}" maxlength="80" autocomplete="off" placeholder="${placeholder}" aria-describedby="${id}-error" ${more}/>`;
const loginField = (label, id, input, hint) => `<div class="li-field"><label for="${id}">${label}</label>${input}<p class="li-error" id="${id}-error" role="alert"></p>${hint ? `<p class="li-hint">${hint}</p>` : ""}</div>`;
const emailField = (label = "Email", placeholder = "Enter your registered email") => loginField(label, "li-email", loginInput("li-email", "email", placeholder, `autocapitalize="none" spellcheck="false" value="${esc(loginEmail)}" `));
const passwordField = (label, placeholder, hint) => loginField(label, "li-password", `<span class="li-secret">${loginInput("li-password", "password", placeholder)}<button type="button" class="li-link" data-li-show aria-pressed="false">Show</button></span>`, hint);
const loginButton = (text) => `<button type="submit" class="primary">${text}</button>`;
const loginLink = (text, step, more = "") => `<button type="button" class="li-link ${more}" data-li-step="${step}">${text}</button>`;
const backToLogin = loginLink("Back to sign in", "email", "li-back");
const LOGIN_STEPS = {
  email: () => `<h1>Sign in</h1>${emailField()}
    ${loginLink("Can’t access your account?", "help")}
    ${loginButton("Next")}
    <p class="li-or">OR</p>
    <button type="button" class="od-convert" data-li-with><img src="assets/images/integrations/google.png" width="18" height="18" style="object-fit: none" alt="" />Sign in with Google</button>
    <button type="button" class="od-convert" data-li-with><img src="assets/images/integrations/microsoft.png" width="24" height="24" style="margin: 0 -3px" alt="" />Sign in with Microsoft</button>
    <p class="li-new">Don’t have an account? ${loginLink("Sign up now", "account")}</p>`,
  password: () => `<h1>Enter your password</h1>
    <p class="li-as"><span title="${esc(loginEmail)}">${esc(loginEmail)}</span>${loginLink("Change", "email")}</p>
    ${passwordField("Password", "Enter your password")}
    ${loginLink("Forgot password?", "forgot")}
    ${loginButton("Sign in")}`,
  help: () => `<h1>Can’t access your account?</h1><p class="li-text">Tell us what happened.</p>
    <ul class="li-choices">${[["forgot", "I forgot my password", "Get a code by email and choose a new one"], ["lost", "I don’t know which email I used", "Find out who can tell you"], ["locked", "My account is locked", "Too many wrong passwords"]]
      .map(([step, name, about]) => `<li><button type="button" data-li-step="${step}"><span><b>${name}</b><small>${about}</small></span>${icon("chevron-down")}</button></li>`).join("")}</ul>${backToLogin}`,
  lost: () => `<h1>Find your email</h1><p class="li-text">Ask an admin of your organization. They can see the email of everyone who has access, and can change yours.</p>${loginLink("Back", "help")}`,
  locked: () => `<h1>Your account is locked</h1><p class="li-text">After five wrong passwords an account is locked for 30 minutes. You can wait, or choose a new password to open it now.</p>
    <button type="button" class="primary" data-li-step="forgot">Choose a new password</button>${backToLogin}`,
  forgot: () => `<h1>Reset your password</h1><p class="li-text">We send a 6-digit code to your email.</p>${emailField()}${loginButton("Send code")}${backToLogin}`,
  code: () => `<h1>Check your email</h1><p class="li-text">Enter the 6-digit code we sent to <b>${esc(loginEmail)}</b>.</p>
    ${loginField("Code", "li-code", loginInput("li-code", "text", "000000", 'inputmode="numeric" '))}
    <button type="button" class="li-link" data-li-again>Send a new code</button>
    ${loginButton("Continue")}${loginLink("Use another email", codeFor === "account" ? "account" : "forgot", "li-back")}`,
  renew: () => `<h1>Choose a new password</h1>${passwordField("New password", "Enter a new password", "At least 8 characters")}${loginButton("Save and sign in")}`,
  account: () => `<h1>Create your account</h1>
    ${loginField("Full name", "li-name", loginInput("li-name", "text", "Enter your name", `value="${esc(newAccount?.name ?? "")}" `))}
    ${emailField("Work email", "name@company.com")}
    ${loginField("Organization name", "li-company", loginInput("li-company", "text", "Enter your company’s name", `value="${esc(newAccount?.company ?? "")}" `))}
    ${passwordField("Password", "Choose a password", "At least 8 characters")}
    ${loginButton("Create account")}
    <p class="li-agree">By creating an account you agree to the <button type="button" data-li-read="terms">Terms of Use</button> and the <button type="button" data-li-read="privacy">Privacy Policy</button>.</p>
    <p class="li-new">Already have an account? ${loginLink("Sign in", "email")}</p>`,
};
function openLoginStep(step) {
  loginStep = step;
  $("li-form").innerHTML = LOGIN_STEPS[step]();
  $("login").scrollTop = 0;
  const first = $("li-form").querySelector("input"), typed = matchMedia("(hover: hover)").matches;
  if (first && typed) first.focus({ preventScroll: true });
  else if (step !== "email") { // so that a screen reader reads the new step
    const title = $("li-form").querySelector("h1");
    title.tabIndex = -1;
    title.focus({ preventScroll: true, focusVisible: false });
  }
}
// What is wrong in a field, or nothing
const loginChecks = {
  "li-name": (text) => !text && "Enter your name",
  "li-company": (text) => !text && "Enter your organization’s name",
  "li-email": (text) => (!text ? "Enter your email" : !isEmail(text) && "Enter a full email, like name@company.com"),
  "li-password": (text) => (!text ? "Enter a password" : loginStep !== "password" && text.length < 8 && "Use at least 8 characters"),
  "li-code": (text) => !/^\d{6}$/.test(text.replace(/\s/g, "")) && "Enter the 6 digits from the email",
};
function markLogin(input, text) {
  $(`${input.id}-error`).textContent = text || "";
  input.classList.toggle("bad", Boolean(text));
  input.setAttribute("aria-invalid", Boolean(text));
}
$("li-form").addEventListener("input", (e) => markLogin(e.target, ""));
$("li-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const inputs = [...$("li-form").querySelectorAll("input")];
  for (const input of inputs) markLogin(input, loginChecks[input.id](input.id === "li-password" ? input.value : input.value.trim()));
  const wrong = inputs.find((input) => input.classList.contains("bad"));
  if (wrong) return wrong.focus();
  if ($("li-email")) loginEmail = $("li-email").value.trim();
  if (loginStep === "email") openLoginStep("password");
  else if (loginStep === "password") signIn();
  else if (loginStep === "forgot") { codeFor = "password"; openLoginStep("code"); }
  else if (loginStep === "account") {
    newAccount = { name: $("li-name").value.trim(), company: $("li-company").value.trim() };
    codeFor = "account";
    openLoginStep("code");
  } else if (loginStep === "code" && codeFor === "password") openLoginStep("renew");
  else if (loginStep === "code") {
    const { name, company: organization } = newAccount;
    signIn(addCompany(organization, "Bangladesh", ""));
    showToast(`Welcome to Mukut, ${name.split(" ")[0]}`, `${organization} is ready. Your trial starts today`);
  } else {
    signIn();
    showToast("Password changed", "You are signed in with your new password");
  }
});
$("li-form").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.liStep) {
    if ($("li-email")) loginEmail = $("li-email").value.trim(); // typed once is enough
    openLoginStep(b.dataset.liStep);
  } else if ("liWith" in b.dataset) signIn();
  else if ("liAgain" in b.dataset) showToast("New code sent", loginEmail);
  else if ("liShow" in b.dataset) {
    const input = $("li-password"), show = input.type === "password";
    input.type = show ? "text" : "password";
    b.textContent = show ? "Hide" : "Show";
    b.setAttribute("aria-pressed", show);
  }
});

// Opens Overview of the default organization, or of the one that was just made
function signIn(to = firstCompany) {
  signedIn = true;
  if (company !== to) {
    company = to;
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
  for (const old of document.querySelectorAll(".toast")) old.remove(); // messages from before logging out
  loginEmail = "";
  newAccount = null;
  openLoginStep("email");
}
if (!signedIn) {
  showView("Login");
  openLogin(true);
  addEventListener("load", () => { if (matchMedia("(hover: hover)").matches) $("li-email")?.focus({ preventScroll: true }); }); // the page was still hidden
}
