import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { demoSnapshot, githubSnapshot, streaks, type Snapshot, type Language } from './data.ts';
import { prepareRailway, renderRailway } from '../pixel-railway.mjs';
const root = new URL('../', import.meta.url);
const escape = (s: string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const number = (n: number) => n.toLocaleString('pt-BR');
const status = (d: Snapshot) => d.demo ? 'PRÉVIA · DEMO' : '@Cesarcfw';
function languageArt(languages: Language[]) {
  const sorted = languages.filter(l => l.bytes > 0).sort((a,b)=>b.bytes-a.bytes);
  const total = sorted.reduce((n,l)=>n+l.bytes,0);
  if (!total) return '<text x="24" y="100" class="label">Sem dados de linguagens.</text>';
  const top = sorted.slice(0,6);
  if (sorted.length>6) top.splice(5,1,{name:'Outras',color:'#8C919A',bytes:sorted.slice(5).reduce((n,l)=>n+l.bytes,0)});
  let x = 0;
  const parts = top.map(l=>{
    const width = l.bytes / total * 455;
    const color = /^#[0-9a-f]{6}$/i.test(l.color)?l.color:'#8C919A';
    const rect = `<rect x="${x.toFixed(3)}" width="${width.toFixed(3)}" height="12" fill="${color}"/>`;
    x += width;
    return rect;
  }).join('');
  const tiles = top.map((l,i)=>{
    const color = /^#[0-9a-f]{6}$/i.test(l.color)?l.color:'#8C919A';
    const label = l.name.length > 13 ? l.name.slice(0,12)+'…' : l.name;
    return `<g transform="translate(${20+i%3*155},${88+Math.floor(i/3)*56})"><title>${escape(l.name)}</title><rect width="145" height="48" rx="4" class="tile-bg"/><rect x="10" y="10" width="9" height="9" rx="2" fill="${color}"/><text x="25" y="18" class="lang-name">${escape(label)}</text><text x="135" y="36" text-anchor="end" class="label">${(l.bytes/total*100).toFixed(1).replace('.',',')}%</text></g>`;
  }).join('\n');
  return `<g transform="translate(20 62)"><clipPath id="bar-clip"><rect width="455" height="12" rx="4"/></clipPath><g clip-path="url(#bar-clip)">${parts}</g></g>\n${tiles}`;
}
function theme(svg:string, mode:string) {
  const light = /@media \(prefers-color-scheme: light\)\s*\{\s*:root\s*\{([^}]+)\}\s*\}/;
  if (mode==='light') svg = svg.replace(/:root\s*\{[^}]+\}/,`:root {${svg.match(light)?.[1]}}`);
  return svg.replace(light,'').replace(/<\/style>/,'\n    text { font-variant-numeric: tabular-nums; }\n  </style>').replace(/[ \t]+$/gm,'');
}
const demo=process.argv.includes('--demo');
const token=process.env.ORBITAL_GITHUB_TOKEN || process.env.GITHUB_TOKEN;
if (!demo && !token) throw new Error('Defina ORBITAL_GITHUB_TOKEN ou use npm run demo para a prévia.');
const data=demo?demoSnapshot():await githubSnapshot(token!);
const streak=streaks(data.days);
const values: Record<string,Record<string,string>>={
 stats:{status:status(data),description:`${data.demo?'Dados demonstrativos. ':''}Commits: ${number(data.commits)}, contribuições: ${number(data.total)}, pull requests: ${number(data.prs)}, issues: ${number(data.issues)}, estrelas: ${number(data.stars)}, repositórios públicos: ${number(data.repos)}, repositórios com commits: ${number(data.contributed)}.`,...Object.fromEntries(['commits','total','prs','issues','stars','repos','contributed'].map(k=>[k,number(data[k as keyof Snapshot] as number)]))},
 langs:{status:status(data),description:`${data.demo?'Dados demonstrativos. ':''}Distribuição por bytes de linguagens nos repositórios públicos próprios sem forks.`,languages:languageArt(data.languages)},
 streak:{status:status(data),description:`${data.demo?'Dados demonstrativos. ':''}Total ${number(data.total)}, sequência atual ${streak.current} dias, maior sequência ${streak.longest} dias.`,total:number(data.total),current:`${streak.current}d`,longest:`${streak.longest}d`}
};
const output: {name:string;svg:string}[]=[];
for (const [card,fields] of Object.entries(values)) {
  const template=await readFile(new URL(`templates/${card}.svg`,root),'utf8');
  const filled=template.replace(/\{\{(\w+)\}\}/g,(_,key)=>{if (!(key in fields)) throw new Error(`Missing ${key}`); return fields[key];});
  for(const mode of ['dark','light']) output.push({name:`${card}-${mode}.svg`,svg:theme(filled,mode)});
}
const railwayMap = prepareRailway(data);
for (const mode of ['dark','light']) output.push({name:`railway-${mode}.svg`,svg:renderRailway(data,railwayMap,mode)});
await mkdir(new URL('assets/',root),{recursive:true});
for (const file of output) await writeFile(new URL(`assets/${file.name}`,root),file.svg);
console.log(`${output.length} SVGs gerados (${demo?'demonstração':'GitHub'}).`);
