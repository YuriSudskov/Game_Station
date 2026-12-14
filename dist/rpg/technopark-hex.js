const W=8,H=5;
const key=(q,r)=>q+','+r;
function neighbors(q,r){return [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]].map(([a,b])=>[q+a,r+b]).filter(([a,b])=>b>=0&&b<H&&a+Math.floor(b/2)>=0&&a+Math.floor(b/2)<W-b%2);}
const distance=(a,b)=>(Math.abs(a.q-b.q)+Math.abs(a.r-b.r)+Math.abs(a.q+a.r-b.q-b.r))/2;
function paths(unit,units,blocked=new Set()){const result=new Map([[key(unit.q,unit.r),[]]]),queue=[[unit.q,unit.r]];const occupied=new Set(units.filter(u=>u.hp>0&&u!==unit).map(u=>key(u.q,u.r)));for(let i=0;i<queue.length;i++){const [q,r]=queue[i],path=result.get(key(q,r));for(const [a,b]of neighbors(q,r)){const k=key(a,b);if(result.has(k)||blocked.has(k)||occupied.has(k))continue;result.set(k,[...path,[a,b]]);queue.push([a,b]);}}return result;}


