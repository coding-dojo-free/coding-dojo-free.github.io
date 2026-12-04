/* 盤の表示。ブロックを1つずつ部品として持ち、同じブロックを追いかけて動かす。
   計算は パズル.js。ここは受け取った盤のとおりに並べるだけ。 */
(function () {
  var fx = window.StudyFx;
  var COLS = 6, ROWS = 10;

  function boardView(kind, dangerRows) {
    var self = { root: fx.el("div", "field " + kind), nodes: {} };
    self.fore = fx.el("div", "fore queue");
    self.board = fx.el("div", "board");
    self.grid = fx.el("div", "grid");
    for (var i = 0; i < COLS * ROWS; i++) self.grid.appendChild(fx.el("div", "cell"));
    self.layer = fx.el("div", "blocks");
    self.ghost = fx.el("div", "blocks ghosts");
    self.white = fx.el("div", "white");
    self.grid.appendChild(self.layer);
    self.grid.appendChild(self.ghost);
    self.board.appendChild(self.grid);
    self.board.appendChild(self.white);
    self.meter = fx.el("div", "meter");
    for (i = 0; i < ROWS; i++) self.meter.appendChild(fx.el("i"));
    self.root.appendChild(self.fore);
    self.root.appendChild(self.board);
    self.root.appendChild(self.meter);

    function place(node, col, row) { node.style.setProperty("--x", col); node.style.setProperty("--y", ROWS - 1 - row); }

    // from を渡すと、新しいブロックはその高さから落ちてくる
    self.paint = function (grid, from) {
      var seen = {};
      grid.forEach(function (column, c) {
        column.forEach(function (b, r) {
          var node = self.nodes[b.id];
          seen[b.id] = true;
          if (!node) {
            node = fx.el("div", "");
            place(node, c, from == null ? r : from + r * 0.2);
            self.layer.appendChild(node);
            self.nodes[b.id] = node;
            if (from != null) node.getBoundingClientRect();
          }
          node.className = "block bit b" + b.color + (b.locked ? " locked" : "");
          place(node, c, r);
        });
      });
      Object.keys(self.nodes).forEach(function (id) {
        if (seen[id]) return;
        self.nodes[id].remove();
        delete self.nodes[id];
      });
      var top = Math.max.apply(null, grid.map(function (column) { return column.length; }));
      for (var i = 0; i < ROWS; i++) self.meter.children[i].className = i < top ? "on" : "";
      self.root.className = "field " + kind + (top >= dangerRows ? " danger" : "");
    };

    // はじける:光ってふくらみ、消える
    self.pop = function (cells) {
      cells.forEach(function (cell) {
        var node = self.nodes[cell.id];
        if (!node) return;
        node.className += " popping";
        fx.move(node, [{ filter: "brightness(1)" }, { filter: "brightness(1.8)" }, { filter: "brightness(1)", opacity: 0.2 }], { duration: 260, fill: "forwards" });
      });
    };

    // 置く場所の見本。はじける予定のブロックも光らせる
    self.preview = function (option, color) {
      self.ghost.replaceChildren();
      Object.keys(self.nodes).forEach(function (id) { self.nodes[id].classList.remove("will"); });
      if (!option) return;
      option.result.placed.forEach(function (p) {
        var node = fx.el("div", "block bit ghost b" + color);
        place(node, p.col, p.row);
        self.ghost.appendChild(node);
      });
      option.result.steps.slice(0, 1).forEach(function (step) {
        step.cells.forEach(function (cell) { if (self.nodes[cell.id]) self.nodes[cell.id].classList.add("will"); });
      });
    };

    // これから落ちてくるブロックを、本当の色で並べる
    self.incoming = function (list) {
      var nodes = list.slice(0, 8).map(function (item) { return fx.el("i", "in block b" + item.color); });
      if (list.length) nodes.push(fx.el("b", "", "くる " + list.length));
      self.fore.replaceChildren.apply(self.fore, nodes);
      self.fore.className = "fore queue" + (list.length ? " warn" : "");
      if (self.fore.clientWidth <= 0) return;
      var icons = Array.prototype.filter.call(self.fore.children, function (node) { return node.tagName === "I"; });
      while (icons.length && self.fore.scrollWidth > self.fore.clientWidth + 1) icons.pop().remove();
    };

    self.cellNode = function (col, row) { return self.grid.children[(ROWS - 1 - row) * COLS + col]; };
    self.flash = function (strength, ms) { if (self.white.animate) self.white.animate([{ opacity: fx.isCalm() ? 0.1 : strength }, { opacity: 0 }], ms); };
    return self;
  }

  // はじけたブロックが、同じ色・同じ列のまま相手の盤の上へ飛ぶ
  function flyCells(fromView, cells, toView) {
    if (fx.isCalm()) return;
    var stage = document.getElementById("stage").getBoundingClientRect();
    var host = document.getElementById("fx");
    cells.slice(0, 24).forEach(function (cell, i) {
      var a = fromView.cellNode(cell.col >= 0 ? cell.col : 2, Math.min(9, cell.row == null ? 5 : cell.row)).getBoundingClientRect();
      var b = toView.cellNode(cell.col >= 0 ? cell.col : i % COLS, 9).getBoundingClientRect();
      var node = fx.el("div", "fly block b" + cell.color);
      node.style.width = node.style.height = a.width + "px";
      host.appendChild(node);
      var motion = fx.move(node, [
        { transform: "translate(" + (a.left - stage.left) + "px," + (a.top - stage.top) + "px)" },
        { transform: "translate(" + ((a.left + b.left) / 2 - stage.left) + "px," + (Math.min(a.top, b.top) - stage.top - 40) + "px) scale(1.15)", offset: 0.5 },
        { transform: "translate(" + (b.left - stage.left) + "px," + (b.top - stage.top) + "px) scale(.8)" }
      ], { duration: 360, delay: i * 18, easing: "ease-in", fill: "both" });
      if (motion) motion.onfinish = motion.oncancel = function () { node.remove(); };
      setTimeout(function () { node.remove(); }, 1200);
    });
  }

  window.StudyBoard = { view: boardView, flyCells: flyCells };
})();
