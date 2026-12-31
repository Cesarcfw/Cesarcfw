// Modular pixel tiles. All station artwork fits within its 21×21 day cell.
export const palette = {
 dark: {
   surface:'#14171D', panel:'#0F151D', border:'#364353', text:'#E2E6EE', muted:'#A9B4C6', primary:'#A0CAFE', accent:'#EEBF6B', rail:'#C7C7B9', tie:'#5D4837', trackBed:'#514B39', ballast:'#8C7757',
   winter:['#384B59','#4B788C','#588EAC','#79B8D6','#ACD9EE'],
   spring:['#55404D','#796D83','#A56890','#D284AB','#F3B5D0'],
   summer:['#3F5342','#4D8044','#69A552','#86C76D','#B4E79C'],
   autumn:['#55483A','#97703F','#B68B48','#DDA352','#F3D08A']
 },
 light: {
   surface:'#F8FAFD', panel:'#EDF2F9', border:'#B6C2D4', text:'#161B22', muted:'#4A5568', primary:'#0F426F', accent:'#9C5B10', rail:'#5B6263', tie:'#79583C', trackBed:'#C3AD81', ballast:'#D3C098',
   winter:['#C7D5E1','#B8D8E9','#84B6D7','#4887B1','#245B89'],
   spring:['#E5CCD9','#EFC2D5','#E799BC','#CB6497','#A43F76'],
   summer:['#C6DAC3','#A4CB88','#7DBD75','#4B975F','#246B42'],
   autumn:['#E7D6BC','#F0D0A5','#E9AD6C','#C7813B','#995A25']
 }
};
export const seasonalScenery = {
  winter:{field:['snow','snow-pine','snow-lantern','snowman','kadomatsu','dead-tree','rocks','pond'],track:['snow-pine','snow-lantern','dead-tree','kadomatsu']},
  spring:{field:['tree','garden','hanami-lantern','hanami-picnic','sakura-petals','shrub','pond','dead-scrub'],track:['tree','hanami-lantern','sakura-petals']},
  summer:{field:['oak','shrub','crops','pond','matsuri-stall','matsuri-lantern','uchiwa','furin','garden'],track:['tree','matsuri-lantern','furin']},
  autumn:{field:['tree','crops','shrub','rocks','tsukimi','harvest','autumn-torii','maple-leaves'],track:['tree','autumn-torii','maple-leaves']}
};

const shape = (x,y,w,h,fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const path = (d,fill) => `<path d="${d}" fill="${fill}"/>`;
const sprite = (id,body,size=19) => `<symbol id="${id}" viewBox="0 0 ${size} ${size}" overflow="hidden"><g shape-rendering="crispEdges">${body}</g></symbol>`;

// Transparent, irregular terrain details preserve the seasonal contribution color beneath them.
function groundSymbols() {
  const shadow='#263C2B', highlight='#F7EAB7';
  const patterns=[
    [[2,3],[12,2],[6,12],[15,15]],
    [[4,2],[14,6],[2,12],[10,16]],
    [[2,7],[10,2],[15,12],[5,16]],
    [[5,4],[13,3],[2,15],[11,12]]
  ];
  const textures=patterns.map((positions,index)=>sprite(`ground-${index}`,positions.map(([x,y],i)=>`<g opacity="${i%2 ? .25 : .35}">${shape(x,y,1,2,shadow)}${shape(x+1,y+1,2,1,highlight)}${shape(x+2,y-1,1,1,shadow)}</g>`).join(''))).join('');
  const crops=sprite('crops',[
    shape(1,3,17,13,'#534E30'),shape(2,4,15,11,'#A2894C'),
    ...[4,8,12].flatMap(x=>[shape(x,5,2,9,'#52713B'),shape(x,5,1,9,'#BCD17C'),shape(x+1,7,2,1,'#D9D18F'),shape(x+1,11,2,1,'#91AF59')]),
    shape(2,3,15,1,'#D2B56D'),shape(2,15,15,1,'#6A5E3D')
  ].join(''));
  const pond=sprite('pond',[
    path('M4 3H13V5H16V8H18V13H15V15H11V17H5V15H2V12H0V7H2V5H4Z','#71664D'),
    path('M5 4H12V6H15V9H17V12H14V14H10V16H6V14H3V11H1V8H3V6H5Z','#557F83'),
    path('M5 5H11V7H14V10H15V12H12V14H6V12H4V9H2V8H4V7H5Z','#78A7AB'),
    shape(5,8,5,1,'#BDD6CD'),shape(10,11,4,1,'#B8D8D1'),shape(3,10,2,1,'#436C73'),shape(7,14,4,1,'#416B70'),shape(3,4,2,2,'#708F46'),shape(15,7,1,3,'#819D50')
  ].join(''));
  const garden=sprite('garden',[
    path('M3 9H5V6H10V7H14V10H17V15H14V17H6V15H2V12H3Z','#56864D'),
    shape(4,11,2,1,'#9BC26B'),shape(7,8,2,4,'#8DC267'),shape(13,12,2,2,'#3E6740'),
    ...[[5,8],[9,12],[12,9],[15,13]].map(([x,y],i)=>shape(x,y,2,2,['#F6D6B3','#F3AFC7','#F8D79B','#EEE9D3'][i]))
  ].join(''));
  const rocks=sprite('rocks',[
    path('M3 13H4V10H8V12H10V15H3Z','#68766C'),path('M4 10H8V11H5V13H4Z','#C1C6A9'),
    path('M11 5H14V7H16V10H10V7H11Z','#979987'),shape(12,5,2,1,'#D6D2B7'),shape(11,8,4,1,'#6B7266')
  ].join(''));
  const shrub=sprite('shrub',[
    path('M2 12H4V8H8V6H12V7H15V11H17V15H14V17H4V15H2Z','#345E3D'),
    path('M5 9H8V7H11V9H14V12H12V14H5Z','#67914D'),shape(6,9,3,1,'#B6CD78'),shape(12,11,2,1,'#91B264')
  ].join(''));
  const snow=sprite('snow',[
    path('M1 12H3V9H5V7H8V9H10V12H8V14H3V13H1Z','#CADFE1'),shape(5,8,3,1,'#F7F9EE'),
    path('M11 4H13V3H15V5H17V8H15V10H11V9H10V6H11Z','#AFCACE'),shape(12,4,3,2,'#F1F5EC')
  ].join(''));
  const oak=sprite('oak',[
    shape(8,10,3,6,'#835D3E'),shape(9,13,1,3,'#BC8756'),
    path('M6 2H9V1H13V3H16V6H18V10H16V12H13V14H6V12H2V8H1V5H4V3H6Z','#386341'),
    path('M5 4H8V2H12V4H15V7H16V10H13V11H5V9H3V6H5Z','#679B54'),
    shape(7,3,4,1,'#B0C478'),shape(4,6,3,2,'#8EB65F'),shape(11,6,3,1,'#A8C775'),shape(6,9,3,1,'#81A956')
  ].join(''));
  const deadTree=sprite('dead-tree',[
    path('M7 16H11V14H10V4H9V1H7V4H8V15H5V16Z','#5A5A5A'),
    path('M8 10H6V8H4V5H3V8H5V10H6V12H8Z','#777777'),
    path('M10 8H12V6H14V3H15V7H13V9H11V11H10Z','#858585'),
    shape(9,4,1,10,'#A0A0A0'),shape(3,16,3,1,'#8A8A8A'),shape(13,16,3,1,'#777777')
  ].join(''));
  const deadScrub=sprite('dead-scrub',[
    path('M2 14H5V12H4V9H5V12H7V7H8V12H10V10H11V13H13V11H15V15H2Z','#797979'),
    shape(6,10,1,2,'#B5B5B5'),shape(10,10,1,2,'#BBBBBB'),shape(3,15,12,1,'#505050'),shape(16,14,2,1,'#A0A0A0')
  ].join(''));
  const deadField=sprite('dead-field',[
    shape(2,4,15,11,'#777777'),shape(3,5,13,9,'#969696'),
    ...[4,8,12].flatMap(x=>[shape(x,6,2,7,'#666666'),shape(x,7,1,1,'#B1B1B1'),shape(x+1,11,1,1,'#B1B1B1')]),
    shape(2,14,15,1,'#5D5D5D')
  ].join(''));
  return textures+crops+pond+garden+rocks+shrub+snow+oak+deadTree+deadScrub+deadField+festivalSymbols();
}

function festivalSymbols() {
  const pine=sprite('snow-pine',[
    shape(8,12,3,5,'#80684C'),path('M9 1H10V4H12V6H14V9H17V12H15V15H4V13H2V11H5V8H7V5H9Z','#476D68'),
    path('M9 1H10V4H12V6H7V5H9Z','#E9F4F2'),path('M7 8H12V9H14V11H9V10H5V9H7Z','#C9E4E0'),shape(4,13,11,2,'#A5CED0')
  ].join(''));
  const snowman=sprite('snowman',[
    path('M6 9H13V10H15V13H16V15H14V17H5V16H3V13H5V11H6Z','#D7E7E8'),path('M7 3H12V4H14V7H13V9H6V8H5V5H6Z','#F2F5EF'),shape(6,2,7,2,'#414C57'),shape(8,0,4,3,'#40515C'),shape(7,5,1,1,'#2D373D'),shape(11,5,1,1,'#2D373D'),shape(9,7,3,1,'#CF824E'),shape(5,9,9,2,'#C56B67'),shape(12,10,2,4,'#A65352'),shape(8,13,1,1,'#7E9296')
  ].join(''));
  const snowLantern=sprite('snow-lantern',[
    shape(5,15,9,2,'#77898D'),shape(7,13,5,2,'#ABBEC0'),shape(8,9,3,5,'#8A969A'),shape(5,7,9,3,'#5F797E'),shape(6,5,7,4,'#EEC283'),shape(8,5,1,4,'#677D82'),path('M4 4H6V2H8V1H11V2H13V4H15V6H4Z','#DCE9E8'),shape(4,6,11,1,'#708B8D'),shape(3,16,13,1,'#D6E4E5')
  ].join(''));
  const kadomatsu=sprite('kadomatsu',[
    path('M2 12H4V8H6V11H8V4H10V1H12V10H14V5H16V12H17V15H2Z','#638665'),shape(8,3,2,10,'#9CB873'),shape(10,1,2,12,'#759B5F'),shape(14,5,2,7,'#C5C88A'),shape(8,3,2,1,'#E9D9A9'),shape(10,1,2,1,'#EEE2BC'),shape(14,5,2,1,'#E7D6A0'),shape(5,12,10,5,'#9B7850'),shape(5,13,10,1,'#DCB56F'),shape(5,15,10,1,'#D4A764'),shape(3,11,3,2,'#C46C63'),shape(13,11,3,2,'#D4786C')
  ].join(''));
  const hanamiLantern=sprite('hanami-lantern',[
    shape(2,2,1,15,'#8A5B49'),shape(16,2,1,15,'#8A5B49'),path('M3 3H6V4H13V3H16V4H13V5H6V4H3Z','#B28D72'),...[[5,5],[11,5]].flatMap(([x,y])=>[shape(x,y,4,1,'#A36169'),shape(x,y+1,4,4,'#EBA8BD'),shape(x+1,y+2,2,2,'#F8DAD4'),shape(x,y+5,4,1,'#AD6F77'),shape(x+1,y+6,2,1,'#C8947F')]),shape(2,16,3,1,'#B79A80'),shape(15,16,3,1,'#B79A80')
  ].join(''));
  const hanamiPicnic=sprite('hanami-picnic',[
    shape(2,6,15,11,'#B76679'),...Array.from({length:4},(_,i)=>shape(3+i*3,7,1,9,'#E4B4B6')),...Array.from({length:3},(_,i)=>shape(3,8+i*3,13,1,'#E4B4B6')),shape(6,9,7,5,'#F0D6AF'),shape(7,10,1,3,'#9A7255'),shape(8,10,2,2,'#E0A3B6'),shape(10,10,2,2,'#E9E4CF'),shape(12,10,1,2,'#9FBA81'),shape(4,12,2,2,'#E4CCA0'),shape(12,13,3,2,'#8E926E')
  ].join(''));
  const sakuraPetals=sprite('sakura-petals',[
    ...[[3,3],[12,5],[7,11],[14,14],[4,15]].flatMap(([x,y],i)=>[shape(x,y,2,1,i%2?'#E7A5B1':'#F0BDCC'),shape(x+1,y+1,2,1,'#D88DA5'),shape(x+2,y,1,1,'#F6D8CC')])
  ].join(''));
  const matsuriStall=sprite('matsuri-stall',[
    shape(3,7,2,10,'#7D5D4B'),shape(14,7,2,10,'#7D5D4B'),shape(4,12,11,4,'#A77D54'),shape(4,12,11,1,'#E4B980'),path('M2 7H4V4H6V2H13V4H15V7H17V9H2Z','#A95757'),shape(5,4,3,4,'#E9D5AB'),shape(10,4,3,4,'#E9D5AB'),shape(2,8,15,1,'#7D4643'),shape(7,9,5,3,'#F0CB83'),shape(8,9,1,2,'#8B634D'),shape(2,10,2,3,'#D98567'),shape(15,10,2,3,'#D98567')
  ].join(''));
  const matsuriLantern=sprite('matsuri-lantern',[
    shape(2,1,1,17,'#7D5D4B'),shape(16,1,1,17,'#7D5D4B'),shape(3,3,13,1,'#A58261'),...[[4,5],[9,5],[13,5]].flatMap(([x,y],i)=>[shape(x,y,3,1,'#A1504B'),shape(x,y+1,3,4,i===1?'#E9C583':'#D67B6B'),shape(x+1,y+2,1,3,'#F5CD9A'),shape(x,y+5,3,1,'#874A4A'),shape(x+1,y+6,1,2,'#B68759')])
  ].join(''));
  const uchiwa=sprite('uchiwa',[
    path('M5 2H13V4H16V7H17V10H15V12H12V13H10V17H8V13H5V12H2V10H1V7H3V4H5Z','#609AA1'),path('M5 3H13V5H15V8H16V10H13V12H5V10H3V8H4V5H5Z','#9AD2C9'),shape(8,3,2,9,'#ECE3B8'),shape(5,5,1,5,'#C0E2D0'),shape(12,5,1,5,'#E3E2BD'),shape(8,12,2,5,'#A88451'),shape(5,8,7,1,'#D17B6E')
  ].join(''));
  const furin=sprite('furin',[
    shape(4,2,1,15,'#886650'),shape(4,2,11,1,'#BD9674'),shape(11,3,1,3,'#998575'),path('M9 6H14V7H15V11H13V13H9V12H8V8H9Z','#87C6C8'),shape(10,7,3,1,'#E2EBD6'),shape(11,11,1,3,'#D3C98F'),shape(10,13,3,4,'#E5D4A7'),shape(11,14,1,2,'#CB7F72')
  ].join(''));
  const tsukimi=sprite('tsukimi',[
    shape(2,13,15,3,'#87674E'),shape(4,12,11,1,'#D4B780'),shape(7,10,5,2,'#D4B780'),shape(6,8,2,2,'#F1E3BA'),shape(9,8,2,2,'#EFE3BD'),shape(12,8,2,2,'#E0CE9E'),shape(8,6,2,2,'#F2E6B7'),shape(11,6,2,2,'#F0E0B2'),shape(10,4,2,2,'#F5E8C4'),shape(3,5,1,8,'#A48855'),shape(3,3,2,2,'#D9C58A'),shape(15,4,1,9,'#A48855'),shape(14,2,2,3,'#E0C892')
  ].join(''));
  const harvest=sprite('harvest',[
    shape(3,9,13,7,'#805E43'),shape(3,10,13,1,'#C19560'),shape(4,13,11,1,'#C19560'),shape(4,9,11,1,'#D5AC71'),...[[5,6],[9,4],[12,6]].flatMap(([x,y],i)=>[shape(x,y,4,4,['#CF8D52','#DFA765','#C17A4C'][i]),shape(x+1,y-1,1,1,'#7F9460'),shape(x+1,y+1,2,2,'#E5BD7C')]),shape(4,15,11,1,'#5D4D3B')
  ].join(''));
  const torii=sprite('autumn-torii',[
    shape(4,5,2,12,'#9A5249'),shape(13,5,2,12,'#9A5249'),shape(5,6,1,9,'#D48065'),shape(14,6,1,9,'#D48065'),path('M1 2H4V3H15V2H18V5H1Z','#C77259'),shape(3,6,13,2,'#CE8063'),shape(8,5,3,4,'#E1B17B'),shape(8,6,3,1,'#875E49'),shape(3,15,4,2,'#66685B'),shape(12,15,4,2,'#66685B')
  ].join(''));
  const mapleLeaves=sprite('maple-leaves',[
    ...[[3,3],[10,4],[6,11],[13,13]].flatMap(([x,y],i)=>[path(`M${x+1} ${y}h1v1h2v1h-1v2h-3v-2h-1v-1h2Z`,['#C17B55','#E4AB6B','#BA6254','#DA9360'][i]),shape(x+1,y+4,1,1,'#9C724E')])
  ].join(''));
  return pine+snowman+snowLantern+kadomatsu+hanamiLantern+hanamiPicnic+sakuraPetals+matsuriStall+matsuriLantern+uchiwa+furin+tsukimi+harvest+torii+mapleLeaves;

}
// Each station uses a 42px detail grid rendered into exactly one 21px day cell.
const station = (id,body) => sprite(`station-${id}`,body,42);

export function stationSymbols() {
  const ink='#152637', dark='#21384B', slate='#42617A', blue='#638DA5';
  const alloy='#A8C2CB', ceramic='#DCE7E4', glass='#23536B', glassShade='#183A51';
  const cyan='#65E2DD', glow='#C7FAF1', amber='#FFCC83', vermilion='#D66A55', redShade='#843D43';
  const platform='#78929D', platformEdge='#C1D2D2', foundation='#344857';

  // Level 1: a compact transit pod with Japanese upturned canopy and a luminous timetable.
  const shelter=station(1,[
    path('M9 24H33V27H31V29H10V27H7V25H9Z',foundation),
    shape(8,23,25,3,platform),shape(9,23,23,1,platformEdge),shape(11,26,21,1,dark),
    shape(11,12,2,12,ink),shape(12,13,1,10,alloy),shape(28,12,2,12,ink),shape(29,13,1,10,alloy),
    shape(13,13,15,9,glassShade),shape(14,14,13,5,glass),shape(15,14,5,1,blue),shape(20,14,1,5,ink),
    path('M7 9H11V10H13V7H16V5H26V7H29V10H31V9H35V13H7Z',ink),
    path('M11 10H15V8H17V6H25V8H27V10H31V11H11Z',slate),
    shape(16,6,10,1,blue),shape(9,12,24,1,cyan),shape(12,13,18,1,dark),
    shape(15,18,10,2,alloy),shape(16,20,1,2,ink),shape(23,20,1,2,ink),shape(15,18,10,1,ceramic),
    shape(25,14,2,4,ink),shape(25,14,2,1,glow),shape(25,16,2,1,amber),
    shape(34,15,1,9,redShade),shape(33,14,4,4,dark),shape(34,15,2,2,cyan),shape(34,17,2,1,vermilion)
  ].join(''));

  // Level 2: a one-storey neighborhood station, vermilion supports and a glass ticket lobby.
  const local=station(2,[
    path('M5 25H36V28H33V30H7V28H4V26H5Z',foundation),shape(5,24,32,3,platform),shape(6,24,30,1,platformEdge),
    shape(8,11,25,14,dark),shape(10,12,21,12,ceramic),shape(30,12,3,12,slate),shape(10,23,21,1,blue),
    shape(10,13,2,11,vermilion),shape(29,13,2,11,vermilion),shape(11,13,1,10,amber),shape(30,13,1,10,redShade),
    shape(13,15,6,6,ink),shape(14,16,4,4,glass),shape(14,16,4,1,cyan),shape(16,17,1,3,blue),
    shape(21,15,6,10,ink),shape(22,16,4,8,glass),shape(22,16,4,1,glow),shape(24,17,1,7,blue),shape(25,22,1,1,amber),
    path('M3 12H7V10H10V8H14V5H27V7H31V9H35V11H39V14H3Z',ink),
    path('M7 11H11V9H14V7H27V9H31V11H35V12H7Z',slate),shape(14,6,13,1,blue),
    ...[10,14,18,22,26,30].map(x=>shape(x,11,1,2,alloy)),shape(5,13,33,1,vermilion),shape(8,14,27,1,cyan),
    shape(17,13,9,3,dark),shape(18,14,7,1,cyan),shape(19,15,4,1,glow),
    shape(5,18,2,6,dark),shape(4,17,4,2,amber),shape(34,20,3,1,ceramic)
  ].join(''));

  // Level 3: regional maglev hub with layered temple-style canopy, panoramic lit windows and a roof antenna.
  const regional=station(3,[
    path('M2 26H40V29H37V31H5V29H1V27H2Z',foundation),shape(2,25,38,3,platform),shape(3,25,36,1,platformEdge),
    shape(5,13,32,13,dark),shape(7,14,28,11,ceramic),shape(33,14,4,12,slate),shape(7,24,28,1,blue),
    shape(7,14,2,12,vermilion),shape(33,14,2,12,vermilion),shape(8,15,1,10,amber),
    ...[10,15,28].flatMap(x=>[shape(x,17,5,5,ink),shape(x+1,18,3,3,glass),shape(x+1,18,3,1,cyan),shape(x+2,19,1,2,blue)]),
    shape(21,16,6,10,ink),shape(22,17,4,8,glass),shape(22,17,4,1,glow),shape(23,18,1,7,blue),
    path('M1 13H5V11H8V9H12V6H16V4H26V6H30V9H34V11H37V13H41V16H1Z',ink),
    path('M5 12H9V10H13V7H16V5H26V7H29V10H33V12H38V14H5Z',slate),shape(16,5,10,1,blue),
    shape(12,8,18,2,dark),shape(15,8,12,1,cyan),shape(2,15,39,1,vermilion),
    ...Array.from({length:9},(_,i)=>shape(5+i*4,13,2,1,alloy)),
    shape(16,13,13,3,ink),shape(18,14,9,1,glow),shape(19,15,7,1,cyan),
    shape(20,1,2,4,alloy),shape(19,1,4,1,cyan),shape(18,2,1,1,amber),
    shape(3,18,1,7,ink),shape(2,17,3,2,amber),shape(38,18,1,7,ink),shape(37,17,3,2,amber)
  ].join(''));

  // Level 4: flagship terminal, layered Japanese gables, red structural gate and a digital spire.
  const central=station(4,[
    path('M0 27H42V29H39V32H3V29H0Z',foundation),shape(0,26,42,3,platform),shape(1,26,40,1,platformEdge),
    shape(3,12,36,15,dark),shape(5,14,32,11,ceramic),shape(5,23,32,3,slate),
    shape(2,13,3,13,ink),shape(37,13,3,13,ink),shape(5,14,32,1,alloy),
    ...[6,12,26,32].flatMap(x=>[shape(x,16,5,7,ink),shape(x+1,17,3,5,glass),shape(x+1,17,3,1,cyan),shape(x+2,18,1,4,blue),shape(x,23,5,1,alloy)]),
    path('M0 12H3V10H6V8H11V6H16V9H26V6H31V8H36V10H39V12H42V15H0Z',ink),
    path('M3 11H6V9H11V8H15V11H27V8H31V9H36V11H39V13H3Z',slate),
    ...[3,7,11,27,31,35].map(x=>shape(x,12,2,1,alloy)),shape(0,14,42,1,vermilion),shape(3,15,36,1,cyan),
    shape(15,7,12,20,ink),shape(17,9,8,17,alloy),shape(15,17,2,10,vermilion),shape(25,17,2,10,vermilion),
    shape(16,17,1,9,amber),shape(25,17,1,9,amber),
    shape(18,19,6,8,ink),shape(19,20,4,6,glass),shape(19,20,4,1,glow),shape(20,21,1,5,blue),
    path('M12 10H14V8H16V6H18V3H24V6H26V8H28V10H30V12H12Z',ink),
    path('M15 9H17V7H19V4H23V7H25V9H27V10H15Z',slate),shape(19,3,4,1,blue),shape(12,11,18,1,cyan),
    shape(17,12,8,5,glassShade),shape(18,13,6,3,cyan),shape(20,13,1,3,ink),shape(21,15,2,1,ink),
    shape(16,17,10,2,vermilion),shape(18,17,6,1,amber),
    shape(20,0,2,3,alloy),shape(19,0,4,1,glow),shape(1,19,1,7,ink),shape(0,18,3,2,amber),shape(40,19,1,7,ink),shape(39,18,3,2,amber),
    shape(16,27,10,1,glow),shape(17,28,8,1,blue)
  ].join(''));
  return shelter+local+regional+central;
}

export function renderStationPreview() {
  const levels=[['Parada','Abrigo de transporte'],['Local','Estação de bairro'],['Regional','Terminal maglev'],['Principal','Terminal com torre-relógio']];
  const examples=levels.map(([title,detail],i)=>{
    const x=20+i*230;
    return `<g transform="translate(${x} 66)"><rect width="210" height="220" rx="8" fill="#202B32" stroke="#44565E"/><rect x="21" y="10" width="168" height="168" rx="4" fill="#526E65"/><use href="#station-${i+1}" xlink:href="#station-${i+1}" x="21" y="10" width="168" height="168"/><text x="105" y="194" text-anchor="middle" fill="#F2E6D2" font-size="15" font-weight="700">${title}</text><text x="105" y="212" text-anchor="middle" fill="#B9C4C7" font-size="11">${detail}</text></g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="940" height="310" viewBox="0 0 940 310" role="img" aria-label="Quatro estações em pixel art, ampliadas"><defs>${stationSymbols()}</defs><rect width="940" height="310" rx="10" fill="#141A22"/><g font-family="Segoe UI,Arial,sans-serif"><text x="20" y="30" fill="#E2E6EE" font-size="21" font-weight="700">Estações · Japão sci-fi</text><text x="20" y="49" fill="#A9B4C6" font-size="13">Artes ampliadas · Cada estação ocupa uma única célula no mapa</text>${examples}</g></svg>`;
}

export function trainSymbols() {
 // Original Japanese sci-fi electric set: two streamlined cab cars and a passenger car.
 const trainCab=`<g id="train-cab" shape-rendering="crispEdges">${shape(-5,-1,1,2,'#526A78')}${path('M-4 -3H3V-2H4V-1H5V1H4V2H3V3H-4Z','#152637')}${path('M-3 -2H3V-1H4V1H3V2H-3Z','#DCE7E4')}${shape(-3,1,6,1,'#42617A')}${shape(-3,-1,2,1,'#23536B')}${shape(0,-1,2,1,'#65E2DD')}${shape(3,-1,1,2,'#23536B')}${shape(4,0,1,1,'#FFCC83')}${shape(-3,-2,4,1,'#A8C2CB')}${shape(-3,2,4,1,'#D66A55')}</g>`;
 const trainCar=`<g id="train-car" shape-rendering="crispEdges">${shape(-5,-1,1,2,'#526A78')}${shape(4,-1,1,2,'#526A78')}${shape(-4,-3,8,6,'#152637')}${shape(-3,-2,6,4,'#DCE7E4')}${shape(-3,1,6,1,'#42617A')}${shape(-3,-1,1,1,'#65E2DD')}${shape(-1,-1,1,1,'#23536B')}${shape(1,-1,1,1,'#65E2DD')}${shape(2,-1,1,1,'#23536B')}${shape(-2,-2,4,1,'#A8C2CB')}${shape(-3,2,6,1,'#D66A55')}</g>`;

 return trainCab+trainCar;
}

export function renderTrainPreview() {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="640" height="250" viewBox="0 0 640 250" role="img" aria-label="Trem sci-fi japonês com três carros"><defs>${trainSymbols()}</defs><rect width="640" height="250" rx="10" fill="#141A22"/><g font-family="Segoe UI,Arial,sans-serif"><text x="24" y="32" fill="#E2E6EE" font-size="21" font-weight="700">Trem · Japão sci-fi</text><text x="24" y="54" fill="#A9B4C6" font-size="13">Composição ampliada · Duas cabines e um carro de passageiros</text><rect x="24" y="70" width="592" height="144" rx="6" fill="#293F42" stroke="#44565E"/><path d="M45 142H595" stroke="#8C7757" stroke-width="78"/><path d="M45 142H595" stroke="#514B39" stroke-width="60"/><path d="M45 142H595" stroke="#5D4837" stroke-width="52" stroke-dasharray="18 22"/><path d="M45 142H595" stroke="#C7C7B9" stroke-width="34"/><path d="M45 142H595" stroke="#514B39" stroke-width="16"/><g transform="translate(320 142) scale(15)"><use href="#train-cab" xlink:href="#train-cab" transform="translate(-10 0) rotate(180)"/><use href="#train-car" xlink:href="#train-car"/><use href="#train-cab" xlink:href="#train-cab" transform="translate(10 0)"/></g></g></svg>`;
}

export function railwaySymbols() {
 const trees = {
   winter:['#4E8187','#81B4B7','#F1F8FC'],spring:['#87536B','#DD85A4','#F8C8DA'],summer:['#2B654A','#6AAD72','#A8CB83'],autumn:['#98513D','#D18B45','#F2BC6D']
 };
 const treeSymbols=Object.entries(trees).map(([season,[base,mid,bright]])=>`<symbol id="tree-${season}" viewBox="0 0 9 11"><g shape-rendering="crispEdges">${shape(4,7,2,3,'#805D45')}${path('M3 0H6V2H8V4H9V7H1V5H0V3H3Z',base)}${path('M3 1H6V3H8V5H2V3H3Z',mid)}${shape(4,1,2,2,bright)}${shape(2,3,2,1,bright)}</g></symbol>`).join('');

 return groundSymbols()+stationSymbols()+treeSymbols+trainSymbols();
}
