// Privacy Policy and Terms of Use: a pop-up from the sign-in page. Sample texts: [title, text].
const LEGAL = {
  privacy: ["Privacy Policy", "This policy explains what information Mukut keeps about you, why it is needed and what you can do about it.", [
    ["Information we collect", "Your name, email and role, the records your organization adds, and basic technical details such as your browser and the time you signed in."],
    ["How we use it", "To run your workspace, keep it secure, answer your questions and improve the product. SIM AI reads your records only to answer what you ask, and only the ones you are allowed to see."],
    ["Who can see it", "People in your organization, depending on their role. We do not sell your information. Companies that help us run the service may only use it for that."],
    ["How long we keep it", "For as long as your organization uses Mukut. After an account is closed, its information is deleted, except what the law asks us to keep."],
    ["Your choices", "You can see, correct, export or delete your personal information. Ask the admin of your organization, or write to us."],
    ["Changes to this policy", "If something important changes, we tell you by email before it starts."],
  ]],
  terms: ["Terms of Use", "These terms apply when you use Mukut. By signing in you agree to them.", [
    ["Your account", "Keep your password to yourself and make sure your details are correct. You are responsible for what happens in your account."],
    ["Using Mukut", "Use it for the lawful work of your organization. Do not try to break in, copy the service or disturb other people who use it."],
    ["Your data", "What your organization adds stays its own. You let us store and process it so that the service can work."],
    ["SIM AI", "SIM AI can make mistakes. Check important figures before you act on them."],
    ["Plans and payment", "Paid plans renew until you cancel them. You can cancel at any time and keep access until the end of the paid period."],
    ["Ending the agreement", "You can close your account whenever you like. We may suspend an account that breaks these terms."],
  ]],
};
document.body.insertAdjacentHTML("beforeend", '<dialog class="lg" id="lg" aria-labelledby="lg-title"></dialog>');
function openLegal(id) {
  const [title, about, parts] = LEGAL[id];
  $("lg").innerHTML = `<header><h2 id="lg-title">${title}</h2><button type="button" class="set-close" data-lg-close aria-label="Close">${icon("close-red")}</button></header>
    <div class="lg-body" tabindex="-1"><div><p class="lg-date">Last updated 1 December 2026</p><p>${about}</p>${parts.map(([name, text]) => `<h3>${name}</h3><p>${text}</p>`).join("")}</div></div>`;
  $("lg").showModal();
  $("lg").querySelector(".lg-body").focus({ preventScroll: true, focusVisible: false });
}
$("lg").addEventListener("click", (e) => { if (e.target === $("lg") || e.target.closest("[data-lg-close]")) $("lg").close(); });
addEventListener("popstate", () => $("lg").close());
document.addEventListener("click", (e) => { const id = e.target.closest("[data-li-read]")?.dataset.liRead; if (id) openLegal(id); });
