// Converts the Marp decks (NN-Name/README.md) into Starlight pages and
// exports each deck as HTML slides. The decks stay the single source:
// everything written here is generated and git-ignored.
//
//   src/content/docs/<nn-name>.md         reading page (one file per chapter: a flat sidebar)
//   src/content/docs/<nn-name>/           its images
//   public/slides/<NN-Name>/index.html    Marp HTML export (+ images)
//   src/generated/isolated-pages.json     pages that need cross-origin isolation (StackBlitz)
//
// Code blocks become interactive when preceded by a marker comment,
// invisible to Marp:
//   <!-- run: browser -->                    JS/HTML in a sandboxed iframe
//   <!-- run: node files=05-Javascript/file.txt -->   single file on StackBlitz
//   <!-- run: stackblitz path=06-Express/myproject --> whole folder on StackBlitz (no code block)
//        options: open=file.js  start="jest someModule" (command run on load)
//   <!-- run: browser file=09-Frontend/Fetch/fetch.html --> a repo HTML file in the iframe (no code block)
//   <!-- run: openapi -->                    YAML rendered with Swagger UI (fragments get a minimal header)
//   <!-- run: local env=DB_URL -->           commands to run it on your machine (e.g. MongoDB)
//   <!-- run: git -->                         Git terminal (isomorphic-git); before a code block,
//                                            its command lines become "Run these commands"
//   <!-- run: gitviz command="git commit; git branch x" --> Learn Git Branching visualizer

import { execFile } from 'node:child_process';
import { watch } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { AUTHOR, BASE, REPO } from '../site.config.mjs';

const run = promisify(execFile);
const SITE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(SITE_DIR, '..');
const OUT_DOCS = path.join(SITE_DIR, 'src/content/docs');
const OUT_SLIDES = path.join(SITE_DIR, 'public/slides');
const MARP = path.join(SITE_DIR, 'node_modules/.bin/marp');
export const ISOLATED_PAGES = path.join(SITE_DIR, 'src/generated/isolated-pages.json');

const IMAGE_EXT = /\.(png|jpe?g|gif|svg|webp)$/i;
const SKIP_DIRS = new Set(['node_modules', '.git', 'tmp', 'dist', 'coverage']);
const SKIP_FILES = new Set(['.DS_Store', 'package-lock.json']);
const BINARY_EXT = /\.(png|jpe?g|gif|svg|webp|ico|pdf|zip|gz|woff2?|ttf|eot|mp4|mp3)$/i;
const MARP_IMAGE_KEYWORD =
  /^(bg|fit|contain|cover|auto|left|right|vertical|\d+%|(w|h|width|height|left|right):\S+|(blur|brightness|contrast|drop-shadow|grayscale|hue-rotate|invert|opacity|saturate|sepia)(:\S*)?)$/;

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const exists = (p) => fs.access(p).then(() => true, () => false);
const warn = (...a) => console.warn('  ⚠', ...a);

async function walk(dir, rel = '') {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name) || SKIP_FILES.has(e.name)) continue;
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...(await walk(path.join(dir, e.name), r)));
    else out.push(r);
  }
  return out;
}

/** Text files of a folder, for StackBlitz ({ "index.js": "..." }). */
async function projectFiles(relDir) {
  const dir = path.join(ROOT, relDir);
  const files = {};
  for (const f of await walk(dir)) {
    if (BINARY_EXT.test(f)) { warn(`${relDir}/${f}: binary file not sent to StackBlitz`); continue; }
    const content = await fs.readFile(path.join(dir, f), 'utf8');
    if (content.length > 200_000) { warn(`${relDir}/${f}: too large, skipped`); continue; }
    files[f] = content;
  }
  return files;
}

function parseMarker(spec) {
  const type = spec.trim().split(/\s+/)[0];
  const opts = {};
  for (const [, k, q, v] of spec.matchAll(/(\w+)=(?:"([^"]*)"|(\S+))/g)) opts[k] = q ?? v;
  return { type, opts };
}

/** A repo HTML file with its local <script src> / stylesheet links inlined. */
async function inlinedHtml(relFile) {
  const dir = path.dirname(path.join(ROOT, relFile));
  let html = await fs.readFile(path.join(ROOT, relFile), 'utf8');
  const local = (u) => !/^(https?:)?\/\//.test(u);
  for (const m of [...html.matchAll(/<script\s+src="([^"]+)"\s*><\/script>/g)]) {
    if (!local(m[1])) continue;
    const js = await fs.readFile(path.join(dir, m[1]), 'utf8');
    html = html.replace(m[0], () => `<script>\n${js}\n</script>`);
  }
  for (const m of [...html.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"\s*\/?>/g)]) {
    if (!local(m[1])) continue;
    const css = await fs.readFile(path.join(dir, m[1]), 'utf8');
    html = html.replace(m[0], () => `<style>\n${css}\n</style>`);
  }
  return html;
}

function runnableDiv(attrs) {
  const a = Object.entries(attrs)
    .filter(([, v]) => v != null && v !== '')
    .map(([k, v]) => `data-${k}="${String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`)
    .join(' ');
  return `<div class="runnable" ${a}></div>`;
}

/**
 * Marp image sizes (`w:400`, `h:300px`, `width:50%`, `bg 88%`…) as a size on the site,
 * proportional to the slide: on a 1280px slide the content is about 1140px wide, so
 * 400px become 400/1140 of the slide box width (cqw units, see custom.css).
 * The Markdown image stays as it is (Astro optimises it), wrapped in a sized span.
 */
function sizeImage(tokens, md) {
  const slide = (v) => {
    const [, n, unit] = v.match(/^([\d.]+)(px|%)?$/) ?? [];
    if (!n) return null;
    return unit === '%' ? `${n}%` : `calc(${n} * 100cqw / 1140)`;
  };
  let width = null;
  let height = null;
  for (const t of tokens) {
    const kv = t.match(/^(w|width|h|height):(.+)$/);
    if (kv) {
      if (kv[1][0] === 'w') width = slide(kv[2]);
      else height = slide(kv[2]);
    } else if (/^\d+%$/.test(t) && tokens.includes('bg')) width = t; // bg 88%
  }
  if (height) return `<span class="mimg mimg-h" style="--h:${height}">${md}</span>`;
  if (width) return `<span class="mimg" style="width:${width}">${md}</span>`;
  return md;
}

const attr = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** A line of Markdown as short plain text (for slide titles in the timeline). */
function plainText(line) {
  const t = line
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')          // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')        // links
    .replace(/<[^>]+>/g, '')                       // html
    .replace(/^\s*(>\s*)*([-*+]|\d+\.)?\s*/, '')   // quote / list markers
    .replace(/[*_`]/g, '')
    .trim();
  return t.length > 60 ? t.slice(0, 57).trimEnd() + '…' : t;
}

const cleanHeading = (s) => s.replace(/[*_`]/g, '').replace(/<[^>]+>/g, '').trim();

async function convertDeck(dirName, source, outDir, readme) {
  const deckDir = path.join(ROOT, dirName);
  const num = dirName.slice(0, 2);
  // drop the Marp front matter
  let body = source.replace(/\r\n/g, '\n');
  let offset = 0; // lines of front matter, to map page lines back to the .md file
  if (body.startsWith('---')) {
    const end = body.indexOf('\n---', 3);
    if (end > 0) {
      const cut = body.indexOf('\n', end + 1) + 1;
      offset = body.slice(0, cut).split('\n').length - 1;
      body = body.slice(cut);
    }
  }
  // one bar per slide: number, link to the HTML slide, link to its lines on GitHub
  const slides = [{ outIdx: 0, start: offset + 1, content: false }];
  const blob = `https://github.com/${REPO}/blob/main/${dirName}/${readme}`;

  const lines = body.split('\n');
  const out = [];
  let title = null;
  let lastHeading = '';
  let fence = null;          // { char, len, lang, start, run }
  let inComment = false;
  let pendingRun = null;
  let gitTerminals = 0;
  const slug = dirName.toLowerCase();
  // each Git terminal keeps its own repository in the browser (IndexedDB), named by this id
  const gitTerminal = (extra = {}) => runnableDiv({ run: 'git', id: `${slug}-${++gitTerminals}`, title: `${num} · ${lastHeading}`, ...extra });
  const copied = new Map();

  const rewriteImages = async (line) => {
    const re = /!\[([^\]]*)\]\(([^)\s]+)((?:\s+"[^"]*")?)\)/g;
    let result = '';
    let last = 0;
    for (const m of line.matchAll(re)) {
      result += line.slice(last, m.index);
      last = m.index + m[0].length;
      const tokens = m[1].split(/\s+/).filter(Boolean);
      const alt = tokens.filter((t) => !MARP_IMAGE_KEYWORD.test(t)).join(' ');
      const sized = (md) => sizeImage(tokens, md);
      const url = m[2];
      if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) { result += sized(`![${alt}](${url})`); continue; }
      const abs = path.resolve(deckDir, decodeURI(url));
      if (!(await exists(abs))) { warn(`${dirName}: missing image ${url}`); continue; }
      let name = copied.get(abs);
      if (!name) {
        name = path.relative(deckDir, abs).replace(/\.\.\//g, 'up_').replace(/[\/\s]/g, '_');
        await fs.copyFile(abs, path.join(outDir, name));
        copied.set(abs, name);
      }
      result += sized(`![${alt}](./${path.basename(outDir)}/${encodeURI(name)})`);
    }
    return result + line.slice(last);
  };

  for (const [i, line] of lines.entries()) {
    const srcLine = offset + i + 1;
    if (!fence && !inComment && line.trim() && !/^-{3,}\s*$/.test(line) && !/^\s*<!--.*-->\s*$/.test(line)) {
      const slide = slides[slides.length - 1];
      slide.content = true;
      slide.firstLine ??= srcLine; // where the "open in VS Code" link lands
      // fallback title for the timeline: the first line of text of a slide without headings
      if (!slide.text && !/^\s*(#|`{3}|~{3}|<)/.test(line)) slide.text = plainText(line);
    }
    // ---- inside a code fence
    if (fence) {
      const t = line.replace(/^\s*(>\s?)*/, '').trim(); // fences may sit in a blockquote
      const closes = t.length >= fence.len && t === fence.char.repeat(t.length);
      if (!closes) {
        // Marp trick: spaces and an empty `//` at the end of a line widen the block so that
        // Marp shrinks its font; on the site it only adds horizontal scrolling
        const clean = line.replace(/\s{4,}\/\/\s*$/, '').replace(/^(\s*>)\s*\/\/\s*$/, '$1');
        fence.code.push(clean);
        out.push(clean);
        continue;
      }
      out.push(line);
      if (fence.run) {
        const { type, opts } = fence.run;
        const code = fence.code.join('\n');
        const attrs = type === 'git'
          ? null
          : { run: type, lang: fence.lang, code: b64(code), title: `${num} · ${lastHeading}`, env: opts.env };
        if (!attrs) { out.push('', gitTerminal({ code: b64(code) }), ''); fence = null; continue; }
        if (opts.files) {
          const extra = {};
          for (const f of opts.files.split(',')) extra[path.basename(f)] = await fs.readFile(path.join(ROOT, f), 'utf8');
          attrs.files = b64(JSON.stringify(extra));
        }
        // blank line after: an HTML block would otherwise swallow the next line (e.g. a `>` quote)
        out.push('', runnableDiv(attrs), '');
      }
      fence = null;
      continue;
    }

    // ---- inside a multi-line HTML comment
    if (inComment) { out.push(line); if (line.includes('-->')) inComment = false; continue; }

    const marker = line.match(/^\s*<!--\s*run:\s*(.*?)\s*-->\s*$/);
    if (marker) {
      const m = parseMarker(marker[1]);
      if (m.type === 'gitviz') {
        // Learn Git Branching, with optional commands to set up the graph
        out.push('', runnableDiv({ run: 'gitviz', title: `${num} · ${lastHeading}`, command: m.opts.command }), '');
      } else if (m.type === 'stackblitz') {
        if (!m.opts.path) { warn(`${dirName}: stackblitz marker without path=`); continue; }
        const files = await projectFiles(m.opts.path);
        out.push('', runnableDiv({
          run: 'stackblitz', title: `${num} · ${m.opts.path.split('/').pop()}`,
          path: m.opts.path, open: m.opts.open, start: m.opts.start, files: b64(JSON.stringify(files)),
        }), '');
      } else if (m.type === 'browser' && m.opts.file) {
        const ext = path.extname(m.opts.file).slice(1);
        const code = ext === 'html' ? await inlinedHtml(m.opts.file) : await fs.readFile(path.join(ROOT, m.opts.file), 'utf8');
        out.push('', runnableDiv({
          run: 'browser', lang: ext === 'js' ? 'javascript' : ext, code: b64(code),
          title: `${num} · ${path.basename(m.opts.file)}`, path: m.opts.file,
        }), '');
      } else {
        pendingRun = m;
      }
      continue;
    }

    // fences may also open in a blockquote ("> ```") or a list item ("3. ```")
    const fenceOpen = line.match(/^\s*(?:>\s?)*(?:(?:\d+\.|[-*+])\s+)?(`{3,}|~{3,})\s*([\w+-]*)/);
    if (fenceOpen) {
      fence = { char: fenceOpen[1][0], len: fenceOpen[1].length, lang: fenceOpen[2] || 'text', code: [], run: pendingRun };
      pendingRun = null;
      out.push(line);
      continue;
    }
    if (pendingRun && line.trim()) {
      // a Git terminal can stand alone; other runners need a code block
      if (pendingRun.type === 'git') out.push('', gitTerminal(), '');
      else warn(`${dirName}: run marker not followed by a code block`);
      pendingRun = null;
    }

    if (line.includes('<!--') && !line.slice(line.indexOf('<!--')).includes('-->')) {
      inComment = true; out.push(line); continue;
    }
    if (/^\s*<style\b[^>]*>.*<\/style>\s*$/.test(line)) continue; // Marp per-slide styles

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const text = cleanHeading(heading[2]);
      if (!title && heading[1] === '#') {
        title = text;
        // shown inside the first slide box (Starlight's page title is hidden on lessons)
        out.push(`<p class="deck-title">${attr(text)}</p>`, '');
        out.push(`[← All lessons](${BASE}/) · [Slides](${BASE}/slides/${dirName}/index.html) · [Source on GitHub](https://github.com/${REPO}/tree/main/${dirName})`, '');
        continue;
      }
      // title slide: author, course… are layout, not sections: bold text, out of the table of contents
      if (slides.length === 1) { out.push(`**${heading[2].replace(/\*\*/g, '')}**`); continue; }
      lastHeading = text;
      const slide = slides[slides.length - 1];
      if (!slide.title) { slide.title = text; slide.level = Math.min(heading[1].length, 3); }
      out.push((heading[1].length < 6 ? '#' : '') + line);
      continue;
    }

    if (/^-{3,}\s*$/.test(line)) {
      if (out.length && out[out.length - 1].trim() !== '') out.push('');
      out.push('---');
      slides[slides.length - 1].end = srcLine - 1;
      slides.push({ outIdx: out.length, start: srcLine + 1, content: false });
      continue;
    }

    out.push(line.includes('![') ? await rewriteImages(line) : line);
  }
  slides[slides.length - 1].end = offset + lines.length;

  // outline level of each slide (1 = `#`, 2 = `##`, 3 = deeper), as in a table of contents;
  // the title slide is 1, slides without headings stay at the level of the previous one
  let level = 1;
  // a level is never more than one below the previous slide (a `###` right after a `#`
  // becomes 2), so that the timeline draws a tree without gaps
  slides.forEach((sl, k) => { sl.level = k === 0 ? 1 : Math.min(sl.level ?? level, level + 1); level = sl.level; });

  // Each slide becomes a box (<div class="slide-page">, scroll-snapped by the site's CSS)
  // starting with its bar; the `---` separators become the closing tags.
  // Inserted from the last slide, so that earlier indexes stay valid.
  const hasContentBefore = (k) => slides.slice(0, k).some((sl) => sl.content);
  if (slides.some((sl) => sl.content)) out.push('', '</div>');
  for (let n = slides.length; n >= 1; n--) {
    const { outIdx, start, end, content } = slides[n - 1];
    if (n > 1) {
      if (out[outIdx - 1] !== '---') throw new Error(`${dirName}: slide ${n} does not start after a separator`);
      // closes the previous box; an empty slide has no box of its own
      out[outIdx - 1] = content && hasContentBefore(n - 1) ? '</div>' : '';
    }
    // slide 1 is the title slide: its title is the deck title
    const slideTitle = (n === 1 && title) || slides[n - 1].title || slides[n - 1].text || 'Image';
    if (!content) continue; // empty slide (e.g. a commented-out one)
    const bar =
      `<div class="slide-bar" id="slide-${n}" data-title="${attr(slideTitle)}" data-level="${slides[n - 1].level}" data-src="${dirName}/${readme}" data-line="${slides[n - 1].firstLine ?? start}"><span>Slide ${n}</span>` +
      `<a href="${BASE}/slides/${dirName}/index.html#${n}">view slide</a>` +
      `<a href="${blob}?plain=1#L${start}-L${Math.max(start, end)}" title="Lines ${start}–${end} of ${dirName}/${readme}: use the pencil icon on GitHub to edit">edit on GitHub ↗</a></div>`;
    out.splice(outIdx, 0, '', `<div class="slide-page">`, '', bar, '');
  }

  return { title: title ?? dirName, body: out.join('\n') };
}

async function exportSlides(dirName, readme) {
  const deckDir = path.join(ROOT, dirName);
  const outDir = path.join(OUT_SLIDES, dirName);
  await fs.mkdir(outDir, { recursive: true });
  for (const f of await walk(deckDir)) {
    if (!IMAGE_EXT.test(f)) continue;
    await fs.mkdir(path.dirname(path.join(outDir, f)), { recursive: true });
    await fs.copyFile(path.join(deckDir, f), path.join(outDir, f));
  }
  await run(MARP, ['--no-stdin', path.join(deckDir, readme), '-o', path.join(outDir, 'index.html')]);
}

async function listChapters() {
  return (await fs.readdir(ROOT, { withFileTypes: true }))
    .filter((e) => e.isDirectory() && /^\d\d-/.test(e.name))
    .map((e) => e.name)
    .sort();
}

/**
 * Inline <head> script for the pages with StackBlitz embeds. Where the server
 * sends no isolation headers (GitHub Pages), it registers public/coi-sw.js,
 * scoped to this page only, and reloads once so the page comes from it. Nothing
 * happens in `astro dev`, which sends the headers itself.
 */
function isolationScript(slug) {
  return [
    `if (!self.crossOriginIsolated && self.isSecureContext && 'serviceWorker' in navigator) {`,
    `  const key = 'coi-reload:' + location.pathname;`,
    `  navigator.serviceWorker.register('${BASE}/coi-sw.js', { scope: '${BASE}/${slug}/' }).then(() => navigator.serviceWorker.ready).then(() => {`,
    // already served by the worker but still not isolated: the browser lacks support, don't loop
    `    if (!sessionStorage.getItem(key)) { sessionStorage.setItem(key, '1'); location.reload(); }`,
    `  }).catch(() => {});`,
    `}`,
  ].join('\n');
}

/** Converts one deck: reading page, its images, HTML slides. */
export async function syncChapter(dirName) {
  const readme = (await fs.readdir(path.join(ROOT, dirName))).find((f) => /^readme\.md$/i.test(f));
  if (!readme) return null;
  const slug = dirName.toLowerCase();
  const outDir = path.join(OUT_DOCS, slug);
  await fs.rm(outDir, { recursive: true, force: true });
  await fs.mkdir(outDir, { recursive: true });
  const source = await fs.readFile(path.join(ROOT, dirName, readme), 'utf8');
  const { title, body } = await convertDeck(dirName, source, outDir, readme);
  const num = Number(dirName.slice(0, 2));
  const label = `${dirName.slice(0, 2)} · ${dirName.slice(3).replace(/([a-z])(?=[A-Z][a-z])/g, '$1 ').replace('Git Hub', 'GitHub')}`;
  const isolated = /data-run="(node|stackblitz)"/.test(body);
  const page = [
    '---',
    `title: ${JSON.stringify(title)}`,
    'sidebar:',
    `  order: ${num}`,
    `  label: ${JSON.stringify(label)}`,
    `editUrl: https://github.com/${REPO}/edit/main/${dirName}/${readme}`,
    ...(isolated ? ['head:', '  - tag: script', `    content: ${JSON.stringify(isolationScript(slug))}`] : []),
    '---',
    '',
    body,
  ].join('\n');
  await fs.writeFile(path.join(OUT_DOCS, `${slug}.md`), page);
  await exportSlides(dirName, readme).catch((e) => warn(`${dirName}: slide export failed: ${e.message}`));
  return { slug, title, label };
}

/** Home page listing the chapters, read back from the generated pages. */
async function writeIndex() {
  const chapters = [];
  for (const dirName of await listChapters()) {
    const slug = dirName.toLowerCase();
    const page = await fs.readFile(path.join(OUT_DOCS, `${slug}.md`), 'utf8').catch(() => null);
    if (!page) continue;
    const field = (k) => JSON.parse(page.match(new RegExp(`^\\s*${k}: (".*")$`, 'm'))[1]);
    chapters.push({ slug, title: field('title'), label: field('label') });
  }
  // home page: the only way to pick a lesson (pages have no left sidebar, see src/routeData.ts)
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const BADGES = {
    browser: 'runs in the browser', openapi: 'Swagger UI', node: 'StackBlitz', stackblitz: 'StackBlitz',
    git: 'Git terminal', gitviz: 'Git visualizer', local: 'run locally',
  };
  const cards = [];
  for (const c of chapters) {
    const page = await fs.readFile(path.join(OUT_DOCS, `${c.slug}.md`), 'utf8');
    const kinds = [...new Set([...page.matchAll(/data-run="([a-z]+)"/g)].map((m) => BADGES[m[1]]).filter(Boolean))];
    const [num, name] = c.label.split(' · ');
    cards.push(
      `<a class="lesson" href="${BASE}/${c.slug}/"><span class="lesson-num">${esc(num)}</span>` +
        `<span class="lesson-body"><span class="lesson-name">${esc(name)}</span><span class="lesson-title">${esc(c.title)}</span>` +
        (kinds.length ? `<span class="lesson-tags">${kinds.map((k) => `<span>${esc(k)}</span>`).join('')}</span>` : '') +
        '</span></a>',
    );
  }
  const index = [
    '---',
    'title: Software Engineering — Lab',
    'template: splash',
    'hero:',
    '  title: Software Engineering — Lab',
    `  tagline: Lab material of the Software Engineering course, University of Trento. Read each lesson, run its examples in the browser, or open the original slides. Site by ${AUTHOR}.`,
    '  actions:',
    `    - text: Start from lesson 00`,
    `      link: ${BASE}/${chapters[0]?.slug ?? ''}/`,
    '      icon: right-arrow',
    '    - text: Source on GitHub',
    `      link: https://github.com/${REPO}`,
    '      icon: external',
    '      variant: minimal',
    'sidebar:',
    '  order: -1',
    '  label: Home',
    '---',
    '',
    '## Lessons',
    '',
    `<div class="lessons">${cards.join('')}</div>`,
    '',
  ].join('\n');
  await fs.writeFile(path.join(OUT_DOCS, 'index.md'), index);

  // pages embedding StackBlitz need cross-origin isolation headers (see astro.config.mjs);
  // the others must not get them, or cross-origin iframes such as Learn Git Branching are blocked
  const isolated = [];
  for (const c of chapters) {
    const page = await fs.readFile(path.join(OUT_DOCS, `${c.slug}.md`), 'utf8');
    if (/data-run="(node|stackblitz)"/.test(page)) isolated.push(c.slug);
  }
  await fs.mkdir(path.dirname(ISOLATED_PAGES), { recursive: true });
  await fs.writeFile(ISOLATED_PAGES, JSON.stringify(isolated, null, 2) + '\n');
}

export async function syncAll() {
  await fs.rm(OUT_DOCS, { recursive: true, force: true });
  await fs.rm(OUT_SLIDES, { recursive: true, force: true });
  await fs.mkdir(OUT_DOCS, { recursive: true });
  await fs.mkdir(OUT_SLIDES, { recursive: true });
  if (await exists(path.join(ROOT, 'vevox.png'))) await fs.copyFile(path.join(ROOT, 'vevox.png'), path.join(OUT_SLIDES, 'vevox.png'));
  await Promise.all(
    (await listChapters()).map(async (dirName) => {
      if (await syncChapter(dirName)) console.log(`✓ ${dirName}`);
    }),
  );
  await writeIndex();
  console.log('✓ pages in src/content/docs/, slides in public/slides/');
}

/**
 * Used by `astro dev`: re-syncs a chapter when any file in its folder changes
 * (the deck, its images, or the example files that its markers embed).
 */
export function watchDecks(log = console) {
  const pending = new Map();
  const watcher = watch(ROOT, { recursive: true }, (_event, file) => {
    if (!file) return;
    const [dirName, ...rest] = file.split(path.sep);
    if (!/^\d\d-/.test(dirName) || rest.includes('node_modules') || /\.pdf$/i.test(file)) return;
    clearTimeout(pending.get(dirName));
    pending.set(dirName, setTimeout(async () => {
      pending.delete(dirName);
      try {
        await syncChapter(dirName);
        await writeIndex();
        log.info(`re-synced ${dirName}`);
      } catch (e) {
        log.error(`sync of ${dirName} failed: ${e.message}`);
      }
    }, 300));
  });
  return () => watcher.close();
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  syncAll().catch((e) => { console.error(e); process.exit(1); });
}
