/* 参考書。目次、章の扉、節を読む。状態は appState から描く。 */
(function () {
  var app = window.StudyApp;
  var ui = window.StudyUI;
  var sound = window.StudySound;

  function state() { return app.getState(); }
  function h(tag, attrs, children) { return app.h(tag, attrs, children); }

  function data() { return window.REFERENCE_BOOK || { parts: [] }; }

  function saved() {
    if (!state().save.book || !Array.isArray(state().save.book.read)) state().save.book = { read: [], last: "" };
    return state().save.book;
  }

  function run() {
    if (!state().bookRun) state().bookRun = { phase: "toc", chapterId: "", sectionId: "" };
    return state().bookRun;
  }

  function chapters() {
    var list = [];
    (data().parts || []).forEach(function (part) {
      (part.chapters || []).forEach(function (chapter) { list.push({ part: part, chapter: chapter }); });
    });
    return list;
  }

  function flat() {
    var list = [];
    chapters().forEach(function (item) {
      (item.chapter.sections || []).forEach(function (section) {
        list.push({ part: item.part, chapter: item.chapter, section: section });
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
    return (section.words || []).map(function (word) { return word.name; });
  }

  function shell(title, body, actions) {
    return h("section", { className: "view story" }, [
      h("div", { className: "story-window" }, [
        h("div", { className: "story-title" }, [h("span", { text: title })]),
        h("div", { className: "story-scroll", "data-scroll": "book" }, body),
        h("div", { className: "acts" }, actions)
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
    saved().last = id;
    app.userPersist();
    app.setScreen("book");
  }

  function viewToc() {
    var body = [];
    var all = flat();
    var done = readIds().length;
    body.push(h("p", { className: "book-kicker", text: "読んだ " + done + " / " + all.length + "節" }));
    (data().parts || []).forEach(function (part) {
      body.push(h("h2", { text: part.title || "" }));
      (part.chapters || []).forEach(function (chapter) {
        var n = (chapter.sections || []).length;
        var got = (chapter.sections || []).filter(function (section) { return readIds().indexOf(section.id) >= 0; }).length;
        body.push(ui.button(chapter.title + "（" + got + "/" + n + "）", "sub", function () { openChapter(chapter.id); }, { id: "book-" + chapter.id }));
      });
    });
    return shell("参考書", body, [
      ui.button("ホームへ", "sub", app.goStart, { id: "book-home" })
    ]);
  }

  function viewDoor() {
    var item = findChapter(run().chapterId);
    if (!item) return viewToc();
    var chapter = item.chapter;
    var body = [
      h("p", { className: "book-kicker", text: item.part.title || "" }),
      h("h2", { text: "この章でできるようになること" })
    ];
    (chapter.can || []).forEach(function (line) { body.push(prose(line, [])); });
    body.push(h("h2", { text: "前に読んでおく章" }));
    if (!(chapter.before || []).length) body.push(h("p", { text: "先に読む章はない。" }));
    (chapter.before || []).forEach(function (id) {
      var prev = findChapter(id);
      if (!prev) return;
      body.push(ui.button(prev.chapter.title, "sub", function () { openChapter(id); }, { id: "before-" + id }));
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

  function viewSection() {
    var item = findSection(run().sectionId);
    if (!item) return viewToc();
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
      (section.keys || []).forEach(function (item) { body.push(prose(item.text || "", names)); });
    }
    if (section.next) {
      body.push(h("h3", { className: "book-h", text: "次の節へ" }));
      body.push(prose(section.next, names));
    }
    var questions = (section.questions || []).map(app.questionById).filter(Boolean);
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
    var actions = [
      ui.button("練習問題を" + questions.length + "問", "lime", function () {
        if (!questions.length) return;
        app.startTraining(false, {
          questions: questions.slice(),
          book: { sectionId: section.id },
          rebuild: function () {
            return {
              questions: (section.questions || []).map(app.questionById).filter(Boolean),
              book: { sectionId: section.id }
            };
          }
        });
      }, { id: "book-quiz" }),
      ui.button("章の扉へ", "sub", function () { openChapter(item.chapter.id); }, { id: "book-door" })
    ].concat(nav);
    return shell(section.title, body, actions);
  }

  function viewBook() {
    if (run().phase === "door") return viewDoor();
    if (run().phase === "section") return viewSection();
    return viewToc();
  }

  viewBook.key = function () {
    var now = run();
    return "book:" + now.phase + ":" + now.chapterId + ":" + now.sectionId;
  };
  viewBook.open = openToc;
  viewBook.openChapter = openChapter;
  viewBook.openSection = openSection;
  app.views.book = viewBook;
})();
