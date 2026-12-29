# IS-Slides

Lab slides for the **Software Engineering** course (*Ingegneria del Software*), University of Trento.

Each chapter is a [Marp](https://marp.app) slide deck. The same decks also produce a small website, where you can read each chapter as a page and run its code examples in the browser.

**Website:** https://unitn-software-engineering.github.io/IS-Slides/

## Chapters

| # | Chapter | Runnable in the site |
|---|---|---|
| 00 | [Specification Driven Development](00-SpecificationDrivedDevelopment/) — *Dalla User Story al codice* (in Italian) | — |
| 01 | [Git – Versioning and Collaboration](01-Git/) | Git terminal, Learn Git Branching |
| 02 | [Git workflows and GitHub flow](02-GitWorkflows/) | Learn Git Branching |
| 03 | [Intro to Web 2.0 and RESTful Web APIs](03-RESTfulWebAPIs/) | — |
| 04 | [Designing and documenting APIs with OpenAPI](04-OpenAPI/) | Swagger UI |
| 05 | [Web 2.0, JavaScript and Node.js](05-Javascript/) | JavaScript in the browser, Node.js on StackBlitz |
| 06 | [Implementing Web APIs with Express.js](06-Express/) | Express projects on StackBlitz |
| 07 | [MongoDB and Mongoose](07-MongoDB/) | commands to run it locally |
| 08 | [Authentication](08-Authentication/) | JWT example on StackBlitz |
| 09 | [Frontend](09-Frontend/) | HTML, CSS, Tailwind, Vue in the browser |
| 10 | [Deploying](10-Deploy/) | — |
| 11 | [Testing](11-Testing/) | Jest on StackBlitz |
| 12 | [Continuous Integration & Deployment with GitHub Actions](12-GitHubActions/) | — |

The running example throughout the course is **EasyLib**: https://github.com/unitn-software-engineering/EasyLib

## Repository layout

```
NN-Name/
├── README.md     # the Marp deck (front matter with `marp: true`)
├── *.png, img/   # images used by the deck
└── …             # example projects used in the lab (e.g. 06-Express/myproject)
site/             # the website (Astro + Starlight + Svelte), generated from the decks
AGENTS.md         # conventions for editing the decks and the site
```

## Slides

Open a deck in VS Code with the [Marp extension](https://marketplace.visualstudio.com/items?itemName=marp-team.marp-vscode) to preview it, or export it with [marp-cli](https://github.com/marp-team/marp-cli):

```bash
npx @marp-team/marp-cli --no-stdin --allow-local-files 01-Git/README.md --pdf
```

PDFs are not versioned. The site also publishes every deck as HTML slides (the "Slides" link at the top of each chapter).

## Website

```bash
cd site
npm install
npm run dev      # http://localhost:4321/IS-Slides/
npm run build    # static site in site/dist
```

The site is built with [open-codelab](https://github.com/marcorobol/open-codelab), the engine shared by the course sites, and configured in `site/open-codelab.config.mjs`: it converts every `NN-Name/README.md` into a page and exports its slides. `npm run dev` regenerates a chapter whenever a file in its folder changes.

Lessons read like a presentation: each slide is a box at least one screen tall, the ← / → keys move from one slide to the next, and the wheel and the trackpad scroll the page freely. The URL follows the slide in view (`#slide-N`), so a copied link opens that slide. Each slide in the site has a small bar with its number, a link to the same slide in the HTML deck, and an **edit on GitHub** link that opens the slide's lines in the `.md` file; GitHub's pencil icon edits it. The "Edit page" link at the bottom opens the GitHub editor on the chapter's `README.md`. With `npm run dev`, each slide also has an **open in VS Code** link (`vscode://file/…:line`) that opens the local `.md` file at that slide.

On every push to `main`, the workflow [`.github/workflows/site.yml`](.github/workflows/site.yml) builds the site and publishes it to GitHub Pages (*Settings → Pages → Source: GitHub Actions*).

### Making code runnable

A comment just before a code block makes it interactive in the site. Marp doesn't show these comments on the slides; they only end up in the presenter notes.

| Marker | Effect |
|---|---|
| `<!-- run: browser -->` | runs JavaScript or HTML in the page (sandboxed iframe), with console output |
| `<!-- run: browser file=09-Frontend/Fetch/fetch.html -->` | runs an HTML file from the repo (no code block needed) |
| `<!-- run: openapi -->` | renders an OpenAPI YAML with Swagger UI |
| `<!-- run: node -->` | runs the block with Node.js on StackBlitz; dependencies are detected from `require`/`import` |
| `<!-- run: stackblitz path=06-Express/myproject -->` | opens a whole project folder on StackBlitz (`start="…"` overrides the start script) |
| `<!-- run: local env=DB_URL -->` | shows the commands to run it on your machine (e.g. MongoDB); `note="…"` adds a note |
| `<!-- run: git -->` | Git terminal in the browser (isomorphic-git); before a code block, adds "Run these commands" |
| `<!-- run: gitviz command="git commit; git checkout -b feature" -->` | embeds [Learn Git Branching](https://learngitbranching.js.org) |

Limitations:
- **StackBlitz embeds:** they run only in Chromium-based browsers (Chrome, Edge, Brave). The page also needs cross-origin isolation headers. `npm run dev` sends them on the pages that need them. GitHub Pages can't set custom headers, so there a service worker (`site/public/coi-sw.js`) adds them, and the first visit to such a page reloads it once. Where the page can't be isolated (e.g. Safari), "Run here" opens the project on StackBlitz in a new tab.
- **Git terminal:** it doesn't support `rebase` or any command that talks to a remote (`clone`, `pull`, `push`, `fetch`).
- **Learn Git Branching:** commands can't be pre-loaded, so the visualiser shows the starting commands for students to paste in.

See [`AGENTS.md`](AGENTS.md) for the full conventions (in Italian).

## License

- **Slides, text and original images:** [CC BY 4.0](LICENSE-content). You may reuse and adapt them with attribution.
- **Code** (`site/`, the example projects and the code snippets): [MIT](LICENSE).
- **Third-party images and figures** keep their original licenses and are credited in the slides.

## Author

Marco Robol — University of Trento
