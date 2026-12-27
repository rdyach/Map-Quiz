const fs=require('fs'),topo=require('topojson-client'),ts=require('topojson-simplify'),W=require('world-countries');
(async()=>{
const d3=await import('d3');const pm=await import('polylabel');const polylabel=pm.default;
const OUT=require('path').join(__dirname,'../');
let t=require('world-atlas/countries-50m.json');const t10=require('world-atlas/countries-10m.json');
t=ts.presimplify(t);t=ts.simplify(t,ts.quantile(t,.25));
const feats=topo.feature(t,t.objects.countries).features;
const raw=topo.feature(require('world-atlas/countries-50m.json'),require('world-atlas/countries-50m.json').objects.countries).features;
const geoms=t.objects.countries.geometries;
const merge=(a,b)=>{const g=geoms.filter(x=>x.properties.name===a||x.properties.name===b);return topo.merge(t,g)};
const S=100;// units per px at 1000 wide
const proj=d3.geoEqualEarth().rotate([-11,0]).precision(.1).fitWidth(1000*S,{type:'Sphere'});
const yTop=proj([11,84])[1], yBot=proj([11,-57])[1];
function shape(geo,P){ // project -> rings
  const polys=[];let ring=null,cur=null;const rings=[];
  const ctx={moveTo(x,y){ring=[[x,y]];rings.push(ring)},lineTo(x,y){ring.push([x,y])},closePath(){},arc(){}};
  d3.geoPath(P,ctx)(geo);
  return rings}
const area=r=>Math.abs(d3.polygonArea(r));
function info(rings,force){
  let d='',best=null,ba=-1;
  for(const r of rings){const a=area(r);if(a>ba){ba=a;best=r}
    const p=[];let px,py;for(const[x,y]of r){const X=Math.round(x),Y=Math.round(y);if(X===px&&Y===py)continue;p.push([X,Y]);px=X;py=Y}
    if(p.length<3)continue;
    d+='M'+p[0].join(' ')+'l';let q=[];for(let i=1;i<p.length;i++)q.push((p[i][0]-p[i-1][0])+' '+(p[i][1]-p[i-1][1]));d+=q.join(' ').replace(/ -/g,'-')+'z'}
  const xs=best.map(p=>p[0]),ys=best.map(p=>p[1]);const bb=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)].map(Math.round);
  const holes=rings.filter(r=>r!==best&&d3.polygonContains(best,r[0]));
  const sq=[best,...holes].map(r=>{const q=r.map(p=>[p[0]/2.6,p[1]]);q.push(q[0]);return q});
  const c=polylabel(sq,2);
  return{d,bb,lx:Math.round(c[0]*2.6),ly:Math.round(c[1]),r:Math.max(1,Math.round(c.distance))}}
const fix={GNQ:'Ciudad de la Paz (Malabo until 2026)',LKA:'Sri Jayawardenepura Kotte',SWZ:'Mbabane',MNG:'Ulaanbaatar',SMR:'San Marino',USA:'Washington, D.C.',ZAF:'Pretoria, Cape Town and Bloemfontein',BOL:'Sucre (seat of government: La Paz)',NRU:'Yaren (no official capital)'};
const nm={TUR:'Turkey',COD:'Democratic Republic of the Congo'};
const extra={USA:['usa','us','america','united states of america'],GBR:['uk','britain','great britain','england'],ARE:['uae','emirates'],COD:['dr congo','drc','congo kinshasa','democratic republic of congo'],COG:['congo','congo brazzaville','congo republic','republic of congo'],CIV:["cote d'ivoire",'cote divoire'],CPV:['cabo verde'],SWZ:['swaziland'],MMR:['burma'],TUR:['turkiye'],CZE:['czech republic'],MKD:['macedonia'],TLS:['east timor','timor'],VAT:['vatican','holy see'],CAF:['car'],BIH:['bosnia'],TTO:['trinidad'],ATG:['antigua'],STP:['sao tome'],KNA:['st kitts'],VCT:['st vincent'],PNG:['png'],FSM:['federated states of micronesia'],NLD:['holland'],KOR:['korea south'],PRK:['korea north'],RUS:['russian federation'],GMB:['the gambia'],BHS:['the bahamas'],SYR:[],KIR:[],LAO:[],PSE:['state of palestine'],TWN:['republic of china'],IRL:['republic of ireland']};
const rows=[],terr=[];const used=new Set();
for(const c of W.filter(c=>c.unMember||['PSE','VAT','UNK','TWN'].includes(c.cca3))){
  let g;
  if(c.cca3==='SOM')g=merge('Somalia','Somaliland');else if(c.cca3==='CYP')g=merge('Cyprus','N. Cyprus');
  else if(c.cca3==='UNK')g=feats.find(f=>f.properties.name==='Kosovo');
  else if(c.cca3==='TUV')g=topo.feature(t10,t10.objects.countries).features.find(f=>f.id===c.ccn3);
  else g=feats.find(f=>f.id===c.ccn3);
  used.add(c.ccn3);
  let rings=shape(g,proj);
  if(d3.geoArea(g)<.0004){const r=raw.find(f=>f.id===c.ccn3);if(r)rings=shape(r,proj)}
  if(!rings.length)throw c.cca3;
  const cont=c.region==='Americas'?(c.subregion==='South America'?'South America':'North America'):c.region;
  rows.push({id:c.cca3,name:nm[c.cca3]||c.name.common,region:cont,capital:fix[c.cca3]||c.capital[0],alt:extra[c.cca3]||[],...info(rings)});
  if(c.cca3==='KIR'){const p=proj([173,1.4]);const near=rings.map(r=>[Math.hypot(d3.mean(r,q=>q[0])-p[0],d3.mean(r,q=>q[1])-p[1]),r]).sort((a,b)=>a[0]-b[0])[0][1];const o=info([near]);Object.assign(rows.at(-1),{bb:o.bb,lx:o.lx,ly:o.ly,r:o.r})}}
for(const f of feats){const n=f.properties.name;if(used.has(f.id)||['Kosovo','Somaliland','N. Cyprus','Antarctica'].includes(n))continue;
  const r=shape(f,proj);if(!r.length)continue;const o=info(r);if(!o.d)continue;const m=W.find(c=>c.ccn3===f.id);terr.push({id:'x'+terr.length,name:m?m.name.common:n,terr:1,...o})}
rows.sort((a,b)=>a.name.localeCompare(b.name));
const dump=(f,a)=>fs.writeFileSync(OUT+f,'[\n'+a.map(x=>JSON.stringify(x)).join(',\n')+'\n]\n');
dump('world.json',[...rows,...terr]);
console.log(rows.length,terr.map(x=>x.name).join(),'y',yTop,yBot);
// US
const st=fs.readFileSync(__dirname+'/states.txt','utf8').trim().split('\n').map(l=>l.split('|'));
let u=require('us-atlas/states-albers-10m.json');const uf=topo.feature(u,u.objects.states).features;
const uf0=topo.feature(require('us-atlas/states-10m.json'),require('us-atlas/states-10m.json').objects.states).features;
const pa=d3.geoAlbersUsa().scale(1300).translate([487.5,305]);const id=d3.geoTransform({point(x,y){this.stream.point(x*S,y*S)}});
const us=st.map(([fips,abbr,cap,lat,lon,region,year,big,nick])=>{const f=uf.find(f=>f.id===fips),g=uf0.find(f=>f.id===fips);
  if(!d3.geoContains(g,[+lon,+lat]))console.log('OUTSIDE',abbr,cap);
  const p=pa([+lon,+lat]);const rg=shape(f,id);if(!rg.some(r=>d3.polygonContains(r,[p[0]*S,p[1]*S])))console.log('albers outside',abbr);
  return{id:abbr,name:f.properties.name,region,capital:cap,year:+year,big,nick,cx:Math.round(p[0]*S),cy:Math.round(p[1]*S),alt:[],...info(rg)}}).sort((a,b)=>a.name.localeCompare(b.name));
const dc=uf.find(f=>f.id==='11');us.push({id:'DC',name:'Washington, D.C.',terr:1,...info(shape(dc,id))});
dump('us.json',us);console.log(us.length,new Set(us.map(x=>x.capital)).size);
})()
