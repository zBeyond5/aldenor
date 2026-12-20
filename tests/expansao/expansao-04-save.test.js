const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { saveCodec } = require('../support/save-codec');

const fixture = (f) => JSON.parse(readFileSync(
  join(__dirname, '..', 'fixtures/expansao', f), 'utf8')).payload;

test('04: defaults de clima/pistas/ajuda/coleção/árvore, migração em cópia idempotente', async () => {
  const core = await import('../../src/shared/expansao/expansao-save.js');
  const d = core.expansaoDefaults();
  assert.equal(d.campanha.clima.atual, null);
  assert.deepEqual(d.campanha.pistas, {});
  assert.deepEqual(d.jogador.ajuda, { vistas: {} });
  assert.deepEqual(d.jogador.colecao, {});
  assert.deepEqual(d.jogador.arvore, { pontos: 0, nos: {} });

  const original = fixture('inicio.json'); // save antigo, sem expansao
  const copia = core.migrateExpansaoSave(original);
  assert.equal(original.expansao, undefined, 'original intocado (migração em cópia)');
  assert.deepEqual(copia.expansao, d);
  assert.deepEqual(core.migrateExpansaoSave(copia), copia, 'idempotente');
  // desconhecidos suportados preservados; ramo inválido volta ao padrão sem apagar o resto
  const futuro = core.migrateExpansaoSave({ ...copia, campoFuturo: { v: 9 },
    expansao: { ...d, extra: 1, jogador: { ...d.jogador, colecao: { piloto_espiral: true }, extraJ: 2 } } });
  assert.deepEqual(futuro.campoFuturo, { v: 9 });
  assert.equal(futuro.expansao.extra, 1);
  assert.equal(futuro.expansao.jogador.colecao.piloto_espiral, true);
  assert.equal(core.expansaoValidate({ versao: 'x' }).ok, false);
  assert.equal(core.expansaoValidate(d).ok, true);
});

test('04: carregar→exportar→reimportar 2× preserva progresso e desconhecidos (caminho real)', () => {
  const codec = saveCodec();
  let payload = { ...fixture('fim-capitulo2.json'), campoFuturo: { versao: 9 } };
  for (let i = 0; i < 2; i++) {
    const res = codec.decodeSave(codec.encodePayloadV4(structuredClone(payload)));
    assert.equal(res.ok, true, res.error);
    payload = structuredClone(res.payload);
    assert.equal(payload.lvl, 12);
    assert.equal(payload.capitulo2Concluido, true);
    assert.deepEqual(payload.campoFuturo, { versao: 9 });
    assert.ok(payload.expansao && payload.expansao.campanha.clima.atual === null);
  }
  // save v2 legado (JSON nu) também ganha defaults sem perder o antigo
  const legado = Buffer.from(JSON.stringify(fixture('inicio.json')), 'utf8').toString('base64');
  const res = codec.decodeSave(legado);
  assert.equal(res.ok, true, res.error);
  assert.equal(res.fromVersion, 2);
  assert.ok(res.payload.expansao);
  // expansao inválida é recusada nomeando o campo
  const bad = codec.decodeSave(codec.encodePayloadV4(
    { ...fixture('inicio.json'), expansao: { versao: 'x' } }));
  assert.equal(bad.ok, false);
  assert.match(bad.error, /expansao/);
});

test('04: falha de gravação e queda antes/depois de confirmar mantêm cópia boa recuperável', async () => {
  const { writeSaveWithBackup } = await import('../../src/shared/expansao/expansao-save.js');
  const mk = (falha) => {
    const m = new Map([['save', 'BOM'], ['save.bak1', 'ANTERIOR']]);
    return { m, storage: {
      get: (k) => m.get(k) ?? null,
      set: (k, v) => { if (falha === 'antes' && k === 'save') throw new Error('quota');
        m.set(k, v);
        if (falha === 'depois' && k === 'save') throw new Error('queda após gravar'); },
    } };
  };
  // valida antes de gravar: candidato inválido não toca o armazenamento
  let { m, storage } = mk(null);
  let r = writeSaveWithBackup(storage, 'save', 'LIXO', (v) => v !== 'LIXO');
  assert.equal(r.ok, false); assert.equal(m.get('save'), 'BOM');
  // queda antes de confirmar: cópia boa continua
  ({ m, storage } = mk('antes'));
  r = writeSaveWithBackup(storage, 'save', 'NOVO', () => true);
  assert.equal(r.ok, false); assert.equal(m.get('save'), 'BOM');
  assert.equal(m.get('save.bak1'), 'BOM', 'backup rotacionado antes da escrita');
  // queda depois de gravar: novo valor íntegro ou backup recuperável
  ({ m, storage } = mk('depois'));
  r = writeSaveWithBackup(storage, 'save', 'NOVO', () => true);
  assert.ok(m.get('save') === 'NOVO' || m.get('save.bak1') === 'BOM');
  // caminho feliz confirma e verifica
  ({ m, storage } = mk(null));
  r = writeSaveWithBackup(storage, 'save', 'NOVO', (v) => v === 'NOVO' || v === 'BOM');
  assert.equal(r.ok, true); assert.equal(m.get('save'), 'NOVO'); assert.equal(m.get('save.bak1'), 'BOM');
});

test('04: NG+ distingue permanente (coleção/ajuda/árvore) de campanha (clima/pistas)', async () => {
  const core = await import('../../src/shared/expansao/expansao-save.js');
  const { buildNgPlusCandidateOf } = await import('../../src/shared/regras/ngplus.js');
  const atual = { ...fixture('fim-capitulo2.json'),
    expansao: { versao: 1,
      campanha: { clima: { atual: 'piloto_chuva' }, pistas: { ordem: true } },
      jogador: { ajuda: { vistas: { defender: true } },
        colecao: { piloto_espiral: true }, arvore: { pontos: 2, nos: { raiz: 1 } } } } };
  const fresh = fixture('inicio.json');
  const cand = buildNgPlusCandidateOf(structuredClone(atual), structuredClone(fresh));
  assert.equal(cand.ngPlus.tier, 1);
  assert.equal(cand.expansao.campanha.clima.atual, null);
  assert.deepEqual(cand.expansao.campanha.pistas, {});
  assert.deepEqual(cand.expansao.jogador.colecao, { piloto_espiral: true });
  assert.deepEqual(cand.expansao.jogador.ajuda.vistas, { defender: true });
  assert.equal(cand.expansao.jogador.arvore.pontos, 2);
  assert.deepEqual(core.expansaoNgPlusReset(atual.expansao), cand.expansao);
});

test('04: coop — capacidade testada antes de habilitar; protocolo não muda', async () => {
  const core = await import('../../src/shared/expansao/expansao-save.js');
  const cap = core.EXPANSAO_CAPACIDADE;
  const base = { clientProtocol: 2, serverProtocol: 2, clientDigest: 'abc', serverDigest: 'abc' };
  assert.equal(core.expansaoCoopCapability({ ...base,
    clientCapabilities: [cap], serverCapabilities: [cap] }).enabled, true);
  // cliente antigo (sem capacidade / save não-v4 presumido): expansão desligada, coop base segue
  const antigo = core.expansaoCoopCapability({ ...base,
    clientCapabilities: [], serverCapabilities: [cap] });
  assert.equal(antigo.enabled, false); assert.equal(antigo.recusarPar, false);
  const servidorAntigo = core.expansaoCoopCapability({ ...base,
    clientCapabilities: [cap], serverCapabilities: undefined });
  assert.equal(servidorAntigo.enabled, false); assert.equal(servidorAntigo.recusarPar, false);
  // par incompatível de protocolo/digest: recusa segura (comportamento existente)
  assert.equal(core.expansaoCoopCapability({ ...base, serverProtocol: 3,
    clientCapabilities: [cap], serverCapabilities: [cap] }).recusarPar, true);
  assert.equal(core.expansaoCoopCapability({ ...base, serverDigest: 'outro',
    clientCapabilities: [cap], serverCapabilities: [cap] }).recusarPar, true);
  const room = readFileSync(join(__dirname, '..', '..', 'src/coop/servidor/room.js'), 'utf8');
  assert.match(room, /PROTOCOL_VERSION = 2/);
});

test('04: campanha da dupla ganha defaults por dono, migração idempotente', async () => {
  const campaign = await import('../../src/coop/servidor/campaign.js');
  const estado = { phase: 'active', world: {}, players: { a: {}, b: {} } };
  campaign.normalizeCampaign(estado);
  assert.equal(estado.world.expansao.clima.atual, null);
  assert.deepEqual(estado.world.expansao.pistas, {});
  assert.deepEqual(estado.players.a.expansao.colecao, {});
  assert.deepEqual(estado.players.b.expansao.arvore, { pontos: 0, nos: {} });
  const snap = structuredClone(estado);
  campaign.normalizeCampaign(estado);
  assert.deepEqual(estado.world.expansao, snap.world.expansao);
  assert.deepEqual(estado.players.a.expansao, snap.players.a.expansao);
});
