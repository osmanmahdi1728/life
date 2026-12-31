# Osman Mahdi: portfolio

A portfolio with working demos of ten projects, split into enterprise and personal work, plus a small trained model, four industry templates and twenty widgets. Plain HTML, CSS and JavaScript, with no build step, no dependencies and no tracking.

## Run it

```sh
python3 -m http.server 8900 --bind 127.0.0.1
```

Then open http://127.0.0.1:8900.

## What is where

| File | What it holds |
| --- | --- |
| `index.html` | Home: the opening, logos, the diagram, enterprise work, personal projects, how I work, experience, templates, contact |
| `desk.html`, `ready.html`, `board.html` | Enterprise cases: a demo rebuilt to look like the real app, with invented data, then screens of the real app |
| `guide.html`, `js/assistant.js`, `css/assistant.css` | Desktop Assistant, on a pretend desktop. `?show=show`, `do`, `risky`, `back`, `see` or `teach` opens on that part |
| `platform.html`, `js/platform.js`, `css/platform.css` | Internal Platform, a concept to use in the page, set in an invented hotel group |
| `desk-system.html`, `js/system.js` | How the Delivery Tracker is built: one delivery step by step, with systems you can switch off |
| `messages.html`, `js/messages.js`, `js/reader*.js` | Message Sorter, a small model that reads customer messages in the browser. |
| `model/` | Its examples, training and test. See below |
| `resume.html`, `Osman-Mahdi-Resume.pdf` | The resume. The PDF is this page, printed |
| `privacy.html`, `404.html`, `robots.txt`, `sitemap.xml`, `vercel.json`, `share/` | Privacy and terms, the missing page, search files, security headers, link previews |
| `keeps.html`, `metacheck.html`, `wazihealth.html` | Personal cases |
| `second-read.html`, `matter-sync.html`, `css/legal.css` | Two personal projects for law firms, designed around Legora |
| `js/both.js` | The diagram on the homepage: business on one side, software on the other, and the projects behind each word |
| `second-read-demo.html`, `matter-sync-demo.html` | Those two demos, one self-contained file each. They are built elsewhere and copied here with a link back added, so add it again after a rebuild |
| `logistics.html`, `healthcare.html`, `real-estate.html`, `internal-platform.html` | Industry templates with invented companies. Scripts are `js/freight.js`, `js/clinic.js`, `js/homes.js` and `js/commons.js`, each with a style file of the same name in `css/`. `js/city.js` and `js/driver.js` are the streets and the driver’s view, and `js/floor.js` is the floor plan |
| `widgets.html`, `widgets.css`, `js/widgets.js` | Small tools. Any block with `data-widget` gets one |
| `js/widgets-more.js` | Eight more tools and the filter, loaded only on `widgets.html` |
| `desk.css`, `js/desk.js`, `js/crew.js` | Delivery Tracker, and its crew of helpers |
| `css/board.css`, `css/ready.css` | Executive Dashboard and Launch Checklist. Each has its own frame and doesn’t use `app.css` |
| `shots/`, `js/real.js` | Screens of the real enterprise apps, captured on invented data with names changed, and phone views of the personal demos for the homepage |
| `styles.css` | Colors, type, header, buttons and the project page layout |
| `home.css` | The homepage only |
| `app.css`, `js/app.js` | The app frame the other demos and the templates share: sidebar, icons, cards, menu, charts, the phone and the 3D boxes (`App.iso`) |
| `css/`, `js/ready.js` and so on | One look and one script for each of those |
| `art/` | The scannable code in Loyalty Cards, the profile photo, and the logos in “Who I’ve worked with”. The logos belong to their owners |
| `js/page.js` | On every page: the menu on small screens, and sections that come in as you scroll |
| `js/hero.js` | The homepage opening. It goes through six products and takes each one’s color |
| `js/home.js`, `js/dial.js` | The five "How I work" steps |
| `js/morph.js` | The block you click grows into the next page's header |
| `js/kit.js` | Helpers shared by the project demos |
| `js/hello.js` | Personal links: `?hi=Sam` greets Sam |
| `fonts/` | Bricolage Grotesque, and Geist for Executive Dashboard. Both are under the SIL Open Font License |

Every case page has the same parts: the demo (then the real screens, for enterprise), the problem, how it works and who does each step, where AI fits, how it’s tested, what it can’t do, and three decisions. The four templates have only the demo, the problem and how I’d fit it to a business. Message Sorter runs a trained model, and the other demos run on fixed rules, all in the browser. Nothing typed is sent or saved.

Each project has one color, set in `styles.css` and used on its block, its card and its page.

All names, orders and requests in the demos are invented, except the contracts in Contract Checker: real public filings from CUAD v1 by The Atticus Project, CC BY 4.0.

Tabs, filters and open pages are kept in the address, so a link or a refresh comes back to them (`App.recall`, `App.remember`).

## The model

It names the topic of a message, out of eight. It isn’t a language model. The messages in `model/` were written for this site. The word lists come from GloVe, through the npm package `wink-embeddings-sg-100d`.

```sh
node model/train.mjs   # about five minutes, never opens the tests
node model/test.mjs    # scores 120 messages it hasn’t seen; --wrong lists the mistakes
```

The final score is 99 of 120. After changing the model because of a mistake in that test, write a new test before quoting a score.

## Before launch

Remove the `noindex` line in every `.html` file.
