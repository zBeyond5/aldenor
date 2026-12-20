// @ts-check
/**
 * Missões no Core: transições validadas (locked -> active -> done).
 * Transição inválida recusa sem mutar.
 */
const NEXT = { locked: ["active"], active: ["done"], done: [] };

/** @param {any} state @param {string} questId @param {string} to */
export function transitionQuest(state, questId, to) {
  const current = state.quests[questId] || "locked";
  if (!(NEXT[current] || []).includes(to)) {
    return { ok: false, error: `transição inválida: ${current} -> ${to}`, events: [] };
  }
  state.quests[questId] = to;
  return { ok: true, events: [{ type: "quest.transition", data: { questId, from: current, to } }] };
}
