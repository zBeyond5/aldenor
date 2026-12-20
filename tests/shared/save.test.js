const assert = require('node:assert/strict');
const test = require('node:test');

const { saveCodec, saveCode, readEnvelope } = require('../support/save-codec');

const legacy = {
  px: 5, py: 17, hp: 24, maxHp: 32, mp: 8, maxMp: 10,
  atk: 7, def: 2, lvl: 1, xp: 6, gold: 21, name: 'Lúcia',
  mapId: 'vila', appearance: { hairColor: 3, hairStyle: 2 },
};

test('CRC32 IEEE e JSON canônico recursivo', () => {
  const { crc32, canonicalJSON } = saveCodec();
  assert.equal(crc32('123456789'), 0xcbf43926);
  assert.equal(canonicalJSON({ z: null, a: [{ z: true, a: 'Lúcia' }, 2] }),
    '{"a":[{"a":"Lúcia","z":true},2],"z":null}');
});

test('save v4 preserva o estado persistido e campos extras em round-trip', () => {
  const codec = saveCodec();
  Object.assign(codec.S, legacy, {
    player: { class: 'mago' },
    skillPoints: 4,
    bag: { tonico_salino: 1 },
  });
  codec.extraSaveFields = { campoFuturo: { versao: 9 }, gold: 999 };

  const expected = Object.fromEntries(codec.SAVE_KEYS.filter(key => codec.S[key] !== undefined).map(key => [key, codec.S[key]]));
  expected.campoFuturo = { versao: 9 };
  const code = codec.encodeSaveV4();
  const envelope = readEnvelope(code);
  assert.equal(envelope.schemaVersion, 4);
  assert.equal(envelope.meta.game, 'aldenor'); assert.equal(envelope.meta.version, '4.0'); assert.ok('buildId' in envelope.meta); // leva192
  assert.deepEqual(envelope.payload, structuredClone(expected));
  assert.deepEqual(envelope.payload.player, { class: 'mago' });
  assert.deepEqual(envelope.payload.appearance, legacy.appearance);
  assert.deepEqual(envelope.payload.bag, { tonico_salino: 1 });
  assert.equal(envelope.payload.skillPoints, 4);
  assert.equal(Object.hasOwn(envelope.payload, 'mode'), false);
  assert.equal(Object.hasOwn(envelope.payload, 'battle'), false);

  const decoded = codec.decodeSave(code);
  assert.equal(decoded.ok, true, decoded.error);
  assert.equal(decoded.migrated, false);
  assert.equal(decoded.fromVersion, 4);
  assert.deepEqual(structuredClone(decoded.payload), structuredClone(expected));
});

for (const version of [2, 3]) {
  test(`save v${version} migra para v4 e preserva a aparência`, () => {
    const codec = saveCodec();
    // O v2 aceita JSON nu. O v3 exige um envelope assinado sobre o payload legado.
    const code = saveCode(version === 2 ? legacy : {
      schemaVersion: 3,
      payload: legacy,
      checksum: 0x94f7e1b5, // CRC32 do JSON canônico de legacy
      meta: { game: 'aldenor', version: '3.0' },
    });

    const decoded = codec.decodeSave(code);
    assert.equal(decoded.ok, true, decoded.error);
    assert.equal(decoded.migrated, true);
    assert.equal(decoded.fromVersion, version);

    const payload = structuredClone(decoded.payload);
    for (const [key, value] of Object.entries(legacy)) {
      assert.deepEqual(payload[key], value, key);
    }
    assert.deepEqual(payload.player, { class: 'cavaleiro' });
    assert.equal(payload.capitulo2, false);
    assert.equal(payload.capitulo2Concluido, false);
    assert.equal(payload.skillPoints, 0);

    const upgraded = codec.encodePayloadV4(decoded.payload);
    assert.equal(readEnvelope(upgraded).schemaVersion, 4);
    const reloaded = codec.decodeSave(upgraded);
    assert.equal(reloaded.ok, true, reloaded.error);
    assert.equal(reloaded.migrated, false);
    assert.deepEqual(structuredClone(reloaded.payload), payload);
  });
}

test('checksum adulterado ou payload modificado invalidam o envelope', () => {
  const codec = saveCodec();
  const envelope = readEnvelope(codec.encodeSaveV4());
  for (const value of [
    { ...envelope, checksum: (envelope.checksum + 1) >>> 0 },
    { ...envelope, payload: { ...envelope.payload, gold: 99 } },
  ]) {
    const result = codec.decodeSave(saveCode(value));
    assert.equal(result.ok, false);
    assert.match(result.error, /checksum não confere/);
  }
});

test('save vazio, truncado, corrompido ou com lixo retorna uma recusa', () => {
  const codec = saveCodec();
  const code = codec.encodeSaveV4();
  for (const [input, reason] of [
    ['', /Nenhum código/],
    ['!@#', /não foi possível decodificar/],
    ['/w==', /não foi possível decodificar/],
    [code.slice(0, -24), /JSON inválido ou código truncado/],
    [saveCode('lixo'), /não é um save/],
  ]) {
    const result = codec.decodeSave(input);
    assert.equal(result.ok, false);
    assert.match(result.error, reason);
  }
});

test('Capítulo II recusa conclusão divergente e bálsamo pendente sem conclusão', () => {
  const codec = saveCodec();
  const cases = [
    [{ capitulo2Concluido: true }, /marcas de conclusão/],
    [{ quests: { dois_de_tres: true } }, /marcas de conclusão/],
    [{ quests: { dois_de_tres_balsamo_pendente: true } }, /Bálsamo da Mina pendente/],
    [{ capitulo2Concluido: 'true' }, /capitulo2Concluido/],
  ];
  for (const [fields, reason] of cases) {
    const result = codec.decodeSave(codec.encodePayloadV4({ ...legacy, ...fields }));
    assert.equal(result.ok, false);
    assert.match(result.error, reason);
  }
});
