import {hikeDeparture} from './game.js';
export const HIKE_KEY='station-hike-map-prototype-v2';
const MAIN='stantsiya-save-v1',PENDING='station-hike-departure-pending-v1';
export function recoverDeparture(storage){const raw=storage.getItem(PENDING);if(!raw)return;const {trip,loadout}=JSON.parse(raw);const main=hikeDeparture(JSON.parse(storage.getItem(MAIN)),loadout,trip.hikeRunId);storage.setItem(MAIN,JSON.stringify(main));storage.setItem(HIKE_KEY,JSON.stringify(trip));storage.removeItem(PENDING);return trip;}
export function commitDeparture(storage,trip,loadout){storage.setItem(PENDING,JSON.stringify({trip,loadout}));return recoverDeparture(storage);}
