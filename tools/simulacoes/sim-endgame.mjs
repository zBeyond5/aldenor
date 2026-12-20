// Sim lote 20: ecos×mutadores×5 classes (modelo declarado: herói
// endgame nv10, atk/def típicos por classe, básico, Defender no pesado
// a cada 3 turnos). Critério prep20: vitória ensinada ≥95% (aqui:
// determinístico sem crit — HP final >0 em todas), Defender nunca pior
// que atacar contra o pesado, recompensa arena ≤ farm Lua.
import { ECOS, MUTADORES_ARENA, aplicarMutadorArenaOf, arenaRecompensaOf } from "../../src/shared/regras/endgame.js";
import { damage } from "../../src/shared/regras/rules.js"; // r235 fórmula única real do jogo
const CLASSES = { cavaleiro:{hp:150,atk:42,def:40}, patrulheiro:{hp:118,atk:43,def:34},
  mago:{hp:110,atk:44,def:32}, ladino:{hp:118,atk:46,def:34}, clerigo:{hp:130,atk:40,def:36} };
const FICHAS = { king:{hp:58,atk:10,def:2}, dragon:{hp:92,atk:12,def:3},
  harpia_rainha:{hp:95,atk:13,def:3}, forjador_cego:{hp:145,atk:18,def:3}, /* ficha real 02:116 */
  golem_sangue:{hp:50,atk:8,def:2} };
let pior = 1, celulas = 0, vitorias = 0;
for (const eco of ECOS) for (const mut of MUTADORES_ARENA)
  for (const [cls, h] of Object.entries(CLASSES)) {
    const f = aplicarMutadorArenaOf(FICHAS[eco.id], mut.id);
    let foeHp = f.hp, heroHp = h.hp, turnos = 0;
    while (foeHp > 0 && heroHp > 0 && turnos < 60) {
      turnos++;
      foeHp -= damage(h.atk, f.def);
      if (foeHp <= 0) break;
      const pesado = turnos % 3 === 0;
      const bruto = f.atk * (pesado ? 1.8 : 1);
      const dano = damage(bruto, h.def);
      heroHp -= pesado ? Math.max(1, Math.floor(dano / 2)) : dano; // Defender no pesado
    }
    celulas++; if (heroHp > 0) vitorias++;
    pior = Math.min(pior, heroHp / h.hp);
    console.log(eco.id, mut.id, cls, "turnos", turnos, "hpFinal%", Math.round(100*heroHp/h.hp));
  }
// Defender vs atacar contra pesado: dano recebido metade, nunca pior.
const pesadoAtacar = damage(FICHAS.forjador_cego.atk * 1.8, CLASSES.mago.def), pesadoDefender = Math.max(1, Math.floor(pesadoAtacar/2)); // derivado das fichas
console.log("celulas", celulas, "vitorias", vitorias, "piorHpFrac", pior.toFixed(2),
  "defenderPesado", pesadoDefender, "< atacar", pesadoAtacar,
  "arenaFragRepeticao", arenaRecompensaOf({vitorias:1}).fragmentos, "(teto, sem ouro/xp bonus)");
if (vitorias !== celulas) process.exit(1);
