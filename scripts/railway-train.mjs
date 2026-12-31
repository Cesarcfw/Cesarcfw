// A bidirectional consist. The two end cars exchange the leading role on reversals.
// The 20px maximum offset fits inside a 21px rail segment, so a turnback is continuous.
export const carOffsets=[0,10,20];

export function buildConsistTimeline(simulation,network,center,cellSize) {
  let distance=0;
  const frames=simulation.frames.map((frame,index)=>{
    const point=center(network.nodes.get(frame.id));
    if(index&&frame.id!==simulation.frames[index-1].id)distance+=cellSize;
    return {point,time:frame.time,distance};
  });
  const length=distance;
  const segments=[];
  for(let i=1;i<frames.length;i++) {
    const a=frames[i-1],b=frames[i];
    if(a.distance===b.distance)continue;
    const heading=Math.atan2(b.point[1]-a.point[1],b.point[0]-a.point[0])*180/Math.PI;
    segments.push({a:a.point,b:b.point,heading});
  }
  if(!segments.length)throw new Error('O trem precisa de um trajeto percorrível.');
  const opposite=(a,b)=>Math.abs(a-b)%360===180;
  const reversals=[];
  for(let i=1;i<segments.length;i++)if(opposite(segments[i-1].heading,segments[i].heading))reversals.push(i*cellSize);
  if(opposite(segments.at(-1).heading,segments[0].heading))reversals.push(length);
  // A cycle with an odd number of direction changes must run twice so the consist also returns to its initial orientation.
  const cycles=reversals.length%2?2:1;
  const duration=simulation.duration*cycles;
  const trainLength=carOffsets.at(-1);
  function intervalAt(d) {
    if(!reversals.length)return {reversed:false,previous:null,next:null};
    const completed=Math.floor(d/length), within=d-completed*length, base=completed*length;
    const prior=reversals.filter(r=>r<=within);
    const previous=prior.length?base+prior.at(-1):base-length+reversals.at(-1);
    const nextLocal=reversals.find(r=>r>within);
    const next=nextLocal===undefined?base+length+reversals[0]:base+nextLocal;
    return {reversed:(completed*reversals.length+prior.length)%2!==0,previous,next};
  }
  function carDistance(d,index,interval) {
    // After a turnback the new leading cab is already a train-length down the rail.
    // Progress over the next leg closes that offset before reaching its next turnback.
    const head=interval.next===null?d:d+trainLength*(interval.next-d)/(interval.next-interval.previous);
    const gap=interval.reversed?trainLength-carOffsets[index]:carOffsets[index];
    return head-gap;
  }
  function sample(d) {
    const wrapped=((d%length)+length)%length;
    const segment=segments[Math.floor(wrapped/cellSize)];
    const fraction=(wrapped%cellSize)/cellSize;
    return {x:segment.a[0]+(segment.b[0]-segment.a[0])*fraction,y:segment.a[1]+(segment.b[1]-segment.a[1])*fraction,heading:segment.heading};
  }
  function at(d,time,index) {
    const interval=intervalAt(d),location=sample(carDistance(d,index,interval));
    // Both outer cars have a cab facing outward. The central body is symmetric.
    const heading=location.heading+((index===0&&interval.reversed)||(index===2&&!interval.reversed)?180:0);
    return {time,x:location.x,y:location.y,heading};
  }
  const extended=[];
  for(let cycle=0;cycle<cycles;cycle++) {
    for(let i=cycle?1:0;i<frames.length;i++)extended.push({time:frames[i].time+cycle*simulation.duration,distance:frames[i].distance+cycle*length});
  }
  const cars=carOffsets.map((_,index)=>{
    const timeline=[at(0,0,index)];
    for(let i=1;i<extended.length;i++) {
      const a=extended[i-1],b=extended[i];
      const interval=intervalAt(a.distance);
      // Insert every trailing-car corner between reference frames to keep it on the rails.
      if(b.distance>a.distance) {
        const start=carDistance(a.distance,index,interval),end=carDistance(b.distance,index,interval);
        const first=Math.floor(start/cellSize)+1,last=Math.ceil(end/cellSize)-1;
        for(let k=first;k<=last;k++) {
          const fraction=(k*cellSize-start)/(end-start);
          const d=a.distance+(b.distance-a.distance)*fraction;
          const time=a.time+(b.time-a.time)*fraction;
          if(time>a.time+1e-8&&time<b.time-1e-8)timeline.push(at(d,time,index));
        }
      }
      timeline.push(at(b.distance,b.time,index));
    }
    return timeline;
  });
  return {cars,duration,cycles};
}
