// Pure turn resources. A movement token keeps its own remaining cell budget.
globalThis.RpgHexTurns = (() => {
  const remaining = state => state.moves.reduce((n, move) => n + move.left, 0);
  const total = state => remaining(state) || (state.main > 0 ? state.budget : 0);
  function create(budget, main = 1, movement = 1) {
    main = Math.max(0, Math.min(6, main));
    movement = Math.max(0, Math.min(6 - main, movement));
    return { main, mainTotal: main, moveTotal: movement, budget,
      moves: Array.from({length: movement}, () => ({left: budget, fresh: true})) };
  }
  const hasWholeMove = state => state.moves.some(move => move.fresh) || (remaining(state)===0 && state.main>0);
  function spendMain(state) { if (!state.main) return false; state.main--; return true; }
  function spendWholeMove(state) {
    const index = state.moves.findIndex(move => move.fresh);
    if (index < 0) return remaining(state)===0 ? spendMain(state) : false;
    state.moves.splice(index, 1); return true;
  }
  function walk(state, cells) {
    if (cells < 0 || cells > total(state)) return false;
    if(cells>0 && remaining(state)===0 && state.main>0){state.main--;state.moves.push({left:state.budget,fresh:true});}
    for (const move of state.moves) {
      const used = Math.min(cells, move.left);
      if (used) move.fresh = false;
      move.left -= used; cells -= used;
    }
    state.moves = state.moves.filter(move => move.left > 0); return true;
  }
  function run(state) {
    if (!state.main) return false;
    state.main--; state.moves.push({left: state.budget, fresh: false, run: true});
    return true;
  }
  function grantAction(state, kind) {
    const main = kind !== "move";
    const movement = kind !== "main";
    if (state.mainTotal + state.moveTotal + Number(main) + Number(movement) > 6) return false;
    if (main) {
      state.main++;
      state.mainTotal++;
    }
    if (movement) {
      state.moves.push({left: state.budget, fresh: true});
      state.moveTotal++;
    }
    return true;
  }
  const grant = (state, fullTurn) => grantAction(state, fullTurn ? "full" : "main");
  return {create, total, hasWholeMove, spendMain, spendWholeMove, walk, run, grant, grantAction};
})();
