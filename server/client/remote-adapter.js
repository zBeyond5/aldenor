// RemoteGameAdapter mínimo: cliente só envia intenções e recebe
// projeções/eventos do servidor autoritativo. Funciona em navegador e Node.
export class RemoteGameAdapter {
  constructor(baseUrl) { this.base = baseUrl.replace(/\/$/, ""); this.snapshot = null; }
  async call(path, { method = "POST", body, token } = {}) {
    const r = await fetch(this.base + path, {
      method, headers: { "content-type": "application/json", ...(token ? { "x-token": token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await r.json();
    if (data.snapshot) this.snapshot = data.snapshot;
    return { status: r.status, ...data };
  }
  async create(name) { const r = await this.call("/campaigns", { body: { name } }); Object.assign(this, r); return r; }
  async join(campaignId, invite, name) {
    const r = await this.call(`/campaigns/${campaignId}/join`, { body: { invite, name } });
    Object.assign(this, r); this.campaignId = campaignId; return r;
  }
  async recover(campaignId, recovery) {
    const r = await this.call(`/campaigns/${campaignId}/recover`, { body: { recovery } });
    Object.assign(this, r); this.campaignId = campaignId; return r;
  }
  /** Entrada pelo código único ALD1.<campanha>.<segredo> (sem recovery). */
  async joinByCode(invite, name, appearance) {
    const r = await this.call("/join", { body: { invite, name, appearance } });
    Object.assign(this, r); return r;
  }
  /** Anfitrião renova o convite; o código anterior deixa de valer. */
  async renewInvite() {
    const r = await this.call(`/campaigns/${this.campaignId}/invite/renew`, { token: this.token });
    if (r.invite) this.invite = r.invite;
    return r;
  }
  ready(ready = true) {
    return this.call(`/campaigns/${this.campaignId}/ready`, { token: this.token, body: { ready } });
  }
  /** Início explícito: só anfitrião, 2 conectados+prontos (session.start). */
  async start() { await this.refresh(); return this.command("session.start", {}); }
  configure(config) { return this.command("session.configure", config); }
  /** Sair sem apagar identidade; voltar com token ou recover(). */
  leave() { return this.call(`/campaigns/${this.campaignId}/leave`, { token: this.token }); }
  command(type, payload, id) {
    // ID estável opcional: retransmissão crítica reusa o mesmo ID e
    // recebe o recibo original, sem reaplicar (Missão 03 Fase 0).
    return this.call(`/campaigns/${this.campaignId}/command`, {
      token: this.token,
      body: { id: id || "cmd-" + Math.random().toString(36).slice(2) + Date.now(),
        actorId: this.playerId, type, payload, revision: this.snapshot.revision },
    });
  }
  /** Escolha de PLAN da batalha coop atual. */
  battleChoose(action, extra = {}, id) {
    const enc = this.snapshot.world.encounter;
    return this.command("battle.choose", {
      battleId: enc.id, roundId: enc.battle.round, action, confirm: true, ...extra,
    }, id);
  }
  /** Comandos de campanha (Missão 04): intenções autoritativas. */
  interactNpc(npcId, choice) { return this.command("npc.interact", { npcId, ...(choice ? { choice } : {}) }); }
  interact(targetId, extra = {}) { return this.command("explore.interact", { targetId, ...extra }); }
  travel(to) { return this.command("travel.request", { to }); }
  confirmTravel() { return this.command("travel.confirm", {}); }
  shopBuy(shopId, itemId) { return this.command("shop.buy", { shopId, itemId }); }
  shopSell(shopId, itemId) { return this.command("shop.sell", { shopId, itemId }); }
  equip(itemId) { return this.command("inventory.equip", { itemId }); }
  unequip(slot) { return this.command("inventory.unequip", { slot }); }
  useItem(itemId) { return this.command("inventory.use", { itemId }); }
  claimLoot() { return this.command("loot.claim", {}); }
  chooseClass(classId) { return this.command("ceremony.choose", { classId }); }
  battleSwap() {
    const enc = this.snapshot.world.encounter;
    return this.command("battle.swap", { battleId: enc.id, roundId: enc.battle.round });
  }
  async refresh() {
    const r = await this.call(`/campaigns/${this.campaignId}/snapshot`, { method: "GET", token: this.token });
    return r;
  }
}
