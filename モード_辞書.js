/* 辞書モード。検索の材料と画面。問題データは変更しない。
   文字は textContent。当たったところは mark 要素に分ける。 */
(function (root) {
  function fold(text) {
    var normalized = String(text || "").normalize("NFKC").toLowerCase();
    normalized = normalized.replace(/[\u30A1-\u30F6]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) - 0x60);
    });
    return normalized.replace(/[\s\u3000]+/g, "");
  }

  function joined(parts) {
    return fold(parts.filter(function (part) { return part; }).join(" "));
  }

  function errorLines(text) {
    return String(text || "").split("\n").map(function (line) { return line.trim(); }).filter(function (line) {
      return line && /error|exception|traceback|errno|warning|syntaxerror|typeerror|referenceerror|e[a-z]{4,}/i.test(line);
    });
  }

  function buildIndex(terms, questions) {
    return {
      terms: (terms || []).map(function (term) {
        var aliases = Array.isArray(term.aliases) ? term.aliases : [];
        return {
          term: term,
          name: fold(term.name),
          reading: fold(term.reading),
          extra: joined([term.short, term.detail, term.example].concat(aliases).concat(term.confusedWith || []))
        };
      }),
      questions: (questions || []).map(function (question) {
        var prompt = question.prompt || "";
        var code = question.code || "";
        return {
          question: question,
          prompt: fold(prompt),
          code: fold(code),
          explain: fold(question.explain),
          example: fold(question.example),
          terms: joined(question.terms || []),
          errors: errorLines(prompt).concat(errorLines(code))
        };
      })
    };
  }

  function termTier(entry, query) {
    if (entry.name === query) return 0;
    if (entry.name.indexOf(query) === 0) return 1;
    if (entry.reading && entry.reading.indexOf(query) !== -1) return 2;
    if (entry.extra.indexOf(query) !== -1) return 3;
    return -1;
  }

  function questionTier(entry, query) {
    if (entry.prompt === query) return 0;
    if (entry.prompt.indexOf(query) === 0) return 1;
    if (entry.prompt.indexOf(query) !== -1) return 2;
    if (entry.code.indexOf(query) !== -1 || entry.example.indexOf(query) !== -1 || entry.terms.indexOf(query) !== -1) return 3;
    if (entry.explain.indexOf(query) !== -1) return 4;
    return -1;
  }

  function byTier(list) {
    return list.sort(function (a, b) {
      if (a.tier !== b.tier) return a.tier - b.tier;
      if (a.name !== b.name) return a.name < b.name ? -1 : 1;
      return 0;
    });
  }

  function bigramScore(query, entry) {
    var hay = entry.name + entry.reading;
    if (query.length < 2) return hay.indexOf(query) === -1 ? 0 : 0.2;
    var hit = 0;
    var total = query.length - 1;
    for (var i = 0; i < total; i++) {
      if (hay.indexOf(query.slice(i, i + 2)) !== -1) hit += 1;
    }
    return hit / total;
  }

  function search(index, raw) {
    var query = fold(raw);
    var found = { query: query, terms: [], errors: [], questions: [], similar: [] };
    if (!index || !query) return found;
    index.terms.forEach(function (entry) {
      var tier = termTier(entry, query);
      if (tier >= 0) found.terms.push({ tier: tier, name: entry.term.name, term: entry.term });
    });
    byTier(found.terms);
    var errors = {};
    index.questions.forEach(function (entry) {
      var tier = questionTier(entry, query);
      if (tier >= 0) found.questions.push({ tier: tier, name: entry.question.id, question: entry.question });
      entry.errors.forEach(function (line) {
        var key = fold(line);
        if (key.indexOf(query) === -1) return;
        if (!errors[key]) errors[key] = { text: line, count: 0, ids: {}, tier: key === query ? 0 : key.indexOf(query) === 0 ? 1 : 2, name: key };
        if (!errors[key].ids[entry.question.id]) {
          errors[key].ids[entry.question.id] = true;
          errors[key].count += 1;
        }
      });
    });
    byTier(found.questions);
    Object.keys(errors).forEach(function (key) { found.errors.push(errors[key]); });
    byTier(found.errors);
    if (!found.terms.length && !found.questions.length && !found.errors.length) {
      var ranked = index.terms.map(function (entry) {
        return { term: entry.term, score: bigramScore(query, entry) };
      }).filter(function (item) { return item.score > 0; });
      ranked.sort(function (a, b) { return b.score - a.score || (a.term.name < b.term.name ? -1 : 1); });
      found.similar = ranked.slice(0, 3).map(function (item) { return item.term; });
    }
    return found;
  }

  var index = null;
  var stamp = "";

  function collectQuestions(bank, simple) {
    var list = (bank && bank.questions ? bank.questions : []).slice();
    if (simple && Array.isArray(simple.sites)) {
      simple.sites.forEach(function (site) {
        (site.steps || []).forEach(function (step) {
          if (step && step.question) list.push(step.question);
        });
      });
    }
    return list;
  }

  function prepare(bank, simple) {
    var questions = collectQuestions(bank, simple);
    var next = (bank && bank.terms ? bank.terms.length : 0) + ":" + questions.length;
    if (index && stamp === next) return index;
    stamp = next;
    index = buildIndex(bank ? bank.terms : [], questions);
    return index;
  }

  var api = {
    fold: fold,
    buildIndex: buildIndex,
    search: search,
    prepare: prepare,
    index: function () { return index; }
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.StudyDict = api;
  if (typeof document === "undefined") return;

  var app = root.StudyApp;
  var fx = root.StudyFx;
  var sound = root.StudySound;
  var timer = 0;
  var LIMIT = 30;

  function state() { return app.getState(); }
  function h(tag, attrs, children) { return app.h(tag, attrs, children); }

  function blocked(s) {
    s = s || state();
    if (s.screen === "battle" && s.battle && s.battle.phase === "count") return true;
    if (s.screen === "story" && s.story && (s.story.phase === "battle" || s.story.phase === "play")) return true;
    return false;
  }

  function solved(question) {
    var progress = state().save && state().save.progress[question.id];
    return !!(progress && progress.correct > 0);
  }

  function head(prompt) {
    var line = String(prompt || "").split("\n")[0].trim();
    if (line.length > 42) return line.slice(0, 42) + "…";
    return line;
  }

  function pieces(text, query) {
    var source = String(text || "");
    var needle = fold(query);
    if (!needle) return [document.createTextNode(source)];
    var folded = "";
    var map = [];
    Array.from(source).forEach(function (ch, index) {
      var piece = fold(ch);
      for (var i = 0; i < piece.length; i++) map.push(index);
      folded += piece;
    });
    var nodes = [];
    var cursor = 0;
    var at = folded.indexOf(needle);
    var chars = Array.from(source);
    while (at !== -1) {
      var start = map[at];
      var end = map[at + needle.length - 1] + 1;
      if (start > cursor) nodes.push(document.createTextNode(chars.slice(cursor, start).join("")));
      var mark = document.createElement("mark");
      mark.textContent = chars.slice(start, end).join("");
      nodes.push(mark);
      cursor = end;
      at = folded.indexOf(needle, at + needle.length);
    }
    if (cursor < chars.length) nodes.push(document.createTextNode(chars.slice(cursor).join("")));
    return nodes.length ? nodes : [document.createTextNode(source)];
  }

  function labeled(text, query) {
    return h("span", {}, pieces(text, query));
  }

  function ensureIndex() {
    if (!index) prepare(root.QUESTION_BANK, root.SIMPLE_MODE);
    return index;
  }

  function current() { return state().dictionary; }

  function show(node) {
    var host = document.getElementById("dict-results");
    if (host) host.replaceChildren(node);
  }

  function relatedQuestions(question, hits) {
    var queue = [question];
    hits.forEach(function (hit) {
      if (hit.question.id !== question.id) queue.push(hit.question);
    });
    return queue.slice(0, LIMIT);
  }

  function solve(question, hits) {
    var queue = relatedQuestions(question, hits);
    close();
    // 対戦の途中なら、先に離れる処理を済ませ、いまの問題を「つづきから」に残す
    if (state().screen === "battle") app.goStart();
    app.startTraining(false, { questions: queue, fromDictionary: true });
  }

  function renderResults() {
    var dict = current();
    if (!dict) return;
    var query = dict.query;
    if (!fold(query)) {
      show(h("p", { className: "dict-empty", text: "調べたい言葉やエラー文を入れてみよう" }));
      return;
    }
    var found = search(ensureIndex(), query);
    if (dict.detail) {
      show(detail(dict.detail, found, query));
      return;
    }
    if (!found.terms.length && !found.questions.length && !found.errors.length) {
      var empty = [h("p", { className: "dict-empty", text: "見つからなかった。別の言い方で探してみよう" })];
      if (found.similar.length) {
        empty.push(h("h2", { text: "似ている言葉" }));
        found.similar.forEach(function (term) {
          empty.push(h("button", {
            type: "button", className: "dict-row",
            onClick: function () { openDetail(term.name); }
          }, [labeled(term.name, query), h("small", { text: term.short || "" })]));
        });
      }
      show(h("div", {}, empty));
      return;
    }
    var body = [];
    if (found.terms.length) {
      body.push(h("h2", { text: "用語 " + found.terms.length + "件" }));
      found.terms.slice(0, LIMIT).forEach(function (hit) {
        body.push(h("button", {
          type: "button", className: "dict-row",
          onClick: function () { sound.play("tap"); openDetail(hit.term.name); }
        }, [labeled(hit.term.name, query), h("small", { text: hit.term.short || "" })]));
      });
    }
    if (found.errors.length) {
      body.push(h("h2", { text: "エラー文 " + found.errors.length + "件" }));
      found.errors.slice(0, LIMIT).forEach(function (hit) {
        body.push(h("div", { className: "dict-row static" }, [
          labeled(hit.text, query),
          h("small", { text: hit.count + "問" })
        ]));
      });
    }
    if (found.questions.length) {
      body.push(h("h2", { text: "問題 " + found.questions.length + "件" }));
      found.questions.slice(0, LIMIT).forEach(function (hit) {
        body.push(questionRow(hit.question, found.questions, query));
      });
    }
    show(h("div", {}, body));
  }

  function questionRow(question, hits, query) {
    var label = [h("b", { text: question.id }), labeled(head(question.prompt), query)];
    var title = solved(question)
      ? h("button", {
        type: "button", className: "dict-row", "data-question": question.id,
        onClick: function () {
          sound.play("tap");
          current().explainId = current().explainId === question.id ? "" : question.id;
          renderResults();
        }
      }, label)
      : h("div", { className: "dict-row static", "data-question": question.id }, label);
    var kids = [
      title,
      h("button", {
        type: "button", className: "dict-solve", "data-solve": question.id,
        onClick: function () { sound.play("go"); solve(question, hits); }
      }, [document.createTextNode("解く")])
    ];
    if (solved(question) && current().explainId === question.id) {
      kids.push(h("p", { className: "dict-explain", text: question.explain || "" }));
    }
    return h("div", { className: "dict-question" }, kids);
  }

  function detail(name, found, query) {
    var term = null;
    (root.QUESTION_BANK.terms || []).some(function (item) {
      if (item.name === name) { term = item; return true; }
      return false;
    });
    var nodes = [
      h("button", { type: "button", className: "dict-back", onClick: function () { sound.play("tap"); current().detail = ""; renderResults(); } }, [document.createTextNode("結果へもどる")])
    ];
    if (!term) {
      nodes.push(h("p", { text: "用語集に、まだこの言葉はない。" }));
      return h("div", {}, nodes);
    }
    nodes.push(h("h2", {}, pieces(term.name, query)));
    if (term.reading) nodes.push(h("p", { className: "dict-reading", text: term.reading }));
    nodes.push(h("p", { text: term.short || "" }));
    if (term.detail) nodes.push(h("p", { text: term.detail }));
    if (term.example) nodes.push(h("p", { text: "例: " + term.example }));
    var similar = Array.isArray(term.confusedWith) ? term.confusedWith : [];
    if (similar.length) {
      nodes.push(h("h2", { text: "似ている言葉" }));
      similar.forEach(function (word) {
        nodes.push(h("button", {
          type: "button", className: "dict-row",
          onClick: function () { sound.play("tap"); openDetail(word); }
        }, [document.createTextNode(word)]));
      });
    }
    var hits = found.questions.filter(function (hit) {
      return (hit.question.terms || []).indexOf(name) !== -1 || fold(hit.question.prompt).indexOf(fold(name)) !== -1;
    });
    if (!hits.length) {
      ensureIndex().questions.forEach(function (entry) {
        if ((entry.question.terms || []).indexOf(name) !== -1) hits.push({ question: entry.question });
      });
    }
    if (hits.length) {
      nodes.push(h("h2", { text: "関連する問題 " + hits.length + "件" }));
      hits.slice(0, LIMIT).forEach(function (hit) { nodes.push(questionRow(hit.question, hits, query)); });
    }
    return h("div", {}, nodes);
  }

  function openDetail(name) {
    var dict = current();
    if (!dict) return;
    dict.detail = name;
    dict.explainId = "";
    renderResults();
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(renderResults, 150);
  }

  function panel() {
    var dict = current();
    var input = h("input", {
      id: "dict-query", type: "text", autocomplete: "off", enterkeyhint: "search",
      "aria-label": "辞書を検索", placeholder: "言葉やエラー文",
      value: dict.query || ""
    });
    input.addEventListener("input", function () {
      var dictNow = current();
      if (!dictNow) return;
      dictNow.query = input.value;
      dictNow.detail = "";
      dictNow.explainId = "";
      schedule();
    });
    return h("div", { className: "dict-panel", role: "dialog", "aria-label": "辞書" }, [
      h("div", { className: "dict-head" }, [
        h("b", { text: "辞書" }),
        h("button", { type: "button", id: "dict-close", "aria-label": "辞書を閉じる", onClick: function () { sound.play("tap"); close(); } }, [document.createTextNode("×")])
      ]),
      input,
      h("div", { id: "dict-results" })
    ]);
  }

  function paint() {
    var host = document.getElementById("dictionary");
    if (!host) return;
    var s = state();
    if (!s.dictionary || blocked(s)) {
      if (s.dictionary && blocked(s)) s.dictionary = null;
      host.style.display = "none";
      if (host.firstChild) host.replaceChildren();
      return;
    }
    host.style.display = "flex";
    document.getElementById("app").inert = true;
    document.getElementById("hud").inert = true;
    if (!host.querySelector(".dict-panel")) {
      host.replaceChildren(panel());
      renderResults();
      if (s.dictionary.opened) {
        var field = document.getElementById("dict-query");
        if (field) field.focus();
        s.dictionary.opened = false;
      }
    }
  }

  function open() {
    var s = state();
    if (blocked(s)) return;
    s.pause = false;
    s.termPopup = null;
    s.showSkipReasons = false;
    s.dictionary = null;
    if (s.screen === "terms") {
      var field = document.getElementById("term-search");
      if (field) field.focus();
      return;
    }
    if (app.views.terms && app.views.terms.open) {
      var keep = s.screen && s.screen !== "start" && s.screen !== "title";
      app.views.terms.open(keep ? { keepQuiz: true, returnScreen: s.screen } : null);
    }
  }

  function close() {
    clearTimeout(timer);
    var s = state();
    s.dictionary = null;
    app.render();
  }

  document.getElementById("dictionary").addEventListener("click", function (event) {
    if (event.target && event.target.id === "dictionary") close();
  });

  api.blocked = blocked;
  api.paint = paint;
  api.open = open;
  api.close = close;
  api.head = head;
  app.openDictionary = open;
  app.closeDictionary = close;
})(typeof window !== "undefined" ? window : globalThis);
