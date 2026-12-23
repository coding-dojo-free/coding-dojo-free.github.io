/* コーディング道場
   問題の読み込み・採点・保存・復習と、画面の切り替え。見た目は 画面_共通.js と モード_*.js。
   状態は appState に集め、画面は render() だけが描く。
   問題文は textContent で出す。表示の切り替えは style.display。
*/
(function () {
  var STORAGE_KEY = "codingStudyApp.free.v1";
  var STORY_BACKUP_KEY = "codingStudyApp.free.v1.story控え";
  var STORY_KNOWN = ["progress", "todayCount", "todayDate", "settings", "streak", "battleRecord", "opponents", "xp", "simpleProgress", "recentAnswers", "story", "book", "days", "tasks", "drafts", "kaiden", "works", "placement"];
  var KEEP = { days: 400, drafts: 20, draftText: 4000, works: 5, workText: 30000 };
  var BOX_INTERVAL_DAYS = { 1: 1, 2: 3, 3: 7, 4: 14, 5: 30 };
  var seenIds = Object.create(null);
  var MAX_IMPORT_BYTES = 2 * 1024 * 1024;

  var appState = {
    screen: "start",
    notice: "",
    showSkipReasons: false,
    today: "",
    shifted: false,
    save: null,
    persistEnabled: true
  };

  var views = {};

  function h(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var value = attrs[key];
        if (value == null || value === false) {
          if (key === "checked" || key === "disabled") node[key] = false;
          return;
        }
        if (key === "text") node.textContent = String(value);
        else if (key === "className") node.className = value;
        else if (key === "style") Object.assign(node.style, value);
        else if (key.indexOf("on") === 0 && typeof value === "function") {
          node.addEventListener(key.slice(2).toLowerCase(), value);
        } else if (key === "checked" || key === "disabled" || key === "value") {
          node[key] = value;
        } else node.setAttribute(key, value === true ? "" : String(value));
      });
    }
    (children || []).forEach(function (child) {
      if (child == null || child === false) return;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    });
    return node;
  }

  function formatISO(date) {
    var y = date.getFullYear();
    var m = String(date.getMonth() + 1);
    var d = String(date.getDate());
    if (m.length < 2) m = "0" + m;
    if (d.length < 2) d = "0" + d;
    return y + "-" + m + "-" + d;
  }

  function isIsoDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    var parts = value.split("-");
    var y = Number(parts[0]);
    var m = Number(parts[1]);
    var d = Number(parts[2]);
    var dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  }

  function addDays(iso, days) {
    var parts = iso.split("-");
    var dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    dt.setDate(dt.getDate() + days);
    return formatISO(dt);
  }

  function readToday() {
    var params = new URLSearchParams(location.search);
    var query = params.get("today");
    if (query && isIsoDate(query)) return { iso: query, shifted: true };
    return { iso: formatISO(new Date()), shifted: false };
  }

  function defaultSave() {
    return {
      progress: {},
      todayCount: 0,
      todayDate: "",
      settings: {
        dailyGoal: 8,
        showStreak: false,
        sound: false,
        sessionSize: 10,
        soundOn: true,
        volume: 0.8,
        calm: "auto",
        pattern: false,
        vibrate: true,
        waitOnMiss: false,
        autoPlace: false,
        showTitle: true,
        easyFirst: true
      },
      streak: { count: 0, lastDate: "" },
      battleRecord: { wins: 0, losses: 0, draws: 0 },
      opponents: { last: "shihandai", wins: {} },
      xp: 0,
      simpleProgress: {},
      recentAnswers: [],
      story: defaultStory(),
      book: { read: [], last: "" },
      days: {},
      tasks: {},
      drafts: {},
      kaiden: {},
      works: {},
      placement: null
    };
  }

  function defaultStory() {
    return {
      v: 1,
      storyVersion: 2,
      heroName: "ハジメ",
      exp: 0,
      cleared: {},
      lossStreak: {},
      kokoroe: {},
      advanced: {},
      practice: {},
      lessons: {},
      prologueSeen: false,
      endingSeen: false,
      last: "",
      tipsSeen: {}
    };
  }

  function storyIdOk(id) {
    return typeof id === "string" && id !== "__proto__" && /^[a-z0-9-]{1,20}$/.test(id);
  }

  function copyCountMap(data, max) {
    var out = {};
    if (!data || typeof data !== "object" || Array.isArray(data)) return out;
    Object.keys(data).forEach(function (id) {
      var n = data[id];
      if (!storyIdOk(id) || !Number.isInteger(n) || n < 1 || n > max) return;
      out[id] = n;
    });
    return out;
  }

  function sanitizeBook(data) {
    var out = { read: [], last: "" };
    if (!data || typeof data !== "object" || Array.isArray(data)) return out;
    if (Array.isArray(data.read)) {
      data.read.forEach(function (id) {
        if (storyIdOk(id) && out.read.indexOf(id) < 0 && out.read.length < 400) out.read.push(id);
      });
    }
    if (typeof data.last === "string" && (data.last === "" || storyIdOk(data.last))) out.last = data.last;
    return out;
  }

  /* ---- 第13弾で足した項目。形がおかしいものは、その項目(またはその1件)だけを落とす ---- */
  function plainObject(data) {
    return !!data && typeof data === "object" && !Array.isArray(data);
  }

  function taskIdOk(id) {
    return typeof id === "string" && id !== "__proto__" && /^[a-z0-9-]{1,40}$/.test(id);
  }

  function countOk(n) { return Number.isInteger(n) && n >= 0 && n <= 1000000; }

  // 形の合う1件だけを、今の順番のまま写す
  function copyMap(data, idOk, read, max) {
    var out = {};
    if (!plainObject(data)) return out;
    var count = 0;
    Object.keys(data).forEach(function (id) {
      if (count >= max || !idOk(id)) return;
      var value = read(data[id]);
      if (value == null) return;
      out[id] = value;
      count += 1;
    });
    return out;
  }

  function sanitizeDays(data) {
    var all = copyMap(data, isIsoDate, function (item) {
      if (!plainObject(item) || !countOk(item.n) || !countOk(item.ok) || !countOk(item.t)) return null;
      return { n: item.n, ok: item.ok, t: item.t };
    }, Infinity);
    return trimDays(all);
  }

  function trimDays(days) {
    var out = {};
    Object.keys(days).sort().slice(-KEEP.days).forEach(function (date) { out[date] = days[date]; });
    return out;
  }

  function sanitizeTasks(data) {
    return copyMap(data, taskIdOk, function (item) {
      if (!plainObject(item) || (item.state !== "self" && item.state !== "helped")) return null;
      if (!countOk(item.tries) || !isIsoDate(item.date)) return null;
      if (item.next !== "" && !isIsoDate(item.next)) return null;
      return { state: item.state, tries: item.tries, date: item.date, next: item.next };
    }, 1000);
  }

  function sanitizeDrafts(data) {
    return copyMap(data, taskIdOk, function (text) {
      return typeof text === "string" && text.length <= KEEP.draftText ? text : null;
    }, KEEP.drafts);
  }

  function sanitizeKaiden(data) {
    return copyMap(data, storyIdOk, function (date) { return isIsoDate(date) ? date : null; }, 100);
  }

  function sanitizeWorks(data) {
    return copyMap(data, taskIdOk, function (item) {
      if (!plainObject(item) || typeof item.code !== "string" || item.code.length > KEEP.workText || !isIsoDate(item.date)) return null;
      return { code: item.code, date: item.date };
    }, KEEP.works);
  }

  function sanitizePlacement(data) {
    if (!plainObject(data) || !isIsoDate(data.date) || !countOk(data.right)) return null;
    if (data.chapter !== "" && !storyIdOk(data.chapter)) return null;
    return { date: data.date, chapter: data.chapter, right: data.right };
  }

  function sanitizeStory(data) {
    var out = defaultStory();
    if (!data || typeof data !== "object" || Array.isArray(data)) return out;
    if (typeof data.heroName === "string") {
      var name = data.heroName.trim();
      if (name && name.length <= 8) out.heroName = name;
    }
    if (Number.isInteger(data.exp) && data.exp >= 0) out.exp = data.exp;
    if (Number.isInteger(data.storyVersion) && data.storyVersion >= 2) out.storyVersion = data.storyVersion;
    if (data.cleared && typeof data.cleared === "object" && !Array.isArray(data.cleared)) {
      Object.keys(data.cleared).forEach(function (id) {
        var item = data.cleared[id];
        if (!storyIdOk(id) || !item || typeof item !== "object" || Array.isArray(item)) return;
        if (!Number.isInteger(item.wins) || item.wins < 1) return;
        out.cleared[id] = { wins: item.wins, firstDate: isIsoDate(item.firstDate) ? item.firstDate : "" };
      });
    }
    if (data.lossStreak && typeof data.lossStreak === "object" && !Array.isArray(data.lossStreak)) {
      Object.keys(data.lossStreak).forEach(function (id) {
        var n = data.lossStreak[id];
        if (storyIdOk(id) && Number.isInteger(n) && n > 0) out.lossStreak[id] = n;
      });
    }
    out.kokoroe = copyCountMap(data.kokoroe, 3);
    out.advanced = copyCountMap(data.advanced, 9999);
    out.practice = copyCountMap(data.practice, 9999);
    out.lessons = {};
    if (data.lessons && typeof data.lessons === "object" && !Array.isArray(data.lessons)) {
      Object.keys(data.lessons).forEach(function (id) {
        var list = data.lessons[id];
        if (!storyIdOk(id) || !Array.isArray(list)) return;
        var ids = [];
        list.forEach(function (lessonId) {
          if (!storyIdOk(lessonId) || ids.indexOf(lessonId) !== -1) return;
          ids.push(lessonId);
        });
        if (ids.length) out.lessons[id] = ids;
      });
    }
    out.prologueSeen = data.prologueSeen === true;
    out.endingSeen = data.endingSeen === true;
    out.tipsSeen = {};
    if (data.tipsSeen && typeof data.tipsSeen === "object" && !Array.isArray(data.tipsSeen)) {
      Object.keys(data.tipsSeen).forEach(function (key) {
        if (!/^[a-zA-Z]{1,20}$/.test(key)) return;
        if (data.tipsSeen[key] === true) out.tipsSeen[key] = true;
      });
    }
    if (typeof data.last === "string" && /^[a-z0-9-]{0,20}$/.test(data.last)) out.last = data.last;
    return out;
  }

  function carryExtras(data, out) {
    Object.keys(data).forEach(function (key) {
      if (STORY_KNOWN.indexOf(key) !== -1 || key === "__proto__" || key === "constructor") return;
      var value = data[key];
      try {
        var text = JSON.stringify(value);
        if (text && text.length <= 200000) out[key] = JSON.parse(text);
      } catch (error) {}
    });
    return out;
  }

  function readStoryBackup() {
    try {
      var raw = localStorage.getItem(STORY_BACKUP_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || typeof data !== "object" || !data.story) return null;
      return data.story;
    } catch (error) {
      return null;
    }
  }

  function writeStoryBackup(story) {
    try {
      localStorage.setItem(STORY_BACKUP_KEY, JSON.stringify({ savedAt: new Date().toISOString(), story: story }));
    } catch (error) {}
  }

  function clearStoryBackup() {
    try { localStorage.removeItem(STORY_BACKUP_KEY); } catch (error) {}
  }

  function sanitizeSimpleProgress(simple) {
    if (!simple || typeof simple !== "object" || Array.isArray(simple)) return null;
    var out = {};
    var keys = Object.keys(simple);
    for (var i = 0; i < keys.length; i++) {
      var item = simple[keys[i]];
      if (!item || typeof item !== "object" || Array.isArray(item)) return null;
      if (!Number.isInteger(item.nextStep) || item.nextStep < 0 || item.nextStep > 100) return null;
      if (typeof item.finished !== "boolean") return null;
      var finalStepIndex = null;
      if (item.finalStepIndex != null) {
        if (!Number.isInteger(item.finalStepIndex) || item.finalStepIndex < 0) return null;
        finalStepIndex = item.finalStepIndex;
      }
      out[keys[i]] = {
        nextStep: item.nextStep,
        finished: item.finished,
        finalStepIndex: finalStepIndex,
        celebrated: item.celebrated === true
      };
    }
    return out;
  }

  // 第2弾で足した項目。古い保存データには無いので、足りないものは初期値にする
  function sanitizeGameSettings(settings) {
    var base = defaultSave().settings;
    var out = {};
    ["soundOn", "pattern", "vibrate", "waitOnMiss", "autoPlace", "showTitle", "easyFirst"].forEach(function (key) {
      if (settings[key] != null && typeof settings[key] !== "boolean") out = null;
      if (out) out[key] = settings[key] == null ? base[key] : settings[key];
    });
    if (!out) return null;
    out.volume = settings.volume == null ? base.volume : settings.volume;
    if (typeof out.volume !== "number" || !(out.volume >= 0 && out.volume <= 1)) return null;
    out.calm = settings.calm == null ? base.calm : settings.calm;
    if (["auto", "on", "off"].indexOf(out.calm) === -1) return null;
    return out;
  }

  function sanitizeOpponents(data) {
    if (data == null) return defaultSave().opponents;
    if (typeof data !== "object" || Array.isArray(data) || !data.wins || typeof data.wins !== "object") return null;
    var out = { last: "shihandai", wins: {} };
    var ids = ["minarai", "shihandai", "shihan"];
    if (ids.indexOf(data.last) !== -1) out.last = data.last;
    for (var i = 0; i < ids.length; i++) {
      var wins = data.wins[ids[i]];
      if (wins == null) continue;
      if (!Number.isInteger(wins) || wins < 0) return null;
      out.wins[ids[i]] = wins;
    }
    return out;
  }

  function sanitizeSave(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    if (!data.progress || typeof data.progress !== "object" || Array.isArray(data.progress)) return null;
    var progress = {};
    var ids = Object.keys(data.progress);
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var item = data.progress[id];
      if (!item || typeof item !== "object" || Array.isArray(item)) return null;
      if (item.id !== id || typeof item.id !== "string" || !item.id) return null;
      if (!Number.isInteger(item.box) || item.box < 0 || item.box > 5) return null;
      if (item.nextDate !== "" && !isIsoDate(item.nextDate)) return null;
      if (!Number.isInteger(item.correct) || item.correct < 0) return null;
      if (!Number.isInteger(item.wrong) || item.wrong < 0) return null;
      if (item.lastDate !== "" && !isIsoDate(item.lastDate)) return null;
      if (id === "__proto__") return null;
      var wrongDate = item.wrongDate == null ? "" : item.wrongDate;
      if (wrongDate !== "" && !isIsoDate(wrongDate)) return null;
      progress[id] = {
        id: item.id,
        box: item.box,
        nextDate: item.nextDate || "",
        correct: item.correct,
        wrong: item.wrong,
        lastDate: item.lastDate || "",
        wrongDate: wrongDate
      };
    }
    var settings = data.settings;
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) return null;
    if (!Number.isInteger(settings.dailyGoal) || settings.dailyGoal < 1 || settings.dailyGoal > 100) return null;
    if (typeof settings.showStreak !== "boolean") return null;
    if (typeof settings.sound !== "boolean") return null;
    var sessionSize = settings.sessionSize == null ? 10 : settings.sessionSize;
    if (!Number.isInteger(sessionSize) || sessionSize < 1 || sessionSize > 50) return null;
    var game = sanitizeGameSettings(settings);
    var opponents = sanitizeOpponents(data.opponents);
    if (!game || !opponents) return null;
    var xp = data.xp == null ? 0 : data.xp;
    if (!Number.isInteger(xp) || xp < 0) return null;
    var streak = data.streak;
    if (!streak || typeof streak !== "object" || Array.isArray(streak)) return null;
    if (!Number.isInteger(streak.count) || streak.count < 0) return null;
    if (streak.lastDate !== "" && !isIsoDate(streak.lastDate)) return null;
    var battle = data.battleRecord;
    if (!battle || typeof battle !== "object" || Array.isArray(battle)) return null;
    if (!Number.isInteger(battle.wins) || battle.wins < 0) return null;
    if (!Number.isInteger(battle.losses) || battle.losses < 0) return null;
    if (!Number.isInteger(battle.draws) || battle.draws < 0) return null;
    var simpleProgress = sanitizeSimpleProgress(data.simpleProgress);
    if (!simpleProgress) return null;
    var recent = data.recentAnswers == null ? [] : data.recentAnswers;
    if (!Array.isArray(recent)) return null;
    var recentAnswers = [];
    for (var r = 0; r < recent.length; r++) {
      if (typeof recent[r] !== "boolean") return null;
      recentAnswers.push(recent[r]);
    }
    recentAnswers = recentAnswers.slice(-20);
    if (!Number.isInteger(data.todayCount) || data.todayCount < 0) return null;
    if (data.todayDate !== "" && !isIsoDate(data.todayDate)) return null;
    var built = {
      progress: progress,
      todayCount: data.todayCount,
      todayDate: data.todayDate || "",
      settings: Object.assign({
        dailyGoal: settings.dailyGoal,
        showStreak: settings.showStreak,
        sound: settings.sound,
        sessionSize: sessionSize
      }, game),
      opponents: opponents,
      xp: xp,
      streak: { count: streak.count, lastDate: streak.lastDate || "" },
      battleRecord: { wins: battle.wins, losses: battle.losses, draws: battle.draws },
      simpleProgress: simpleProgress,
      recentAnswers: recentAnswers,
      story: sanitizeStory(data.story),
      book: sanitizeBook(data.book),
      days: sanitizeDays(data.days),
      tasks: sanitizeTasks(data.tasks),
      drafts: sanitizeDrafts(data.drafts),
      kaiden: sanitizeKaiden(data.kaiden),
      works: sanitizeWorks(data.works),
      placement: sanitizePlacement(data.placement)
    };
    return carryExtras(data, built);
  }

  function persist() {
    if (!appState.persistEnabled) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState.save));
      if (!appState.skipStoryBackup && appState.save && appState.save.story) writeStoryBackup(appState.save.story);
    } catch (error) {
      appState.notice = "進捗を保存できなかった。設定から書き出しておくと安心";
    }
  }

  function userPersist() {
    appState.persistEnabled = true;
    persist();
  }

  // story の形が読めるか。読めないときは控えから戻す
  function storyReadable(data) {
    if (!Object.prototype.hasOwnProperty.call(data, "story")) return false;
    var story = data.story;
    return !!story && typeof story === "object" && !Array.isArray(story) && Number.isInteger(story.exp) && story.exp >= 0;
  }

  function loadSave() {
    var raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      raw = null;
    }
    if (!raw) return { save: defaultSave(), notice: "", ok: true };
    try {
      var data = JSON.parse(raw);
      var parsed = sanitizeSave(data);
      if (parsed && data && !storyReadable(data)) {
        var backed = readStoryBackup();
        if (backed) parsed.story = sanitizeStory(backed);
      }
      if (!parsed) {
        return {
          save: defaultSave(),
          notice: "保存データの形がおかしい。読み込みは飛ばした",
          ok: false
        };
      }
      return { save: parsed, notice: "", ok: true };
    } catch (error) {
      return {
        save: defaultSave(),
        notice: "保存データの形がおかしい。読み込みは飛ばした",
        ok: false
      };
    }
  }

  // 日付をまたいで開きっぱなしでも「今日」がずれないようにする
  function refreshToday() {
    if (!appState.shifted) appState.today = formatISO(new Date());
  }

  function rollToday() {
    if (appState.save.todayDate !== appState.today) {
      appState.save.todayCount = 0;
      appState.save.todayDate = appState.today;
    }
  }

  function blankProgress(id) {
    return { id: id, box: 0, nextDate: "", correct: 0, wrong: 0, lastDate: "", wrongDate: "" };
  }

  function ensureProgress(id) {
    if (!appState.save.progress[id]) appState.save.progress[id] = blankProgress(id);
    return appState.save.progress[id];
  }

  // 日ごとの記録。n=解いた数、ok=正解、t=実技などの合格数
  function addToDay(key) {
    var days = appState.save.days;
    var day = days[appState.today];
    if (!day) {
      day = { n: 0, ok: 0, t: 0 };
      days[appState.today] = day;
      if (Object.keys(days).length > KEEP.days) appState.save.days = trimDays(days);
    }
    day[key] += 1;
  }

  function recordAnswer(question, correct) {
    refreshToday();
    rollToday();
    var progress = ensureProgress(question.id);
    if (correct && progress.wrongDate === appState.today) {
      // 今日まちがえた問題は、そのあと正解しても箱1のまま。翌日にもう一度出す
      progress.correct += 1;
    } else if (correct) {
      var custom = Number(question.initialIntervalDays);
      if (!progress.box && custom > 0) {
        progress.box = 1;
        progress.nextDate = addDays(appState.today, custom);
      } else {
        progress.box = Math.min(5, (progress.box || 0) + 1);
        progress.nextDate = addDays(appState.today, BOX_INTERVAL_DAYS[progress.box] || 30);
      }
      progress.correct += 1;
    } else {
      progress.box = 1;
      progress.nextDate = addDays(appState.today, 1);
      progress.wrong += 1;
      progress.wrongDate = appState.today;
    }
    progress.lastDate = appState.today;
    appState.save.todayCount += 1;
    addToDay("n");
    if (correct) addToDay("ok");
    var streak = appState.save.streak;
    if (streak.lastDate !== appState.today) {
      streak.count = streak.lastDate === addDays(appState.today, -1) ? streak.count + 1 : 1;
      streak.lastDate = appState.today;
    }
    appState.save.recentAnswers.push(!!correct);
    if (appState.save.recentAnswers.length > 20) {
      appState.save.recentAnswers = appState.save.recentAnswers.slice(-20);
    }
    // 経験値は称号のためだけ。箱と次に出す日には使わない
    addXp(correct ? 10 : 2);
    userPersist();
    return progress;
  }

  var RANKS = [
    ["白帯", 0], ["黄帯", 100], ["緑帯", 300], ["青帯", 600], ["茶帯", 1000],
    ["初段", 1500], ["二段", 2200], ["三段", 3000], ["四段", 4000], ["五段", 5200],
    ["六段", 6600], ["七段", 8200], ["八段", 10000], ["九段", 12000], ["十段", 14500]
  ];

  function rankIndex(xp) {
    var index = 0;
    RANKS.forEach(function (rank, i) { if (xp >= rank[1]) index = i; });
    return index;
  }

  function rankName() { return RANKS[rankIndex(appState.save.xp)][0]; }

  function addXp(amount) {
    var before = rankIndex(appState.save.xp);
    appState.save.xp += amount;
    appState.xpGained = (appState.xpGained || 0) + amount;
    if (rankIndex(appState.save.xp) > before) appState.rankUp = rankName();
  }

  function isDue(questionOrId) {
    var id = typeof questionOrId === "string" ? questionOrId : questionOrId.id;
    var progress = appState.save.progress[id];
    if (!progress || progress.box < 1 || !progress.nextDate) return false;
    return progress.nextDate <= appState.today;
  }

  function toHalfWidth(text) {
    return String(text == null ? "" : text)
      .replace(/[\uFF01-\uFF5E]/g, function (ch) {
        return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
      })
      .replace(/\u3000/g, " ")
      .replace(/[’‘]/g, "'")
      .replace(/[“”]/g, "\"");
  }

  function normalizeAnswerText(text) {
    var value = toHalfWidth(text).replace(/'/g, "\"");
    value = value.trim().replace(/\s+/g, " ");
    value = value.replace(/;+$/g, "").trim();
    return value;
  }

  function gradeAnswer(question, response) {
    var type = question.type;
    response = response || {};
    var choiceType = type === "choice" || type === "next_step" ||
      (type === "predict" && Array.isArray(question.choices) && question.choices.length > 0);
    if (choiceType) {
      return { correct: response.choiceIndex === question.answer, kind: "choice" };
    }
    if (type === "fill" || (type === "predict" && Array.isArray(question.accept))) {
      var got = normalizeAnswerText(response.text || "");
      var ok = question.accept.some(function (accept) {
        return normalizeAnswerText(accept) === got;
      });
      return { correct: ok, kind: "text" };
    }
    if (type === "bug_line") {
      return { correct: response.line === question.answer, kind: "line" };
    }
    if (type === "order") {
      var lines = response.orderLines || [];
      var lineOk = lines.length === question.lines.length && lines.every(function (line, index) {
        return line === question.lines[index];
      });
      return { correct: lineOk, kind: "order" };
    }
    if (type === "match") {
      var gotPairs = (response.pairs || []).map(function (pair) { return pair[0] + "\0" + pair[1]; }).sort();
      var expectedPairs = question.pairs.map(function (pair) { return pair[0] + "\0" + pair[1]; }).sort();
      var pairOk = gotPairs.length === expectedPairs.length && gotPairs.every(function (pair, index) {
        return pair === expectedPairs[index];
      });
      return { correct: pairOk, kind: "match" };
    }
    if (type === "term_request") {
      var haystack = normalizeAnswerText(response.text || "").toLowerCase();
      var missing = question.keywords.filter(function (keyword) {
        return haystack.indexOf(normalizeAnswerText(keyword).toLowerCase()) === -1;
      });
      return { correct: missing.length === 0, kind: "term", missing: missing };
    }
    return { correct: false, kind: "unknown" };
  }

  function skip(file, id, reason) {
    window.QUESTION_BANK.skipped.push({ file: file || "(不明)", id: id || "(idなし)", reason: reason });
    console.warn("[問題データ] 読み飛ばし", file, id, reason);
  }

  function validateQuestion(question) {
    var reasons = [];
    if (!question || typeof question !== "object" || Array.isArray(question)) return ["問題の形が不正"];
    if (typeof question.id !== "string" || !question.id) reasons.push("idがない");
    else if (seenIds[question.id]) reasons.push("idが重複");
    if (typeof question.type !== "string" || !question.type) reasons.push("typeがない");
    if (typeof question.prompt !== "string" || !question.prompt) reasons.push("promptがない");
    if (typeof question.explain !== "string" || !question.explain) reasons.push("explainがない");
    var type = question.type;
    if (type === "choice" || type === "next_step") {
      if (!Array.isArray(question.choices) || question.choices.length < 2) reasons.push("choicesがない");
      else if (!Number.isInteger(question.answer) || question.answer < 0 || question.answer >= question.choices.length) {
        reasons.push("answerが不正");
      }
    } else if (type === "predict") {
      var hasChoices = Array.isArray(question.choices) && question.choices.length > 0;
      if (hasChoices) {
        if (!Number.isInteger(question.answer) || question.answer < 0 || question.answer >= question.choices.length) {
          reasons.push("answerが不正");
        }
      } else if (!Array.isArray(question.accept) || question.accept.length === 0) {
        reasons.push("正解データがない");
      }
    } else if (type === "fill") {
      if (!Array.isArray(question.accept) || question.accept.length === 0) reasons.push("acceptがない");
    } else if (type === "order") {
      if (!Array.isArray(question.lines) || question.lines.length < 2) reasons.push("linesがない");
    } else if (type === "bug_line") {
      if (typeof question.code !== "string" || !question.code) reasons.push("codeがない");
      else if (!Number.isInteger(question.answer)) reasons.push("answerが不正");
      else {
        var lineCount = question.code.split("\n").length;
        if (question.answer < 0 || question.answer >= lineCount) reasons.push("answerの行番号が範囲外");
      }
    } else if (type === "match") {
      if (!Array.isArray(question.pairs) || question.pairs.length < 2) reasons.push("pairsがない");
      else {
        question.pairs.forEach(function (pair) {
          if (!Array.isArray(pair) || pair.length < 2) reasons.push("pairsの形が不正");
        });
      }
    } else if (type === "term_request") {
      if (!Array.isArray(question.keywords) || question.keywords.length === 0) reasons.push("keywordsがない");
      if (typeof question.example !== "string" || !question.example) reasons.push("exampleがない");
    } else if (type) {
      reasons.push("未知のtype");
    }
    return reasons;
  }

  function copyQuestion(question, category, categoryName) {
    return {
      id: question.id,
      type: question.type,
      level: LEVEL_LABELS[question.level] ? question.level : 1,
      tags: Array.isArray(question.tags) ? question.tags.slice() : [],
      prompt: question.prompt,
      code: typeof question.code === "string" ? question.code : "",
      choices: Array.isArray(question.choices) ? question.choices.slice() : null,
      answer: question.answer,
      accept: Array.isArray(question.accept) ? question.accept.slice() : null,
      lines: Array.isArray(question.lines) ? question.lines.slice() : null,
      distractors: Array.isArray(question.distractors) ? question.distractors.slice() : [],
      pairs: Array.isArray(question.pairs) ? question.pairs.map(function (pair) { return pair.slice(); }) : null,
      keywords: Array.isArray(question.keywords) ? question.keywords.slice() : null,
      example: question.example || "",
      explain: question.explain,
      wrongReasons: question.wrongReasons && typeof question.wrongReasons === "object" ? Object.assign({}, question.wrongReasons) : {},
      terms: Array.isArray(question.terms) ? question.terms.slice() : [],
      hint: typeof question.hint === "string" ? question.hint : "",
      initialIntervalDays: Number(question.initialIntervalDays) > 0 ? Number(question.initialIntervalDays) : 0,
      category: category,
      categoryName: categoryName
    };
  }

  function copyFinalCheck(check) {
    if (!check || typeof check.prompt !== "string" || !Array.isArray(check.accept) || !check.accept.length) return null;
    return { prompt: check.prompt, accept: check.accept.map(String) };
  }

  window.QUESTION_BANK = {
    currentFile: "",
    addCount: 0,
    categories: [],
    questions: [],
    terms: [],
    skipped: [],
    // 1つにまとめた問題データ(公開用)の、元のファイル1つ分を動かす。book は問題を渡さないファイル
    part: function (name, book, run) {
      this.currentFile = name;
      window.SIMPLE_MODE.currentFile = name;
      var before = this.addCount;
      try { run(); } catch (error) { console.error(error); }
      if (!book && this.addCount === before) {
        skip(name, "(ファイル)", "書き間違いで読み込めなかった(かっこ・カンマ・引用符を確認)");
      }
    },
    add: function (data) {
      this.addCount += 1;
      var file = this.currentFile || "(不明)";
      if (!data || typeof data.category !== "string" || !data.category || typeof data.categoryName !== "string" || !data.categoryName || !Array.isArray(data.questions)) {
        skip(file, "(ファイル)", "分野データの必須項目がない");
        return;
      }
      var valid = [];
      data.questions.forEach(function (question) {
        var reasons = validateQuestion(question);
        if (reasons.length) {
          skip(file, question && question.id, reasons.join("、"));
          return;
        }
        seenIds[question.id] = true;
        valid.push(copyQuestion(question, data.category, data.categoryName));
      });
      var terms = [];
      (Array.isArray(data.terms) ? data.terms : []).forEach(function (term) {
        if (!term || typeof term.name !== "string" || !term.name || typeof term.short !== "string" || !term.short) {
          skip(file, term && term.name, "用語のnameまたはshortがない");
          return;
        }
        if (window.QUESTION_BANK.terms.some(function (existing) { return existing.name === term.name; })) {
          skip(file, term.name, "用語名が重複");
          return;
        }
        var copy = {
          name: term.name,
          reading: term.reading || "",
          short: term.short,
          detail: term.detail || "",
          confusedWith: Array.isArray(term.confusedWith) ? term.confusedWith.slice() : [],
          example: term.example || "",
          analogy: typeof term.analogy === "string" ? term.analogy : "",
          limit: typeof term.limit === "string" ? term.limit : "",
          aliases: Array.isArray(term.aliases) ? term.aliases.filter(function (alias) { return typeof alias === "string" && alias; }).slice() : [],
          category: data.category,
          categoryName: data.categoryName
        };
        terms.push(copy);
        window.QUESTION_BANK.terms.push(copy);
      });
      var category = this.categories.find(function (item) { return item.category === data.category; });
      if (!category) {
        category = { category: data.category, categoryName: data.categoryName, questions: [], terms: [] };
        this.categories.push(category);
      }
      category.questions = category.questions.concat(valid);
      category.terms = category.terms.concat(terms);
      this.questions = this.questions.concat(valid);
    }
  };

  window.SIMPLE_MODE = {
    currentFile: "",
    sites: [],
    add: function (data) {
      window.QUESTION_BANK.addCount += 1;
      var file = this.currentFile || "(不明)";
      if (!data || typeof data.id !== "string" || !data.id || typeof data.title !== "string" || !data.title || !data.base || typeof data.base !== "object" || !Array.isArray(data.steps)) {
        skip(file, data && data.id, "サイトデータの必須項目がない");
        return;
      }
      var steps = [];
      data.steps.forEach(function (step) {
        if (!step || typeof step.id !== "string" || !step.question || !step.add) {
          skip(file, step && step.id, "ステップの必須項目がない");
          return;
        }
        var reasons = validateQuestion(step.question);
        if (reasons.length) {
          skip(file, step.id, reasons.join("、"));
          return;
        }
        seenIds[step.question.id] = true;
        steps.push({
          id: step.id,
          question: copyQuestion(step.question, "simple", data.title),
          add: {
            html: step.add.html || "",
            css: step.add.css || "",
            js: step.add.js || ""
          },
          finalCheck: copyFinalCheck(step.finalCheck)
        });
      });
      var checks = [];
      (Array.isArray(data.finalCheckFrom) ? data.finalCheckFrom : []).forEach(function (index) {
        if (Number.isInteger(index) && index >= 0 && index < steps.length) checks.push(index);
      });
      this.sites.push({
        id: data.id,
        title: data.title,
        base: {
          html: data.base.html || "",
          css: data.base.css || "",
          js: data.base.js || ""
        },
        steps: steps,
        finalCheckFrom: checks,
        rank: data.rank === 1 || data.rank === 2 || data.rank === 3 ? data.rank : 2,
        order: Number.isInteger(data.order) ? data.order : 0
      });
    }
  };

  function loadScript(src) {
    return new Promise(function (resolve) {
      var script = document.createElement("script");
      script.src = src + (window.APP_VERSION ? "?v=" + encodeURIComponent(window.APP_VERSION) : "");
      script.onload = function () { resolve(true); };
      script.onerror = function () {
        skip(src, "(ファイル)", "ファイルを読み込めなかった");
        resolve(false);
      };
      document.body.appendChild(script);
    });
  }

  function loadAllFiles(onEach) {
    var names = []
      .concat(Array.isArray(window.QUESTION_FILES) ? window.QUESTION_FILES : [])
      .concat(Array.isArray(window.SIMPLE_MODE_FILES) ? window.SIMPLE_MODE_FILES : []);
    var total = names.length;
    var done = 0;
    function step() {
      done += 1;
      if (typeof onEach === "function") onEach(done, total);
    }
    if (!total) {
      if (typeof onEach === "function") onEach(0, 0);
      return Promise.resolve();
    }
    var chain = Promise.resolve();
    names.forEach(function (name) {
      chain = chain.then(function () {
        window.QUESTION_BANK.currentFile = name;
        window.SIMPLE_MODE.currentFile = name;
        var before = window.QUESTION_BANK.addCount;
        return loadScript("問題データ/" + name).then(function (loaded) {
          // ファイルは開けたのに1件も渡されなかった = 途中の書き間違いで止まっている
          if (loaded && window.QUESTION_BANK.addCount === before) {
            skip(name, "(ファイル)", "書き間違いで読み込めなかった(かっこ・カンマ・引用符を確認)");
          }
          step();
        });
      });
    });
    // 参考書のファイルは問題を渡さないので、書き間違いの確かめはしない
    (Array.isArray(window.BOOK_FILES) ? window.BOOK_FILES : []).forEach(function (name) {
      chain = chain.then(function () { return loadScript("問題データ/" + name); });
    });
    return chain;
  }

  function loadStatusText() {
    return "読み込み:" + window.QUESTION_BANK.categories.length + "分野・" +
      window.QUESTION_BANK.questions.length + "問(読み飛ばし " +
      window.QUESTION_BANK.skipped.length + "問)";
  }

  function setScreen(name) {
    var before = views[appState.screen];
    // 画面を離れるとき、その画面のタイマーや動きを止める
    if (before && before.leave && appState.screen !== name) before.leave();
    appState.screen = name;
    appState.pause = false;
    render();
  }

  var THEME_TAGS = ["エラー", "コードレビュー"];
  var TYPE_LABELS = {
    choice: "選択肢",
    predict: "出力の予想",
    next_step: "次の一手",
    fill: "穴埋め",
    order: "並べ替え",
    bug_line: "バグの行",
    match: "用語の対",
    term_request: "依頼文"
  };
  var LEVEL_LABELS = { 1: "基礎", 2: "実務", 3: "応用" };

  function shuffle(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function freshLearner() {
    var progress = appState.save && appState.save.progress;
    return !progress || !Object.keys(progress).length;
  }

  function initFilters() {
    var categories = {};
    window.QUESTION_BANK.categories.forEach(function (category) {
      categories[category.category] = true;
    });
    appState.filters = {
      categories: categories,
      themes: { "エラー": true, "コードレビュー": true, "テーマなし": true },
      types: {
        choice: true,
        predict: true,
        next_step: true,
        fill: true,
        order: true,
        bug_line: true,
        match: true,
        term_request: true
      },
      levels: freshLearner() ? { 1: true, 2: false, 3: false } : { 1: true, 2: true, 3: true }
    };
  }

  function themeKeys(question) {
    return (question.tags || []).filter(function (tag) {
      return THEME_TAGS.indexOf(tag) !== -1;
    });
  }

  function passesCategory(question) {
    if (question.category === "simple") return true;
    return !!(appState.filters && appState.filters.categories[question.category]);
  }

  function passesTheme(question) {
    var keys = themeKeys(question);
    if (!keys.length) return !!(appState.filters && appState.filters.themes["テーマなし"]);
    return keys.some(function (key) { return appState.filters.themes[key]; });
  }

  function passesTypeLevel(question) {
    return !!(appState.filters.types[question.type] && appState.filters.levels[question.level]);
  }

  // その分野の基礎を、一度でも正解した割合。基礎が無い分野は、すでに越えたものとみなす
  function levelKnownRatio(category, level) {
    var list = window.QUESTION_BANK.questions.filter(function (question) {
      return question.category === category && question.level === level;
    });
    if (!list.length) return 1;
    var known = 0;
    list.forEach(function (question) {
      var item = appState.save.progress[question.id];
      if (item && item.correct >= 1) known += 1;
    });
    return known / list.length;
  }

  // オンのとき、分野ごとに基礎→実務→応用。条件画面でレベルを選んだときは、そちらを優先する
  function passesEasyFirst(question) {
    if (!appState.save.settings.easyFirst) return true;
    if (question.category === "simple") return true;
    if (levelKnownRatio(question.category, 1) < 0.7) return question.level === 1;
    if (question.level <= 2) return true;
    return levelKnownRatio(question.category, 2) > 0.7;
  }

  function battleCandidates() {
    return selectableQuestions(false, false).filter(function (question) {
      if (!passesEasyFirst(question)) return false;
      if (question.type === "choice" || question.type === "next_step" || question.type === "bug_line") return true;
      return question.type === "predict" && Array.isArray(question.choices) && question.choices.length > 0;
    });
  }

  function simpleQuestions() {
    var list = [];
    window.SIMPLE_MODE.sites.forEach(function (site) {
      site.steps.forEach(function (step) { list.push(step.question); });
    });
    var finals = window.StudyApp.simpleFinals;
    return typeof finals === "function" ? list.concat(finals()) : list;
  }

  // 形式とレベルの絞り込み(useSetup)は、トレーニングの条件画面から始めたときだけ使う
  function selectableQuestions(reviewOnly, useSetup) {
    var pool = window.QUESTION_BANK.questions;
    if (reviewOnly) pool = pool.concat(simpleQuestions());
    return pool.filter(function (question) {
      if (!passesCategory(question) || !passesTheme(question)) return false;
      if (useSetup && !passesTypeLevel(question)) return false;
      if (reviewOnly && !isDue(question)) return false;
      return true;
    });
  }

  function isChoiceQuestion(question) {
    return question.type === "choice" || question.type === "next_step" ||
      (question.type === "predict" && Array.isArray(question.choices) && question.choices.length > 0);
  }

  function isTextQuestion(question) {
    return question.type === "fill" || question.type === "term_request" ||
      (question.type === "predict" && Array.isArray(question.accept) && !isChoiceQuestion(question));
  }

  function orderItems(question) {
    var items = question.lines.map(function (text, index) {
      return { key: "L" + index, text: text };
    });
    (question.distractors || []).forEach(function (text, index) {
      items.push({ key: "D" + index, text: text });
    });
    return shuffle(items);
  }

  function shuffleAgain(list, before) {
    var order = function (items) { return items.map(function (item) { return item.index; }).join(","); };
    var next = shuffle(list);
    for (var i = 0; i < 20 && before && order(next) === order(before); i++) next = shuffle(list);
    return next;
  }

  // 正解の位置を覚えて答えられないよう、選択肢は毎回混ぜる。解き直しでは必ず並びを変える
  function beginQuiz(question, isRetry) {
    var choiceItems = null;
    if (isChoiceQuestion(question)) {
      choiceItems = question.choices.map(function (text, index) { return { text: text, index: index }; });
      choiceItems = shuffleAgain(choiceItems, isRetry && appState.quiz ? appState.quiz.choiceItems : null);
    }
    appState.quiz = {
      question: question,
      phase: "ask",
      choiceItems: choiceItems,
      draft: "",
      line: null,
      pool: question.type === "order" ? orderItems(question) : [],
      order: [],
      leftItems: question.type === "match" ? shuffle(question.pairs.map(function (pair) { return pair[0]; })) : [],
      rightItems: question.type === "match" ? shuffle(question.pairs.map(function (pair) { return pair[1]; })) : [],
      pickedLeft: null,
      made: [],
      result: null,
      response: null,
      hintOpen: false
    };
  }

  function currentResponse() {
    var quiz = appState.quiz;
    var question = quiz.question;
    if (isChoiceQuestion(question)) return { choiceIndex: quiz.selectedIndex };
    if (isTextQuestion(question)) return { text: quiz.draft };
    if (question.type === "bug_line") return { line: quiz.line };
    if (question.type === "order") return { orderLines: quiz.order.map(function (item) { return item.text; }) };
    if (question.type === "match") return { pairs: quiz.made.map(function (pair) { return [pair.left, pair.right]; }) };
    return {};
  }

  function requeueWrong(question) {
    var training = appState.training;
    if (!training || training.phase !== "play" || training.requeued[question.id]) return;
    training.requeued[question.id] = true;
    training.queue.push(question);
  }

  function submitQuiz() {
    var quiz = appState.quiz;
    if (!quiz || quiz.phase !== "ask") return;
    var response = currentResponse();
    if (isChoiceQuestion(quiz.question) && !Number.isInteger(response.choiceIndex)) return;
    if (quiz.question.type === "bug_line" && !Number.isInteger(response.line)) return;
    var result = gradeAnswer(quiz.question, response);
    quiz.result = result;
    quiz.response = response;
    quiz.phase = "explain";
    recordAnswer(quiz.question, result.correct);
    if (appState.screen === "training" && appState.training && appState.training.phase === "play") {
      appState.training.answered += 1;
      appState.training.marks[appState.training.cursor] = result.correct;
      if (result.correct) appState.training.correct += 1;
      if (!result.correct) requeueWrong(quiz.question);
    }
    if (typeof appState.afterGrade === "function") appState.afterGrade(quiz);
    render();
    if (appState.screen !== "battle" && appState.screen !== "story" && window.StudyUI) window.StudyUI.feedback(quiz);
  }

  function chooseAnswer(index) {
    if (!appState.quiz || appState.quiz.phase !== "ask") return;
    appState.quiz.selectedIndex = index;
    submitQuiz();
  }

  function retryQuiz() {
    if (!appState.quiz) return;
    beginQuiz(appState.quiz.question, true);
    render();
  }

  function goStart() {
    refreshToday();
    rollToday();
    appState.notice = "";
    appState.termPopup = null;
    // 先に画面を離れる処理(対戦の「つづきから」の記憶など)を済ませてから片づける
    setScreen("start");
    appState.afterGrade = null;
    appState.quiz = null;
    appState.quizNext = null;
  }

  function nextTraining() {
    var training = appState.training;
    if (!training || training.phase !== "play") return;
    training.cursor += 1;
    if (training.cursor >= training.queue.length) {
      training.phase = "done";
      appState.quiz = null;
      appState.quizNext = null;
      render();
      return;
    }
    beginQuiz(training.queue[training.cursor], false);
    render();
  }

  function startTraining(reviewOnly, options) {
    options = options || {};
    var queue = options.questions
      ? options.questions.slice()
      : shuffle(selectableQuestions(!!reviewOnly, !!options.useSetup).filter(function (question) {
        return reviewOnly || options.useSetup || passesEasyFirst(question);
      })).slice(0, appState.save.settings.sessionSize);
    appState.afterGrade = options.afterGrade || null;
    appState.notice = "";
    appState.termPopup = null;
    if (!queue.length) {
      appState.training = { phase: "empty", reviewOnly: !!reviewOnly, options: options };
      appState.quiz = null;
      appState.quizNext = null;
      setScreen("training");
      return;
    }
    appState.training = {
      phase: "play",
      queue: queue,
      cursor: 0,
      reviewOnly: !!reviewOnly,
      options: options,
      requeued: {},
      marks: [],
      correct: 0,
      answered: 0
    };
    appState.quizNext = nextTraining;
    appState.xpGained = 0;
    beginQuiz(queue[0], false);
    setScreen("training");
  }

  // 条件を選ばずに始める。復習が来ている問題 → まだ解いていない問題 → 期限が近い問題 の順に選ぶ
  function startQuick() {
    var due = shuffle(selectableQuestions(true, false).filter(passesEasyFirst));
    var rest = shuffle(selectableQuestions(false, false)).filter(function (question) {
      return !isDue(question) && passesEasyFirst(question);
    });
    rest.sort(function (a, b) {
      var left = (appState.save.progress[a.id] || {}).nextDate || "";
      var right = (appState.save.progress[b.id] || {}).nextDate || "";
      return left < right ? -1 : left > right ? 1 : 0;
    });
    var picked = due.concat(rest).slice(0, appState.save.settings.sessionSize);
    startTraining(false, { questions: shuffle(picked), quick: true });
  }

  function againTraining(training) {
    var options = training.options;
    if (options && typeof options.rebuild === "function") {
      var rebuilt = options.rebuild();
      if (rebuilt && rebuilt.questions) options = rebuilt;
    }
    if (options && options.quick) startQuick();
    else startTraining(!!training.reviewOnly, options);
  }

  function openTraining() {
    appState.afterGrade = null;
    appState.notice = "";
    appState.termPopup = null;
    appState.quiz = null;
    appState.quizNext = null;
    appState.training = { phase: "setup", reviewOnly: false };
    setScreen("training");
  }

  function openNamed(screen, label) {
    if (views[screen]) {
      appState.notice = "";
      appState.termPopup = null;
      if (typeof views[screen].open === "function") {
        views[screen].open();
        return;
      }
      setScreen(screen);
      return;
    }
    appState.notice = label + "は、このあとの段階で開く。";
    render();
  }

  function openTerm(name) {
    appState.termPopup = { name: name };
    render();
  }

  function termButton(name) {
    return h("button", {
      type: "button",
      className: "term-inline",
      text: name,
      onClick: function () { openTerm(name); }
    });
  }

  // 英字の用語は、単語の途中には当てない。日本語はそのまま探す
  function termAt(text, name, from) {
    var ascii = /^[\u0020-\u007E]+$/.test(name);
    var start = from || 0;
    while (start <= text.length - name.length) {
      var index = text.indexOf(name, start);
      if (index === -1) return -1;
      if (!ascii) return index;
      var before = index > 0 ? text.charAt(index - 1) : "";
      var after = text.charAt(index + name.length);
      if (!/[A-Za-z0-9]/.test(before) && !/[A-Za-z0-9]/.test(after)) return index;
      start = index + name.length;
    }
    return -1;
  }

  function namesForText(text, extra) {
    var source = text || "";
    var names = (extra || []).slice();
    window.QUESTION_BANK.terms.forEach(function (term) {
      if (!term.name || names.indexOf(term.name) !== -1) return;
      if (termAt(source, term.name, 0) !== -1) names.push(term.name);
    });
    return names.sort(function (a, b) { return b.length - a.length; });
  }

  function appendWithTerms(parent, text, terms) {
    var names = namesForText(text, terms);
    var remaining = text || "";
    while (remaining.length) {
      var foundAt = remaining.length;
      var found = "";
      names.forEach(function (name) {
        var index = termAt(remaining, name, 0);
        if (index !== -1 && index < foundAt) {
          foundAt = index;
          found = name;
        }
      });
      if (!found) {
        parent.appendChild(document.createTextNode(remaining));
        return;
      }
      if (foundAt > 0) parent.appendChild(document.createTextNode(remaining.slice(0, foundAt)));
      parent.appendChild(termButton(found));
      remaining = remaining.slice(foundAt + found.length);
    }
  }

  function codeBlock(code) {
    if (!code) return null;
    var pre = document.createElement("pre");
    pre.className = "code";
    var codeEl = document.createElement("code");
    codeEl.textContent = code;
    pre.appendChild(codeEl);
    return pre;
  }

  function wrongReasonText(question, response) {
    var reasons = question.wrongReasons || {};
    if (Number.isInteger(response.choiceIndex) && reasons[String(response.choiceIndex)]) {
      return reasons[String(response.choiceIndex)];
    }
    if (question.type === "bug_line" && Number.isInteger(response.line) && reasons[String(response.line)]) {
      return reasons[String(response.line)];
    }
    return "";
  }

  function exportSave() {
    var blob = new Blob([JSON.stringify(appState.save, null, 2)], { type: "application/json" });
    var name = "コーディング道場_進捗.json";
    var file = new File([blob], name, { type: "application/json" });
    var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (ios && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: "コーディング道場の進捗" }).catch(function () {});
      return;
    }
    var link = document.createElement("a");
    var url = URL.createObjectURL(blob);
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function importText(text) {
    var data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      appState.notice = "このファイルは進捗データとして読み込めなかった。";
      render();
      return false;
    }
    var parsed = sanitizeSave(data);
    if (!parsed) {
      appState.notice = "このファイルは進捗データとして読み込めなかった。";
      render();
      return false;
    }
    appState.save = parsed;
    rollToday();
    var noStory = !Object.prototype.hasOwnProperty.call(data, "story");
    appState.skipStoryBackup = noStory;
    userPersist();
    appState.skipStoryBackup = false;
    if (noStory) clearStoryBackup();
    appState.notice = "進捗を読み込んだ。";
    render();
    return true;
  }

  function onImportFile(event) {
    var file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      appState.notice = "ファイルが大きすぎて、読み込めなかった(上限 2MB)。";
      render();
      return;
    }
    var reader = new FileReader();
    reader.onload = function () { importText(String(reader.result || "")); };
    reader.onerror = function () {
      appState.notice = "このファイルは進捗データとして読み込めなかった。";
      render();
    };
    reader.readAsText(file, "utf-8");
  }

  function resetSave() {
    if (!window.confirm("進捗をすべて消す。元には戻せない。本当に消す?")) return;
    appState.save = defaultSave();
    appState.save.todayDate = appState.today;
    appState.skipStoryBackup = true;
    userPersist();
    appState.skipStoryBackup = false;
    clearStoryBackup();
    appState.notice = "進捗を消した。";
    render();
  }

  function paintBanner() {
    var banner = document.getElementById("date-banner");
    if (!banner) return;
    document.documentElement.style.setProperty("--barh", appState.shifted ? "34px" : "0px");
    if (appState.shifted) {
      banner.style.display = "block";
      banner.textContent = "日付ずらし中:" + appState.today;
    } else {
      banner.style.display = "none";
      banner.textContent = "";
    }
  }

  var mounted = "";

  function render() {
    paintBanner();
    var app = document.getElementById("app");
    if (!app) return;
    var screen = views[appState.screen] ? appState.screen : "start";
    var view = views[screen];
    window.StudyUI.paintShell(screen);
    // key が同じ間は、画面を作り直さない(対戦は変わった部分だけを自分で書き換える)
    var key = view.key ? screen + ":" + view.key() : "";
    if (key && key === mounted && app.firstChild) {
      if (window.UpdateNotice) window.UpdateNotice.sync();
      return;
    }
    var scrolls = {};
    app.querySelectorAll("[data-scroll]").forEach(function (node) { scrolls[node.getAttribute("data-scroll")] = node.scrollTop; });
    mounted = key;
    app.replaceChildren(view());
    app.querySelectorAll("[data-scroll]").forEach(function (node) {
      var top = scrolls[node.getAttribute("data-scroll")];
      if (top) node.scrollTop = top;
    });
    if (view.after) view.after();
    if (window.UpdateNotice) window.UpdateNotice.sync();
  }

  function questionById(id) {
    return window.QUESTION_BANK.questions.find(function (question) { return question.id === id; }) || null;
  }

  function start() {
    var today = readToday();
    appState.today = today.iso;
    appState.shifted = today.shifted;
    var loaded = loadSave();
    appState.save = loaded.save;
    appState.notice = loaded.notice;
    appState.persistEnabled = loaded.ok;
    rollToday();
    if (loaded.ok) persist();
    var app = document.getElementById("app");
    if (!Array.isArray(window.QUESTION_FILES)) {
      console.warn("問題データ/_一覧.js に QUESTION_FILES がない");
      window.QUESTION_FILES = [];
    }
    window.StudyUI.bindKeys();
    var params = new URLSearchParams(location.search);
    var showTitle = params.get("title") !== "0" && appState.save.settings.showTitle !== false;
    function finishLoad() {
      initFilters();
      if (window.StudyDict) window.StudyDict.prepare(window.QUESTION_BANK, window.SIMPLE_MODE);
    }
    if (showTitle) {
      var names = []
        .concat(Array.isArray(window.QUESTION_FILES) ? window.QUESTION_FILES : [])
        .concat(Array.isArray(window.SIMPLE_MODE_FILES) ? window.SIMPLE_MODE_FILES : []);
      appState.screen = "title";
      appState.title = { ready: false, going: false, loaded: 0, total: names.length };
      render();
      loadAllFiles(function (done, total) {
        if (!appState.title) return;
        appState.title.loaded = done;
        appState.title.total = total;
        if (window.StudyTitle) window.StudyTitle.progress();
      }).then(function () {
        finishLoad();
        if (appState.screen === "title" && appState.title) {
          appState.title.ready = true;
          if (window.StudyTitle) window.StudyTitle.ready();
        } else render();
      });
      return;
    }
    appState.screen = "start";
    appState.notice = "読み込み中";
    render();
    loadAllFiles().then(function () {
      finishLoad();
      appState.notice = "";
      render();
    });
  }

  window.StudyApp = {
    start: start,
    getState: function () { return appState; },
    render: render,
    setScreen: setScreen,
    views: views,
    h: h,
    persist: persist,
    recordAnswer: recordAnswer,
    isDue: isDue,
    addDays: addDays,
    gradeAnswer: gradeAnswer,
    normalizeAnswerText: normalizeAnswerText,
    sanitizeSave: sanitizeSave,
    importText: importText,
    questionById: questionById,
    defaultSave: defaultSave,
    beginQuiz: beginQuiz,
    submitQuiz: submitQuiz,
    chooseAnswer: chooseAnswer,
    retryQuiz: retryQuiz,
    isChoiceQuestion: isChoiceQuestion,
    isTextQuestion: isTextQuestion,
    wrongReasonText: wrongReasonText,
    appendWithTerms: appendWithTerms,
    codeBlock: codeBlock,
    openTerm: openTerm,
    openTraining: openTraining,
    openNamed: openNamed,
    againTraining: againTraining,
    startQuick: startQuick,
    selectableQuestions: selectableQuestions,
    userPersist: userPersist,
    exportSave: exportSave,
    onImportFile: onImportFile,
    resetSave: resetSave,
    loadStatusText: loadStatusText,
    addXp: addXp,
    rankName: rankName,
    RANKS: RANKS,
    TYPE_LABELS: TYPE_LABELS,
    LEVEL_LABELS: LEVEL_LABELS,
    startTraining: startTraining,
    goStart: goStart,
    loadSave: loadSave,
    defaultStory: defaultStory,
    sanitizeStory: sanitizeStory,
    storyBackupKey: STORY_BACKUP_KEY,
    battleCandidates: battleCandidates,
    shuffle: shuffle
  };
})();
