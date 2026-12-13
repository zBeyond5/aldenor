// @ts-check
import { validateCommand } from "./contracts.js";
/**
 * LocalGameAdapter: single-player executa o mesmo Core que o
 * servidor futuro executará. RemoteGameAdapter é só contrato
 * (CORE Fase 7) — nenhum backend é simulado aqui.
 */
export class LocalGameAdapter {
  /**
   * @param {{ applyCommand: (cmd: any) => any, getRevision: () => number }} core
   */
  constructor(core) {
    this.core = core;
    /** @type {Set<string>} ids já aplicados (idempotência) */
    this.seen = new Set();
  }
  /** @param {any} cmd */
  dispatch(cmd) {
    const error = validateCommand(cmd);
    if (error) return { ok: false, error, events: [], revision: this.core.getRevision() };
    if (this.seen.has(cmd.id)) {
      return { ok: true, duplicate: true, events: [], revision: this.core.getRevision() };
    }
    const result = this.core.applyCommand(cmd);
    if (result.ok) this.seen.add(cmd.id);
    return result;
  }
}

/** Contrato do adaptador remoto (implementação = ALDENOR 4.0). */
export const RemoteGameAdapterContract = Object.freeze({
  transport: "websocket (futuro)",
  sends: "Command (intenção identificada, com actorId e revision)",
  receives: "CommandResult + DomainEvent[] + revisão autoritativa",
  authority: "servidor executa o mesmo Core; cliente nunca envia estado final",
});
