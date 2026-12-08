/* ドット絵。画像ファイルは使わず、canvas に1ドットずつ描く。 */
(function () {
  var HERO = [
    "....KKKKKKKK....",
    "...KHHHHHHHHK...",
    "..KHHHHHHHHHHK..",
    "..KBBBBBBBBBBKBB",
    "..KHSSSSSSSSHKB.",
    "..KSSKSSSSKSSK..",
    "..KSSKSSSSKSSK..",
    "..KRSSSSSSSSRK..",
    "...KSSSKKSSSK...",
    "....KKSSSSKK....",
    "..KKWWWKKWWWKK..",
    ".KSKWWWWWWWWKSK.",
    ".KSKOOOOOOOOKSK.",
    "..KKPPPPPPPPKK..",
    "...KPPPKKPPPK...",
    "...KKKK..KKKK..."
  ];
  var SHIHAN = [
    "......KKKK......",
    "....KKSSSSKK....",
    "...KSSSSSSSSK...",
    "..KSSSSSSSSSSK..",
    "..KGGGSSSSGGGK..",
    "..KSKKSSSSKKSK..",
    "..KSSSSKKSSSSK..",
    "..KSGGGSSGGGSK..",
    "...KGGGGGGGGK...",
    "....KGGGGGGK....",
    "..KKMMKGGKMMKK..",
    ".KSKMMMKKMMMKSK.",
    ".KSKDDDDDDDDKSK.",
    "..KKMMMMMMMMKK..",
    "...KMMMKKMMMK...",
    "...KKKK..KKKK..."
  ];
  var HERO_COLORS = { K: "#1A1340", H: "#3B2416", S: "#F6C79A", R: "#FF9EAE", B: "#FF5B7A", W: "#FFFDF7", P: "#2E3A87", O: "#D8D8D8" };
  var SHIHAN_BASE = { K: "#1A1340", S: "#E9B48A", G: "#D9D4C7", M: "#6A3FB5", D: "#1A1340" };
  var PALETTES = {
    moss: { M: "#3E7D4F", G: "#CFCAB8" },
    sky: { M: "#2F7FC1" },
    ink: { M: "#2A2A3A", D: "#C62828" },
    coal: { M: "#3A3A3A", G: "#9AA0A6", D: "#7CFF6B" },
    sun: { M: "#E08A1E", D: "#5A2E00" },
    iron: { M: "#5B6770", D: "#C9A227" },
    night: { M: "#1E2B5A", G: "#8890B5" },
    plum: { M: "#7B2D6B", D: "#FFE14A" },
    fire: { M: "#C0392B", G: "#F2E3C6", D: "#FFE14A" },
    mono: { M: "#ECECEC", G: "#ECECEC", D: "#1A1340" },
    gold: { M: "#B8860B", G: "#FFFDF7", D: "#6A1B1B" }
  };
  var BELTS = [[1, "#D8D8D8", "白帯"], [3, "#FFE14A", "黄帯"], [6, "#4CD964", "緑帯"], [9, "#4FC3F7", "青帯"], [12, "#8B5A2B", "茶帯"], [16, "#2B2B2B", "黒帯"]];
  var RANK_COLOR = { "白帯": "#D8D8D8", "黄帯": "#FFE14A", "緑帯": "#4CD964", "青帯": "#4FC3F7", "茶帯": "#8B5A2B" };

  function beltOf(level) {
    var found = BELTS[0];
    BELTS.forEach(function (belt) { if (level >= belt[0]) found = belt; });
    return found;
  }

  function rankColor(rank) {
    return RANK_COLOR[rank] || "#2B2B2B";
  }

  function draw(rows, colors, flip) {
    var canvas = document.createElement("canvas");
    canvas.width = rows[0].length;
    canvas.height = rows.length;
    canvas.className = "dot";
    var ctx = canvas.getContext("2d");
    rows.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) {
        var ch = row.charAt(flip ? row.length - 1 - x : x);
        if (ch === "." || !colors[ch]) continue;
        ctx.fillStyle = colors[ch];
        ctx.fillRect(x, y, 1, 1);
      }
    });
    canvas.setAttribute("aria-hidden", "true");
    return canvas;
  }

  function hero(rankOrLevel) {
    var color = typeof rankOrLevel === "string" ? rankColor(rankOrLevel) : beltOf(rankOrLevel || 1)[1];
    return draw(HERO, Object.assign({}, HERO_COLORS, { O: color }));
  }

  function master(spriteName, paletteName) {
    var canvas = draw(SHIHAN, Object.assign({}, SHIHAN_BASE, PALETTES[paletteName] || {}));
    return canvas;
  }

  var MOOD_ROWS = {
    normal: ["..KSSKSSSSKSSK..", "..KSSKSSSSKSSK..", "..KRSSSSSSSSRK.."],
    happy: ["..KSSSSSSSSSSK..", "..KSKKSSSSKKSK..", "..KSSRRRRRRSSK.."],
    lose: ["..KKSSSSSSSSKK..", "..KSSSKKKSSSSK..", "..KRRSSSSSSRRK.."],
    worry: ["..KSKSSSSSSKSK..", "..KSSKSSSSKSSK..", "..KSSKKKKKKSSK.."]
  };
  var MOUTH = "#FF9EAE";

  function withMood(rows, mood) {
    var faceRows = MOOD_ROWS[mood] || MOOD_ROWS.normal;
    var next = rows.slice();
    next[5] = faceRows[0];
    next[6] = faceRows[1];
    next[7] = faceRows[2];
    return next;
  }

  function face(kind, mood, rankOrLevel) {
    var name = mood === "win" ? "happy" : mood;
    if (kind === "me" || kind === "hero") {
      var belt = typeof rankOrLevel === "string" ? rankColor(rankOrLevel) : beltOf(rankOrLevel || 1)[1];
      return draw(withMood(HERO, name), Object.assign({}, HERO_COLORS, { O: belt, R: MOUTH }));
    }
    var colors = Object.assign({}, SHIHAN_BASE, { R: MOUTH });
    var rows = SHIHAN;
    if (kind === "minarai") {
      rows = HERO;
      colors = Object.assign({}, HERO_COLORS, { B: "#FFE14A", H: "#C4783A", R: MOUTH });
    } else if (kind === "shihandai") {
      colors = Object.assign(colors, PALETTES.plum);
    } else {
      colors = Object.assign(colors, PALETTES.gold);
    }
    return draw(withMood(rows, name), colors);
  }

  window.StudyDots = { draw: draw, hero: hero, master: master, face: face, beltOf: beltOf, rankColor: rankColor };
})();
