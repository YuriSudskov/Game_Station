import {ITEMS} from './data.js';
import {receiveHikeHabar} from './game.js';
import {METRO,distance} from './hike-map-model.js';
import {applyTimedRadiation} from './hike-radiation.js';
import {advanceWeather} from './hike-weather.js';
export const friendlyMetro=s=>METRO.some(m=>!m.grey&&distance(s,m)===0);
export function shipHabar(state,main){
 if(state.trialMode)throw Error('Тестовые копии не переносят вещи в основную игру.');
 if(!friendlyMetro(state)||state.ended||state.rest||state.pending?.length)throw Error('Скинуть хабар можно только на нашей станции вне событий.');
 const entries=(state.cargo??[]).filter(r=>ITEMS[r.item]?.type==='habar'&&r.qty>0);if(!entries.length)throw Error('В сумке нет хабара.');
 const receipt=state.hikeRunId+':habar:'+(state.habarShipments??0),nextMain=receiveHikeHabar(main,entries,receipt);
 let next=applyTimedRadiation(state,20);next.cargo=next.cargo.filter(r=>ITEMS[r.item]?.type!=='habar');next.habarShipments=(state.habarShipments??0)+1;
 let spent=0;for(const h of next.heroes){if(h.dead||h.hp<=0||h.unconscious)continue;if(next.filters>0){next.filters--;spent++;}else h.unconscious=true;}
 const end=next.elapsedMinutes+20;next={...advanceWeather(next,end),elapsedMinutes:end,spentFilters:(next.spentFilters??0)+spent};
 if(next.heroes.every(h=>h.dead||h.hp<=0||h.unconscious)){next.failed=next.ended=true;next.deathCell=`${next.q},${next.r}`;}
 return {state:next,main:nextMain,count:entries.reduce((n,r)=>n+r.qty,0)};
}
