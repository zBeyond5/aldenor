# Save, compatibilidade e reconexão — expansão (prompt 04)

## Rastreio do existente

- **Exportação/importação**: envelope v4 + CRC32
  (`src/game/22-salvamento.js:encodePayloadV4/decodeSave`);
  v2 (JSON nu) e v3 (envelope) migram; `schemaVersion > 4` é
  recusado nomeando a versão. Campos desconhecidos suportados são
  preservados e reexportados (`extraSaveFields`), com tetos.
- **Autosave/backup**: debounce + fronteira segura, valida antes de
  gravar, anel `.bak1..bak3` rotativo; leitura corrompida tenta os
  backups (`readAutosave/readAutosaveBackup`). Slots manuais no
  mesmo envelope.
- **Dupla**: servidor autoritativo (`server/campaign.js`,
  `server/room.js`); estado canônico coletivo (`world`) ×
  individual (`players[id]`); `normalizeCampaign` migra campanhas
  antigas com defaults. Protocolo **v2** (`PROTOCOL_VERSION`),
  digest do mundo conferido no `/health`.

## O que este prompt adiciona

- Ramo `expansao` no save (SAVE_KEYS), com donos separados:
  `campanha.{clima,pistas}` × `jogador.{ajuda,colecao,arvore}`.
  Sessão (batalha/diálogo) nunca entra. Defaults = comportamento
  atual (clima `null`, mapas vazios, árvore zerada).
- `core/expansao-save.js`: defaults, `expansaoSanitize` (preserva
  desconhecidos), `expansaoValidate` (recusa nomeando o campo),
  `migrateExpansaoSave` (**em cópia**, idempotente — ligada ao
  `decodeSave` v2/v3/v4), `expansaoNgPlusReset` (permanente do
  jogador fica; clima/pistas da campanha resetam, ligado ao
  candidato NG+), `writeSaveWithBackup` (valida antes, backup da
  cópia boa, relê; ligado ao flush do autosave) e
  `expansaoCoopCapability`.
- Coop: `world.expansao` (clima/pistas) e `players[id].expansao`
  (ajuda/coleção/árvore) com defaults na criação e na migração.
  Capacidade `expansao-ordem-v1` anunciada no `/health` e na build;
  o cliente só habilita regras novas com capacidade dos dois lados
  — par antigo mantém o coop base (sem recusa) e protocolo/digest
  divergentes seguem com a recusa segura existente. **Sem mudança
  de protocolo** (segue v2) e sem presumir cliente v4.
