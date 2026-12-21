globalThis.HexGrenadeScatter = (() => {
  const directions = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
  const distance = (a,b) => (Math.abs(a.q-b.q)+Math.abs(a.r-b.r)+Math.abs(a.q+a.r-b.q-b.r))/2;
  function resolve({source,target,skill=0,width,height,lightingPenalty=15,blocked=new Set()},random=Math.random) {
    const legal = point => point.r>=0&&point.r<height&&point.q+Math.floor(point.r/2)>=0&&point.q+Math.floor(point.r/2)<width&&!blocked.has(point.q+','+point.r);
    if(!legal(target))throw Error('Grenade target must be an unblocked board cell');
    const roll=1+Math.floor(random()*100),bonus=5*skill,total=roll+bonus,difficulty=25+5*distance(source,target)+lightingPenalty,deficit=Math.max(0,difficulty-total);
    const result={roll,bonus,total,difficulty,deficit,exact:deficit===0,aim:{...target},landing:{...target},path:[]};
    if(!deficit)return result;
    const rays=directions.map(([dq,dr])=>{
      const path=[];
      for(let step=1;step<=(deficit<=25?1:3);step++){
        const point={q:target.q+dq*step,r:target.r+dr*step};if(!legal(point))break;path.push(point);
      }
      return path;
    }).filter(path=>path.length);
    if(!rays.length)return {...result,blockedBounce:true};
    const ray=rays[Math.floor(random()*rays.length)],steps=deficit<=25?1:Math.min(ray.length,1+Math.floor(random()*3));
    result.path=ray.slice(0,steps);result.landing={...result.path.at(-1)};
    return result;
  }
  return {resolve};
})();
