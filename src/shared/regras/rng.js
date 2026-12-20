// @ts-check
/**
 * RNG determinístico de gameplay (CORE Fase 4).
 * Streams independentes e serializáveis: combate, encontros, loot.
 * Aleatoriedade visual NÃO usa este serviço.
 * @typedef {{ seed: number, state: number, draws: number }} RngStreamState
 */
export const STREAMS = ["combat", "encounters", "loot", "rewards"];

/** @param {number} seed @param {string} stream */
function derive(seed, stream) {
  let h = seed >>> 0;
  for (let i = 0; i < stream.length; i++) {
    h = Math.imul(h ^ stream.charCodeAt(i), 0x01000193) >>> 0;
  }
  return h || 0x9e3779b9;
}

export class GameRng {
  /** @param {number} seed */
  constructor(seed) {
    this.seed = seed >>> 0;
    /** @type {Record<string, RngStreamState>} */
    this.streams = {};
    for (const name of STREAMS) {
      this.streams[name] = { seed: this.seed, state: derive(this.seed, name), draws: 0 };
    }
  }
  /** @param {string} stream @returns {number} [0,1) */
  next(stream) {
    const s = this.streams[stream];
    if (!s) throw new Error(`Stream de RNG desconhecida: ${stream}`);
    s.state = (s.state + 0x6d2b79f5) >>> 0;
    let t = s.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    s.draws++;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** Inteiro em [min, max] inclusive. @param {string} stream */
  int(stream, min, max) {
    return min + Math.floor(this.next(stream) * (max - min + 1));
  }
  /** @param {string} stream @param {number} p */
  chance(stream, p) { return this.next(stream) < p; }
  serialize() {
    return { seed: this.seed, streams: JSON.parse(JSON.stringify(this.streams)) };
  }
  /** @param {{seed:number, streams:Record<string,RngStreamState>}} data */
  static deserialize(data) {
    const rng = new GameRng(data.seed);
    for (const name of STREAMS) {
      const s = data.streams && data.streams[name];
      if (s && Number.isFinite(s.state)) {
        rng.streams[name] = { seed: data.seed, state: s.state >>> 0, draws: s.draws | 0 };
      }
    }
    return rng;
  }
}
