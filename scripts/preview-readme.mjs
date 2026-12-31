import { readFile, writeFile } from 'node:fs/promises';

const root=new URL('../',import.meta.url);
const readme=await readFile(new URL('README.md',root),'utf8');
const escape=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');

function badgeMarkup(label,url) {
  const color=url.match(/-([0-9A-Fa-f]{6})(?:\?|$)/)?.[1]||'586069';
  const rgb=[0,2,4].map(i=>parseInt(color.slice(i,i+2),16));
  const foreground=rgb[0]*.299+rgb[1]*.587+rgb[2]*.114>155?'#17202A':'#FFF';
  return `<span class="badge-wrap"><img src="${escape(url)}" alt="${escape(label)}" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="badge-fallback" style="--badge-color:#${color};--badge-text:${foreground}" hidden>${escape(label)}</span></span>`;
}
function inline(text) {
  return text.replace(/!\[([^\]]+)\]\((.+?)\)(?=\s*(?:!\[|$))/g,(_,label,url)=>badgeMarkup(label,url)).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
}
function markdownTable(block) {
  const rows=block.trim().split(/\r?\n/).map(line=>line.trim().slice(1,-1).split('|').map(cell=>cell.trim()));
  const [header,,...body]=rows;
  return `<table class="stack-table"><thead><tr>${header.map(cell=>`<th>${inline(cell)}</th>`).join('')}</tr></thead><tbody>${body.map(row=>`<tr>${row.map(cell=>`<td>${inline(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

// Keep the README itself as the content source; only convert its Markdown headings and table.
let article=readme.replace(/^(?:\|[^\n]*(?:\n|$))+/gm,markdownTable)
  .replace(/^## (.+)$/gm,'<h2>$1</h2>')
  .replace(/^---\s*$/gm,'<hr>')
  .replace(/<img src="(https:\/\/img\.shields\.io\/[^\"]+)" alt="([^\"]+)"\s*\/>/g,(_,url,label)=>badgeMarkup(label,url));
let tableIndex=0;
article=article.replace(/<table>/g,()=>`<table class="${tableIndex++===0?'profile-table':'projects-table'}">`);

const html=`<!doctype html>
<html lang="pt-BR" data-theme="auto">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>César Maluf — Prévia do README</title>
<style>
  :root { color-scheme: light dark; --bg:#f6f8fa; --surface:#fff; --text:#1f2328; --muted:#59636e; --border:#d1d9e0; --link:#0969da; --stripe:#f6f8fa; --code:#eff1f3; }
  @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg:#0d1117; --surface:#0d1117; --text:#f0f6fc; --muted:#9198a1; --border:#30363d; --link:#4493f8; --stripe:#151b23; --code:#262c36; } }
  :root[data-theme="dark"] { color-scheme:dark; --bg:#0d1117; --surface:#0d1117; --text:#f0f6fc; --muted:#9198a1; --border:#30363d; --link:#4493f8; --stripe:#151b23; --code:#262c36; }
  :root[data-theme="light"] { color-scheme:light; }
  *,*::before,*::after { box-sizing:border-box; }
  body { margin:0; background:var(--bg); color:var(--text); font:16px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif; }
  .toolbar { max-width:1000px; margin:0 auto; padding:16px 16px 12px; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
  .toolbar-label { color:var(--muted); font-size:13px; }
  .toolbar strong { color:var(--text); font-weight:600; }
  .theme-controls { display:flex; gap:4px; padding:3px; border:1px solid var(--border); border-radius:7px; background:var(--surface); }
  .theme-controls button { color:var(--muted); background:transparent; border:0; border-radius:4px; padding:5px 11px; cursor:pointer; font-family:inherit; font-size:12px; font-weight:600; line-height:1.4; }
  .theme-controls button[aria-pressed="true"] { color:var(--text); background:var(--code); }
  .theme-controls button:focus-visible { outline:2px solid var(--link); outline-offset:2px; }
  .readme { max-width:968px; margin:0 auto 36px; padding:28px 32px 30px; background:var(--surface); border:1px solid var(--border); border-radius:8px; overflow:hidden; }
  .readme img { max-width:100%; height:auto; vertical-align:middle; border:0; }
  .readme picture { display:inline; }
  .readme h1,.readme h2,.readme h3 { font-weight:600; line-height:1.25; }
  .readme h1 { font-size:2em; margin:18px 0 12px; padding-bottom:.3em; border-bottom:1px solid var(--border); }
  .readme h2 { font-size:1.5em; margin:24px 0 16px; padding-bottom:.3em; border-bottom:1px solid var(--border); }
  .readme h3 { font-size:1.25em; margin:16px 0 10px; }
  .readme p { margin:0 0 16px; }
  .readme sub { color:var(--muted); font-size:80%; }
  .readme a { color:var(--link); text-decoration:none; }
  .readme a:hover { text-decoration:underline; }
  .readme ul { padding-left:2em; margin:0 0 16px; }
  .readme li+li { margin-top:4px; }
  .readme code { padding:.2em .4em; font-size:85%; background:var(--code); border-radius:6px; font-family:ui-monospace,Consolas,monospace; }
  .readme hr { height:4px; border:0; background:var(--border); margin:24px 0; }
  .readme table { width:100%; border-collapse:collapse; margin:0 0 16px; }
  .readme td,.readme th { border:1px solid var(--border); padding:8px 12px; vertical-align:top; }
  .readme .profile-table td:first-child { width:160px; }
  .readme .profile-table h3 { margin-top:0; }
  .readme .projects-table td { width:50%; }
  .readme .projects-table h3 { margin-top:12px; }
  .readme .stack-table th { text-align:left; }
  .readme .stack-table td:first-child { white-space:normal; width:185px; }
  .readme .stack-table tbody tr:nth-child(even) { background:var(--stripe); }
  .badge-wrap { display:inline-block; margin:2px 2px 2px 0; line-height:1; vertical-align:middle; }
  .badge-wrap img { height:20px; width:auto; }
  .badge-fallback { background:var(--badge-color); color:var(--badge-text); display:inline-block; padding:4px 7px; font:600 10px/12px Verdana,sans-serif; }
  [hidden] { display:none !important; }
  .readme > div[align="center"]:has(picture) { margin:8px 0; }
  @media(max-width:700px) {
    .readme { margin:0 10px 20px; padding:18px; }
    .readme h1 { font-size:1.7em; }
    .readme .projects-table tr,.readme .profile-table tr { display:grid; grid-template-columns:1fr; }
    .readme .projects-table td,.readme .profile-table td:first-child { width:100% !important; }
    .readme .profile-table td:first-child { text-align:center; }
    .readme .stack-table { display:block; overflow:auto; }
    .readme .stack-table td:first-child { min-width:115px; width:115px; }
    .readme picture img { width:100% !important; margin:4px 0; }
  }
</style>
</head>
<body>
<header class="toolbar"><span class="toolbar-label"><strong>Prévia do README</strong> · Visualização local</span><div class="theme-controls" role="group" aria-label="Tema da prévia"><button type="button" data-mode="auto" aria-pressed="true">Sistema</button><button type="button" data-mode="light" aria-pressed="false">Claro</button><button type="button" data-mode="dark" aria-pressed="false">Escuro</button></div></header>
<main class="readme" aria-label="README de César Maluf">
${article}
</main>
<script>
const buttons = [...document.querySelectorAll('[data-mode]')];
const sources = [...document.querySelectorAll('picture source')];
const originalMedia = new Map(sources.map(source => [source, source.media]));
function setTheme(mode) {
  document.documentElement.dataset.theme = mode;
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  for (const source of sources) {
    source.media = mode === 'auto' ? originalMedia.get(source) : originalMedia.get(source).includes(mode) ? 'all' : 'not all';
  }
}
buttons.forEach(button => button.addEventListener('click', () => setTheme(button.dataset.mode)));
</script>
</body></html>`;
await writeFile(new URL('preview-readme.html',root),html,'utf8');
console.log('Prévia completa gerada em preview-readme.html.');
