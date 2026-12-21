// JSON-only fire zones shared by the test and the RPG save format.
globalThis.HexFireZones = (() => {
  const contains = (fire, point) => fire.cells.some(cell => cell.q === point.q && cell.r === point.r);
  function add(state, {ownerId, kind, cells, spec, initialVictims = []}) {
    state.fireSerial = (state.fireSerial ?? 0) + 1;
    const fire = {id: state.fireSerial, ownerId, kind,
      cells: cells.map(({q, r}) => ({q, r})), spec: {...spec},
      burningIds: kind === 'molotov' ? [...new Set(initialVictims)] : []};
    (state.fireZones ??= []).push(fire);
    return fire;
  }
  function entries(state, from, to) {
    return (state.fireZones ?? []).filter(fire => !contains(fire, from) && contains(fire, to));
  }
  function beginOwnerTurn(state, ownerId) {
    const expired = (state.fireZones ?? []).filter(fire => fire.ownerId === ownerId);
    state.fireZones = (state.fireZones ?? []).filter(fire => fire.ownerId !== ownerId);
    return expired.flatMap(fire => fire.burningIds.map(victimId => ({fire, victimId})));
  }
  const burning = (state, victimId) => (state.fireZones ?? []).some(fire => fire.burningIds.includes(victimId));
  const at = (state, point) => (state.fireZones ?? []).some(fire => contains(fire, point));
  return {add, contains, entries, beginOwnerTurn, burning, at};
})();
