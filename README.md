# Osman Mahdi: portfolio

A portfolio with working demos of seven projects, split into enterprise and personal work, plus four industry templates and twenty widgets. Plain HTML, CSS and JavaScript, with no build step, no dependencies and no tracking.

## Run it

```sh
python3 -m http.server 8900 --bind 127.0.0.1
```

Then open http://127.0.0.1:8900.

## What is where

| File | What it holds |
| --- | --- |
| `index.html` | Home: the project blocks, how I work, enterprise, personal, templates, widgets, about |
| `desk.html`, `guide.html`, `ready.html`, `board.html` | Enterprise cases: a demo rebuilt for this site, then screens of the real app |
| `keeps.html`, `metacheck.html`, `wazihealth.html` | Personal cases |
| `logistics.html`, `healthcare.html`, `real-estate.html`, `internal-platform.html` | Industry templates with invented companies. Scripts are `js/freight.js`, `js/clinic.js`, `js/homes.js` and `js/commons.js`, each with a style file of the same name in `css/` |
| `widgets.html`, `widgets.css`, `js/widgets.js` | Small tools. Any block with `data-widget` gets one, so the homepage shows three |
| `js/widgets-more.js` | Eight more tools and the filter, loaded only on `widgets.html` |
| `desk.css`, `js/desk.js`, `js/crew.js` | Dispatch Desk, and its crew of helpers |
| `shots/`, `js/real.js` | Screens of the real enterprise apps, captured on invented data with names changed, and phone views of the personal demos for the homepage |
| `styles.css` | Colors, type, header, buttons and the project page layout |
| `home.css` | The homepage only |
| `app.css`, `js/app.js` | The app frame the other demos and the templates share: sidebar, icons, cards, menu, charts, the phone and the 3D boxes (`App.iso`) |
| `css/`, `js/ready.js` and so on | One look and one script for each of those |
| `art/` | The forest in Ready Check and the scannable code in Keeps, both drawn |
| `js/home.js`, `js/dial.js` | The five "How I work" steps |
| `js/morph.js` | The block you click grows into the next page's header |
| `js/kit.js` | Helpers shared by the project demos |
| `js/hello.js` | Personal links: `?hi=Sam` greets Sam |
| `fonts/` | Mona Sans, under the SIL Open Font License |

Every case page has the same parts: the demo (then the real screens, for enterprise), the problem, how it works and who does each step, where AI fits, how it’s tested, what it can’t do, and three decisions. The demos run on fixed rules in the browser. Nothing typed is sent or saved.

Each project has one color, set in `styles.css` and used on its block, its card and its page.

All names, orders and requests in the demos are invented.

## Before publishing

Remove the `noindex` line in every `.html` file.
