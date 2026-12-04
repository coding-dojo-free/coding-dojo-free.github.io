/* 画面ごとのBGM。音のファイルは使わず、Web Audio でループを合成する。
   メロディはオリジナル。音色だけ、パルス波・三角波・ノイズの8ビットRPGに寄せる。
   画面 start / story / battle / simple / training / terms で曲が変わる。
   appState.dictionary が真のあいだは dictionary。知らない画面名では変えない。
   同じ曲の再描画では、頭からやり直さない。 */
(function () {
  var sound = window.StudySound;
  var active = "";
  var desired = "";
  var voice = null;
  var timer = null;
  var retiring = [];
  var noiseBuf = null;

  function join(parts) {
    var out = [];
    for (var i = 0; i < parts.length; i++) out = out.concat(parts[i]);
    return out;
  }

  function arpBar(bar, tones, len) {
    var out = [];
    var step = 4 / tones.length;
    for (var i = 0; i < tones.length; i++) out.push([bar * 4 + step * i, tones[i], len || 0.42]);
    return out;
  }

  function upDown(bar, chord) {
    return arpBar(bar, [chord[0], chord[1], chord[2], chord[0] + 12, chord[2], chord[1], chord[0], chord[1]], 0.4);
  }

  function roots(midis) {
    var out = [];
    for (var i = 0; i < midis.length; i++) {
      out.push([i * 4, midis[i], 1.85]);
      out.push([i * 4 + 2, midis[i] + 7, 1.85]);
    }
    return out;
  }

  function walk(lines) {
    var out = [];
    for (var i = 0; i < lines.length; i++) {
      for (var k = 0; k < lines[i].length; k++) out.push([i * 4 + k, lines[i][k], 0.9]);
    }
    return out;
  }

  function drive(midis) {
    var out = [];
    var semis = [0, 0, 0, 7, 0, 0, 7, 7];
    for (var i = 0; i < midis.length; i++) {
      for (var k = 0; k < semis.length; k++) out.push([i * 4 + k * 0.5, midis[i] + semis[k], 0.42]);
    }
    return out;
  }

  function bounce(midis) {
    var out = [];
    for (var i = 0; i < midis.length; i++) {
      out.push([i * 4, midis[i], 0.8]);
      out.push([i * 4 + 1, midis[i] + 12, 0.8]);
      out.push([i * 4 + 2, midis[i], 0.8]);
      out.push([i * 4 + 3, midis[i] + 12, 0.8]);
    }
    return out;
  }

  function holds(chords) {
    var out = [];
    for (var i = 0; i < chords.length; i++) {
      for (var k = 0; k < chords[i].length; k++) out.push([i * 4, chords[i][k], 3.7]);
    }
    return out;
  }

  function kit(bars, hatEvery, snare) {
    var notes = [];
    var total = bars * 4;
    var b;
    if (hatEvery) {
      for (b = 0; b < total; b += hatEvery) notes.push([b, "h"]);
    }
    for (b = 0; b < total; b += 2) notes.push([b, "k"]);
    if (snare) {
      for (b = 1; b < total; b += 2) notes.push([b, "s"]);
    }
    return notes;
  }

  function offbeat(bars) {
    var notes = [];
    var total = bars * 4;
    var b;
    for (b = 0.5; b < total; b += 1) notes.push([b, "h"]);
    for (b = 0; b < total; b += 2) notes.push([b, b % 4 === 0 ? "k" : "s"]);
    return notes;
  }

  function pulse(bars) {
    var notes = [];
    for (var i = 0; i < bars; i++) notes.push([i * 4, "k"]);
    return notes;
  }

  function lead(level, notes) { return { wave: "square", level: level, notes: notes }; }
  function bass(level, notes) { return { wave: "triangle", level: level, notes: notes }; }
  function harp(level, notes) { return { wave: "sine", level: level, notes: notes }; }
  function kitTrack(level, notes) { return { drum: true, level: level, notes: notes }; }

  var SONGS = {
    title: {
      bpm: 112,
      bars: 8,
      voices: [
        lead(0.07, [
          [0, 76, 0.5], [0.5, 79, 0.5], [1, 84, 1], [2, 83, 0.5], [2.5, 79, 0.5], [3, 76, 1],
          [4, 74, 0.5], [4.5, 77, 0.5], [5, 81, 1], [6, 79, 0.5], [6.5, 77, 0.5], [7, 74, 1],
          [8, 72, 0.5], [8.5, 76, 0.5], [9, 81, 1], [10, 79, 0.5], [10.5, 76, 0.5], [11, 72, 1],
          [12, 69, 0.5], [12.5, 72, 0.5], [13, 77, 1], [14, 76, 0.5], [14.5, 74, 0.5], [15, 72, 1],
          [16, 76, 0.5], [16.5, 79, 0.5], [17, 84, 1.5], [18.5, 86, 0.5], [19, 84, 1],
          [20, 81, 0.5], [20.5, 84, 0.5], [21, 89, 1], [22, 88, 0.5], [22.5, 84, 0.5], [23, 81, 1],
          [24, 83, 0.5], [24.5, 86, 0.5], [25, 91, 1], [26, 89, 0.5], [26.5, 86, 0.5], [27, 83, 1],
          [28, 79, 0.5], [28.5, 76, 0.5], [29, 74, 0.5], [29.5, 71, 0.5], [30, 72, 2]
        ]),
        bass(0.09, roots([48, 43, 45, 41, 48, 41, 43, 48])),
        harp(0.02, join([
          arpBar(0, [60, 64, 67, 72, 67, 64, 60, 64]),
          arpBar(1, [55, 59, 62, 67, 62, 59, 55, 59]),
          arpBar(2, [57, 60, 64, 69, 64, 60, 57, 60]),
          arpBar(3, [53, 57, 60, 65, 60, 57, 53, 57]),
          arpBar(4, [60, 64, 67, 72, 67, 64, 60, 64]),
          arpBar(5, [53, 57, 60, 65, 60, 57, 53, 57]),
          arpBar(6, [55, 59, 62, 67, 62, 59, 55, 59]),
          arpBar(7, [48, 52, 55, 60, 55, 52, 48, 52])
        ])),
        kitTrack(0.11, kit(8, 0.5, true))
      ]
    },
    story: {
      bpm: 118,
      bars: 8,
      voices: [
        lead(0.065, [
          [0, 67, 1], [1, 71, 1], [2, 74, 2],
          [4, 74, 1], [5, 78, 1], [6, 74, 1], [7, 71, 1],
          [8, 71, 1], [9, 74, 1], [10, 76, 2],
          [12, 72, 1], [13, 74, 1], [14, 72, 1], [15, 67, 1],
          [16, 67, 0.5], [16.5, 71, 0.5], [17, 74, 1], [18, 79, 2],
          [20, 76, 1], [21, 74, 1], [22, 72, 2],
          [24, 74, 1], [25, 71, 1], [26, 69, 1], [27, 67, 1],
          [28, 64, 1], [29, 62, 1], [30, 67, 2]
        ]),
        bass(0.09, walk([
          [55, 59, 62, 59],
          [50, 54, 57, 54],
          [52, 55, 59, 55],
          [48, 52, 55, 52],
          [55, 59, 62, 59],
          [48, 52, 55, 52],
          [50, 54, 57, 54],
          [55, 52, 50, 55]
        ])),
        harp(0.018, join([
          upDown(0, [55, 59, 62]),
          upDown(1, [50, 54, 57]),
          upDown(2, [52, 55, 59]),
          upDown(3, [48, 52, 55]),
          upDown(4, [55, 59, 62]),
          upDown(5, [48, 52, 55]),
          upDown(6, [50, 54, 57]),
          upDown(7, [55, 59, 62])
        ])),
        kitTrack(0.08, kit(8, 1, true))
      ]
    },
    battle: {
      bpm: 152,
      bars: 8,
      voices: [
        lead(0.07, [
          [0, 69, 0.5], [0.5, 72, 0.5], [1, 76, 0.5], [1.5, 72, 0.5], [2, 81, 1], [3, 79, 0.5], [3.5, 76, 0.5],
          [4, 74, 0.5], [4.5, 76, 0.5], [5, 74, 0.5], [5.5, 72, 0.5], [6, 69, 2],
          [8, 72, 0.5], [8.5, 76, 0.5], [9, 79, 0.5], [9.5, 76, 0.5], [10, 84, 1], [11, 81, 0.5], [11.5, 79, 0.5],
          [12, 77, 0.5], [12.5, 76, 0.5], [13, 74, 0.5], [13.5, 72, 0.5], [14, 71, 2],
          [16, 76, 0.5], [16.5, 79, 0.5], [17, 81, 0.5], [17.5, 79, 0.5], [18, 84, 1], [19, 83, 0.5], [19.5, 81, 0.5],
          [20, 79, 0.5], [20.5, 77, 0.5], [21, 76, 0.5], [21.5, 74, 0.5], [22, 72, 2],
          [24, 74, 0.5], [24.5, 76, 0.5], [25, 79, 0.5], [25.5, 81, 0.5], [26, 79, 0.5], [26.5, 76, 0.5], [27, 74, 0.5], [27.5, 72, 0.5],
          [28, 69, 0.5], [28.5, 72, 0.5], [29, 68, 0.5], [29.5, 69, 2.5]
        ]),
        bass(0.1, drive([45, 41, 36, 40, 45, 41, 43, 45])),
        lead(0.02, join([
          arpBar(0, [69, 72, 76]),
          arpBar(1, [65, 69, 72]),
          arpBar(2, [60, 64, 67]),
          arpBar(3, [64, 68, 71]),
          arpBar(4, [69, 72, 76]),
          arpBar(5, [65, 69, 72]),
          arpBar(6, [67, 71, 74]),
          arpBar(7, [69, 72, 76])
        ])),
        kitTrack(0.13, kit(8, 0.5, true))
      ]
    },
    simple: {
      bpm: 104,
      bars: 8,
      voices: [
        lead(0.065, [
          [0, 65, 0.5], [0.5, 69, 0.5], [1, 72, 0.5], [1.5, 77, 0.5], [2, 74, 0.5], [2.5, 72, 0.5], [3, 69, 1],
          [4, 72, 0.5], [4.5, 74, 0.5], [5, 76, 1], [6, 74, 0.5], [6.5, 72, 0.5], [7, 70, 1],
          [8, 70, 0.5], [8.5, 74, 0.5], [9, 77, 1], [10, 74, 0.5], [10.5, 70, 0.5], [11, 65, 1],
          [12, 72, 0.5], [12.5, 76, 0.5], [13, 79, 1], [14, 76, 0.5], [14.5, 74, 0.5], [15, 72, 1],
          [16, 77, 0.5], [16.5, 76, 0.5], [17, 74, 0.5], [17.5, 72, 0.5], [18, 74, 1], [19, 69, 1],
          [20, 72, 1], [21, 70, 0.5], [21.5, 72, 0.5], [22, 74, 1], [23, 72, 1],
          [24, 74, 0.5], [24.5, 77, 0.5], [25, 81, 1], [26, 79, 0.5], [26.5, 77, 0.5], [27, 74, 1],
          [28, 76, 0.5], [28.5, 74, 0.5], [29, 72, 0.5], [29.5, 70, 0.5], [30, 65, 2]
        ]),
        bass(0.09, bounce([53, 48, 46, 48, 53, 48, 50, 48])),
        harp(0.018, join([
          upDown(0, [53, 57, 60]),
          upDown(1, [48, 52, 55]),
          upDown(2, [46, 50, 53]),
          upDown(3, [48, 52, 55]),
          upDown(4, [53, 57, 60]),
          upDown(5, [48, 52, 55]),
          upDown(6, [50, 53, 57]),
          upDown(7, [48, 52, 55])
        ])),
        kitTrack(0.09, offbeat(8))
      ]
    },
    training: {
      bpm: 80,
      bars: 8,
      voices: [
        lead(0.05, [
          [0, 65, 2], [2, 69, 2],
          [4, 72, 2], [6, 76, 2],
          [8, 74, 2], [10, 69, 2],
          [12, 70, 4],
          [16, 72, 2], [18, 69, 2],
          [20, 69, 2], [22, 72, 2],
          [24, 70, 2], [26, 65, 2],
          [28, 72, 2], [30, 67, 2]
        ]),
        bass(0.08, [
          [0, 53, 3.8], [4, 48, 3.8], [8, 50, 3.8], [12, 46, 3.8],
          [16, 53, 3.8], [20, 57, 3.8], [24, 46, 3.8], [28, 48, 3.8]
        ]),
        harp(0.03, holds([
          [53, 57, 60],
          [48, 52, 55],
          [50, 53, 57],
          [46, 50, 53],
          [53, 57, 60],
          [57, 60, 64],
          [46, 50, 53],
          [48, 52, 55]
        ])),
        kitTrack(0.05, pulse(8))
      ]
    },
    terms: {
      bpm: 96,
      bars: 8,
      voices: [
        lead(0.05, [
          [0, 76, 2], [2, 79, 2],
          [4, 81, 2], [6, 79, 1], [7, 76, 1],
          [8, 77, 2], [10, 74, 2],
          [12, 79, 1], [13, 77, 1], [14, 76, 2],
          [16, 72, 1], [17, 76, 1], [18, 79, 2],
          [20, 81, 2], [22, 84, 1], [23, 81, 1],
          [24, 79, 2], [26, 74, 2],
          [28, 72, 4]
        ]),
        bass(0.075, [
          [0, 48, 3.8], [4, 45, 3.8], [8, 41, 3.8], [12, 43, 3.8],
          [16, 48, 3.8], [20, 45, 3.8], [24, 50, 3.8], [28, 43, 3.8]
        ]),
        harp(0.045, join([
          arpBar(0, [60, 64, 67, 72, 76, 72, 67, 64]),
          arpBar(1, [57, 60, 64, 69, 72, 69, 64, 60]),
          arpBar(2, [53, 57, 60, 65, 69, 65, 60, 57]),
          arpBar(3, [55, 59, 62, 67, 71, 67, 62, 59]),
          arpBar(4, [60, 64, 67, 72, 76, 72, 67, 64]),
          arpBar(5, [57, 60, 64, 69, 72, 69, 64, 60]),
          arpBar(6, [50, 53, 57, 62, 65, 62, 57, 53]),
          arpBar(7, [55, 59, 62, 67, 71, 67, 62, 59])
        ])),
        kitTrack(0.045, pulse(8))
      ]
    },
    dictionary: {
      bpm: 66,
      bars: 8,
      voices: [
        harp(0.06, [
          [0, 69, 4],
          [4, 72, 2], [6, 69, 2],
          [8, 67, 4],
          [12, 67, 2], [14, 71, 2],
          [16, 72, 4],
          [20, 74, 2], [22, 72, 2],
          [24, 70, 2], [26, 69, 2],
          [28, 71, 2], [30, 68, 2]
        ]),
        bass(0.07, [
          [0, 45, 3.8], [4, 41, 3.8], [8, 36, 3.8], [12, 43, 3.8],
          [16, 45, 3.8], [20, 38, 3.8], [24, 41, 3.8], [28, 40, 3.8]
        ]),
        harp(0.035, holds([
          [57, 60, 64],
          [53, 57, 60],
          [48, 52, 55],
          [43, 47, 50],
          [57, 60, 64],
          [50, 53, 57],
          [53, 57, 60],
          [52, 56, 59]
        ]))
      ]
    }
  };

  var SCREEN = {
    title: "title",
    start: "title",
    story: "story",
    battle: "battle",
    simple: "simple",
    training: "training",
    terms: "terms"
  };

  Object.keys(SONGS).forEach(function (name) {
    var song = SONGS[name];
    var loop = song.bars * 4;
    song.voices.forEach(function (track) {
      track.notes.forEach(function (note) {
        if (!(note[0] >= 0) || note[0] >= loop) console.warn("BGMの音が小節の外です", name, note[0]);
        if (!track.drum && !(note[1] > 0)) console.warn("BGMの音程が不正です", name, note[1]);
      });
    });
  });

  function midiHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function noiseBuffer() {
    var ctx = sound.context();
    if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
    var len = Math.floor(ctx.sampleRate * 0.25);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }

  function toneAt(ctx, dest, freq, when, dur, wave, level) {
    var osc = ctx.createOscillator();
    var amp = ctx.createGain();
    var attack = Math.min(0.02, dur * 0.25);
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, when);
    amp.gain.setValueAtTime(0.0001, when);
    amp.gain.exponentialRampToValueAtTime(level, when + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(amp);
    amp.connect(dest);
    osc.start(when);
    osc.stop(when + dur + 0.03);
  }

  function drum(ctx, dest, kind, when, level) {
    if (kind === "h") {
      var hat = ctx.createBufferSource();
      var high = ctx.createBiquadFilter();
      var hatAmp = ctx.createGain();
      hat.buffer = noiseBuffer();
      high.type = "highpass";
      high.frequency.setValueAtTime(7000, when);
      hatAmp.gain.setValueAtTime(level * 0.28, when);
      hatAmp.gain.exponentialRampToValueAtTime(0.0001, when + 0.04);
      hat.connect(high);
      high.connect(hatAmp);
      hatAmp.connect(dest);
      hat.start(when);
      hat.stop(when + 0.05);
      return;
    }
    if (kind === "s") {
      var snare = ctx.createBufferSource();
      var band = ctx.createBiquadFilter();
      var snareAmp = ctx.createGain();
      snare.buffer = noiseBuffer();
      band.type = "bandpass";
      band.frequency.setValueAtTime(1800, when);
      snareAmp.gain.setValueAtTime(level * 0.45, when);
      snareAmp.gain.exponentialRampToValueAtTime(0.0001, when + 0.12);
      snare.connect(band);
      band.connect(snareAmp);
      snareAmp.connect(dest);
      snare.start(when);
      snare.stop(when + 0.13);
      return;
    }
    var kick = ctx.createOscillator();
    var kickAmp = ctx.createGain();
    kick.type = "sine";
    kick.frequency.setValueAtTime(160, when);
    kick.frequency.exponentialRampToValueAtTime(48, when + 0.08);
    kickAmp.gain.setValueAtTime(level, when);
    kickAmp.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);
    kick.connect(kickAmp);
    kickAmp.connect(dest);
    kick.start(when);
    kick.stop(when + 0.15);
  }

  function makeVoice(song) {
    var ctx = sound.context();
    var out = ctx.createGain();
    var leadFilter = ctx.createBiquadFilter();
    var now = ctx.currentTime;
    leadFilter.type = "lowpass";
    leadFilter.frequency.value = 2000;
    leadFilter.Q.value = 0.6;
    leadFilter.connect(out);
    out.connect(sound.musicInput());
    // 最初の1曲は、フェードの予約が無視されると無音のままになる。すぐに聞こえる音量にする
    out.gain.setValueAtTime(1, now);
    return { song: song, out: out, lead: leadFilter, epoch: now + 0.05, filled: now + 0.05 };
  }

  function retire(old) {
    var ctx = sound.context();
    var now = ctx.currentTime;
    old.out.gain.cancelScheduledValues(now);
    old.out.gain.setValueAtTime(Math.max(old.out.gain.value, 0.0001), now);
    old.out.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    old.until = now + 0.45;
    retiring.push(old);
  }

  function sweep(now) {
    var i = retiring.length;
    while (i--) {
      if (now < retiring[i].until) continue;
      try { retiring[i].out.disconnect(); } catch (error) { /* すでに外れている */ }
      retiring.splice(i, 1);
    }
  }

  function schedule(v) {
    var ctx = sound.context();
    if (!ctx) return;
    var now = ctx.currentTime;
    if (v.filled < now - 0.05) v.filled = now;
    var song = v.song;
    var spb = 60 / song.bpm;
    var loopSec = song.bars * 4 * spb;
    var horizon = now + 0.2;
    var first = Math.floor((v.filled - v.epoch) / loopSec);
    var last = Math.floor((horizon - v.epoch) / loopSec);
    if (first < 0) first = 0;
    var loop, origin, i, notes, k, when, note, dest, dur;
    for (loop = first; loop <= last; loop++) {
      origin = v.epoch + loop * loopSec;
      for (i = 0; i < song.voices.length; i++) {
        notes = song.voices[i].notes;
        for (k = 0; k < notes.length; k++) {
          note = notes[k];
          when = origin + note[0] * spb;
          if (when < v.filled - 0.0005 || when >= horizon) continue;
          if (song.voices[i].drum) {
            drum(ctx, v.out, note[1], when, song.voices[i].level);
          } else {
            dest = song.voices[i].wave === "square" ? v.lead : v.out;
            dur = Math.max(0.05, (note[2] || 0.25) * spb * 0.92);
            toneAt(ctx, dest, midiHz(note[1]), when, dur, song.voices[i].wave, song.voices[i].level);
          }
        }
      }
    }
    v.filled = horizon;
  }

  function tick() {
    var ctx = sound.context();
    if (!ctx) return;
    if (voice) {
      if (ctx.currentTime > voice.epoch + 0.4 && voice.out.gain.value < 0.5) {
        voice.out.gain.cancelScheduledValues(ctx.currentTime);
        voice.out.gain.setValueAtTime(1, ctx.currentTime);
      }
      schedule(voice);
    }
    sweep(ctx.currentTime);
  }

  function ensureTimer() {
    if (timer) return;
    timer = setInterval(tick, 25);
  }

  function switchTo(name) {
    if (voice) retire(voice);
    voice = makeVoice(SONGS[name]);
    active = name;
    ensureTimer();
    tick();
  }

  function kick() {
    var ctx = sound.context();
    if (!desired || !SONGS[desired] || !ctx || ctx.state !== "running" || !sound.musicInput()) return;
    if (active === desired && voice) return;
    switchTo(desired);
  }

  function sync(screen, overlay) {
    var name = overlay === "dictionary" ? "dictionary" : SCREEN[screen];
    if (!name || !SONGS[name]) return;
    desired = name;
    if (document.documentElement) document.documentElement.setAttribute("data-bgm", name);
    if (active === name && voice) return;
    kick();
  }

  window.StudyBgm = {
    sync: sync,
    kick: kick,
    current: function () { return active || desired; },
    startedAt: function () { return voice ? voice.epoch : 0; }
  };
})();
