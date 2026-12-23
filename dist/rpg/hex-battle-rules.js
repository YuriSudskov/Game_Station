// Shared by the test arena (ES module import) and the RPG (classic script).
(()=>{const arenas={tunnel:{name:'Тоннель · 12×5',width:12,height:5},wide:{name:'Помещение · 8×8',width:8,height:8},open:{name:'Станция / открытое поле · 15×8',width:15,height:8}};
function arenaForEnvironment(environment){return ({tunnel:'tunnel',room:'wide',indoor:'wide',surface:'open',outdoor:'open',station:'open'})[environment]??'wide';}
function areaDodge({agility=0,dc,damage,bigExplosion=false},random=Math.random){const roll=1+Math.floor(random()*20),dodged=roll+agility>dc;return {roll,dodged,damage:Math.round(damage*(bigExplosion?1.5:1)*(dodged?.5:1)),color:bigExplosion?'red':dodged?'white':'yellow'};}
function blastCells(item,source,target,radius=1){
 if(item!=='molotov'&&radius>1){
  const cells=[];
  for(let q=-radius;q<=radius;q++)for(let r=-radius;r<=radius;r++)
   if(Math.abs(q+r)<=radius)cells.push({q:target.q+q,r:target.r+r});
  return cells;
 }
 const steps=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
 const adjacent=steps.map(([q,r])=>({q:target.q+q,r:target.r+r}));
 if(item!=='molotov')return [{...target},...adjacent];
 const dx=(target.q+target.r/2)-(source.q+source.r/2),dy=(target.r-source.r)*.8660254;
 adjacent.sort((a,b)=>{const dot=c=>(c.q-target.q+(c.r-target.r)/2)*dx+(c.r-target.r)*.8660254*dy;return dot(b)-dot(a);});
 return [{...target},...adjacent.slice(0,3)];
}
function hexLine(source,target){
 const count=(Math.abs(source.q-target.q)+Math.abs(source.r-target.r)+Math.abs(source.q+source.r-target.q-target.r))/2,result=[];
 for(let i=1;i<=count;i++){const t=i/count;let x=source.q+(target.q-source.q)*t,z=source.r+(target.r-source.r)*t,y=-x-z;let rx=Math.round(x),ry=Math.round(y),rz=Math.round(z);const dx=Math.abs(rx-x),dy=Math.abs(ry-y),dz=Math.abs(rz-z);if(dx>dy&&dx>dz)rx=-ry-rz;else if(dy>dz)ry=-rx-rz;else rz=-rx-ry;result.push({q:rx,r:rz});}
 return result;
}
globalThis.StationHexRules=Object.freeze({hexLine,blastCells,arenas,arenaForEnvironment,areaDodge,grenadeRange:hero=>Math.max(0,3+(hero.strength??0)),bigExplosionChance:.05,burstDuration:1500,feedbackDuration:1500});})();
