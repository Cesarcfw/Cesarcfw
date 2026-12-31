import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoSnapshot } from './data.ts';
import { seasonOf, railwayCalendar, findRoute, seededRandom } from './railway-network.mjs';
import { prepareRailway, renderRailway } from '../pixel-railway.mjs';
import { buildConsistTimeline } from './railway-train.mjs';
import { seasonalScenery } from './railway-art.mjs';

const demo=demoSnapshot();
function snapshot(map) {return {...demo,days:demo.days.map(map)};}
function checkMap(data) {
  const prepared=prepareRailway(data);
  const {weeks,network,simulation}=prepared;
  assert.equal(weeks.flat().length,365);
  assert(weeks.every(week=>week.length<=7));
  assert(network.stations.every(day=>day.count>0));
  assert([...prepared.decorations.keys()].every(id=>!network.stationIds.has(id)));
  assert([...prepared.decorations].every(([id,kind])=>seasonalScenery[network.nodes.get(id).season][network.graph.get(id).size?'track':'field'].includes(kind)));
  assert([...network.nodes.values()].filter(day=>day.level===4).every(day=>network.stationIds.has(day.id)));
  for(const {a,b} of network.edges) {
    const left=network.nodes.get(a), right=network.nodes.get(b);
    assert.equal(Math.abs(left.row-right.row)+Math.abs(left.column-right.column),1);
    assert(network.graph.get(a).has(b)&&network.graph.get(b).has(a));
  }
  const seen=new Set([simulation.start]), queue=[simulation.start];
  for(let index=0;index<queue.length;index++) for(const next of network.graph.get(queue[index])) {
    if(!seen.has(next)){seen.add(next);queue.push(next);}
  }
  assert(network.stations.every(station=>seen.has(station.id)));
  assert(network.edges.every(({a,b})=>seen.has(a)&&seen.has(b)));
  assert.equal(simulation.frames[0].id,simulation.frames.at(-1).id);
  assert.equal(simulation.frames.at(-1).time,simulation.duration);
  for(let i=1;i<simulation.frames.length;i++) {
    const previous=simulation.frames[i-1], frame=simulation.frames[i];
    assert(frame.time>previous.time);
    assert(previous.id===frame.id||network.graph.get(previous.id).has(frame.id));
  }
  for(const stop of simulation.stops) {
    assert(network.stationIds.has(stop.id));
    assert(Math.abs(stop.end-stop.start-[0,.3,.6,1,1.5][stop.level])<1e-6);
  }
  const dark=renderRailway(data,prepared,'dark'),light=renderRailway(data,prepared,'light');
  for(const svg of [dark,light]) {
    assert.equal((svg.match(/class="day"/g)||[]).length,365);
    assert.equal((svg.match(/class="station"/g)||[]).length,network.stations.length);
    assert.equal((svg.match(/href="#ground-\d" xlink:href="#ground-\d"/g)||[]).length,365);
    assert(svg.includes('repeatCount="indefinite"'));
    assert(svg.includes('prefers-reduced-motion'));
  }
  return prepared;
}

test('dense demo graph is connected and contains route alternatives',()=>{
  const {network}=checkMap(demo);
  const connected= [...network.graph.values()].filter(edges=>edges.size).length;
  assert(network.edges.length>connected-1);
  assert(network.graph.get(network.stations[0].id).size>0);
  const route=findRoute(network,network.stations[0].id,network.stations.at(-1).id,seededRandom(demo.days));
  assert.equal(route[0],network.stations[0].id);assert.equal(route.at(-1),network.stations.at(-1).id);
});
test('empty year has no stations or stops but retains a running train',()=>{
  const quiet=snapshot(day=>({...day,count:0,level:0}));
  const {simulation}=checkMap(quiet);
  assert.equal(simulation.stops.length,0);assert(simulation.frames.length>1);
});
test('one active date yields a station and a connected track',()=>{
  const single=snapshot((day,index)=>({...day,count:index===364?5:0,level:index===364?3:0}));
  const {network,simulation}=checkMap(single);
  assert.equal(network.stations.length,1);assert(simulation.stops.length>0);
});
test('all 365 maximum-level days retain stations inside their own cells',()=>{
  const full=snapshot(day=>({...day,count:10,level:4}));
  const prepared=checkMap(full);
  const svg=renderRailway(full,prepared);
  assert.equal((svg.match(/class="station"[^>]+width="21" height="21" viewBox="0 0 21 21" overflow="hidden"/g)||[]).length,365);
});
test('lower station levels have reduced density, preserving all level 4 dates',()=>{
  const {network}=checkMap(demo);
  for(const [level,density] of [[1,.10],[2,.25],[3,.50],[4,1]]) {
    const dates=demo.days.filter(day=>day.level===level);
    assert.equal(network.stations.filter(day=>day.level===level).length,Math.round(dates.length*density));
  }
  const low=snapshot(day=>({...day,count:1,level:1}));
  assert.equal(checkMap(low).network.stations.length,37);
});
test('date-based seasons and deterministic simulation',()=>{
  for(const [date,season] of [['2026-12-01','winter'],['2026-02-28','winter'],['2026-03-01','spring'],['2026-06-01','summer'],['2026-09-01','autumn']])assert.equal(seasonOf(date),season);
  const first=prepareRailway(demo),second=prepareRailway(demo);
  assert.deepEqual(first.network.edges,second.network.edges);assert.deepEqual(first.simulation,second.simulation);
  const changed=snapshot((day,i)=>i===100?{...day,count:day.count+1,level:Math.max(day.level,1)}:day);
  assert.notDeepEqual(first.network.edges,prepareRailway(changed).network.edges);
  assert.throws(()=>railwayCalendar(demo.days.slice(1)));
});


test('three cars follow rail segments and turn back without swapping physical positions',()=>{
  const center=node=>[node.column*21+10.5,node.row*21+10.5];
  const single=snapshot((day,index)=>({...day,count:index===0?10:0,level:index===0?4:0}));
  for(const data of [demo,single]) {
    const {network,simulation}=prepareRailway(data);
    const {cars,duration}=buildConsistTimeline(simulation,network,center,21);
    assert.equal(cars.length,3);
    for(const timeline of cars) {
      assert.equal(timeline[0].time,0);
      assert.equal(timeline.at(-1).time,duration);
      assert(Math.hypot(timeline[0].x-timeline.at(-1).x,timeline[0].y-timeline.at(-1).y)<1e-6);
      for(let i=1;i<timeline.length;i++) {
        const a=timeline[i-1],b=timeline[i];
        assert(b.time>a.time);
        assert(Math.abs(b.x-a.x)<1e-5||Math.abs(b.y-a.y)<1e-5);
      }
    }
    function positionAt(timeline,time) {
      const i=timeline.findIndex(frame=>frame.time>=time);
      if(i<=0)return timeline[0];
      const a=timeline[i-1],b=timeline[i],fraction=(time-a.time)/(b.time-a.time);
      return {x:a.x+(b.x-a.x)*fraction,y:a.y+(b.y-a.y)*fraction};
    }
    for(let time=0;time<duration;time+=.05) {
      const positions=cars.map(car=>positionAt(car,time));
      for(let i=0;i<2;i++)assert(Math.hypot(positions[i].x-positions[i+1].x,positions[i].y-positions[i+1].y)>7-1e-5);
    }
  }
});


test('inactive cells preserve muted seasonal hues in both themes',()=>{
  const prepared=prepareRailway(demo);
  for(const mode of ['dark','light']){
    const svg=renderRailway(demo,prepared,mode);
    const muted=new Map();
    for(const match of svg.matchAll(/fill="(#[0-9A-Fa-f]{6})" data-date="[^"]+" data-count="0" data-season="([^"]+)" data-level="0"/g)){
      const [_,color,season]=match;
      if(muted.has(season))assert.equal(muted.get(season),color);
      muted.set(season,color);
      const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
      assert(Math.max(...rgb)-Math.min(...rgb)<=48);
      assert(Math.max(...rgb)-Math.min(...rgb)>10);
    }
    assert.equal(muted.size,4);assert.equal(new Set(muted.values()).size,4);
    for(const season of muted.keys())assert(svg.includes(`id="inactive-${season}"`));
  }
});


test('seasonal scenery includes festive motifs and stays outside station cells',()=>{
  const prepared=prepareRailway(demo);
  const svg=renderRailway(demo,prepared);
  const kinds=new Set(prepared.decorations.values());
  assert(kinds.size>=18);
  for(const kind of ['kadomatsu','hanami-lantern','matsuri-stall','tsukimi'])assert(svg.includes(`id="${kind}"`));
  for(const [id,kind] of prepared.decorations)assert(!prepared.network.stationIds.has(id)&&!!kind);
});
