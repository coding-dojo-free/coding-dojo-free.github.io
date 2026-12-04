window.SIMPLE_MODE.add({
  id: "site-meishi",
  title: "店主の名刺カード",
  rank: 1,
  order: 1,
  base: { html: "", css: "body{font-family:sans-serif;margin:16px;}", js: "" },
  steps: [
    {
      id: "site-meishi-01",
      question: {
        id: "site-meishi-01",
        type: "choice",
        level: 1,
        tags: [],
        prompt: "店主の名前を、ページでいちばん大きな題にするタグはどれですか?",
        choices: ["h1 で名前を書く", "p で名前を書く", "h6 で名前を書く", "button で名前を書く"],
        answer: 0,
        explain: "いちばん大きな題は h1 です。p は文章、button は押す部品です。",
        wrongReasons: {
          "1": "p は文章であり、いちばん大きな題ではないからです。",
          "2": "h6 は小さい題であり、いちばん大きな題ではないからです。",
          "3": "button は押す部品であり、題ではないからです。"
        },
        terms: ["見出し"],
        initialIntervalDays: 0
      },
      add: { html: "<h1>田中</h1>", css: "", js: "" },
      finalCheck: {
        prompt: "確認です。名前「田中」を、いちばん大きな題のタグで1行書いてください。",
        accept: ["<h1>田中</h1>"]
      }
    },
    {
      id: "site-meishi-02",
      question: {
        id: "site-meishi-02",
        type: "choice",
        level: 1,
        tags: [],
        prompt: "「炭火酒場の店主です。」という紹介を、文章のまとまりにするタグはどれですか?",
        choices: ["h1 で紹介を書く", "p で紹介を書く", "ul で紹介を書く", "img で紹介を書く"],
        answer: 1,
        explain: "紹介の文章は p で囲みます。題や一覧とは役割が違います。",
        wrongReasons: {
          "0": "h1 は題であり、紹介の文章ではないからです。",
          "2": "ul は一覧であり、一続きの紹介ではないからです。",
          "3": "img は絵であり、文章のまとまりではないからです。"
        },
        terms: ["段落"],
        initialIntervalDays: 0
      },
      add: { html: "<p>炭火酒場の店主です。</p>", css: "", js: "" },
      finalCheck: {
        prompt: "確認です。「炭火酒場の店主です。」を、文章のタグで1行書いてください。",
        accept: ["<p>炭火酒場の店主です。</p>"]
      }
    },
    {
      id: "site-meishi-03",
      question: {
        id: "site-meishi-03",
        type: "choice",
        level: 1,
        tags: [],
        prompt: "写真がまだ無いとき、代わりに置く色付きの四角はどれですか?",
        choices: ["文字色だけを指定する", "見出しの文字を太くする", "幅と高さと背景色の四角", "リンク先だけを書く"],
        answer: 2,
        explain: "見えない絵の代わりは、幅と高さと背景色で四角にします。",
        wrongReasons: {
          "0": "文字色だけでは、四角の形ができないからです。",
          "1": "文字を太くしても、絵の代わりの四角にはならないからです。",
          "3": "リンク先だけでは、色のついた四角は出ないからです。"
        },
        terms: [],
        initialIntervalDays: 0
      },
      add: { html: "<div class=\"photo\"></div>", css: ".photo{width:96px;height:96px;background:#c4a574;}", js: "" }
    },
    {
      id: "site-meishi-04",
      question: {
        id: "site-meishi-04",
        type: "choice",
        level: 1,
        tags: [],
        prompt: "名刺の文字を、茶色に変える指定はどれですか?",
        choices: ["background で文字色を決める", "width で文字色を決める", "margin で文字色を決める", "color で文字色を決める"],
        answer: 3,
        explain: "文字の色は color です。background は後ろの色です。",
        wrongReasons: {
          "0": "background は後ろの色であり、文字の色ではないからです。",
          "1": "width は幅であり、色の指定ではないからです。",
          "2": "margin は外側の余白であり、色ではないからです。"
        },
        terms: ["セレクタ"],
        initialIntervalDays: 0
      },
      add: { html: "", css: "h1,p{color:#5c3317;}", js: "" }
    },
    {
      id: "site-meishi-05",
      question: {
        id: "site-meishi-05",
        type: "choice",
        level: 1,
        tags: [],
        prompt: "写真の代わりの四角の角を、丸くする指定はどれですか?",
        choices: ["border だけで角を丸くする", "border-radius で角を丸くする", "color だけで角を丸くする", "margin だけで角を丸くする"],
        answer: 1,
        explain: "角の丸みは border-radius です。border だけだと枠線になります。",
        wrongReasons: {
          "0": "border は枠線であり、角の丸みではないからです。",
          "2": "color は色であり、角の形ではないからです。",
          "3": "margin は余白であり、角の形ではないからです。"
        },
        terms: [],
        initialIntervalDays: 0
      },
      add: { html: "", css: ".photo{border-radius:16px;}", js: "" },
      finalCheck: {
        prompt: "確認です。class が photo の角を 16px で丸くする CSS を1行で書いてください。",
        accept: [".photo{border-radius:16px;}", ".photo{border-radius:16px}", ".photo { border-radius: 16px; }"]
      }
    },
    {
      id: "site-meishi-06",
      question: {
        id: "site-meishi-06",
        type: "choice",
        level: 1,
        tags: [],
        prompt: "名前と紹介の文字を、まんなかへ寄せる指定はどれですか?",
        choices: ["float で中央に寄せる", "width を 0 にして寄せる", "text-align で中央に寄せる", "height を 0 にして寄せる"],
        answer: 2,
        explain: "文章を中央に寄せるのは text-align です。float は端へ寄せます。",
        wrongReasons: {
          "0": "float は左右の端へ寄せ、中央寄せではないからです。",
          "1": "幅を 0 にすると消え、中央には寄らないからです。",
          "3": "高さを 0 にすると消え、中央には寄らないからです。"
        },
        terms: [],
        initialIntervalDays: 0
      },
      add: { html: "", css: "body{text-align:center;}", js: "" }
    }
  ],
  finalCheckFrom: [0, 1, 4]
});
