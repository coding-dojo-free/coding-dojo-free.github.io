/* 演出の部品。弾む・揺れる・スタンプ・紙吹雪・数字・顔・図形。
   問題データは受け取らない(文字を出す部品は textContent だけを使う)。 */
(function () {
  var calm = false;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function svg(tag, attrs, children) {
    var node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.keys(attrs || {}).forEach(function (key) {
      var value = String(attrs[key]);
      // 色は CSS 変数の名前で渡す
      if ((key === "fill" || key === "stroke") && value.indexOf("--") === 0) node.style[key] = "var(" + value + ")";
      else node.setAttribute(key, value);
    });
    (children || []).forEach(function (child) { if (child) node.appendChild(child); });
    return node;
  }

  function rect(x, y, w, h, r, fill, width) {
    return svg("rect", { x: x, y: y, width: w, height: h, rx: r, fill: fill, stroke: "--line", "stroke-width": width == null ? 4 : width });
  }
  function path(d, fill, width, stroke) {
    return svg("path", { d: d, fill: fill || "none", stroke: stroke || "--line", "stroke-width": width == null ? 5 : width, "stroke-linecap": "round", "stroke-linejoin": "round" });
  }
  function circle(x, y, r, fill, width) {
    return svg("circle", { cx: x, cy: y, r: r, fill: fill, stroke: "--line", "stroke-width": width == null ? 4 : width });
  }

  function stage() { return document.getElementById("stage"); }
  function layer() { return document.getElementById("fx"); }

  // 動きを減らすときは、移動をせずに終わる
  function move(node, frames, options) {
    if (calm || !node || !node.animate) return null;
    return node.animate(frames, options);
  }
  function fade(node, ms) {
    if (node && node.animate) node.animate([{ opacity: 0.2 }, { opacity: 1 }], ms || 100);
  }
  function pop(node) { move(node, [{ transform: "none" }, { transform: "scale(1.1)" }, { transform: "none" }], 240); }
  function shakeX(node) {
    move(node, [{ transform: "none" }, { transform: "translateX(8px)" }, { transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "translateX(-8px)" }, { transform: "none" }], 200);
  }
  function thud(node, strong) {
    var size = strong ? 12 : 8;
    move(node, [{ transform: "none" }, { transform: "translateY(" + size + "px)" }, { transform: "translateY(-" + size / 2 + "px)" }, { transform: "none" }], strong ? 160 : 120);
  }

  function stamp(text, className, ms, top, scale) {
    var host = layer();
    if (!host) return;
    var node = el("div", "stamp " + (className || ""), text);
    node.style.top = (top == null ? 40 : top) + "%";
    if (scale) node.style.setProperty("--k", scale);
    host.appendChild(node);
    move(node, [{ transform: "scale(2.1) rotate(-12deg)", opacity: 0 }, { transform: "scale(.92) rotate(-4deg)", opacity: 1, offset: 0.7 }, { transform: "scale(1) rotate(-4deg)" }], { duration: 200, fill: "forwards" });
    setTimeout(function () {
      if (node.animate) node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "forwards" });
      setTimeout(function () { node.remove(); }, 120);
    }, ms || 600);
  }

  function bigCount(text, go) {
    var node = el("div", "count" + (go ? " go" : ""), text);
    layer().appendChild(node);
    move(node, [{ transform: "scale(1.9)", opacity: 0 }, { transform: "scale(1)", opacity: 1, offset: 0.35 }, { transform: "scale(.92)", opacity: 1 }], { duration: 560, fill: "forwards" });
    return node;
  }

  function confetti() {
    if (calm) return;
    var canvas = el("canvas");
    canvas.width = stage().clientWidth;
    canvas.height = stage().clientHeight;
    layer().appendChild(canvas);
    var pen = canvas.getContext("2d");
    var css = getComputedStyle(document.documentElement);
    var bits = [];
    for (var i = 0; i < 110; i++) {
      bits.push({
        x: Math.random() * canvas.width, y: -Math.random() * canvas.height * 0.5,
        speed: 0.5 + Math.random() * 0.5, size: 8 + Math.random() * 9, turn: Math.random() * 6,
        spin: Math.random() * 0.2 - 0.1, drift: Math.random() * 2 - 1,
        color: css.getPropertyValue("--block-" + (i % 6 + 1))
      });
    }
    var began = performance.now();
    function draw(now) {
      var passed = now - began;
      if (passed > 1900 || !canvas.isConnected) { canvas.remove(); return; }
      pen.clearRect(0, 0, canvas.width, canvas.height);
      pen.globalAlpha = passed > 1200 ? Math.max(0, 1 - (passed - 1200) / 700) : 1;
      bits.forEach(function (bit) {
        bit.y += bit.speed * canvas.height / 62;
        bit.x += bit.drift;
        bit.turn += bit.spin;
        pen.save();
        pen.translate(bit.x, bit.y);
        pen.rotate(bit.turn);
        pen.fillStyle = bit.color;
        pen.fillRect(-bit.size / 2, -bit.size / 2, bit.size, bit.size);
        pen.restore();
      });
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  function countUp(node, value) {
    if (calm) { node.textContent = value; return; }
    node.textContent = 0;
    var began = performance.now();
    function step(now) {
      var rate = Math.max(0, Math.min(1, (now - began) / 800));
      node.textContent = Math.round(value * rate);
      if (rate < 1 && node.isConnected) requestAnimationFrame(step);
      else node.textContent = value;
    }
    requestAnimationFrame(step);
  }

  /* 顔。me=鉢巻きの四角、minarai=芽の出た丸、shihandai=結い髪の六角形、shihan=冠の八角形 */
  function face(kind, mood) {
    var parts = [];
    if (kind === "me") {
      parts.push(path("M96 34 L117 22 L112 38 L120 48 L97 46 Z", "--white", 4));
      parts.push(rect(14, 18, 88, 90, 28, "--player", 5));
      parts.push(path("M15 47 V40 Q16 28 24 24 H92 Q100 28 101 40 V47 Z", "--white", 4));
      parts.push(rect(46, 27, 24, 17, 5, "--accent-y", 3));
    } else if (kind === "minarai") {
      parts.push(path("M58 26 q-4 -20 -20 -18 q2 16 20 18 q2 -16 20 -20 q2 18 -20 20", "--accent-l", 4));
      parts.push(svg("ellipse", { cx: 58, cy: 68, rx: 46, ry: 42, fill: "--block-2", stroke: "--line", "stroke-width": 5 }));
    } else if (kind === "shihan") {
      parts.push(path("M30 26 L36 4 L58 18 L80 4 L86 26 Z", "--accent-y", 4));
      parts.push(path("M36 22 H80 L106 46 V84 L80 108 H36 L10 84 V46 Z", "--block-5", 5));
      parts.push(path("M36 80 Q58 72 80 80 L76 108 H40 Z", "--white", 4));
    } else {
      parts.push(circle(58, 13, 11, "--ink", 0));
      parts.push(path("M34 20 H82 L108 64 L82 108 H34 L8 64 Z", "--cpu", 5));
      parts.push(path("M32 23 H84 L94 40 H22 Z", "--ink", 4));
    }
    var y = kind === "shihan" ? 58 : 66;
    var left = kind === "me" ? 42 : 40;
    var right = 76;
    if (mood === "happy" || mood === "win") {
      parts.push(path("M" + (left - 8) + " " + y + " q8 -11 16 0"));
      parts.push(path("M" + (right - 8) + " " + y + " q8 -11 16 0"));
    } else if (mood === "lose") {
      parts.push(path("M" + (left - 7) + " " + (y - 3) + " l13 5"));
      parts.push(path("M" + (right + 7) + " " + (y - 3) + " l-13 5"));
    } else {
      [left, right].forEach(function (x) {
        parts.push(svg("ellipse", { cx: x, cy: y, rx: mood === "worry" ? 5 : 6, ry: mood === "worry" ? 6 : 8, fill: "--ink" }));
      });
    }
    if (mood === "worry") {
      parts.push(path("M" + (left - 9) + " " + (y - 11) + " l15 -6", null, 4));
      parts.push(path("M" + (right + 9) + " " + (y - 11) + " l-15 -6", null, 4));
      parts.push(path("M98 58 q8 12 0 16 q-8 -4 0 -16 Z", "--block-4", 3));
    } else if (kind === "shihandai" || kind === "shihan") {
      parts.push(path("M" + (left - 9) + " " + (y - 15) + " l17 4", null, 6));
      parts.push(path("M" + (right + 9) + " " + (y - 15) + " l-17 4", null, 6));
    }
    var mouths = { normal: "M50 87 q9 6 18 0", worry: "M47 91 q6 -7 12 0 t12 0", lose: "M48 93 q11 -9 22 0" };
    if (mouths[mood]) parts.push(path(mouths[mood]));
    else parts.push(path(mood === "win" ? "M43 81 h32 q-3 20 -16 20 q-13 0 -16 -20 Z" : "M46 83 h26 q-3 14 -13 14 q-10 0 -13 -14 Z", "--white", 5));
    if ((kind === "me" || kind === "minarai") && mood !== "lose") {
      parts.push(svg("circle", { cx: 29, cy: 82, r: 6, fill: "--cheek" }));
      parts.push(svg("circle", { cx: 88, cy: 82, r: 6, fill: "--cheek" }));
    }
    return svg("svg", { viewBox: "0 0 122 114", "aria-hidden": "true" }, parts);
  }

  var PICTURES = {
    battle: function () {
      var parts = [rect(6, 14, 60, 92, 9, "--white"), rect(114, 14, 60, 92, 9, "--white")];
      [[12, 88, 1], [29, 88, 2], [46, 88, 4], [12, 71, 5], [120, 88, 3], [137, 88, 6], [154, 88, 5], [120, 71, 2], [137, 71, 1], [154, 71, 4], [120, 54, 6], [137, 54, 3]].forEach(function (b) {
        parts.push(rect(b[0], b[1], 14, 14, 4, "--block-" + b[2], 2.5));
      });
      parts.push(rect(80, 30, 22, 22, 6, "--block-1", 4), path("M66 50 q4 -10 10 -10", null, 4), path("M76 66 h26 m-9 -9 l9 9 l-9 9", null, 6));
      return parts;
    },
    simple: function () {
      return [rect(16, 8, 148, 104, 12, "--white"), path("M16 30 H164", null, 4), circle(29, 19, 4, "--block-1", 2), circle(41, 19, 4, "--block-2", 2), circle(53, 19, 4, "--block-3", 2), rect(28, 40, 124, 20, 5, "--block-5", 3), rect(28, 68, 36, 34, 5, "--block-4", 3), rect(72, 68, 36, 34, 5, "--block-6", 3), rect(122, 62, 36, 34, 5, "--block-1", 4), path("M140 54 v-12 m-8 6 l8 6 l8 -6", null, 4)];
    },
    training: function () {
      return [rect(38, 8, 88, 104, 12, "--white"), path("M54 32 h56 M54 50 h56 M54 68 h30", null, 6), path("M96 88 a24 24 0 1 1 10 18", null, 9, "--white"), path("M100 84 a24 24 0 1 1 6 26 M98 68 l2 17 l17 -3", null, 6), path("M112 92 l8 8 l14 -15", null, 6, "--ok")];
    },
    terms: function () {
      return [path("M90 22 Q60 6 18 14 V98 Q60 92 90 108 Q120 92 162 98 V14 Q120 6 90 22 Z", "--white", 5), path("M90 22 V108", null, 4), path("M32 34 q24 -4 44 4 M32 52 q24 -4 44 4 M32 70 q16 -3 28 1", null, 5), circle(124, 56, 24, "--block-4", 6), path("M141 74 L162 96", null, 11), path("M113 52 q6 -10 16 -8", null, 5, "--white")];
    },
    story: function () {
      return [rect(24, 18, 132, 88, 10, "--white"), path("M24 40 H156", null, 6), rect(70, 52, 40, 54, 4, "--story-wood"), rect(40, 58, 22, 18, 3, "--accent-y", 3), rect(118, 58, 22, 18, 3, "--accent-y", 3)];
    },
    dict: function () {
      return [rect(16, 14, 104, 94, 10, "--white"), path("M36 38 h64 M36 54 h64 M36 70 h40", null, 5), circle(132, 64, 24, "--accent-y", 6), path("M150 82 L170 104", null, 8)];
    },
    book: function () {
      return [rect(28, 16, 124, 90, 8, "--white"), path("M90 16 V106", null, 4), path("M42 36 h36 M42 52 h36 M42 68 h24", null, 4), path("M102 36 h36 M102 52 h36 M102 68 h24", null, 4), rect(46, 78, 28, 12, 3, "--accent-y", 3)];
    }
  };
  function picture(name) { return svg("svg", { viewBox: "0 0 180 120", "aria-hidden": "true" }, PICTURES[name]()); }

  function icon(name) {
    var line = { stroke: "--white", "stroke-width": 2.6, fill: "none", "stroke-linecap": "round" };
    function stroke(d) { return svg("path", Object.assign({ d: d }, line)); }
    var parts = {
      on: [svg("path", { d: "M4 9v6h4l6 5V4L8 9z", fill: "--white" }), stroke("M17 8q4 4 0 8")],
      off: [svg("path", { d: "M4 9v6h4l6 5V4L8 9z", fill: "--white" }), stroke("M17 9l5 6m0-6l-5 6")],
      pause: [stroke("M8 5v14M16 5v14")],
      menu: [stroke("M4 7h16M4 12h16M4 17h16")],
      search: [stroke("M10.5 10.5 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0"), stroke("M14.2 14.2 L20 20")]
    }[name];
    return svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, parts);
  }

  function flash(colorName) {
    var node = document.getElementById("flash");
    if (!node || !node.animate) return;
    node.style.background = "var(" + colorName + ")";
    node.animate([{ opacity: 0 }, { opacity: calm ? 0.4 : 1, offset: 0.4 }, { opacity: 0 }], calm ? 100 : 250);
  }

  window.StudyFx = {
    el: el, move: move, pop: pop, shakeX: shakeX, thud: thud, stamp: stamp, bigCount: bigCount, confetti: confetti,
    countUp: countUp, face: face, picture: picture, icon: icon, flash: flash,
    clear: function () { if (layer()) layer().replaceChildren(); },
    setCalm: function (value) { calm = value; },
    isCalm: function () { return calm; }
  };
})();
