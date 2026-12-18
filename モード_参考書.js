/* 参考書。目次、章の扉、節を読む。状態は appState から描く。
   完全版は作り直した章(REFERENCE_BOOK_NEW)だけを並べる。無料版は古い参考書(REFERENCE_BOOK)の序章と1章を使う。 */
(function () {
  var app = window.StudyApp;
  var ui = window.StudyUI;
  var sound = window.StudySound;

  function state() { return app.getState(); }
  function h(tag, attrs, children) { return app.h(tag, attrs, children); }

  function data() { return window.REFERENCE_BOOK || { parts: [] }; }
  function newChapters() {
    var book = window.REFERENCE_BOOK_NEW;
    return book && Array.isArray(book.chapters) ? book.chapters : [];
  }

  function saved() {
    if (!state().save.book || !Array.isArray(state().save.book.read)) state().save.book = { read: [], last: "" };
    return state().save.book;
  }

  function run() {
    if (!state().bookRun) state().bookRun = { phase: "toc", chapterId: "", sectionId: "", tried: false };
    return state().bookRun;
  }

  // 作り直した章が受け持つ古い章は、目次から外す(データは残す)
  function replaced() {
    var out = {};
    newChapters().forEach(function (chapter) {
      (chapter.replaces || []).forEach(function (id) { out[id] = true; });
    });
    return out;
  }

  var PART_MAIN = { id: "main", title: "本編" };
  var PART_SIDE = { id: "side", title: "外伝" };
  var PART_REST = { id: "rest", title: "つづき（作り直し前）" };

  function freshPart(chapter) {
    return chapter.part === "外伝" ? PART_SIDE : PART_MAIN;
  }

  function chapters() {
    var list = [];
    var gone = replaced();
    var placed = {};
    (data().parts || []).forEach(function (part) {
      (part.chapters || []).forEach(function (chapter) {
        newChapters().forEach(function (fresh) {
          if (fresh.before !== chapter.id || placed[fresh.id]) return;
          placed[fresh.id] = true;
          list.push({ part: freshPart(fresh), chapter: fresh, fresh: true });
        });
        if (!gone[chapter.id]) list.push({ part: newChapters().length ? PART_REST : part, chapter: chapter, fresh: false });
        newChapters().forEach(function (fresh) {
          if (fresh.after !== chapter.id || placed[fresh.id]) return;
          placed[fresh.id] = true;
          list.push({ part: freshPart(fresh), chapter: fresh, fresh: true });
        });
      });
    });
    newChapters().forEach(function (fresh) {
      if (!placed[fresh.id]) list.push({ part: freshPart(fresh), chapter: fresh, fresh: true });
    });
    return list;
  }

  function flat() {
    var list = [];
    chapters().forEach(function (item) {
      (item.chapter.sections || []).forEach(function (section, index) {
        list.push({ part: item.part, chapter: item.chapter, section: section, fresh: item.fresh, index: index });
      });
    });
    return list;
  }

  function findChapter(id) {
    var found = null;
    chapters().forEach(function (item) { if (item.chapter.id === id) found = item; });
    return found;
  }

  function findSection(id) {
    var found = null;
    flat().forEach(function (item) { if (item.section.id === id) found = item; });
    return found;
  }

  function readIds() { return saved().read; }

  function prose(text, names) {
    var node = h("p", {});
    app.appendWithTerms(node, text || "", names || []);
    return node;
  }

  function fill(node, lines, names) {
    (lines || []).forEach(function (line) {
      app.appendWithTerms(node, line || "", names || []);
    });
    return node;
  }

  function paragraph(lines, names) {
    var list = Array.isArray(lines) ? lines : [lines];
    return fill(h("p", {}), list, names);
  }

  function bullets(lines, names) {
    return h("ul", { className: "book-list" }, (lines || []).map(function (line) {
      return fill(h("li", {}), [line], names);
    }));
  }

  function wordsOf(section) {
    return (section.words || []).map(function (word) { return typeof word === "string" ? word : word.name; });
  }

  function shell(title, body, actions, scrollKey, actsClass) {
    return h("section", { className: "view story" }, [
      h("div", { className: "story-window" }, [
        h("div", { className: "story-title" }, [h("span", { text: title })]),
        h("div", { className: "story-scroll", "data-scroll": scrollKey || "book" }, body),
        h("div", { className: "acts" + (actsClass ? " " + actsClass : "") }, actions)
      ])
    ]);
  }

  function openToc() {
    sound.play("tap");
    run().phase = "toc";
    app.setScreen("book");
  }

  function openChapter(id) {
    sound.play("tap");
    run().phase = "door";
    run().chapterId = id;
    app.setScreen("book");
  }

  function openSection(id) {
    var found = findSection(id);
    if (!found) { openToc(); return; }
    sound.play("tap");
    run().phase = "section";
    run().chapterId = found.chapter.id;
    run().sectionId = id;
    run().tried = false;
    saved().last = id;
    app.userPersist();
    app.setScreen("book");
  }

  function chapterButton(item, label) {
    var kids = [document.createTextNode(label)];
    if (!item.fresh && newChapters().length) kids.push(h("small", { className: "book-old", text: "作り直し前" }));
    return h("button", {
      type: "button",
      className: "ui-btn sub",
      id: "book-" + item.chapter.id,
      onClick: function () { openChapter(item.chapter.id); }
    }, kids);
  }

  function viewToc() {
    var body = [];
    var all = flat();
    var done = all.filter(function (entry) { return readIds().indexOf(entry.section.id) >= 0; }).length;
    body.push(h("p", { className: "book-kicker", text: "読んだ " + done + " / " + all.length + "節" }));
    var lastPart = null;
    chapters().forEach(function (item) {
      if (item.part !== lastPart) {
        lastPart = item.part;
        body.push(h("h2", { text: item.part.title || "" }));
      }
      var chapter = item.chapter;
      var n = (chapter.sections || []).length;
      var got = (chapter.sections || []).filter(function (section) { return readIds().indexOf(section.id) >= 0; }).length;
      body.push(chapterButton(item, chapter.title + "（" + got + "/" + n + "）"));
    });
    return shell("参考書", body, [
      ui.button("ホームへ", "sub", app.goStart, { id: "book-home" })
    ]);
  }

  function viewDoor() {
    var item = findChapter(run().chapterId);
    if (!item) return viewToc();
    if (item.fresh) return viewNewDoor(item);
    var chapter = item.chapter;
    var body = [
      h("p", { className: "book-kicker", text: item.part.title || "" }),
      h("h2", { text: "この章でできるようになること" })
    ];
    (chapter.can || []).forEach(function (line) { body.push(prose(line, [])); });
    body.push(h("h2", { text: "前に読んでおく章" }));
    if (!(chapter.before || []).length) body.push(h("p", { text: "先に読む章はない。" }));
    (chapter.before || []).forEach(function (id) {
      // 目次から外した古い章は、置きかえた新しい章を案内する
      var fresh = newChapters().filter(function (item) { return (item.replaces || []).indexOf(id) >= 0; })[0];
      var target = fresh ? fresh.id : id;
      var prev = findChapter(target);
      if (!prev) return;
      body.push(ui.button(prev.chapter.title, "sub", function () { openChapter(target); }, { id: "before-" + target }));
    });
    body.push(h("h2", { text: "節の一覧" }));
    (chapter.sections || []).forEach(function (section, index) {
      var mark = readIds().indexOf(section.id) >= 0 ? "読んだ　" : "";
      body.push(ui.button(mark + (index + 1) + ". " + section.title, "main", function () { openSection(section.id); }, { id: "sec-" + section.id }));
    });
    return shell(chapter.title, body, [
      ui.button("目次へ", "sub", openToc, { id: "book-toc" })
    ]);
  }

  function figureNodes(fig) {
    if (!fig) return [];
    var nodes = [];
    if (fig.caption) nodes.push(prose(fig.caption, []));
    if (fig.kind === "table") {
      var table = h("table", { className: "book-table" });
      table.appendChild(h("thead", {}, [h("tr", {}, (fig.headers || []).map(function (cell) { return h("th", { text: cell }); }))]));
      var tbody = h("tbody");
      (fig.rows || []).forEach(function (row) {
        tbody.appendChild(h("tr", {}, row.map(function (cell) { return h("td", { text: cell }); })));
      });
      table.appendChild(tbody);
      nodes.push(table);
    } else if (fig.kind === "compare") {
      nodes.push(h("div", { className: "book-compare" }, [
        h("div", {}, [h("b", { text: fig.leftTitle || "よい例" })].concat((fig.left || []).map(function (line) { return h("p", { text: line }); }))),
        h("div", {}, [h("b", { text: fig.rightTitle || "まずい例" })].concat((fig.right || []).map(function (line) { return h("p", { text: line }); })))
      ]));
    } else if (fig.kind === "stack") {
      nodes.push(h("div", { className: "book-stack" }, (fig.layers || []).map(function (label) {
        return h("div", { className: "book-layer", text: label });
      })));
    } else if (fig.kind === "seq") {
      nodes.push(h("div", { className: "book-seq" }, (fig.rows || []).map(function (row) {
        return h("div", { className: "book-seq-row" }, [
          h("span", { text: row[0] || "" }),
          h("i", { text: "→" }),
          h("span", { text: row[1] || "" })
        ]);
      })));
    } else {
      var flow = h("div", { className: "book-flow" });
      (fig.boxes || []).forEach(function (label, index) {
        if (index) flow.appendChild(h("span", { className: "book-arrow", text: "→" }));
        flow.appendChild(h("span", { className: "book-box", text: label }));
      });
      nodes.push(flow);
    }
    return nodes;
  }

  function figuresOf(section) {
    if (Array.isArray(section.figures) && section.figures.length) return section.figures;
    return section.figure ? [section.figure] : [];
  }

  function practiceButton(section, label) {
    var questions = (section.questions || section.quiz || []).map(app.questionById).filter(Boolean);
    return ui.button(label || ("練習問題を" + questions.length + "問"), "lime", function () {
      if (!questions.length) return;
      app.startTraining(false, {
        questions: questions.slice(),
        book: { sectionId: section.id },
        rebuild: function () {
          return {
            questions: (section.questions || section.quiz || []).map(app.questionById).filter(Boolean),
            book: { sectionId: section.id }
          };
        }
      });
    }, { id: "book-quiz" });
  }

  function navButtons(list, index, item) {
    var section = item.section;
    var nav = [];
    if (index > 0) nav.push(ui.button("前の節", "sub", function () { openSection(list[index - 1].section.id); }, { id: "book-prev" }));
    nav.push(ui.button(index >= list.length - 1 ? "章の扉へ" : "次の節", "main", function () {
      var book = saved();
      if (book.read.indexOf(section.id) < 0) book.read.push(section.id);
      book.last = section.id;
      app.userPersist();
      if (index >= list.length - 1) openChapter(item.chapter.id);
      else openSection(list[index + 1].section.id);
    }, { id: "book-next" }));
    return nav;
  }

  function viewSection() {
    var item = findSection(run().sectionId);
    if (!item) return viewToc();
    if (item.fresh) return viewNewSection(item);
    var section = item.section;
    var names = wordsOf(section);
    var list = flat();
    var index = 0;
    list.forEach(function (entry, i) { if (entry.section.id === section.id) index = i; });
    var body = [
      h("p", { className: "book-kicker", text: item.chapter.title + "　" + (index + 1) + " / " + list.length }),
      h("h2", { text: section.title || "" })
    ];
    if ((section.lead || []).length) {
      body.push(h("h3", { className: "book-h", text: "ひとことで" }));
      body.push(paragraph(section.lead, names));
    }
    body.push(h("h3", { className: "book-h", text: "この節でわかること" }));
    body.push(bullets(section.goals, names));
    body.push(h("h3", { className: "book-h", text: "なぜ要るか" }));
    (section.why || []).forEach(function (line) { body.push(paragraph(line, names)); });
    body.push(h("h3", { className: "book-h", text: "言葉" }));
    (section.words || []).forEach(function (word) { body.push(prose(word.text, names)); });
    (section.mechanism || []).forEach(function (block) {
      body.push(h("h3", { className: "book-h", text: block.heading || "" }));
      (block.paragraphs || []).forEach(function (line) { body.push(paragraph(line, names)); });
    });
    figuresOf(section).forEach(function (fig) {
      body.push(h("h3", { className: "book-h", text: "図" }));
      figureNodes(fig).forEach(function (node) { body.push(node); });
    });
    if ((section.analogy || []).length) {
      body.push(h("h3", { className: "book-h", text: "たとえるなら" }));
      section.analogy.forEach(function (line) { body.push(prose(line, names)); });
    }
    if (section.example) {
      body.push(h("h3", { className: "book-h", text: "例" }));
      if (section.example.caption) body.push(prose(section.example.caption, names));
      if (section.example.code) body.push(app.codeBlock(section.example.code));
    }
    body.push(h("h3", { className: "book-h", text: "やってみよう" }));
    (section.steps || []).forEach(function (line, i) { body.push(prose((i + 1) + ". " + line, names)); });
    body.push(h("h3", { className: "book-h", text: "よくある失敗" }));
    (section.fails || []).forEach(function (fail) {
      body.push(h("p", { className: "book-miss", text: "失敗　" + fail.bad }));
      body.push(h("p", { className: "book-miss", text: "直し方　" + fail.fix }));
    });
    body.push(h("h3", { className: "book-h", text: "まとめ" }));
    (section.summary || []).forEach(function (line) { body.push(prose(line, names)); });
    if ((section.keys || []).length) {
      body.push(h("h3", { className: "book-h", text: "ここが問題に出る" }));
      (section.keys || []).forEach(function (key) { body.push(prose(key.text || "", names)); });
    }
    if (section.next) {
      body.push(h("h3", { className: "book-h", text: "次の節へ" }));
      body.push(prose(section.next, names));
    }
    var actions = [
      practiceButton(section),
      ui.button("章の扉へ", "sub", function () { openChapter(item.chapter.id); }, { id: "book-door" })
    ].concat(navButtons(list, index, item));
    return shell(section.title, body, actions, "book", "hand-nav");
  }

  /* ---- 作り直した章 ---- */

  function termByName(name) {
    return window.QUESTION_BANK.terms.filter(function (term) { return term.name === name; })[0] || null;
  }

  // 「タグ(HTML)」は本文では「タグ」と書く。かっこの中は意味の分け目
  function surfaceOf(name) { return String(name || "").replace(/\(.*\)$/, ""); }

  // 本文の言葉 → 用語の名前。章で習う言葉と前の章の言葉を先にし、残りは用語集から取る
  function termMap(chapter) {
    var map = {};
    var own = [];
    (chapter.assumed || []).forEach(function (name) { own.push(name); });
    (chapter.sections || []).forEach(function (section) { wordsOf(section).forEach(function (name) { own.push(name); }); });
    own.forEach(function (name) { if (!map[surfaceOf(name)]) map[surfaceOf(name)] = name; });
    var count = {};
    window.QUESTION_BANK.terms.forEach(function (term) {
      var surface = surfaceOf(term.name);
      count[surface] = (count[surface] || 0) + 1;
    });
    window.QUESTION_BANK.terms.forEach(function (term) {
      var surface = surfaceOf(term.name);
      if (map[surface] || count[surface] > 1) return;
      map[surface] = term.name;
    });
    return map;
  }

  // 英字の言葉は英字の中、カタカナの言葉はカタカナの中では当てない（ピクセルの中のセルなど）
  function edgeOf(surface) {
    if (/^[\u0020-\u007E]+$/.test(surface)) return /[A-Za-z0-9]/;
    if (/^[\u30A0-\u30FF]+$/.test(surface)) return /[\u30A0-\u30FF]/;
    return null;
  }

  function findAt(text, surface, from) {
    var start = from || 0;
    var edge = edgeOf(surface);
    while (start <= text.length - surface.length) {
      var at = text.indexOf(surface, start);
      if (at === -1) return -1;
      if (!edge) return at;
      var before = at > 0 ? text.charAt(at - 1) : "";
      var after = text.charAt(at + surface.length);
      if (!edge.test(before) && !edge.test(after)) return at;
      start = at + surface.length;
    }
    return -1;
  }

  // 文を「ふつうの文字」と「用語」に切る。長い言葉を先に当てる
  function pieces(text, map) {
    var surfaces = Object.keys(map).sort(function (a, b) { return b.length - a.length; });
    var out = [];
    var rest = String(text || "");
    while (rest.length) {
      var at = rest.length;
      var hit = "";
      surfaces.forEach(function (surface) {
        var index = findAt(rest, surface, 0);
        if (index !== -1 && index < at) { at = index; hit = surface; }
      });
      if (!hit) { out.push({ text: rest }); break; }
      if (at > 0) out.push({ text: rest.slice(0, at) });
      out.push({ text: hit, name: map[hit] });
      rest = rest.slice(at + hit.length);
    }
    return out;
  }

  // 節の中で、用語に当てる文。描く順に並べる
  function proseOf(section) {
    var list = [section.goal].concat(section.scene || [], [section.point], section.analogy || [], [section.limit]);
    (section.flow || []).forEach(function (step) { list.push(step.title, step.text); });
    var code = section.code;
    if (code) list = list.concat(code.after || []);
    if (code && code.tryIt) list.push(code.tryIt.question, code.tryIt.answer, code.tryIt.explain);
    (section.trips || []).forEach(function (trip) { list.push(trip.bad, trip.looks, trip.fix); });
    return list.concat(section.summary || [], [section.next]).filter(function (line) { return typeof line === "string" && line; });
  }

  // 章で初めて出た用語にだけ、用語集の短い説明を添える。
  // 説明が20字より長い言葉は添えない(押せば辞書で読める)。囲みと見出しの中にも添えない
  var GLOSS_MAX = 20;
  function glossOf(name) {
    var term = termByName(name);
    if (!term || !term.short || term.short.length > GLOSS_MAX) return "";
    return term.short;
  }

  function termWriter(item) {
    var chapter = item.chapter;
    var map = termMap(chapter);
    var seen = {};
    (chapter.sections || []).slice(0, item.index).forEach(function (section) {
      proseOf(section).forEach(function (line) {
        pieces(line, map).forEach(function (piece) { if (piece.name) seen[piece.name] = true; });
      });
    });
    return function (parent, text, plain) {
      pieces(text, map).forEach(function (piece) {
        if (!piece.name) { parent.appendChild(document.createTextNode(piece.text)); return; }
        parent.appendChild(h("button", {
          type: "button", className: "term-inline", text: piece.text,
          onClick: function () { app.openTerm(piece.name); }
        }));
        if (plain) return;
        var gloss = glossOf(piece.name);
        if (!seen[piece.name] && gloss) parent.appendChild(h("span", { className: "book-gloss", text: "（" + gloss + "）" }));
        seen[piece.name] = true;
      });
      return parent;
    };
  }

  function card(tag, kids, extra) {
    return h("section", { className: "book-card" + (extra ? " " + extra : "") }, [h("span", { className: "book-tag", text: tag })].concat(kids));
  }

  function sectionNumber(chapter, section) {
    var index = (chapter.sections || []).indexOf(section);
    var title = chapter.title || "";
    var match = /^(\d+)章/.exec(title);
    if (match) return match[1] + "章" + (index + 1) + "節";
    if (title.indexOf("序章") === 0) return "序章" + (index + 1) + "節";
    return (index + 1) + "節";
  }

  function viewNewDoor(item) {
    var chapter = item.chapter;
    var body = [h("p", { className: "book-kicker", text: item.part.title || "" })];
    if ((chapter.master || []).length) {
      var dojo = (window.STORY_DOJOS || []).filter(function (item) { return item.id === chapter.dojo; })[0];
      var who = dojo && dojo.master ? dojo.name + "の" + (dojo.master.title || "") + "　" + dojo.master.name : "";
      body.push(h("div", { className: "book-master" }, (chapter.master || []).map(function (line) { return h("p", { text: line }); })
        .concat(who ? [h("p", { className: "book-hint", text: "― " + who })] : [])));
    }
    body.push(h("h2", { text: "この章でできるようになること" }));
    body.push(h("ul", { className: "book-list" }, (chapter.can || []).map(function (line) { return h("li", { text: line }); })));
    if ((chapter.assumed || []).length) {
      body.push(h("h2", { text: "この章で使う、前の章の言葉" }));
      body.push(h("div", { className: "book-words" }, (chapter.assumed || []).map(function (name) {
        var term = termByName(name);
        return h("div", {}, [
          h("button", { type: "button", className: "term-inline", text: name, onClick: function () { app.openTerm(name); } }),
          h("span", { text: term ? term.short : "" })
        ]);
      })));
    }
    body.push(h("h2", { text: "節の一覧" }));
    (chapter.sections || []).forEach(function (section, index) {
      var mark = readIds().indexOf(section.id) >= 0 ? "読んだ　" : "";
      body.push(ui.button(mark + (index + 1) + ". " + section.title + (section.subtitle ? " ― " + section.subtitle : ""), "main", function () { openSection(section.id); }, { id: "sec-" + section.id }));
    });
    return shell(chapter.title, body, [
      ui.button("目次へ", "sub", openToc, { id: "book-toc" })
    ]);
  }

  function swap(text, tryIt, on) {
    if (!on || !tryIt || !tryIt.from) return text;
    return String(text).split(tryIt.from).join(tryIt.to || "");
  }

  function picked(result, tryIt, on, key) {
    if (on && tryIt && typeof tryIt[key] === "string") return tryIt[key];
    return swap(result[key] || "", tryIt, on);
  }

  function resultNode(code, on) {
    var result = code.result || {};
    var tryIt = code.tryIt;
    var bar = function (text) { return h("div", { className: "book-browser-bar", text: text }); };
    if (result.kind === "picture") {
      var lines = on && tryIt && tryIt.picture ? tryIt.picture : (result.lines || []);
      return h("div", { className: "book-picture" }, [
        bar(result.title || "画面"),
        h("div", { className: "book-picture-body" }, lines.map(function (line) { return h("p", { text: line }); }))
      ]);
    }
    if (result.kind === "terminal") {
      var command = picked(result, tryIt, on, "command");
      var termOut = picked(result, tryIt, on, "out");
      return h("div", { className: "book-term" }, [
        bar(result.title || "ターミナル"),
        h("pre", { className: "book-term-body", text: "$ " + command + (termOut ? "\n" + termOut : "") })
      ]);
    }
    if (result.kind === "console") {
      return h("div", { className: "book-console" }, [
        bar(result.title || "出力"),
        h("pre", { className: "book-console-body", text: picked(result, tryIt, on, "out") })
      ]);
    }
    if (result.kind === "ai") {
      return h("div", { className: "book-ai" }, [
        bar(result.title || "AIへの頼み"),
        h("p", { className: "book-ai-label", text: "渡した文" }),
        h("p", { className: "book-ai-prompt", text: picked(result, tryIt, on, "prompt") }),
        h("p", { className: "book-ai-label", text: "返答" }),
        h("p", { className: "book-ai-reply", text: picked(result, tryIt, on, "reply") })
      ]);
    }
    var html = on && tryIt && typeof tryIt.html === "string" ? tryIt.html : swap(result.html || "", tryIt, on);
    var css = on && tryIt && typeof tryIt.css === "string" ? tryIt.css : swap(result.css || "", tryIt, on);
    var frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "");
    frame.setAttribute("title", "見え方");
    frame.className = "book-frame";
    if (result.height) frame.style.height = result.height + "px";
    frame.srcdoc = "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><style>" +
      "body{margin:12px 14px;font-family:-apple-system,'Hiragino Sans','Noto Sans JP',sans-serif;color:#222;background:#fff;line-height:1.6}" +
      "h1,h2,h3,p,ul{margin:0 0 8px}" + css + "</style></head><body>" + html + "</body></html>";
    return h("div", { className: "book-browser" }, [
      bar(result.title || "ページ"),
      frame
    ]);
  }

  function codeNodes(code, on) {
    var tryIt = code.tryIt;
    return h("div", { className: "book-code" }, (code.lines || []).map(function (line, index) {
      var yomi = on && line.yomiTry ? line.yomiTry : line.yomi;
      return h("div", { className: "book-code-row" }, [
        h("span", { className: "book-ln", text: String(index + 1) }),
        h("code", { text: swap(line.code, tryIt, on) }),
        h("span", { className: "book-yomi", text: yomi || "" })
      ]);
    }));
  }

  function symbolTable(symbols) {
    var table = h("table", { className: "book-table book-sym" });
    table.appendChild(h("thead", {}, [h("tr", {}, [h("th", { text: "書き方" }), h("th", { text: "読み方" })])]));
    table.appendChild(h("tbody", {}, (symbols || []).map(function (row) {
      return h("tr", {}, [h("td", {}, [h("code", { text: row.mark })]), h("td", { text: row.read })]);
    })));
    return table;
  }

  // 「。」「を」のような日本語の助詞は、コードの記号ではない
  function codeSymbol(mark) {
    var text = String(mark || "");
    if (/^[。、をにはがのでとやもへ]$/.test(text)) return false;
    if (/[0-9０-９]/.test(text) && /^[0-9０-９.．、 ]+$/.test(text)) return false;
    return /[A-Za-z0-9<>{}()[\]=.#$/\\:;\x27\x22_\-]/.test(text);
  }

  // 見本の行と、下の行が同じ文字なら、同じものを2回出さない
  function sameSample(code) {
    var result = code.result || {};
    if (result.kind !== "picture") return false;
    var shown = result.lines || [];
    var written = (code.lines || []).map(function (line) { return line.code; });
    if (shown.length !== written.length) return false;
    return shown.every(function (line, index) { return line === written[index]; });
  }

  function viewNewSection(item) {
    var section = item.section;
    var chapter = item.chapter;
    var write = termWriter(item);
    var para = function (text, className) { return write(h("p", className ? { className: className } : {}), text); };
    var on = !!run().tried;
    var list = flat();
    var index = 0;
    list.forEach(function (entry, i) { if (entry.section.id === section.id) index = i; });
    var body = [
      h("p", { className: "book-kicker", text: (item.index + 1) + "節 / " + chapter.sections.length + "節" }),
      h("h2", { className: "book-title" }, [document.createTextNode(section.title || "")].concat(section.subtitle ? [h("small", { text: "― " + section.subtitle })] : []))
    ];
    body.push(card("この節でできること", [para(section.goal, "book-goal")]));
    body.push(card("こんなとき", (section.scene || []).map(function (text) { return para(text); })));
    body.push(card("ひとことで", [write(h("div", { className: "book-point" }), section.point, true)]
      .concat((section.analogy || []).map(function (text) { return para(text); }))
      .concat([para(section.limit, "book-limit")])));
    if ((section.flow || []).length) {
      body.push(card("流れ", [h("ol", { className: "book-steps" }, section.flow.map(function (step) {
        return h("li", {}, [write(h("b", {}), step.title, true), write(h("span", {}), step.text)]);
      }))]));
    }
    var code = section.code;
    if (code && code.result && code.result.kind === "ai") {
      body.push(card("頼みと返答", [resultNode(code, false)].concat((code.after || []).map(function (text) { return para(text); }))));
      code = null;
    }
    if (code) {
      var count = (code.lines || []).length;
      var kind = code.result && code.result.kind;
      var codeLabel = code.label || "コード";
      var sample = [
        h("h3", { className: "book-h", text: "見え方" }),
        resultNode(code, on),
        h("p", { className: "book-hint", text: kind === "ai" ? "上が、下の文を渡したときの返答の例だ。" : "上が、下のコードを実行したときの結果だ。" }),
        h("h3", { className: "book-h", text: codeLabel + "（" + count + "行）" }),
        codeNodes(code, on)
      ];
      var symbols = (code.symbols || []).filter(function (row) { return codeSymbol(row.mark); });
      if (symbols.length) {
        sample.push(h("h3", { className: "book-h", text: "記号の読み方" }));
        sample.push(symbolTable(symbols));
      }
      body.push(card("見え方とコード", sample.concat((code.after || []).map(function (text) { return para(text); }))));
      var tryIt = code.tryIt;
      if (tryIt) {
        var kids = [para(tryIt.question)];
        if (!on) {
          kids.push(ui.button(tryIt.label, "main", function () { run().tried = true; app.render(); }, { id: "book-try" }));
        } else {
          kids.push(h("div", { className: "book-answer" }, [
            write(h("p", { className: "book-answer-head" }), "答え：" + tryIt.answer),
            para(tryIt.explain),
            h("p", { className: "book-hint", text: "上の見え方も、変えたあとの形になっている。" }),
            ui.button(tryIt.back || "もとに戻す", "sub", function () { run().tried = false; app.render(); }, { id: "book-try-back" })
          ]));
        }
        body.push(card("予想してみよう", kids));
      }
    }
    if ((section.trips || []).length) {
      var trips = [];
      section.trips.forEach(function (trip) {
        trips.push(h("div", { className: "book-bad" }, [
          write(h("b", {}), trip.bad, true),
          trip.code ? h("code", { className: "book-bad-code", text: trip.code }) : null,
          write(h("p", {}), "→ " + trip.looks)
        ]));
        trips.push(h("div", { className: "book-fix" }, [h("b", { text: "直し方" }), write(h("p", {}), trip.fix)]));
      });
      body.push(card("よくあるつまずき", trips));
    }
    var quizCount = (section.quiz || []).map(app.questionById).filter(Boolean).length;
    body.push(card("確かめ" + quizCount + "問", [
      h("p", { text: "この節で読んだことだけで解ける問題だ。まちがえても、解説を読めば大丈夫。" }),
      practiceButton(section, "確かめ" + quizCount + "問を解く")
    ]));
    var summaryKids = [
      h("ul", { className: "book-list" }, (section.summary || []).map(function (line) { return write(h("li", {}), line); }))
    ];
    var wordNodes = wordsOf(section).map(function (name) {
      var term = termByName(name);
      return h("div", {}, [
        h("button", { type: "button", className: "term-inline", text: name + (term && term.reading ? "（" + term.reading + "）" : ""), onClick: function () { app.openTerm(name); } }),
        h("span", { text: term ? term.short : "" })
      ]);
    });
    if (wordNodes.length) {
      summaryKids.push(h("h3", { className: "book-h", text: "この節の言葉" }));
      summaryKids.push(h("div", { className: "book-words" }, wordNodes));
    }
    body.push(card("まとめ", summaryKids));
    var last = item.index === chapter.sections.length - 1;
    if (section.next) body.push(para((last ? "" : "次の節：") + section.next, "book-next"));
    var actions = [
      ui.button("章の扉へ", "sub", function () { openChapter(chapter.id); }, { id: "book-door" })
    ].concat(navButtons(list, index, item));
    return shell(chapter.title, body, actions, "book-" + section.id, "book-nav");
  }

  // 辞書から「この言葉を習う節」を引く。対応は表示のときに作り直した章から作る
  function lessonOf(name) {
    var found = null;
    newChapters().forEach(function (chapter) {
      (chapter.sections || []).forEach(function (section) {
        if (!found && wordsOf(section).indexOf(name) >= 0) found = { id: section.id, label: "参考書 " + sectionNumber(chapter, section) + "で習う" };
      });
    });
    return found;
  }

  function viewBook() {
    if (run().phase === "door") return viewDoor();
    if (run().phase === "section") return viewSection();
    return viewToc();
  }

  viewBook.key = function () {
    var now = run();
    return "book:" + now.phase + ":" + now.chapterId + ":" + now.sectionId + ":" + (now.tried ? 1 : 0);
  };
  // ホームの「今日の1歩」に出す節。読みかけの節が先、なければ次に読む節
  function stepLabel(chapter, section) {
    var index = (chapter.sections || []).indexOf(section);
    var match = /^(\d+)章/.exec(chapter.title || "");
    if (match) return match[1] + "章" + (index + 1) + "節";
    return (chapter.title || "") + " " + (index + 1) + "節";
  }

  function nextRead() {
    var read = readIds();
    var last = saved().last;
    var found = null;
    newChapters().forEach(function (chapter) {
      (chapter.sections || []).forEach(function (section) {
        if (section.id === last && read.indexOf(last) < 0) found = { kind: "resume", id: section.id, label: stepLabel(chapter, section) };
      });
    });
    if (found) return found;
    newChapters().forEach(function (chapter) {
      (chapter.sections || []).forEach(function (section) {
        if (!found && read.indexOf(section.id) < 0) found = { kind: "next", id: section.id, label: stepLabel(chapter, section) };
      });
    });
    return found;
  }

  viewBook.open = openToc;
  viewBook.nextRead = nextRead;
  viewBook.openChapter = openChapter;
  viewBook.openSection = openSection;
  viewBook.lessonOf = lessonOf;
  // 辞書に出す「参考書で習った言葉」。読んだ節の words と、参考書に出てくる言葉の全部
  viewBook.bookWords = function () {
    var read = readIds();
    var all = [];
    var learned = [];
    newChapters().forEach(function (chapter) {
      (chapter.sections || []).forEach(function (section) {
        wordsOf(section).forEach(function (name) {
          if (all.indexOf(name) < 0) all.push(name);
          if (read.indexOf(section.id) >= 0 && learned.indexOf(name) < 0) learned.push(name);
        });
      });
    });
    return { learned: learned, all: all };
  };
  app.views.book = viewBook;
})();
