# Mukut – AI-native ERP demo

A clickable demo of an ERP with a built-in AI assistant. Live: https://sunoms-sim.github.io/Mukut/

Plain HTML, CSS and JavaScript: no framework, no build step, no backend. All records are sample data in the code.

## Folders

```
index.html            The page. Loads every style and script, in order.
assets/
  icons/              SVG icons
  images/             Logo and photos
  fonts/              Lato, IBM Plex Mono, Noto Sans Bengali
src/
  base/               Used by everything
    base.css            Colors (variables at the top), reset, focus ring
    fonts.css           Font files
    layout.css          The page area beside the menus
    motion.css          For people who turned animations off
    helpers.js          Icons, money and dates
    router.js           Which page is open, from the address (#apps/purchase-orders)
  components/         Parts that appear on more than one page
    primary-nav/        Icon rail on the far left
    secondary-nav/      Menu beside it: collapse, Apps menu, Shortcuts, ⋮ menu
    breadcrumb/         The pages you came through, in the page header
    page-header/        Title, AI button, actions, More menu (export, print, feedback)
    import/             Import in three steps: upload, match columns, review
    table/              The table every list uses: filters, sorting, paging, export
    customization-panel/  Columns panel
    ai-panel/           SIM AI beside a list or an order
    chat-box/  form/  menu/  toast/  skeleton/
    ask-selection/  Ask AI, shown when text is selected anywhere
    search/  quick-add/  alerts/  profile/
    overlay/            Opens and closes those panels
  pages/              One folder per area in the primary nav
    home/               Overview, Dashboard, My approvals
    sim-ai/             New chat, conversations, Scheduled tasks, Prompt library
    apps/               Lists, order details, edit, entry, side panels, print
    reports/            Standard reports, Profit & loss, Gross profit, Custom reports and their builder, AI report builder, favorites and scheduling
    login/                Sign in: the first page of the site, and where Log out goes
    companies/            My Organizations: switch, add or leave one (from the profile menu)
    integrations/         Explore, connect and manage integrations (from the profile menu)
    settings/             General Settings, and Profile, Personalization and Accessibility from the profile menu
    account/              Keyboard shortcuts, Subscription and Help Center, from the profile menu
```

## Where to change things

| To change | Open |
| --- | --- |
| Brand color or other colors | `src/base/base.css`, and `src/base/dark.css` for Dark |
| Icons in the primary nav | `src/components/primary-nav/primary-nav.js` |
| Bars at the top and bottom on phones | `src/components/mobile-nav/` |
| Apps and their pages | `src/components/secondary-nav/apps-menu.js` |
| Sample orders | `src/pages/apps/orders-list.js` |
| Sample approvals | `src/pages/home/my-approvals.js` |
| Help Center articles | `src/pages/account/help-data.js` |
| Sample chats and AI answers | `src/pages/sim-ai/chat-samples.js` |

## Run it on your computer

```
python3 -m http.server
```

Then open http://localhost:8000.

## Adding a file

Put the `.css` or `.js` file in its folder under `src/` and add it to `index.html`. The order there matters: later styles refine earlier ones, and a script can only use what was loaded before it.

## Publishing

Every push to `main` publishes the site through GitHub Actions (`.github/workflows/static.yml`).
