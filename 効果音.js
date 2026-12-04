/* 効果音。音のファイルは使わず、Web Audio で合成する。 */
(function () {
  var ctx = null;
  var master = null;
  var music = null;
  var settings = { on: true, volume: 0.8 };
  // 効果音より一回り小さくする（約 -11dB）
  var MUSIC = 0.28;

  function masterLevel() {
    return settings.on ? settings.volume : 0;
  }

  function pokeBgm() {
    if (window.StudyBgm && StudyBgm.kick) StudyBgm.kick();
  }

  // 無音を一度鳴らす。これがないと、最初の曲は準備しただけで聞こえない端末がある
  function unlock() {
    var buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(master);
    src.start(0);
  }

  function pokeSoon() {
    if (!ctx) return;
    if (ctx.state === "running") pokeBgm();
    else if (ctx.resume) ctx.resume().then(pokeBgm).catch(function () {});
  }

  // ブラウザは操作の前に音を出せないので、最初に触ったときに準備する
  function ready() {
    try {
      if (!ctx) {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        ctx = new Ctx();
        master = ctx.createGain();
        master.gain.value = masterLevel();
        master.connect(ctx.destination);
        music = ctx.createGain();
        music.gain.value = MUSIC;
        music.connect(master);
      }
      if (ctx.state !== "running" && ctx.resume) ctx.resume();
      unlock();
      // この操作のうちに曲を始める。待ってからだと、最初の画面では鳴らない
      pokeSoon();
      setTimeout(pokeSoon, 0);
    } catch (error) {
      ctx = null;
      music = null;
    }
  }
  document.addEventListener("pointerdown", ready, true);
  document.addEventListener("touchstart", ready, true);
  document.addEventListener("keydown", ready, true);
  // ボタンが画面を変えたあと、同じ操作の中でその画面の曲にする
  document.addEventListener("click", pokeSoon, false);

  function tone(freq, at, length, type, gain, to) {
    var start = ctx.currentTime + at;
    var osc = ctx.createOscillator();
    var amp = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, start);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, start + length);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain || 0.08, start + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(amp);
    amp.connect(master);
    osc.start(start);
    osc.stop(start + length + 0.02);
  }

  function noise(length, gain) {
    var count = Math.floor(ctx.sampleRate * length);
    var buffer = ctx.createBuffer(1, count, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < count; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / count);
    var source = ctx.createBufferSource();
    var filter = ctx.createBiquadFilter();
    var amp = ctx.createGain();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    amp.gain.value = gain;
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(amp);
    amp.connect(master);
    source.start();
  }

  // 効果音のあいだだけ、BGMを少し下げる
  function duck() {
    if (!music || !ctx) return;
    var now = ctx.currentTime;
    var g = music.gain;
    var current = Math.max(g.value, 0.0001);
    g.cancelScheduledValues(now);
    g.setValueAtTime(current, now);
    g.linearRampToValueAtTime(MUSIC * 0.5, now + 0.03);
    g.linearRampToValueAtTime(MUSIC, now + 0.2);
  }

  var SOUNDS = {
    tap: function () { tone(520, 0, 0.05, "triangle", 0.06); },
    ok: function () { tone(880, 0, 0.08); tone(1175, 0.11, 0.1); },
    ng: function () { tone(220, 0, 0.18, "triangle", 0.07); },
    combo: function (n) {
      var rate = Math.pow(1.122, Math.min(n || 1, 8));
      tone(660 * rate, 0, 0.09, "square", 0.035);
      tone(880 * rate, 0.08, 0.14, "square", 0.035);
    },
    fly: function () { tone(300, 0, 0.32, "sine", 0.05, 900); },
    land: function () { tone(180, 0, 0.05, "square", 0.05, 90); noise(0.09, 0.12); },
    warn: function () { tone(440, 0, 0.1, "triangle", 0.07); tone(440, 0.25, 0.1, "triangle", 0.07); },
    count: function () { tone(523, 0, 0.12, "triangle", 0.08); },
    go: function () { tone(784, 0, 0.1, "triangle", 0.08); tone(1047, 0.09, 0.24, "triangle", 0.08); },
    win: function () { tone(587, 0, 0.16, "triangle", 0.08); tone(784, 0.16, 0.16, "triangle", 0.08); tone(1175, 0.32, 0.45, "triangle", 0.08); },
    lose: function () { tone(392, 0, 0.25, "triangle", 0.06); tone(294, 0.25, 0.45, "triangle", 0.06); },
    rankup: function () { tone(523, 0, 0.12, "triangle", 0.07); tone(698, 0.12, 0.12, "triangle", 0.07); tone(932, 0.24, 0.12, "triangle", 0.07); tone(1245, 0.36, 0.4, "triangle", 0.07); },
    put: function () { tone(320, 0, 0.07, "sine", 0.08, 180); tone(640, 0.06, 0.06, "triangle", 0.04); },
    hit: function () { tone(180, 0, 0.08, "square", 0.07); noise(0.06, 0.1); },
    guard: function () { tone(440, 0, 0.08, "triangle", 0.06); tone(660, 0.07, 0.1, "triangle", 0.05); },
    heal: function () { tone(523, 0, 0.1, "sine", 0.07); tone(784, 0.1, 0.16, "sine", 0.06); },
    charge: function () { tone(220, 0, 0.22, "sawtooth", 0.04, 660); },
    levelup: function () { tone(523, 0, 0.1, "triangle", 0.07); tone(659, 0.1, 0.1, "triangle", 0.07); tone(784, 0.2, 0.22, "triangle", 0.07); }
  };

  window.StudySound = {
    play: function (name, n) {
      if (!settings.on || !ctx || !SOUNDS[name]) return;
      try {
        if (name !== "tap") duck();
        SOUNDS[name](n);
      } catch (error) { console.warn("効果音を鳴らせませんでした"); }
    },
    apply: function (on, volume) {
      settings.on = on;
      settings.volume = volume;
      if (master) master.gain.value = masterLevel();
    },
    ready: ready,
    context: function () { return ctx; },
    musicInput: function () { return music; },
    output: function () { return master ? master.gain.value : 0; },
    names: Object.keys(SOUNDS)
  };
})();
