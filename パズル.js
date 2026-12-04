/* 対戦の盤の計算だけを行う。画面・音・問題データは扱わない。
   盤は6列×10段。列ごとに、下から順に { color: 色の番号, locked: 封の有無 } を並べる。 */
(function (root) {
  var COLS = 6;
  var ROWS = 10;
  var GROUP = 3;          // 連鎖に必要なつながりの数

  // id は、画面で同じブロックを追いかけて動かすための番号
  var lastId = 0;
  function block(color, locked) { lastId += 1; return { id: lastId, color: color, locked: !!locked }; }
  function clone(board) { return board.map(function (col) { return col.map(function (b) { return { id: b.id, color: b.color, locked: b.locked }; }); }); }
  function count(board) { return board.reduce(function (sum, col) { return sum + col.length; }, 0); }
  function height(board) { return Math.max.apply(null, board.map(function (col) { return col.length; })); }
  function full(board) { return height(board) >= ROWS; }

  // 同じ色で縦横につながったまとまりを調べる。封のあるブロックはつながらない
  function groupAt(board, c, r) {
    var start = board[c] && board[c][r];
    if (!start || start.locked) return [];
    var seen = {}, list = [], stack = [[c, r]];
    while (stack.length) {
      var p = stack.pop(), key = p[0] * 32 + p[1], b = board[p[0]] && board[p[0]][p[1]];
      if (!b || b.locked || b.color !== start.color || seen[key]) continue;
      seen[key] = true;
      list.push({ id: b.id, col: p[0], row: p[1], color: b.color });
      stack.push([p[0] + 1, p[1]], [p[0] - 1, p[1]], [p[0], p[1] + 1], [p[0], p[1] - 1]);
    }
    return list;
  }

  function allGroups(board, size) {
    var seen = {}, out = [];
    for (var c = 0; c < COLS; c++) for (var r = 0; r < board[c].length; r++) {
      if (seen[c + "," + r]) continue;
      var group = groupAt(board, c, r);
      group.forEach(function (p) { seen[p.col + "," + p.row] = true; });
      if (group.length >= size) out = out.concat(group);
    }
    return out;
  }

  // 消えたぶん、上のブロックがその列の中で落ちる
  function remove(board, cells) {
    var gone = {};
    cells.forEach(function (p) { gone[p.col + "," + p.row] = true; });
    return board.map(function (col, c) { return col.filter(function (b, r) { return !gone[c + "," + r]; }); });
  }

  // 最初の盤。列の高さは 2〜5 で、全部で rows×6 個。はじめから3つ以上つながったまとまりは作らない
  function createOnce(rows, colors, random) {
    var board = [], tall = [], c, r;
    for (c = 0; c < COLS; c++) { board.push([]); tall.push(rows); }
    for (c = 0; c < 8; c++) {
      var from = Math.floor(random() * COLS), to = Math.floor(random() * COLS);
      if (tall[from] > rows - 1 && tall[to] < rows + 2) { tall[from] -= 1; tall[to] += 1; }
    }
    for (r = 0; r < rows + 2; r++) for (c = 0; c < COLS; c++) {
      if (r >= tall[c]) continue;
      var order = colors.slice().sort(function () { return random() - 0.5; });
      for (var i = 0; i < order.length; i++) {
        board[c][r] = block(order[i]);
        if (groupAt(board, c, r).length < GROUP) break;
      }
    }
    return board;
  }

  // 2色以上で連鎖をねらえる盤になるまで作り直す(連鎖の種をしこんでおく)
  function create(rows, colors, random) {
    var board = null;
    for (var i = 0; i < 60; i++) {
      board = createOnce(rows, colors, random);
      var ready = 0;
      for (var k = 0; k < colors.length && ready < 2; k++) {
        if (options(board, colors[k]).some(function (o) { return o.result.chain >= 2; })) ready += 1;
      }
      if (ready >= 2) break;
    }
    return board;
  }

  /* 2つ組の玉を落とす。縦なら1列に2つ、横なら隣り合う2列に1つずつ。
     同じ色が3つ以上つながるとはじける。戻り値 steps は、画面で順に見せるための記録 */
  function canDrop(board, col, side) {
    if (side) return col + 1 < COLS && board[col].length < ROWS && board[col + 1].length < ROWS;
    return board[col].length + 2 <= ROWS;
  }

  function drop(before, col, color, side) {
    var board = clone(before);
    var result = { placed: [], steps: [], board: null, burst: 0, chain: 0 };
    [col, side ? col + 1 : col].forEach(function (c) {
      board[c].push(block(color));
      result.placed.push({ col: c, row: board[c].length - 1, color: color });
    });
    result.start = clone(board);
    var cells = allGroups(board, GROUP);
    while (cells.length) {
      board = remove(board, cells);
      result.chain += 1;
      result.burst += cells.length;
      result.steps.push({ cells: cells, after: clone(board) });
      cells = allGroups(board, GROUP);
    }
    // 自分の番が終わると、相手から来ていたブロックの封が解ける
    board.forEach(function (list) { list.forEach(function (b) { b.locked = false; }); });
    result.board = board;
    return result;
  }

  // 置ける場所ごとの結果。いちばん多くはじける置き方を先頭にする
  function options(board, color) {
    var list = [];
    [false, true].forEach(function (side) {
      for (var c = 0; c < COLS; c++) {
        if (canDrop(board, c, side)) list.push({ col: c, side: side, result: drop(board, c, color, side) });
      }
    });
    function rise(o) { return Math.max.apply(null, o.result.board.map(function (col) { return col.length; })); }
    function power(o) { return o.result.burst + Math.max(0, o.result.chain - 1) * 2; }
    return list.sort(function (a, b) { return power(b) - power(a) || rise(a) - rise(b); });
  }

  // 送るブロック。はじけた色と列のまま飛ぶ。消えなかったときも、その色を2つ送る
  function attack(result, bonus) {
    var list = [];
    result.steps.forEach(function (step) { step.cells.forEach(function (p) { list.push({ id: p.id, col: p.col, color: p.color }); }); });
    if (!list.length) result.placed.forEach(function (p) { list.push({ col: p.col, color: p.color }); });
    var lastColor = list[list.length - 1].color;
    for (var i = 0; i < bonus; i++) list.push({ col: -1, color: lastColor });
    return list;
  }

  // 相手の盤に落とす。同じ列に落とすが、その列だけ高くなりすぎるときは低い列へ流す
  function receive(before, list) {
    var board = clone(before), landed = [];
    list.forEach(function (item) {
      var low = 0;
      for (var c = 1; c < COLS; c++) if (board[c].length < board[low].length) low = c;
      var col = item.col >= 0 && board[item.col].length <= board[low].length + 1 ? item.col : low;
      if (board[col].length >= ROWS) return;
      board[col].push(block(item.color, true));
      landed.push({ col: col, row: board[col].length - 1, color: item.color });
    });
    return { board: board, landed: landed };
  }

  var api = { COLS: COLS, ROWS: ROWS, GROUP: GROUP, create: create, canDrop: canDrop, drop: drop, options: options, attack: attack, receive: receive, remove: remove, groupAt: groupAt, allGroups: allGroups, count: count, height: height, full: full, clone: clone };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.StudyPuzzle = api;
})(typeof window !== "undefined" ? window : this);
