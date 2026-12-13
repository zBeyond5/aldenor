    /* CORE Fase 4: RNG determinístico de gameplay (ponte legada).
       Mesmo algoritmo de core/rng.js (mulberry32 por stream).
       Streams: combat, encounters, loot, rewards. Visual continua
       em Math.random e nunca altera resultado de jogo.
       Estado serializável em S.rng (extensão opcional do save v4). */
    var RNG_STREAMS = ["combat", "encounters", "loot", "rewards"];
    function rngDerive(seed, stream) {
      var h = seed >>> 0;
      for (var i = 0; i < stream.length; i++) {
        h = Math.imul(h ^ stream.charCodeAt(i), 0x01000193) >>> 0;
      }
      return h || 0x9e3779b9;
    }
    function rngInit(seed) {
      var streams = {};
      RNG_STREAMS.forEach(function (name) {
        streams[name] = { state: rngDerive(seed, name), draws: 0 };
      });
      return { seed: seed >>> 0, streams: streams };
    }
    function ensureRng() {
      if (!S.rng || !S.rng.streams) {
        // Seed nasce na fronteira do cliente (crypto), nunca no Core.
        var seed = 0x9e3779b9;
        try {
          var buf = new Uint32Array(1);
          window.crypto.getRandomValues(buf);
          seed = buf[0] >>> 0;
        } catch (e) { /* sem crypto: seed fixa documentada, sem Math.random */ }
        S.rng = rngInit(seed);
      }
      return S.rng;
    }
    function gameRng(stream) {
      var rng = ensureRng();
      var s = rng.streams[stream];
      if (!s) throw new Error("Stream de RNG desconhecida: " + stream);
      s.state = (s.state + 0x6d2b79f5) >>> 0;
      var t = s.state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      s.draws++;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
