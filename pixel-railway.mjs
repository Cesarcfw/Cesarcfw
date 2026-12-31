import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { demoSnapshot, githubSnapshot } from './scripts/data.ts';
import { cellSize, seasons, railwayCalendar, seededRandom, createNetwork, simulateTrain } from './scripts/railway-network.mjs';
import { palette, seasonalScenery, railwaySymbols, renderStationPreview, renderTrainPreview } from './scripts/railway-art.mjs';
import { buildConsistTimeline } from './scripts/railway-train.mjs';

export { railwayCalendar } from './scripts/railway-network.mjs';
const root=new URL('./assets/railway/',import.meta.url);
const width=1200,height=261;
const grid={x:61,y:64};
const monthLabels=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const seasonLabel={winter:'Inverno',spring:'Primavera',summer:'Verão',autumn:'Outono'};
const inactiveTints={winter:[.012,.048,.095],spring:[.090,.025,.061],summer:[.025,.077,.035],autumn:[.095,.059,.019]};
const f=n=>Number(n.toFixed(4));
const position=node=>[grid.x+node.column*cellSize,grid.y+node.row*cellSize];
const center=node=>{const [x,y]=position(node);return [x+cellSize/2,y+cellSize/2];};

export function prepareRailway(snapshot) {
  const weeks=railwayCalendar(snapshot.days);
  const random=seededRandom(snapshot.days);
  const network=createNetwork(weeks,random);
  const simulation=simulateTrain(network,random);
  const decorations=new Map();
  // Cycle shuffled seasonal objects so each festival and landscape motif has a chance to appear.
  const sceneryBags=new Map();
  function nextScenery(season,location) {
    const key=`${season}-${location}`;
    let items=sceneryBags.get(key);
    if(!items?.length) {
      items=seasonalScenery[season][location].map(item=>({item,order:random()})).sort((a,b)=>a.order-b.order).map(entry=>entry.item);
      sceneryBags.set(key,items);
    }
    return items.pop();
  }
  for(const node of network.nodes.values()) {
    if(network.stationIds.has(node.id))continue;
    const track=network.graph.get(node.id).size>0;
    if(track) {
      if(random()<.3)decorations.set(node.id,nextScenery(node.season,'track'));
      continue;
    }
    if(random()>.92)continue;
    decorations.set(node.id,nextScenery(node.season,'field'));
  }
  return {weeks,network,simulation,decorations};
}

function renderTrain(simulation,network) {
  const {cars,duration}=buildConsistTimeline(simulation,network,center,cellSize);
  const seconds=`${f(duration)}s`;
  const animated=[], stationary=[];
  for(const [index,timeline] of cars.entries()) {
    const sprite=index===1?'train-car':'train-cab';
    const times=timeline.map(frame=>Number((frame.time/duration).toFixed(8))).join(';');
    const positions=timeline.map(frame=>`${f(frame.x)} ${f(frame.y)}`).join(';');
    const headings=timeline.map(frame=>frame.heading).join(';');
    const first=timeline[0];
    animated.push(`<g class="train-car" data-car="${index}"><animateTransform attributeName="transform" type="translate" values="${positions}" keyTimes="${times}" calcMode="linear" dur="${seconds}" repeatCount="indefinite"/><g><animateTransform attributeName="transform" type="rotate" values="${headings}" keyTimes="${times}" calcMode="discrete" dur="${seconds}" repeatCount="indefinite"/><use href="#${sprite}" xlink:href="#${sprite}"/></g></g>`);
    stationary.push(`<g transform="translate(${first.x} ${first.y}) rotate(${first.heading})"><use href="#${sprite}" xlink:href="#${sprite}"/></g>`);
  }
  return `<g class="train-animated" aria-hidden="true">${animated.join('')}</g><g class="train-static" aria-hidden="true">${stationary.join('')}</g>`;
}

function renderStops(simulation,network,p) {
  const byStation=new Map();
  for(const stop of simulation.stops) {
    if(!byStation.has(stop.id))byStation.set(stop.id,[]);
    byStation.get(stop.id).push(stop);
  }
  return [...byStation.entries()].map(([id,stops])=>{
    const node=network.nodes.get(id),[x,y]=position(node);
    const points=[[0,0]];
    for(const stop of stops) {
      const length=stop.end-stop.start;
      const fade=Math.min(.11,length*.3);
      if(stop.start>0)points.push([stop.start,0]);
      points.push([stop.start+fade,1],[stop.end-fade,1],[stop.end,0]);
    }
    if(points.at(-1)[0]<simulation.duration)points.push([simulation.duration,0]);
    const time=points.map(([t])=>f(t/simulation.duration)).join(';');
    const values=points.map(([,v])=>v).join(';');
    return `<g class="station-event" opacity="0"><animate attributeName="opacity" values="${values}" keyTimes="${time}" dur="${f(simulation.duration)}s" repeatCount="indefinite"/><rect x="${x+1}" y="${y+1}" width="19" height="19" rx="2" fill="none" stroke="${p.accent}" stroke-width="1.5"/><circle cx="${x+15}" cy="${y+4}" r="2" fill="#FFE9A9"/><rect x="${x+3}" y="${y+15}" width="2" height="3" fill="#F6D795"/>${node.level>=3?`<rect x="${x+17}" y="${y+13}" width="2" height="2" fill="#FFF2BC"/><rect x="${x+2}" y="${y+3}" width="2" height="2" fill="#FFF2BC"/>`:''}</g>`;
  }).join('\n');
}

export function renderRailway(snapshot,prepared,mode='dark') {
  const p=palette[mode];if(!p)throw new Error('Tema desconhecido.');
  const {weeks,network,simulation,decorations}=prepared;
  const cells=[], terrain=[], months=[], stations=[], foliage=[];
  const inactiveClips=Object.fromEntries(seasons.map(season=>[season,[]]));
  let lastMonth='',lastLabelX=-Infinity;
  for(const week of weeks) {
    for(const node of week) {
      const [x,y]=position(node);
      const month=node.date.slice(0,7);
      if(month!==lastMonth) {
        const labelX=Math.min(1157,Math.max(x+1,lastLabelX+27));
        months.push(`<text x="${labelX}" y="57">${monthLabels[Number(month.slice(5,7))-1]}</text>`);
        lastLabelX=labelX;
        lastMonth=month;
      }
      cells.push(`<rect class="day" x="${x+.5}" y="${y+.5}" width="20" height="20" rx=".6" fill="${p[node.season][node.level]}" data-date="${node.date}" data-count="${node.count}" data-season="${node.season}" data-level="${node.level}"><title>${node.date} · ${node.count} contribuições · ${seasonLabel[node.season]}</title></rect>`);
      if(node.count===0)inactiveClips[node.season].push(`<rect x="${x}" y="${y}" width="21" height="21"/>`);
      terrain.push(`<use href="#ground-${node.id%4}" xlink:href="#ground-${node.id%4}" x="${x+1}" y="${y+1}" width="19" height="19" opacity="${node.level>2 ? .50 : 1}"${node.count===0?` filter="url(#inactive-${node.season})"`:''}/>`);
      if(network.stationIds.has(node.id)) {
        stations.push(`<svg class="station" data-cell="${node.id}" data-level="${node.level}" x="${x}" y="${y}" width="21" height="21" viewBox="0 0 21 21" overflow="hidden"><title>${node.date} · Estação nível ${node.level}</title><use href="#station-${node.level}" xlink:href="#station-${node.level}" width="21" height="21"/></svg>`);
      } else if(decorations.has(node.id)){
        const kind=decorations.get(node.id), track=network.graph.get(node.id).size>0;
        const symbol=kind==='tree'?`tree-${node.season}`:kind;
        const size=track?8:node.level?13:17;
        const inset=track?1:Math.floor((21-size)/2);
        foliage.push(`<use href="#${symbol}" xlink:href="#${symbol}" x="${x+inset}" y="${y+inset}" width="${size}" height="${size}" opacity="${node.level ? .88 : 1}"${node.count===0?` filter="url(#inactive-${node.season})"`:''}/>`);
      }
    }
  }
  const rails=network.edges.map(({a,b})=>{
    const [x1,y1]=center(network.nodes.get(a)),[x2,y2]=center(network.nodes.get(b));
    return `M${x1} ${y1}L${x2} ${y2}`;
  }).join('');
  const dates=snapshot.days.map(day=>day.date);
  const dateLabel=`${dates[0].split('-').reverse().join('/')} — ${dates.at(-1).split('-').reverse().join('/')}`;
  const sum=snapshot.days.reduce((total,day)=>total+day.count,0);
  const legend=seasons.map((season,index)=>{
    const x=445+index*176;
    return `<g transform="translate(${x} 235)"><text x="0" y="10" class="legend">${seasonLabel[season]}</text>${p[season].map((color,i)=>`<rect x="${74+i*14}" y="0" width="11" height="11" rx="2" fill="${color}"/>`).join('')}</g>`;
  }).join('');
  const status=snapshot.demo?'PRÉVIA · DEMO':'@Cesarcfw';
  const inactiveDefinitions=seasons.map(season=>{
    const [red,green,blue]=inactiveTints[season];
    return `<filter id="inactive-${season}" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values=".36"/><feComponentTransfer><feFuncR type="linear" slope=".92" intercept="${red}"/><feFuncG type="linear" slope=".92" intercept="${green}"/><feFuncB type="linear" slope=".92" intercept="${blue}"/></feComponentTransfer></filter><clipPath id="inactive-cells-${season}">${inactiveClips[season].join('')}</clipPath>`;
  }).join('');
  const tintedRails=seasons.map(season=>`<use href="#rail-art" xlink:href="#rail-art" clip-path="url(#inactive-cells-${season})" filter="url(#inactive-${season})"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
  <title id="title">Pixel Railway — @Cesarcfw</title>
  <desc id="desc">${snapshot.demo?'Dados demonstrativos. ':''}Mapa ferroviário com 365 dias, ${sum.toLocaleString('pt-BR')} contribuições e ${network.stations.length} estações. Trilhos conectam os dias, o trem de três carros visita estações de diferentes níveis e as cores refletem as quatro estações do ano no Japão.</desc>
  <defs>${railwaySymbols()}${inactiveDefinitions}<path id="rail-network" d="${rails}"/></defs>
  <style>
    text{font-family:'Space Grotesk','Segoe UI',Arial,sans-serif;fill:${p.text}}
    .mono,.legend{font-family:'Space Mono',Consolas,monospace;font-size:11px;fill:${p.muted}}
    .train-static{display:none}
    @media(prefers-reduced-motion:reduce){.train-animated,.station-event{display:none}.train-static{display:inline}}
  </style>
  <rect x=".75" y=".75" width="1198.5" height="259.5" rx="9" fill="${p.surface}" stroke="${p.border}" stroke-width="1.5"/>
  <path d="M8 22V8h14M1192 239v14h-14" fill="none" stroke="${p.primary}" stroke-width="2"/>
  <text x="20" y="29" font-size="19" font-weight="700">Pixel Railway</text>
  <text x="168" y="28" class="mono">Mapa ferroviário de contribuições</text>
  <text x="1177" y="28" text-anchor="end" class="mono">${status} · ${sum.toLocaleString('pt-BR')} CONTRIBUIÇÕES</text>
  <rect x="18" y="41" width="1164" height="181" rx="5" fill="${p.panel}" stroke="${p.border}"/>
  <g class="mono">${months.join('')}<text x="29" y="${grid.y+cellSize+14}">Seg</text><text x="29" y="${grid.y+cellSize*3+14}">Qua</text><text x="29" y="${grid.y+cellSize*5+14}">Sex</text></g>
  <g id="calendar">${cells.join('\n')}</g>
  <g id="ground-texture" shape-rendering="crispEdges">${terrain.join('\n')}</g>
  <g id="railways" stroke-linejoin="round" stroke-linecap="round" fill="none"><g id="rail-art"><use href="#rail-network" xlink:href="#rail-network" stroke="${p.ballast}" stroke-width="8"/><use href="#rail-network" xlink:href="#rail-network" stroke="${p.trackBed}" stroke-width="6.5"/><use href="#rail-network" xlink:href="#rail-network" stroke="${p.tie}" stroke-width="5.3" stroke-dasharray="1.6 2.4" stroke-linecap="butt"/><use href="#rail-network" xlink:href="#rail-network" stroke="${p.rail}" stroke-width="3.5"/><use href="#rail-network" xlink:href="#rail-network" stroke="${p.trackBed}" stroke-width="1.65"/></g>${tintedRails}</g>
  <g id="vegetation">${foliage.join('\n')}</g>
  <g id="stations">${stations.join('\n')}</g>
  <g id="events">${renderStops(simulation,network,p)}</g>
  <g id="train">${renderTrain(simulation,network)}</g>
  <text x="20" y="245" class="mono">${dateLabel} · 365 dias</text>
  <text x="323" y="245" class="mono">${network.stations.length} estações</text>${legend}
</svg>`;
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  const preview=process.argv.includes('--preview');
  const token=process.env.ORBITAL_GITHUB_TOKEN||process.env.GITHUB_TOKEN;
  if(!preview&&!token)throw new Error('Defina ORBITAL_GITHUB_TOKEN ou use --preview.');
  const data=preview?demoSnapshot():await githubSnapshot(token);
  const prepared=prepareRailway(data);
  if(preview) {
    await mkdir(root,{recursive:true});
    await Promise.all([
      writeFile(new URL('preview.svg',root),renderRailway(data,prepared)),
      writeFile(new URL('stations-preview.svg',root),renderStationPreview()),
      writeFile(new URL('train-preview.svg',root),renderTrainPreview())
    ]);
  }
  else for(const mode of ['dark','light'])await writeFile(new URL(`../railway-${mode}.svg`,root),renderRailway(data,prepared,mode));
  console.log(`Pixel Railway: ${prepared.network.stations.length} estações, ${prepared.network.edges.length} conexões, ${prepared.simulation.stops.length} paradas, ${Math.round(prepared.simulation.duration)}s.`);
}
