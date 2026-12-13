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
    /** @type {Map<string,string>} ids já aplicados (idempotência) */
    this.seen = new Map();
  }
  /** @param {any} cmd */
  dispatch(cmd) {
    const error = validateCommand(cmd);
    if (error) return { ok: false, error, events: [], revision: this.core.getRevision() };
    const fingerprint = JSON.stringify([cmd.actorId, cmd.type, cmd.payload || null]);
    if (this.seen.has(cmd.id)) {
      if (this.seen.get(cmd.id) !== fingerprint)
        return { ok: false, error: "id reutilizado com payload diferente", events: [], revision: this.core.getRevision() };
      return { ok: true, duplicate: true, events: [], revision: this.core.getRevision() };
    }
    if (cmd.revision !== undefined && cmd.revision < this.core.getRevision())
      return { ok: false, error: "comando obsoleto", events: [], revision: this.core.getRevision() };
    const result = this.core.applyCommand(cmd);
    if (result.ok) this.seen.set(cmd.id, fingerprint);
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
