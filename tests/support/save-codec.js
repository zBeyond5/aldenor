const { gameVM } = require('./game-vm');

function saveCodec() {
  const vm = gameVM({ atob, btoa, window: {} });
  vm.load('game/arte/appearance.js');
  vm.load('game/mundo/00-mapas-e-sprites.js');
  vm.load('game/combate/02-missoes-classes-e-combate.js');
  vm.load('game/sistemas/03-progressao-e-cerimonia.js');
  vm.load('game/sistemas/06-estado-e-equipamentos.js', '    var S;', '    function xpNeed(');
  vm.load('game/sistemas/22-salvamento.js', '    var SAVE_KEYS', '    var SAVE_RESCUE_MSG');
  vm.evaluate('newGame()');
  return vm.context;
}

function saveCode(value) {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64');
}

function readEnvelope(code) {
  return JSON.parse(Buffer.from(code, 'base64').toString('utf8'));
}

module.exports = { saveCodec, saveCode, readEnvelope };
