// Dependências que o Aldenor carrega via filesystem, VM ou concatenação.
// O hash invalida a análise seletiva se a implementação revisada mudar.
const bundledCore = [
  'rules', 'loot', 'rewards', 'rng', 'ngplus', 'classes', 'elements', 'desafio',
  'tier2', 'contracts', 'adapter', 'combat',
] .map(name => `src/shared/${['contracts','adapter'].includes(name)?'contratos':'regras'}/${name}.js`);

const vm = 'tests/support/game-vm.js';
const codec = 'tests/support/save-codec.js';
const GAME_PATHS = {"appearance": "src/game/arte/appearance.js", "01-animacoes-e-icones": "src/game/arte/01-animacoes-e-icones.js", "08-efeitos-e-acessibilidade": "src/game/arte/08-efeitos-e-acessibilidade.js", "10-iluminacao-e-sprites": "src/game/arte/10-iluminacao-e-sprites.js", "10-paleta-da-luz": "src/game/arte/10-paleta-da-luz.js", "10-render-de-luz": "src/game/arte/10-render-de-luz.js", "10b-art-assets": "src/game/arte/10b-art-assets.js", "00-mapas-e-sprites": "src/game/mundo/00-mapas-e-sprites.js", "04-costa-e-minas": "src/game/mundo/04-costa-e-minas.js", "05-grafo-e-dialogos": "src/game/mundo/05-grafo-e-dialogos.js", "09-canvas-e-camera": "src/game/mundo/09-canvas-e-camera.js", "11-terreno-e-decoracao": "src/game/mundo/11-terreno-e-decoracao.js", "12-cenario-e-personagens": "src/game/mundo/12-cenario-e-personagens.js", "13-renderizacao-das-cenas": "src/game/mundo/13-renderizacao-das-cenas.js", "14-loop-e-desempenho": "src/game/mundo/14-loop-e-desempenho.js", "15-movimento-e-interacao": "src/game/mundo/15-movimento-e-interacao.js", "16-dialogos-da-costa-e-de-eldrin": "src/game/mundo/16-dialogos-da-costa-e-de-eldrin.js", "00-rng-core": "src/game/sistemas/00-rng-core.js", "03-progressao-e-cerimonia": "src/game/sistemas/03-progressao-e-cerimonia.js", "06-estado-e-equipamentos": "src/game/sistemas/06-estado-e-equipamentos.js", "22-salvamento": "src/game/sistemas/22-salvamento.js", "02-missoes-classes-e-combate": "src/game/combate/02-missoes-classes-e-combate.js", "17-encontros-de-batalha": "src/game/combate/17-encontros-de-batalha.js", "18-turnos-e-desfechos": "src/game/combate/18-turnos-e-desfechos.js", "07-audio-e-musica": "src/game/audio/07-audio-e-musica.js", "19-loja-objetivos-e-minimapa": "src/game/ui/19-loja-objetivos-e-minimapa.js", "20-painel-e-hud": "src/game/ui/20-painel-e-hud.js", "21-menu": "src/game/ui/21-menu.js", "23-acoes-e-controles": "src/game/ui/23-acoes-e-controles.js", "24-tela-inicial-e-retrato": "src/game/ui/24-tela-inicial-e-retrato.js", "25-multiplayer-flag": "src/game/coop/25-multiplayer-flag.js"};
const game = (...names) => names.map(name => GAME_PATHS[name]);

export const buildIdentity = 'tests/shared/build-identity.test.js';

export const reviewed = {
  'build.js': ['11a1c1c201d5608c64757eba7c51a8e9b79a76fb0cf9595f9f23ca4facc5f771',
    files => [...bundledCore, ...files.filter(file => file.startsWith('src/game/'))]],
  [vm]: ['7d632dbd6d385e4c61c6d9a4e86eb38379fc7da8eefe84c240cca515bd17d372',
    () => bundledCore],
  [codec]: ['08d604541967e54e2038873cf93430d83faddb009e7597aba24048dbb71efab1', () => [vm, 'src/game/arte/appearance.js', ...game('00-mapas-e-sprites', '02-missoes-classes-e-combate',
      '03-progressao-e-cerimonia', '06-estado-e-equipamentos', '22-salvamento')]],
  [buildIdentity]: ['a18cf8ddaca5fe4edd4d7bc545bbfa19523ffab9d4c25168da48e02ed7dcd050',
    () => ['build.js']],
  'tests/shared/syntax.test.js': ['f61c56ab5a0506f6a559a802413d79f33ad4310a6135db16b192983577b2d5a3',
    files => files.filter(file => /^src\/.*\.js$/.test(file))],
  'tests/shared/data.test.js': ['8b233be7f4b298bd0192e5c62856624da71702f195769c913d16ec88f9a4d9ac',
    () => ['src/game/mundo/00-mapas-e-sprites.js']],
  'tests/arte/sprites.test.js': ['b3d98c75fcac090d5a2f0f106f29718a7109b58c2c4fe0daeab6f9a1c34e8acf',
    () => ['src/game/mundo/00-mapas-e-sprites.js']],
  'tests/arte/lighting.test.js': ['022503ea8a4b795e06f1abb397f392847363adc0bd87a452dd3e27e8931b7835',
    () => [vm, ...game('00-mapas-e-sprites', '03-progressao-e-cerimonia', '08-efeitos-e-acessibilidade',
      '09-canvas-e-camera', '10-iluminacao-e-sprites', '10-paleta-da-luz', '10-render-de-luz')]],
  'tests/shared/bridge-core.test.js': ['59f4a2c4f0c6ade8d04a0efd03610f30a66813914280440dd0f5bf9d80044dd1',
    () => [vm, ...game('00-rng-core', '18-turnos-e-desfechos')]],
  'tests/shared/bundle-core.test.js': ['c9056a9c3ed3356bc6715f14986579fe60ea9729f75c288e5ddd76901e1da9a8',
    () => [vm]],
  'tests/shared/combat.test.js': ['2ffdb5a3dd31d8569ea127215690a6dd59d998b72a34f6ef70fe7f44e27d9331',
    () => [vm, 'src/title.js', ...game('00-mapas-e-sprites', '02-missoes-classes-e-combate',
      '03-progressao-e-cerimonia', '06-estado-e-equipamentos', '09-canvas-e-camera',
      '17-encontros-de-batalha', '18-turnos-e-desfechos')]],
  'tests/shared/pathfinding.test.js': ['211f0593bb0ee4fb315f8c98239d4cfabcbc26142f408094a0e7bac964e4e1ef',
    () => [vm, ...game('00-mapas-e-sprites', '03-progressao-e-cerimonia', '04-costa-e-minas',
      '06-estado-e-equipamentos', '13-renderizacao-das-cenas', '15-movimento-e-interacao')]],
  'tests/shared/save.test.js': ['29c02e232f95299c2dd179a45ead24388b267e45e5c83b9c5d8c99ccbf5d757c',
    () => [codec]],
};
