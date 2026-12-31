const dayMs = 86400000;
export const cellSize = 21;
export const seasons = ['winter', 'spring', 'summer', 'autumn'];
export const seasonOf = date => {
  const month = Number(date.slice(5,7));
  return month === 12 || month < 3 ? 'winter' : month < 6 ? 'spring' : month < 9 ? 'summer' : 'autumn';
};

export function railwayCalendar(days) {
  if (days.length !== 365) throw new Error('Pixel Railway espera 365 dias.');
  const offset = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const weeks = Array.from({length:Math.ceil((offset + days.length)/7)}, () => []);
  for (const [index, day] of days.entries()) {
    if (!Number.isFinite(Date.parse(day.date)) || (index && Date.parse(day.date)-Date.parse(days[index-1].date)!==dayMs)) throw new Error('Calendário precisa estar em ordem cronológica, sem lacunas.');
    if (!Number.isInteger(day.count)||day.count<0||!Number.isInteger(day.level)||day.level<0||day.level>4 || ((day.count===0)!==(day.level===0))) throw new Error('Contribuição ou nível inválido.');
    const slot = offset+index;
    const column = Math.floor(slot/7), row=slot%7;
    weeks[column].push({...day,id:slot,column,row,season:seasonOf(day.date)});
  }
  return weeks;
}

// The same date/activity data produces the same map and journey.
export function seededRandom(days) {
  let seed = 2166136261;
  for (const day of days) {
    for (const ch of `${day.date}:${day.count}:${day.level};`) {
      seed = Math.imul(seed ^ ch.charCodeAt(0),16777619);
    }
  }
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15),1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7),61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const key = (a,b) => a<b?`${a}:${b}`:`${b}:${a}`;

// The contribution level still colors every date. Only selected days get a building.
const stationDensity = [0, .10, .25, .50, 1];
function selectStations(nodes,random) {
  const active = [...nodes.values()].filter(day=>day.count>0);
  const selected = [];
  for (const level of [1,2,3,4]) {
    const group=active.filter(day=>day.level===level);
    const count=Math.round(group.length*stationDensity[level]);
    const ranked=group.map(day=>({day,priority:random()})).sort((a,b)=>a.priority-b.priority);
    selected.push(...ranked.slice(0,count).map(item=>item.day));
  }
  if (!selected.length && active.length) {
    selected.push(active.sort((a,b)=>b.level-a.level||b.count-a.count)[0]);
  }
  return selected.sort((a,b)=>a.id-b.id);
}

export function createNetwork(weeks, random) {
  const nodes = new Map(weeks.flat().map(day=>[day.id,day]));
  const stations = selectStations(nodes,random);
  const stationIds = new Set(stations.map(day=>day.id));
  const candidates = [];
  for (const node of nodes.values()) {
    for (const nextId of [node.row<6 ? node.id+1 : -1,node.id+7]) {
      const next=nodes.get(nextId);
      if (!next) continue;
      // Prefer east-west routes, but retain vertical branches and junctions.
      candidates.push({a:node.id,b:next.id,weight:random()+(next.column===node.column ? .18 : 0)});
    }
  }
  candidates.sort((a,b)=>a.weight-b.weight);
  const parent = new Map([...nodes.keys()].map(id=>[id,id]));
  function find(id) {
    while(parent.get(id)!==id) { parent.set(id,parent.get(parent.get(id))); id=parent.get(id); }
    return id;
  }
  const chosen = new Map();
  const graph = new Map([...nodes.keys()].map(id=>[id,new Set()]));
  function add(edge) {
    chosen.set(key(edge.a,edge.b),edge);
    graph.get(edge.a).add(edge.b); graph.get(edge.b).add(edge.a);
  }
  function remove(a,b) {
    chosen.delete(key(a,b)); graph.get(a).delete(b); graph.get(b).delete(a);
  }
  for (const edge of candidates) {
    const a=find(edge.a),b=find(edge.b);
    if(a===b) continue;
    parent.set(a,b); add(edge);
  }
  // Remove dead-end scenery cells. Keep a train route even for a completely empty year.
  const required = new Set(stationIds);
  if (!required.size) {
    const ordered=[...nodes.values()];
    required.add(ordered[1].id); required.add(ordered.at(-2).id);
  }
  if (required.size===1) {
    const only=nodes.get([...required][0]);
    const neighbor=[...graph.get(only.id)][0];
    required.add(neighbor);
  }
  const queue=[...nodes.keys()].filter(id=>!required.has(id)&&graph.get(id).size===1);
  for (let index=0;index<queue.length;index++) {
    const id=queue[index];
    if(required.has(id)||graph.get(id).size!==1) continue;
    const next=[...graph.get(id)][0];
    remove(id,next);
    if(!required.has(next)&&graph.get(next).size===1) queue.push(next);
  }
  // Reintroduce some grid edges to create genuine route alternatives.
  const alternatives=candidates.filter(edge=>!chosen.has(key(edge.a,edge.b))&&graph.get(edge.a).size&&graph.get(edge.b).size);
  const extraCount=Math.max(1,Math.floor(chosen.size*.16));
  let added=0;
  for(const edge of alternatives) {
    if(added>=extraCount) break;
    if(graph.get(edge.a).size>=3||graph.get(edge.b).size>=3) continue;
    add(edge); added++;
  }
  return {nodes,stations,stationIds,graph,edges:[...chosen.values()]};
}

export function findRoute(network,from,to,random,visits=new Map()) {
  if(from===to)return [from];
  const {graph,nodes} = network;
  const g = new Map([[from,0]]), previous = new Map(), open = new Set([from]);
  const goal=nodes.get(to);
  const heuristic=id=>Math.abs(nodes.get(id).column-goal.column)+Math.abs(nodes.get(id).row-goal.row);
  const costs=new Map();
  for(const edge of network.edges) {
    const k=key(edge.a,edge.b);
    costs.set(k,1+random()*.45+Math.min(5,visits.get(k)||0)*.65);
  }
  while(open.size) {
    let current, best=Infinity;
    for(const id of open) {
      const score=g.get(id)+heuristic(id);
      if(score<best){current=id;best=score;}
    }
    if(current===to) {
      const route=[to]; while(route[0]!==from)route.unshift(previous.get(route[0])); return route;
    }
    open.delete(current);
    for(const adjacent of graph.get(current)) {
      const score=g.get(current)+costs.get(key(current,adjacent));
      if(score>=(g.get(adjacent)??Infinity))continue;
      g.set(adjacent,score);previous.set(adjacent,current);open.add(adjacent);
    }
  }
  throw new Error(`Estação inacessível: ${to}`);
}

function pickWeighted(items,random,weight) {
  const weights=items.map(weight);
  let target=random()*weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<items.length;i++) { target-=weights[i]; if(target<=0)return items[i]; }
  return items.at(-1);
}

export function simulateTrain(network,random) {
  const {stations,stationIds,nodes,graph}=network;
  const connected=[...nodes.values()].filter(node=>graph.get(node.id).size);
  const destinations=stations.length?stations:connected;
  const first=pickWeighted(destinations,random,node=>1+node.level);
  let current=first.id, time=0;
  const frames=[{id:current,time:0}], stops=[], visits=new Map(), stationVisits=new Map();
  const dwell=[0,.3,.6,1,1.5];
  function stop(node) {
    if(!stationIds.has(node.id))return;
    const duration=dwell[node.level];
    stops.push({id:node.id,start:time,end:time+duration,level:node.level});
    time+=duration;
    frames.push({id:node.id,time});
    stationVisits.set(node.id,(stationVisits.get(node.id)||0)+1);
  }
  function travelTo(target,goBack=false) {
    if(target===current)return;
    const path=findRoute(network,current,target,random,visits);
    for(let i=1;i<path.length;i++) {
      const id=path[i], k=key(current,id);
      visits.set(k,(visits.get(k)||0)+1);
      // Ease the first and last tile of each trip without skipping track nodes.
      time+=i===1||i===path.length-1 ? .27 : .19;
      current=id;frames.push({id,time});
    }
    if(!goBack)stop(nodes.get(target));
  }
  stop(first);
  let previous=-1;
  for(let trip=0;trip<14&&time<85;trip++) {
    let nearby=destinations.filter(node=>node.id!==current&&node.id!==previous);
    if(!nearby.length)nearby=destinations.filter(node=>node.id!==current);
    if(!nearby.length)nearby=connected.filter(node=>node.id!==current);
    const origin=nodes.get(current);
    const target=pickWeighted(nearby,random,node=>{
      const distance=Math.abs(node.column-origin.column)+Math.abs(node.row-origin.row);
      const returnPenalty=1+(stationVisits.get(node.id)||0)*1.5;
      return (1+node.level*node.level)/(returnPenalty*(1+distance/8)**2);
    });
    previous=current;
    travelTo(target.id);
  }
  travelTo(first.id,true);
  if(frames.length===1){frames.push({id:first.id,time:1});time=1;}
  return {frames,stops,duration:time,start:first.id};
}
