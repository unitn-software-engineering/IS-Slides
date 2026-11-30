---
theme: default
_class: lead
style: |
  section {
    font-size: 25px;
  }
  section.small {
    font-size: 22px;
    line-height: 1.3;
  }
  section.small pre, section.small pre > code {
    font-size: 17px !important;
    line-height: 1.3 !important;
  }
  section.code {
    font-size: 22px;
  }
  section.code pre, section.code pre > code {
    font-size: 15px !important;
    line-height: 1.25 !important;
  }
  section.section {
    justify-content: center;
    text-align: center;
  }
paginate: true
backgroundColor: #fff
marp: true
backgroundImage: url('https://marp.app/assets/hero-background.svg')
header: 'Specification Driven Development – Recap'
footer: 'Software Engineering - 2026/2027, Trento - Marco Robol'
---

# **Il percorso del progetto**

Dalla prima versione ridotta al D1 e al D2 finali, settimana per settimana

*Software Engineering - Lab*

#### Marco Robol - marco.robol@unitn.it

---

# 🎯 Il messaggio

Il **D1** e il **D2** sono la **consegna finale**: la fotografia del sistema come lo avete costruito.

**Non** sono il punto di partenza.

```
vista ridotta ──► sprint 1 ──► sprint 2 ──► … ──► D1 / D2 consegnati
   (v0)          US-01, US-02   US-03            (fotografia finale)
     ▲               │             │
     └───────────────┴─────────────┘
       ogni US migliora requisiti, diagrammi e contratto API
```

- Si parte da un'analisi **superficiale**, e va bene così
- I dettagli si scoprono **implementando** le User Story
- A ogni US si aggiornano requisiti, **component diagram**, **class diagram** e **`oas3.yaml`**

---

<!-- _class: small -->

# 🔍 Da dove si parte: la vista ridotta

Prima del primo sprint non serve sapere tutto. Serve abbastanza per scegliere le **prime US**.

| Artefatto | Versione iniziale (v0) | Alla consegna |
|---|---|---|
| **RF / RNF** | I principali, una riga ciascuno | Completi, RNF misurabili |
| **Use Case** | Nomi e attori | Flussi, «include», «extend» |
| **User Story** | Backlog: solo le prime con AC | Tutte quelle realizzate, con AC |
| **Component diagram** | 3–4 blocchi | Componenti e interfacce reali |
| **Class diagram** | Le entità principali | Attributi e relazioni dei modelli |
| **`oas3.yaml`** | Assente o solo la prima US | Tutti gli endpoint implementati |

> Una v0 superficiale non è un errore. Lo è una v0 **mai aggiornata**.

---

<!-- _class: small -->

# 🔁 Ogni US migliora gli artefatti

```
User Story ──► requisiti ──► diagrammi ──► oas3.yaml ──► test e codice ──► PR
              (RF, UC, AC)  (componenti,   (prima del
                             classi)        codice)
```

Le modifiche agli artefatti entrano **nella stessa PR** della US. Per questo vanno nella **DoD**:

```markdown
## Definition of Done – artefatti
- [ ] RF, UC e AC toccati dalla US aggiornati in docs/requirements.md
- [ ] Component diagram aggiornato se la US aggiunge un componente o un'interfaccia
- [ ] Class diagram aggiornato se la US cambia il modello dati
- [ ] oas3.yaml aggiornato prima del codice e coerente con le route
```

In review si controlla anche questo: **il diagramma dice la stessa cosa del codice?**

---

<!-- _class: code -->

# 📈 EasyLib: come crescono gli artefatti

```
Sprint 1 · US-01 Ricerca libri (RF3, UC-03)
  classi       Book (title, author, isbn, available)
  componenti   API Catalogo ── MongoDB
  oas3.yaml    GET /api/v1/books

Sprint 1 · US-02 Login operatore (RF1)
  classi       + Operator (email, password)
  componenti   + Autenticazione (tokenChecker)
  oas3.yaml    + POST /api/v1/authentications, GET /api/v1/operators/me

Sprint 2 · US-03 Registrazione prestito (RF4, UC-04)
  classi       + Booklending: utente, Book, data di inizio, data prevista di restituzione
  componenti   + API Prestiti ── usa Autenticazione e Catalogo
  oas3.yaml    + POST /api/v1/booklendings

Sprint 3 · US-04 Registrazione restituzione (RF4, UC-05)
  classi       Booklending: + status, + return_date
  oas3.yaml    + PATCH /api/v1/booklendings/{id}
  requisiti    concern su RF1 (ruoli) → nuova US nel backlog
```

Nessuno di questi dettagli era nella v0: sono emersi **sprint dopo sprint**.

---

<!-- _class: section -->

# 🗓️ Il corso, settimana per settimana

Cosa si impara in aula e cosa cambia nel progetto

---

<!-- _class: small -->

# 💡 Settimane 1–4: l'idea

| Sett. | In aula | Nel progetto |
|---|---|---|
| **1** · 14–16 set | Introduzione, modelli e processi, Spec-Driven Development | Gruppi da 3 |
| **2** · 21–23 set | Design Thinking, linguaggi di modellazione, RF e RNF | Idea, primo pitch |
| **3** · 29–30 set | Git e GitHub, prova del pitch | Repository del gruppo |
| **4** · 5–7 ott | Pitch al Comune, consolidamento | Idea rivista sul feedback |

Alla fine della settimana 4 avete un'**idea** e un **repository**, non ancora dei requisiti.

---

<!-- _class: small -->

# 🌱 Settimane 5–9: vista ridotta e primi sprint

| Sett. | In aula | Nel progetto |
|---|---|---|
| **5** · 12–14 ott | D1: RF, RNF, Use Case; User Story; sequence e activity diagram | **D1 v0**: RF e UC principali, backlog iniziale |
| **6** · 19–21 ott | Dalle US al codice: OpenCode, Sprint 1 US-01; Kanban | Setup del repo, DoR e DoD, prima US, prima PR |
| **7** · 26–28 ott | US-02: Issue e TDD; REST, OpenAPI, JavaScript, Express | Issue e milestone, test dagli AC, primo `oas3.yaml` |
| **8** · 2–4 nov | Il contesto nel repo; architettura e componenti; LLM e agenti | `requirements.md`, `AGENTS.md`, `specs/`; component diagram v1 |
| **9** · 9–11 nov | Agents for Coding; WP1 Agentic Engineering; presentazione D2 | **Scadenza D1** |

Alla scadenza il D1 è **coerente con quello che gli sprint hanno scoperto**, non con la v0.

---

<!-- _class: small -->

# 🏗️ Settimane 10–14: progettazione e qualità

| Sett. | In aula | Nel progetto |
|---|---|---|
| **10** · 16–18 nov | Diagramma delle classi; supporto ai progetti | Class diagram dai modelli già nel codice |
| **11** · 23–25 nov | WP2 e WP3 Agentic Engineering | Più US in parallelo, diagrammi aggiornati a ogni PR |
| **12** · 30 nov–2 dic | Deploy backend, frontend (HTML, CSS, Vue.js); testing blackbox e whitebox, Jest | Frontend delle US, test automatici dagli AC |
| **13** · 9 dic | Deploy frontend, CI/CD | Test in CI su ogni PR |
| **14** · 14–16 dic | Business plan; presentazione D4, competizione video per il Comune; Q&A | **D2**: componenti, classi e `oas3.yaml` allineati al codice |

---

<!-- _class: small -->

# 🤖 Migliorano anche le interazioni con l'agente

Ogni tecnologia che imparate diventa un **vincolo** o un **controllo** in più nel lavoro con OpenCode.

```
Sett.  Cosa imparate              Come cambia il lavoro con l'agente
6      prompt per task            un task per prompt, vincoli espliciti, leggi il diff
7      Issue, AC, TDD             l'agente ha un obiettivo verificabile: test verdi
7      REST e OpenAPI             l'agente estende oas3.yaml prima del codice
8      contesto nel repo          AGENTS.md e docs/requirements.md: niente più copia-incolla
8      spec-driven                intent → spec → oas3 → plan, con un gate per artefatto
8–10   componenti e classi        i diagrammi entrano nel contesto dell'agente
9–11   Agentic Engineering        agenti specialistici, gate umani espliciti
12     Jest                       gli AC diventano test automatici
13     CI/CD                      la pipeline verifica ogni PR dell'agente
```

> Gli stessi passi della settimana 6, con più contesto e più controlli.

---

<!-- _class: small -->

# 📝 Il D1 racconta anche il processo

Il D1 include una sezione sul **processo di sviluppo** seguito dal gruppo:

- Suddivisione in **sprint**
- Selezione e prioritizzazione delle **User Story**
- Distribuzione delle attività tra i membri
- Gestione e revisione del **backlog**
- Risultati di ogni sprint
- Modifiche rispetto alla pianificazione iniziale

Le prove sono già nel repo: **milestone**, **Issue**, **PR**, review e storico dei commit.

---

# ⚠️ Errori da evitare

- Scrivere il D1 **tutto prima** del codice, poi non toccarlo più
- Disegnare i diagrammi **una volta** e lasciarli divergere dal codice
- Generare `oas3.yaml` **a fine progetto** dal codice esistente
- Inventare RF, UC o AC per "riempire" il documento
- Aggiornare gli artefatti **fuori** dalla PR della US

---

# 🏁 Riepilogo

- **v0**: vista ridotta, analisi superficiale, solo le prime US dettagliate
- **Ogni US**: aggiorna requisiti, component diagram, class diagram e `oas3.yaml` nella stessa PR
- **Ogni settimana**: una tecnologia in più, un controllo in più sull'agente
- **D1 e D2**: la fotografia finale di quello che avete costruito

> Si consegna la fotografia finale, ma si **parte** da uno schizzo.
