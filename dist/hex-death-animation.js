// Transient visuals only: never store corpse animation state in a game save.
globalThis.HexDeathAnimator = (() => {
  const states = new WeakMap();
  function observe(root, entries) {
    let state = states.get(root);
    if (!state) { state = {hp: new Map(), pending: new Set()}; states.set(root, state); }
    for (const entry of entries) {
      const previous = state.hp.get(entry.id);
      state.hp.set(entry.id, entry.hp);
      if (!entry.enemy || !(previous > 0) || entry.hp > 0 || !entry.node) continue;
      let layer = root.querySelector('[data-death-layer]');
      if (!layer) {
        layer = document.createElementNS(root.namespaceURI, 'g');
        layer.setAttribute('data-death-layer', ''); layer.setAttribute('pointer-events', 'none'); root.append(layer);
      }
      const make = () => document.createElementNS(root.namespaceURI, 'g');
      const anchor = make(), motion = make(), local = make(), image = entry.node.cloneNode(true);
      anchor.setAttribute('transform', `translate(${entry.x} ${entry.y})`);
      local.setAttribute('transform', `translate(${-entry.x} ${-entry.y})`);
      anchor.setAttribute('data-death-corpse', String(entry.id));
      image.style.filter = 'none'; local.append(image); motion.append(local); anchor.append(motion); layer.append(anchor);
      entry.node.parentElement.style.visibility = 'hidden';
      const height = Number(entry.node.getAttribute('height')) || 60;
      const start = performance.now();
      function fall(now) {
        const t = Math.min(1, (now - start) / 350), eased = 1 - (1 - t) ** 3;
        motion.setAttribute('transform', 'translate(0 '+(-height*.25*eased)+') rotate('+(165*eased)+') scale('+(1-.2*eased)+' '+(1-.5*eased)+')');
        if(t<1)requestAnimationFrame(fall);
      }
      requestAnimationFrame(fall);
      motion.animate([{opacity:1},{opacity:.6,offset:350/5000},{opacity:0}],{duration:5000,fill:'forwards'});
      let done;
      const task = new Promise(resolve => { done = resolve; }); state.pending.add(task);
      setTimeout(() => { anchor.remove(); state.pending.delete(task); done(); }, 5000);
    }
  }
  function pending(root) { const state = states.get(root); return state?.pending.size ? Promise.all([...state.pending]) : null; }
  return {observe, pending};
})();
