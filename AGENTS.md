# AGENTS.md — IS-Slides

Slide del laboratorio di **Ingegneria del Software** (Università di Trento, Marco Robol).
Ogni capitolo è una cartella `NN-Nome/` con un deck **Marp** in `README.md`.

## Struttura

```
NN-Nome/
├── README.md        # deck Marp (front matter con marp: true)
├── NN-Nome.pdf      # export, NON versionato (*.pdf in .gitignore)
├── img/ o *.png     # immagini usate dal deck
└── package.json     # solo dove presente: script "build" per il PDF
```

- `00-SpecificationDrivedDevelopment/` — Specification Driven Development / AI-native SDLC
  - `AI-Native SDLC.md` — documento sorgente (non allineato all'ultima versione del deck)
  - `riferimenti/` — trascrizioni Markdown delle lezioni 6–8 di P. Giorgini (Use Case, Agile, User Story, esercizio completo); `riferimenti/tmp/` contiene i PDF originali (non versionati)
  - `img/` — screenshot delle lezioni 6–8 usati nel deck
- `01-Git/` … `12-GitHubActions/` — capitoli tecnici (Git, REST, OpenAPI, JS, Express, MongoDB, auth, frontend, deploy, testing, CI)

## Lingua

- Capitolo **00**: italiano.
- Capitoli **01–12**: inglese.
- Commit: italiano, come lo storico del repo.

## Convenzioni Marp

- Front matter: `marp: true`, `theme: default`, `paginate: true`, `header`, `footer`.
- Codice: font più piccolo nello `style:` di ogni deck (16px, `line-height` 1.25). Non usare il vecchio trucco di allungare le righe con spazi e `//` vuoti per far rimpicciolire il codice a Marp.
- Classi di slide definite nello `style:` di ogni deck (`small` e `code`; il capitolo 00 ha valori propri e anche `section`):
  - `<!-- _class: section -->` slide di sezione (centrata, solo capitolo 00)
  - `<!-- _class: small -->` testo più piccolo
  - `<!-- _class: code -->` per slide con blocchi di codice lunghi
- Screenshot a pagina intera: `![bg 88%](img/…)` con `<!-- _header: '' -->`, `<!-- _paginate: false -->`.
- Materiale dalle lezioni del corso: citare sempre la fonte nel piè di pagina, es.
  `<!-- _footer: 'Fonte: P. Giorgini, Ingegneria del Software 2026, lez. 8 p.23' -->`.
- Tabelle e schede (backlog, US, Issue, PR, prompt) preferibilmente in blocchi di codice Markdown, su una colonna.
- Icone emoji nei titoli delle slide; non nel testo.

## Build e verifica

```bash
cd 00-SpecificationDrivedDevelopment
npm install            # prima volta
npm run build          # → 00-SpecificationDrivedDevelopment.pdf
```

Per controllare il layout, esportare le slide come immagini e guardare quelle modificate:

```bash
npx marp --no-stdin --allow-local-files README.md --images png -o /tmp/slides/s.png
```

- `--no-stdin` è necessario: senza, marp-cli resta in attesa dell'input e non termina.
- `--allow-local-files` è necessario per includere le immagini di `img/` nel PDF.
- Dopo ogni modifica verificare che nessuna slide sfori il piè di pagina; se sfora: classe `small`/`code`, testo più corto, o dividere la slide.

## Capitolo 00 — modello didattico (da mantenere coerente)

- **Progetto:** EasyLib. Backlog: US-01 Ricerca libri (RF3, UC-03), US-02 Login operatore (RF1),
  US-03 Registrazione prestito (RF4, UC-04), US-04 Registrazione restituzione (RF4, UC-05).
- **Requisiti:** derivano dal D1 e dalle lezioni 6–8 (`riferimenti/`); non inventare RF, UC o AC.
- **AC:** ID `AC-USxx-yy`, frase dichiarativa + scenario Given-When-Then a livello utente; gli scenari HTTP stanno nei test (Lezione 1) o in `spec.md` (Lezione 2).
- **Prima dello sprint:** ruoli (docente = stakeholder, studente = PO a rotazione), Product Backlog dal D1, setup del repo, DoR e DoD.
- **Lezione 1 (un solo sprint):** refinement → Sprint Planning → Sprint Backlog;
  US-01 code first senza Issue; US-02 test first con Issue e milestone;
  PR, review e merge dopo ogni US; demo e retrospective a fine sprint.
- **Lezione 2:** US-04 con OpenCode; passo 0 porta il contesto nel repo (`docs/requirements.md`, `AGENTS.md`), poi `intent.md` → `spec.md` → `oas3.yaml` → `plan.md`.
- **Prompt OpenCode nelle slide:** uno per task, con vincoli espliciti ("solo questo task", "non scrivere test", "non aggiungere dipendenze").
- Mostrare solo comandi e opzioni che esistono davvero: niente CLI o flag inventati.

## Sito (`site/`)

Mini-sito Astro + Starlight + Svelte generato dai deck con [open-codelab](https://github.com/marcorobol/open-codelab), il motore comune dei siti dei corsi: `cd site && npm run dev` (o `npm run build`). Le opzioni di questo corso sono in `site/open-codelab.config.mjs`; per cambiare il funzionamento del sito, lavorare in open-codelab e poi aggiornare la versione usata da `site/package.json`.
open-codelab converte ogni `NN-Nome/README.md` in `src/content/docs/` ed esporta le slide HTML in `public/slides/` (entrambi generati, non versionati). Deploy su GitHub Pages con `.github/workflows/site.yml`.

Ogni slide diventa un riquadro alto quanto lo schermo (modalità presentazione: le frecce passano alla slide successiva; rotella e trackpad scorrono liberi, senza script né scroll-snap (che riporterebbe indietro i piccoli scatti della rotella); l'URL segue la slide corrente, `#slide-N`); il primo `#` del deck diventa il titolo dentro la prima slide, con i link a lezioni, slide e sorgente. Le dimensioni Marp delle immagini (`w:`, `h:`, `width:`, `height:`, `bg N%`) valgono anche sul sito, in proporzione alla larghezza della slide (N/1140): usarle invece di HTML o CSS per ridimensionare.

Blocchi di codice eseguibili: un commento subito prima del blocco, invisibile nelle slide (finisce nelle note del relatore):
- `<!-- run: browser -->` — JS o HTML eseguito nella pagina, in un iframe sandbox;
- `<!-- run: node files=05-Javascript/file.txt -->` — file singolo su StackBlitz (Node nel browser), dipendenze rilevate da `require`/`import`;
- `<!-- run: stackblitz path=06-Express/myproject -->` — cartella intera su StackBlitz (senza blocco di codice); `start="jest someModule"` sostituisce lo script di avvio; senza `package.json` diventa un sito statico;
- `<!-- run: browser file=09-Frontend/Fetch/fetch.html -->` — file HTML del repo nell'iframe, con i `<script src>` locali incorporati (senza blocco di codice);
- `<!-- run: openapi -->` — YAML OpenAPI renderizzato con Swagger UI; ai frammenti viene aggiunta un'intestazione minima;
- `<!-- run: local env=DB_URL -->` — nessuna esecuzione: comandi da copiare per eseguirlo in locale (es. MongoDB, che dal browser non è raggiungibile); `env=` aggiunge il file `.env`, `note="…"` una nota sotto i comandi.
- `<!-- run: git -->` — terminale Git nel browser (isomorphic-git, repository in IndexedDB, uno per terminale); prima di un blocco di codice, le sue righe di comando diventano "Run these commands". Non disponibili: rebase, clone, pull, push, fetch, remote;
- `<!-- run: gitviz command="git commit; git checkout -b feature" -->` — Learn Git Branching in un iframe; `command` è mostrato da incollare nel visualizzatore (il sito ospitato non accetta comandi precaricati via URL).

Gli embed StackBlitz (`node`, `stackblitz`) funzionano solo in browser Chromium e solo se la pagina è cross-origin isolated: `astro dev` invia `COOP: same-origin` e `COEP: credentialless` solo sulle pagine con StackBlitz (lista in `src/generated/isolated-pages.json`), perché sulle altre bloccherebbe iframe come Learn Git Branching. GitHub Pages non permette header personalizzati: lì li aggiunge il service worker `coi-sw.js` (generato in `public/`), registrato solo da quelle pagine (con la pagina come scope) da uno script nel `head:` del front matter generato da open-codelab; la prima visita ricarica la pagina una volta. Dove la pagina non è isolata (es. Safari), "Run here" apre il progetto su StackBlitz in una nuova scheda.

Marcare solo blocchi autosufficienti (nessuna variabile definita in altre slide). Nel browser non esistono `fs`, `process.nextTick`, `setImmediate`: per quelli usare `node`.

## Git

- Non fare commit o push senza richiesta esplicita.
- Il push via HTTPS può fallire con `HTTP 400` per commit con immagini: `git config http.postBuffer 524288000`.
