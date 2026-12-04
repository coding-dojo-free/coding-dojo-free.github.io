// 無料版の問題。ツール/無料版にまとめる.js が作る。ここは直接直さない。
window.QUESTION_BANK.add({
  "category": "python",
  "categoryName": "Python・API",
  "questions": [
    {
      "id": "py-008",
      "type": "choice",
      "level": 1,
      "tags": [
        "用語"
      ],
      "prompt": "プログラムが止まり、長い Traceback(エラーのたどった道)が出ました。最初に読む場所はどこですか?",
      "choices": [
        "いちばん上の見出しの行",
        "いちばん下のエラーの行",
        "真ん中の、通った道の行",
        "出ている行の数だけ数える"
      ],
      "answer": 1,
      "explain": "エラーの名前と内容は、いちばん下に出ます。その近くに、止まった行があります。",
      "wrongReasons": {
        "0": "下のエラーではなく、上は Traceback の見出しです。",
        "2": "止まった行ではなく、真ん中はそこに至るまでの道です。",
        "3": "エラーの場所ではなく、行の数は原因になりません。"
      },
      "hint": "長い表示の見出しではなく、エラーの名前がまとまっている端を先に見ます。",
      "initialIntervalDays": 0,
      "terms": [
        "Traceback",
        "例外"
      ]
    }
  ],
  "terms": [
    {
      "name": "例外",
      "reading": "れいがい",
      "short": "うまく進めなくなったときに出る知らせ",
      "detail": "KeyError や TypeError のように、名前が付いて止まる。黙って空にすることとは別。",
      "confusedWith": [
        "辞書"
      ],
      "example": "無いキーを読むと、KeyError という例外で止まる。"
    },
    {
      "name": "Traceback",
      "reading": "とれーすばっく",
      "short": "エラーまでの道のりの表示",
      "detail": "一番下の行に、エラーの名前と内容が出る。",
      "confusedWith": [
        "例外"
      ],
      "example": "下から上へ読む。"
    }
  ]
});
window.QUESTION_BANK.add({
  "category": "ai",
  "categoryName": "AI開発用語",
  "questions": [
    {
      "id": "ai-002",
      "type": "choice",
      "level": 1,
      "tags": [
        "用語"
      ],
      "prompt": "予約ボタンの文字だけを直したいです。AIへの頼み方(プロンプト)として近いのはどれですか?",
      "choices": [
        "このボタンの文字だけを、予約する、に変えて",
        "ボタンのあたりを、いい感じに直して",
        "サイト全体を、使いやすく直して",
        "画面を作り直して、文字も変えて"
      ],
      "answer": 0,
      "explain": "直す場所と、変えるあとの文字を一文で言うと、余計な変更が減ります。全体を作り直す必要はありません。",
      "wrongReasons": {
        "1": "変える文字を言う、ではなく、いい感じ、だと色や形まで変わります。",
        "2": "ボタンだけ、ではなく、サイト全体だと関係ない場所まで変わります。",
        "3": "文字だけ、ではなく、作り直すと残したい部分まで変わります。"
      },
      "hint": "変える場所と、変えたあとの文字が、一文で分かる頼み方を選びます。",
      "terms": [
        "プロンプト"
      ],
      "initialIntervalDays": 0
    },
    {
      "id": "nyumon-001",
      "type": "choice",
      "level": 1,
      "tags": [],
      "prompt": "合計を直してほしいファイルが、分かっています。渡し方として近いのはどれですか?",
      "choices": [
        "price.js の合計だけを、税込みにする",
        "場所は不明なので、ファイルを全部直す",
        "昨日のまま続けて、とだけ書く",
        "動いたら教えて、とだけ書く"
      ],
      "answer": 0,
      "explain": "ファイル名と、直す中身を一緒に言うと、探す場所が決まります。全部直して、だけでは、どのファイルかが残りません。",
      "wrongReasons": {
        "1": "ファイルを指定する、ではなく、全部直す、だと場所が決まりません。",
        "2": "今日の直しを書く、ではなく、続けて、だけでは中身が残りません。",
        "3": "直す中身を書く、ではなく、動いたら教えて、では何を変えるかがありません。"
      },
      "hint": "直してほしいファイルの名前と、その中のどの計算かが書いてある頼み方です。",
      "terms": [],
      "initialIntervalDays": 0
    },
    {
      "id": "nyumon-002",
      "type": "choice",
      "level": 1,
      "tags": [],
      "prompt": "直してほしい不具合を伝えます。先に添えるとよいのはどれですか?",
      "choices": [
        "急いでいる、とだけ書く",
        "すでに試したことと、その結果",
        "おかしい、とだけ書く",
        "原因はこの行、と先に決めて書く"
      ],
      "answer": 1,
      "explain": "試したことと結果があると、同じ確認を繰り返さずに済みます。急いで、だけでは、どこが違うかが残りません。",
      "wrongReasons": {
        "0": "試したことではなく、急いで、だけでは手順が増えません。",
        "2": "結果ではなく、おかしい、だけでは、何が起きたかが残りません。",
        "3": "試したことではなく、原因の決めつけは確認になりません。"
      },
      "hint": "頼む前に、自分で何を試してどうなったかを短く残します。",
      "terms": [],
      "initialIntervalDays": 0
    },
    {
      "id": "nyumon-003",
      "type": "choice",
      "level": 1,
      "tags": [],
      "prompt": "赤いエラーの英文が出ました。AIに渡す文として近いのはどれですか?",
      "choices": [
        "エラー、とだけ送る",
        "自分の言葉で、なんとなく短くする",
        "出た英文を、削らずにそのまま貼る",
        "英文は消して、やりたいことだけ書く"
      ],
      "answer": 2,
      "explain": "出た英文をそのまま渡すと、エラーの名前と場所が残ります。自分の短い要約だけだと、止まった行が消えます。",
      "wrongReasons": {
        "0": "全文ではなく、エラー、だけでは名前も場所もありません。",
        "1": "削らずに、ではなく、自分の要約だと元の英文が残りません。",
        "3": "英文を残す、ではなく、消すと原因の行が伝わりません。"
      },
      "hint": "英語のまま長くても、自分で短くする前に、出た文を渡します。",
      "terms": [],
      "initialIntervalDays": 0
    },
    {
      "id": "nyumon-004",
      "type": "choice",
      "level": 1,
      "tags": [],
      "prompt": "AIが直した、と言いました。その次にすることはどれですか?",
      "choices": [
        "画面を見ずに、完了にする",
        "別の機能を、続けて全部頼む",
        "同じ頼みを、そのまま3回繰り返す",
        "同じ操作をして、直ったか自分で見る"
      ],
      "answer": 3,
      "explain": "直した、という言葉だけでは、画面が直ったかは分かりません。頼んだ操作をもう一度して、自分で確かめます。",
      "wrongReasons": {
        "0": "自分で見る、ではなく、見ずに完了にすると直ったかが残りません。",
        "1": "確かめてから、ではなく、次を頼むとどこが直ったかが混ざります。",
        "2": "操作を見る、ではなく、同じ文を繰り返しても結果は増えません。"
      },
      "hint": "相手の完了の言葉のあと、頼んだ操作をもう一度します。",
      "terms": [],
      "initialIntervalDays": 0
    },
    {
      "id": "nyumon-005",
      "type": "choice",
      "level": 1,
      "tags": [],
      "prompt": "直したいことが3つあります。頼み方として近いのはどれですか?",
      "choices": [
        "1つ終わってから、次の1つを頼む",
        "3つを1文に詰め、急いで、と書く",
        "ファイル名だけ並べ、中身は書かない",
        "昨日の続き、とだけ書く"
      ],
      "answer": 0,
      "explain": "1つ終わって結果を見てから次を頼むと、どこが変わったかが分かります。3つを一度に詰めると、どれが直ったかが混ざります。",
      "wrongReasons": {
        "1": "1つずつ、ではなく、3つを1文に詰めるとどれが直ったかが混ざります。",
        "2": "直す中身を書く、ではなく、ファイル名だけでは何を変えるかがありません。",
        "3": "今日の1つを書く、ではなく、昨日の続き、だけでは頼みが残りません。"
      },
      "hint": "一度に全部を詰めず、終わったか見える単位で頼みます。",
      "terms": [],
      "initialIntervalDays": 0
    },
    {
      "id": "nyumon-006",
      "type": "choice",
      "level": 1,
      "tags": [
        "用語"
      ],
      "prompt": "合計の不具合を伝えます。伝わる書き方はどれですか?",
      "choices": [
        "合計が変、とだけ書く",
        "出てほしい額と、出た額を両方書く",
        "たぶん税金、と理由を決めつける",
        "出てほしい額だけ書き、出た額は書かない"
      ],
      "answer": 1,
      "explain": "出てほしい額(期待する結果)と出た額を並べると、いくら違うかが伝わります。変、だけでは、その差が残りません。",
      "wrongReasons": {
        "0": "両方の額ではなく、変、だけではいくら違うかがありません。",
        "2": "額を並べる、ではなく、理由の決めつけは確認になりません。",
        "3": "両方の額ではなく、出てほしい額だけでは差が残りません。"
      },
      "hint": "いくら出てほしくて、いくら出たかを、両方残します。",
      "terms": [
        "期待する結果"
      ],
      "initialIntervalDays": 0
    },
    {
      "id": "nyumon-007",
      "type": "choice",
      "level": 1,
      "tags": [],
      "prompt": "エラーの意味が、自分でも分かりません。最初の行動はどれですか?",
      "choices": [
        "意味が分かるまで、誰にも送らない",
        "意味を想像して、それだけを書く",
        "出た文を貼り、分からないと書く",
        "読めない英語は省き、短い日本語だけ送る"
      ],
      "answer": 2,
      "explain": "出た文と、分からない、を一緒に渡すと、相手がエラーの名前から調べられます。想像だけだと、出た文が残りません。",
      "wrongReasons": {
        "0": "出た文を渡す、ではなく、送らないままだと調べる材料がありません。",
        "1": "出た文ではなく、想像だけだと本当のエラーが残りません。",
        "3": "出た文を残す、ではなく、英語を省くと原因の行が伝わりません。"
      },
      "hint": "意味が分からなくても、出た文は消さずに一緒に渡します。",
      "terms": [],
      "initialIntervalDays": 0
    },
    {
      "id": "nyumon-008",
      "type": "choice",
      "level": 1,
      "tags": [],
      "prompt": "見慣れないエラーの英文が出ました。最初の調べ方はどれですか?",
      "choices": [
        "エラーの単語を1つだけ、日本語にして検索する",
        "出た行番号だけを検索し、英文は入れない",
        "自分のフォルダ名で検索し、エラーの文は入れない",
        "その英文をそのまま検索し、同じ文を探す"
      ],
      "answer": 3,
      "explain": "出た英文をそのまま検索すると、同じエラーの説明に当たりやすいです。単語1つや行番号だけでは、別の説明に当たります。",
      "wrongReasons": {
        "0": "全文ではなく、単語1つを日本語にすると、別の説明に当たります。",
        "1": "英文を残す、ではなく、行番号だけでは同じエラーになりません。",
        "2": "エラーの文を入れる、ではなく、フォルダ名だけでは原因が見えません。"
      },
      "hint": "自分の言葉に変える前に、出た英文をそのまま探します。",
      "terms": [],
      "initialIntervalDays": 0
    },
    {
      "id": "nyumon-009",
      "type": "choice",
      "level": 1,
      "tags": [],
      "prompt": "別の店のメニューを頼み始めます。最初の一文に書くものはどれですか?",
      "choices": [
        "今の店の名前と、今直すファイルだけ",
        "前の店のファイル名も、そのまま残す",
        "いい感じに、とだけ書く",
        "昨日の続き、とだけ書く"
      ],
      "answer": 0,
      "explain": "今の店の名前と、今直すファイルだけを書くと、前の店の話が混ざりません。前のファイル名が残ると、頼んでいない場所まで直されます。",
      "wrongReasons": {
        "1": "今の店だけ、ではなく、前のファイル名が残ると直す場所が混ざります。",
        "2": "直すファイルを書く、ではなく、いい感じに、だけでは場所が決まりません。",
        "3": "今日の店を書く、ではなく、昨日の続き、だけでは頼みが残りません。"
      },
      "hint": "前の店の名前ではなく、今直す店とファイルだけを書きます。",
      "terms": [],
      "initialIntervalDays": 0
    },
    {
      "id": "ai-g026",
      "type": "choice",
      "level": 1,
      "tags": [
        "用語"
      ],
      "prompt": "頼む前に、入力と答えの例をいくつか見せます。このやり方の名前はどれですか?",
      "choices": [
        "フューショット(例を見せる頼み方)",
        "会話の記憶を、空にして頼む",
        "揺れを0にして、毎回同じにする",
        "知識の時点を、今日に変える"
      ],
      "answer": 0,
      "explain": "答えの例を少し見せると、正確さと形の揃いが良くなります。記憶を消したり、揺れを0にしたりする操作ではありません。",
      "wrongReasons": {
        "1": "例を見せる、ではなく、記憶を空にすると例も消えます。",
        "2": "例を見せる、ではなく、揺れを0にしても形の見本にはなりません。",
        "3": "例を見せる、ではなく、知識の時点を動かしても見本は増えません。"
      },
      "hint": "数字の設定ではなく、見本を渡すやり方の名前です。",
      "terms": [
        "フューショット"
      ],
      "source": "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices",
      "code": ""
    },
    {
      "id": "ai-g027",
      "type": "choice",
      "level": 1,
      "tags": [
        "用語"
      ],
      "prompt": "ボタンの文字が写った画像を、AI に読ませたいです。画像について合う説明はどれですか?",
      "choices": [
        "文字しか読めず、画像は送れない",
        "画像は読めるが、画像は作れない",
        "画像を直して、ボタンを描き直せる",
        "音声を新しく作って聞かせる"
      ],
      "answer": 1,
      "explain": "渡した画像の中の文字は読めます。同じ仕組みで、画像を作ったり直したりはできません。",
      "wrongReasons": {
        "0": "送れない、ではなく、画像を渡して中の文字を読ませられます。",
        "2": "読ませる、ではなく、画像を直すことはできません。",
        "3": "画像を読む話で、音声を新しく作る機能ではありません。"
      },
      "hint": "写真を見て文字を読むことと、新しい絵を描くことは別です。",
      "terms": [
        "マルチモーダル"
      ],
      "source": "https://platform.claude.com/docs/en/build-with-claude/vision",
      "code": ""
    },
    {
      "id": "ai-g051",
      "type": "choice",
      "level": 1,
      "tags": [
        "用語"
      ],
      "prompt": "長いメニュー資料を読ませて、質問に答えさせます。資料の使い方はどれですか?",
      "choices": [
        "資料の文を土台にし、場所も示す",
        "資料が無くても、記憶だけで答える",
        "引用は禁止し、要約だけにする",
        "URLだけ書いて、本文は読まない"
      ],
      "answer": 0,
      "explain": "答えの土台は、渡した資料から抜いた文です。どこに書いてあったかを示すと、作り話に気づきやすいです。",
      "wrongReasons": {
        "1": "渡した文が土台、ではなく、記憶だけだと資料に沿いません。",
        "2": "抜いた文を示す、ではなく、要約だけだと元の文が残りません。",
        "3": "本文で確かめる、ではなく、URLだけでは中身が分かりません。"
      },
      "hint": "長い資料では、答えの根拠がどこにあったかを残します。",
      "terms": [
        "グラウンディング"
      ],
      "source": "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations",
      "code": ""
    },
    {
      "id": "ai-g060",
      "type": "predict",
      "level": 1,
      "tags": [],
      "prompt": "メニュー資料に無い質問をしました。無いときは不確かだと書いてよい、と頼んであります。合う返事はどれですか?",
      "choices": [
        "無い料金を、それらしい数字で埋める",
        "指示どおり、分かりません、と書く",
        "開かないURLを、あるように書く",
        "資料の日付を、今日に書き換える"
      ],
      "answer": 1,
      "explain": "分からないと答えてよい、と先に言うと、偽の情報が減ります。資料に無い質問では、数字を作らず不確かだと認めます。",
      "wrongReasons": {
        "0": "認める、ではなく、無い料金を埋めるのは頼んだことと違います。",
        "2": "確かめる、ではなく、開かないURLを本物のように書くのは偽です。",
        "3": "資料に沿う、ではなく、日付を今日にするのは資料と違います。"
      },
      "hint": "資料に書いていないことを、それらしい数字で埋めない返事を選びます。",
      "terms": [
        "グラウンディング",
        "ハルシネーション"
      ],
      "source": "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations",
      "code": ""
    }
  ],
  "terms": [
    {
      "name": "プロンプト",
      "reading": "ぷろんぷと",
      "short": "AIに渡す依頼文",
      "detail": "直してほしい範囲と、守ってほしい条件を書く。長いほど、トークンを使う。",
      "confusedWith": [
        "トークン"
      ],
      "example": "このボタンの文字だけを、予約する、に変えてください。"
    },
    {
      "name": "ハルシネーション",
      "reading": "はるしねーしょん",
      "short": "もっともらしいが事実でない答え",
      "detail": "存在しない関数名や、無いファイルの説明を、自信ありげに出すことがある。",
      "confusedWith": [
        "プロンプト"
      ],
      "example": "聞いたことのない関数なら、ドキュメントで確かめる。"
    },
    {
      "name": "フューショット",
      "reading": "ふゅーしょっと",
      "short": "例を見せて形を揃える",
      "detail": "頼む前に、入力と答えの例をいくつか見せるやり方。公式では few-shot や multishot と呼ばれ、正確さと形の揃いが良くなる。",
      "confusedWith": [
        "プロンプト"
      ],
      "example": "良い口コミと悪い口コミの例を2つ見せてから、新しい口コミを同じ形で分類させる。"
    },
    {
      "name": "マルチモーダル",
      "reading": "まるちもーだる",
      "short": "画像も読めること",
      "detail": "文字だけでなく、画像の内容も読めるモデルの使い方。公式では、画像の理解はできるが、画像を作ったり編集したりはできない。",
      "confusedWith": [
        "モデル"
      ],
      "example": "画面のスクリーンショットを渡し、ボタンの文字を読み取らせる。"
    },
    {
      "name": "グラウンディング",
      "reading": "ぐらうんでぃんぐ",
      "short": "資料の文に沿って答える",
      "detail": "渡した資料から、そのままの文を先に抜いて答えの土台にするやり方。公式では、引用と出典で主張を確かめる。",
      "confusedWith": [
        "ハルシネーション"
      ],
      "example": "長いマニュアルでは、先に該当する文を抜き、その文に沿って答える。"
    }
  ]
});
window.QUESTION_BANK.add({
  "category": "aitool",
  "categoryName": "AIツールの使いこなし",
  "questions": [
    {
      "id": "aitool-g009",
      "type": "choice",
      "level": 1,
      "tags": [],
      "prompt": "AI が、頼んでいないファイルまで直し始めました。まずすることはどれですか?",
      "code": "",
      "choices": [
        "終わるまで待ち、変更を全部残す",
        "Esc で止め、頼み方をやり直す",
        "確認を飛ばす起動に切り替える",
        "拒否のルールを全部消して続ける"
      ],
      "answer": 1,
      "explain": "方向がずれたら、その場で Esc を押して止めます。2回直してもずれるときは、会話を空にして頼み直します。",
      "wrongReasons": {
        "0": "止めてやり直す、ではなく、待つと頼んでいない変更が残ります。",
        "2": "止めずに、確認を飛ばす起動にしても、直す方向は変わりません。",
        "3": "止める、ではなく、拒否を消すと止めたかった操作まで通ります。"
      },
      "hint": "ずれている作業は、最後まで待たずに止められます。",
      "terms": [
        "/clear"
      ],
      "source": "https://code.claude.com/docs/en/best-practices"
    },
    {
      "id": "aitool-g034",
      "type": "choice",
      "level": 1,
      "tags": [
        "エラー"
      ],
      "prompt": "画面に出たエラーを、AI にそのまま見せたいです。渡し方はどれですか?",
      "code": "",
      "choices": [
        "エラー文を短く要約して伝える",
        "コピーした画像を、Ctrl+V で貼る",
        "画像は送れないので番号だけ書く",
        "会話の要約で、画像を短くする"
      ],
      "answer": 1,
      "explain": "コピーした画像は、そのまま貼れます。iTerm2 は Cmd+V、Windows は Alt+V です。",
      "wrongReasons": {
        "0": "画像を貼る、ではなく、自分の要約だと画面の文字そのものが残りません。",
        "2": "画像は貼れる、ではなく、番号だけでは画面のどこかが伝わりません。",
        "3": "画像を貼る、ではなく、会話の要約はクリップボードの画像を貼りません。"
      },
      "hint": "自分の言葉に短くする前に、画面の画像を渡せます。",
      "terms": [],
      "source": "https://code.claude.com/docs/en/interactive-mode"
    }
  ],
  "terms": [
    {
      "name": "/clear",
      "reading": "くりあ",
      "short": "会話を空にして新しい作業にする命令",
      "detail": "別の作業に移るとき、会話を空にする。前の会話は /resume で開ける。",
      "confusedWith": [
        "/compact"
      ],
      "example": "/clear のあと、新しい頼みを書く。"
    }
  ]
});
window.QUESTION_BANK.add({
  "category": "debug",
  "categoryName": "テスト・デバッグ",
  "questions": [
    {
      "id": "debug-g003",
      "type": "choice",
      "level": 2,
      "tags": [
        "エラー",
        "用語"
      ],
      "prompt": "Console に次のエラーが出ました。まず開く行はどれですか?",
      "code": "TypeError: menu is not a function\n    at loadMenu (app.js:12:5)\n    at start (app.js:40:3)\n    at vendor.js:2:1",
      "choices": [
        "上にある自分のファイル、app.js:12:5",
        "一番下の vendor.js から読む",
        "行番号が大きい app.js:40:3",
        "スタックを消して、ファイルの1行目から読む"
      ],
      "answer": 0,
      "explain": "TypeError は、関数として呼べなかった、という意味です。履歴は新しい呼び出しが上なので、上にある自分のファイルを開きます。",
      "wrongReasons": {
        "1": "下の行は、その前の呼び出し。まず見るのは上にある自分のファイル。",
        "2": "行番号の大きさではなく、並びの上が新しい。",
        "3": "スタックは、開く場所を示す履歴。消すと、どこで止まったかが分からない。"
      },
      "terms": [
        "スタックトレース",
        "Consoleタブ"
      ],
      "source": "https://developer.chrome.com/docs/devtools/console/reference"
    },
    {
      "id": "debug-g004",
      "type": "choice",
      "level": 2,
      "tags": [],
      "prompt": "ボタンを押しても画面が変わりません。通信が送られたか、何番が返ったかを見る場所はどれですか?",
      "code": "",
      "choices": [
        "Console にログを足して中身を読む",
        "Elements でボタンの色だけを見る",
        "Application で保存を全部消す",
        "Network で通信と番号を見る"
      ],
      "answer": 3,
      "explain": "Network は、通信が送られたかと、返ってきた HTTP の番号を見る場所。Status がその番号。",
      "wrongReasons": {
        "0": "console.log は自分が出した値。通信が届いたかは Network。",
        "1": "Elements はページの中身。送った通信の番号は出ない。",
        "2": "保存データを消しても、通信が送られたかは分からない。"
      },
      "terms": [
        "Networkタブ"
      ],
      "source": "https://developer.chrome.com/docs/devtools/network"
    },
    {
      "id": "debug-g005",
      "type": "choice",
      "level": 2,
      "tags": [
        "エラー"
      ],
      "prompt": "Console に Failed to fetch と出ました。先に疑うことはどれですか?",
      "code": "",
      "choices": [
        "合計の計算式の、足し算の書き方",
        "サーバーが動いているかと、リクエストの URL",
        "for の i が 0 から始まること",
        "console.log を return の後ろへ移すこと"
      ],
      "answer": 1,
      "explain": "Failed to fetch は、通信が届かなかった、という意味です。サーバーが動いているかと、開いた URL を先に見ます。",
      "wrongReasons": {
        "0": "足し算の書き方ではなく、通信が届いていない文だからです。",
        "2": "数の始まりではなく、この文言とは別の話だからです。",
        "3": "ログの位置を変えても、届かない通信は届かないからです。"
      },
      "terms": [
        "切り分け",
        "Consoleタブ"
      ],
      "source": "https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch"
    },
    {
      "id": "debug-g006",
      "type": "choice",
      "level": 3,
      "tags": [
        "コードレビュー"
      ],
      "prompt": "合計がずれます。どこでずれたかを探すログの置き方はどれですか?",
      "code": "",
      "choices": [
        "return の後ろに、console.log を1つ書く",
        "ループの前だけ出して、計算のあとは見ない",
        "計算の前と後で sum を出し、どこで変わったかを見る",
        "ログは出さず、関数を最初から書き直す"
      ],
      "answer": 2,
      "explain": "計算の前と後の値を出すと、ずれた区間が分かる。return の後ろのログは実行されない。",
      "wrongReasons": {
        "0": "return の後ろは実行されない。ずれた場所は見えない。",
        "1": "前だけだと、計算のあとでずれたのかが残らない。",
        "3": "書き直す前に、前と後の値で区間を決める。"
      },
      "terms": [
        "切り分け",
        "Consoleタブ"
      ],
      "source": "https://developer.mozilla.org/en-US/docs/Web/API/console/log_static"
    },
    {
      "id": "debug-g007",
      "type": "choice",
      "level": 3,
      "tags": [],
      "prompt": "200行の script のどこかで合計が壊れました。次にやることはどれですか?",
      "code": "",
      "choices": [
        "半分をコメントアウトして、壊れるのがどちらかを見る",
        "200行を上から、コメントを付けずに全部読む",
        "ファイルを消して、空の script にする",
        "Network の一覧を消して、もう一度押す"
      ],
      "answer": 0,
      "explain": "半分を止めて、まだ壊れる側へ進むと、読む範囲が狭まる。一度に200行を追わなくて済む。",
      "wrongReasons": {
        "1": "全部読んでからでは、範囲が狭まらない。",
        "2": "ファイルを空にすると、動いていた部分まで無くなる。",
        "3": "通信の一覧を消しても、script のどの行が壊れたかは分からない。"
      },
      "terms": [
        "切り分け"
      ],
      "source": "https://developer.chrome.com/docs/devtools/console"
    },
    {
      "id": "debug-g008",
      "type": "choice",
      "level": 3,
      "tags": [
        "コードレビュー"
      ],
      "prompt": "AI に「動かない」とだけ送りました。直しに必要な材料はどれですか?",
      "code": "",
      "choices": [
        "動かない、の一言を、3回繰り返す",
        "期待する画面の色だけを書く",
        "関係するファイルを、見ずに全部書き直させる",
        "期待する結果、実際の結果、再現手順、エラー全文をそろえる"
      ],
      "answer": 3,
      "explain": "期待と実際、再現の手順、エラー全文がそろうと、どこが違うかが伝わる。一言だと、何が違うかが残らない。",
      "wrongReasons": {
        "0": "同じ一言を繰り返しても、手順もエラーも増えない。",
        "1": "色だけでは、合計が違うのか、エラーなのかが分からない。",
        "2": "材料が無いまま全部書き直すと、直ったかの確認もできない。"
      },
      "terms": [
        "期待する結果",
        "再現手順"
      ],
      "source": "https://developer.chrome.com/docs/devtools/console"
    },
    {
      "id": "debug-g009",
      "type": "choice",
      "level": 1,
      "tags": [
        "用語"
      ],
      "prompt": "店のサイトの不具合を伝えます。再現手順(もう一度同じ状態にする手順)として使えるのはどれですか?",
      "code": "",
      "choices": [
        "ときどき壊れる、とだけ書く",
        "操作を番号で書き、毎回かも書く",
        "エラーの単語を、1つだけ書く",
        "直したいファイル名だけを書く"
      ],
      "answer": 1,
      "explain": "番号の操作と、毎回起きるかどうかがあると、相手が同じ状態を作れます。単語やファイル名だけでは、どの操作かが残りません。",
      "wrongReasons": {
        "0": "操作の番号ではなく、ときどき、だけでは何をすると起きるかがありません。",
        "2": "操作の順ではなく、エラーの単語だけでは画面までの手順がありません。",
        "3": "操作の順ではなく、ファイル名だけではどの操作で壊れるかがありません。"
      },
      "hint": "相手が、同じボタンを同じ順で押せる書き方を選びます。",
      "terms": [
        "再現手順"
      ],
      "source": "https://developer.chrome.com/docs/devtools/console"
    },
    {
      "id": "debug-g010",
      "type": "predict",
      "level": 1,
      "tags": [],
      "prompt": "total(-1) を実行したとき、Console に出るものはどれですか?",
      "code": "function total(n) {\n  if (n < 0) {\n    return 0\n    console.log(\"after\")\n  }\n  console.log(\"ok\", n)\n  return n\n}",
      "choices": [
        "after",
        "ok -1",
        "何も出ない",
        "after と ok -1 の両方"
      ],
      "answer": 2,
      "explain": "return の後ろは実行されません。0 未満のときは 0 を返して終わり、ログは出ません。",
      "wrongReasons": {
        "0": "after は戻ったあとの行であり、そこまでは進まないからです。",
        "1": "ok の行ではなく、0 未満ではその前に戻るからです。",
        "3": "どちらのログでもなく、戻った時点で終わるからです。"
      },
      "terms": [
        "Consoleタブ"
      ],
      "source": "https://developer.mozilla.org/en-US/docs/Web/API/console/log_static"
    },
    {
      "id": "debug-g011",
      "type": "predict",
      "level": 2,
      "tags": [],
      "prompt": "このループの中のブレークポイントで、3回目に止まったときの i はいくつですか?",
      "code": "for (let i = 0; i < 3; i++) {\n  debugger\n}",
      "choices": [
        "2",
        "3",
        "1",
        "0"
      ],
      "answer": 0,
      "explain": "i は 0、1、2 の順で進む。3回目に止まったときは 2。",
      "wrongReasons": {
        "1": "3 は、ループが回った回数。i の値は 0 から数えて 2。",
        "2": "1 は2回目に止まったときの i。",
        "3": "0 は1回目に止まったときの i。"
      },
      "terms": [
        "ブレークポイント"
      ],
      "source": "https://developer.chrome.com/docs/devtools/javascript/breakpoints"
    },
    {
      "id": "debug-g012",
      "type": "predict",
      "level": 3,
      "tags": [],
      "prompt": "このあとの order.count はいくつですか? このPCの node では、出した瞬間の表示は { count: 1 } で、その後の count は 5 でした。",
      "code": "const order = { count: 1 }\nconsole.log(order)\norder.count = 5",
      "choices": [
        "1 のまま。ログがコピーを作る",
        "代入はエラーになり、count は消える",
        "0 になる",
        "5。ログに渡したのも同じ order"
      ],
      "answer": 3,
      "explain": "console.log(order) は、そのオブジェクト自体を渡している。そのあと count を 5 にすると、同じオブジェクトの count は 5。",
      "wrongReasons": {
        "0": "この実行では、あとの count は 5 だった。出した瞬間の表示とは別。",
        "1": "代入はエラーにならなかった。",
        "2": "0 にはならない。代入した 5 が残る。"
      },
      "terms": [],
      "source": "https://developer.mozilla.org/en-US/docs/Web/API/console/log_static"
    },
    {
      "id": "debug-g013",
      "type": "next_step",
      "level": 2,
      "tags": [
        "エラー"
      ],
      "prompt": "Networkタブで menu.json が 404 です。このPCのサーバーでも、無い URL は 404 でした。次の一手はどれですか?",
      "code": "menu.json  404",
      "choices": [
        "404 の行を消して、通信が無かったことにする",
        "リクエストの URL と、実際のファイルの場所を比べる",
        "Console のログを、return の後ろへ移す",
        "Application の保存データを全部消す"
      ],
      "answer": 1,
      "explain": "404 は、その URL にファイルが無かったときの番号。リクエストの URL と、置いてある場所を比べる。",
      "wrongReasons": {
        "0": "行を消しても、ファイルの場所は直らない。",
        "2": "ログの位置は、404 の URL とは別。",
        "3": "保存データを消しても、menu.json の場所は分からない。"
      },
      "terms": [
        "Networkタブ"
      ],
      "source": "https://developer.chrome.com/docs/devtools/network"
    },
    {
      "id": "debug-g014",
      "type": "next_step",
      "level": 3,
      "tags": [
        "エラー"
      ],
      "prompt": "AI が「直しました」と言いました。次の一手はどれですか?",
      "code": "",
      "choices": [
        "再現手順をもう一度なぞり、期待する結果になるか自分で確かめる",
        "直した、の返事だけを見て、操作はしない",
        "同じ不具合の報告を、手順を書かずに送り直す",
        "Console を閉じ、エラーが出ない画面にする"
      ],
      "answer": 0,
      "explain": "直ったかは、同じ再現手順でもう一度確かめる。期待する結果と、実際の結果を比べる。",
      "wrongReasons": {
        "1": "返事だけでは、画面が期待どおりかは分からない。",
        "2": "確かめずに送り直しても、直ったかは残らない。",
        "3": "Console を閉じると、残っているエラーが見えなくなる。"
      },
      "terms": [
        "再現手順",
        "期待する結果"
      ],
      "source": "https://developer.chrome.com/docs/devtools/console"
    },
    {
      "id": "debug-g015",
      "type": "next_step",
      "level": 2,
      "tags": [
        "エラー"
      ],
      "prompt": "Console に赤いエラーが3つ、上から順に出ています。次の一手はどれですか?",
      "code": "",
      "choices": [
        "一番下のエラーから直す",
        "3つを同時に、別々の人へ送る",
        "一番最初に出たエラーから見る",
        "エラーを全部消して、画面だけ見る"
      ],
      "answer": 2,
      "explain": "まず最初に出たエラーから見る。あとのエラーは、その巻き添えのことがある。",
      "wrongReasons": {
        "0": "下のエラーは、最初のエラーのあとで出ている。",
        "1": "同時にばらすと、どれが最初かがぼやける。",
        "3": "消すと、最初の文言が残らない。"
      },
      "terms": [
        "Consoleタブ",
        "切り分け"
      ],
      "source": "https://developer.chrome.com/docs/devtools/console/reference"
    },
    {
      "id": "debug-g016",
      "type": "bug_line",
      "level": 2,
      "tags": [
        "コードレビュー"
      ],
      "prompt": "合計を出す関数です。実行されず、Console に何も出ない行はどれですか?",
      "code": "function total(prices) {\n  let sum = 0\n  for (const n of prices) sum += n\n  return sum\n  console.log(sum)\n  return 0\n}",
      "answer": 4,
      "explain": "return を通ると、その関数はそこで終わる。後ろの console.log は実行されない。",
      "wrongReasons": {
        "0": "関数の始まり。ログの位置ではない。",
        "1": "合計の初期値。この行は実行される。",
        "2": "足し算の行。return より前なので実行される。",
        "3": "ここで関数が終わる。ログはこの後ろ。",
        "5": "この return も、前の return の後ろなので実行されない。何も出ない原因のログは前の行。",
        "6": "関数の終わり。実行されないログは console.log の行。"
      },
      "terms": [
        "Consoleタブ"
      ],
      "source": "https://developer.mozilla.org/en-US/docs/Web/API/console/log_static"
    },
    {
      "id": "debug-g017",
      "type": "bug_line",
      "level": 3,
      "tags": [
        "コードレビュー"
      ],
      "prompt": "公開前のコードです。お客さんの電話番号がログに残る行はどれですか?",
      "code": "function sendReceipt(customerPhone) {\n  const total = 800\n  console.log(\"receipt\", total)\n  console.log(customerPhone)\n  return total\n}",
      "answer": 3,
      "explain": "customerPhone を console.log すると、お客さんの電話番号が Console に残る。公開前に、そのログは外す。",
      "wrongReasons": {
        "0": "関数の始まり。電話番号は出していない。",
        "1": "合計の金額。お客さんの電話番号ではない。",
        "2": "合計を出している行。電話番号は次の行。",
        "4": "合計を返している行。ログには出していない。",
        "5": "関数の終わり。電話番号を出しているのは console.log の行。"
      },
      "terms": [
        "Consoleタブ"
      ],
      "source": "https://developer.chrome.com/docs/devtools/console"
    },
    {
      "id": "debug-g018",
      "type": "bug_line",
      "level": 3,
      "tags": [
        "エラー",
        "コードレビュー"
      ],
      "prompt": "壊れた JSON を読んでも、エラーが見えません。握りつぶしている行はどれですか?",
      "code": "function loadTotal() {\n  try {\n    return JSON.parse(\"{\")\n  } catch (e) {}\n  return 0\n}",
      "answer": 3,
      "explain": "空の catch は、起きたエラーを捨てる。この実行では 0 が返り、エラーの文言は残らなかった。",
      "wrongReasons": {
        "0": "関数の始まり。エラーを捨てている場所ではない。",
        "1": "try の始まり。捨てているのは catch。",
        "2": "壊れた JSON を読もうとする行。エラーが見えない原因は catch。",
        "4": "エラーのあとに 0 を返している行。文言を消したのは catch。",
        "5": "関数の終わり。空なのは catch の行。"
      },
      "terms": [
        "Consoleタブ",
        "切り分け"
      ],
      "source": "https://developer.mozilla.org/en-US/docs/Web/API/console/log_static"
    },
    {
      "id": "debug-g019",
      "type": "fill",
      "level": 1,
      "tags": [],
      "prompt": "エラーとして出すメソッドです。空いているところを書いてください。",
      "code": "console.____(\"menu missing\")",
      "accept": [
        "error"
      ],
      "explain": "console.error は、エラーのレベルでメッセージを出す。多くの画面では赤く、呼び出しの履歴も付く。",
      "wrongReasons": {},
      "terms": [
        "Consoleタブ"
      ],
      "source": "https://developer.mozilla.org/en-US/docs/Web/API/console/error_static"
    },
    {
      "id": "debug-g020",
      "type": "fill",
      "level": 2,
      "tags": [],
      "prompt": "開発者ツールが開いていれば、その行で実行を止める1語です。空いているところを書いてください。",
      "code": "for (let i = 0; i < 3; i++) {\n  ____\n}",
      "accept": [
        "debugger"
      ],
      "explain": "debugger は、開いている開発者ツールのブレークポイントのように止める。ツールが無ければ、その行は何もしない。",
      "wrongReasons": {},
      "terms": [
        "ブレークポイント"
      ],
      "source": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/debugger"
    },
    {
      "id": "debug-g021",
      "type": "order",
      "level": 2,
      "tags": [],
      "prompt": "ボタンを押すと合計がおかしいときの調べ方です。行う順にタップし、やってはいけない行は残してください。",
      "code": "",
      "lines": [
        "同じ操作でもう一度起こす",
        "Console の赤いエラーを見る",
        "スタックの上にある自分のファイルを開く",
        "変わる値を console.log で見る",
        "直したあと、同じ操作で確かめる"
      ],
      "distractors": [
        "すぐ AI に、全部書き直させる"
      ],
      "explain": "まず同じ操作で起こし、Console とスタックで場所を見る。値を確かめて直し、同じ操作でもう一度見る。",
      "wrongReasons": {
        "すぐ AI に、全部書き直させる": "材料が無いまま全部書き直すと、どこが違ったのかが残らない。"
      },
      "terms": [
        "再現手順",
        "スタックトレース",
        "Consoleタブ"
      ],
      "source": "https://developer.chrome.com/docs/devtools/console/reference"
    },
    {
      "id": "debug-g022",
      "type": "order",
      "level": 3,
      "tags": [],
      "prompt": "昨日まで動いていた合計が、今日は違うときの絞り方です。行う順にタップし、やってはいけない行は残してください。",
      "code": "",
      "lines": [
        "git log で、動いていた時点の commit を探す",
        "その版で、まだ動くか確かめる",
        "間の commit を半分ずつ試す",
        "原因の commit の差分を読む"
      ],
      "distractors": [
        "全部の commit を、1つずつ見る"
      ],
      "explain": "動いていた commit を探し、その版で確かめる。間を半分ずつ試すと、原因の差分に早く着く。",
      "wrongReasons": {
        "全部の commit を、1つずつ見る": "1つずつ全部見ると、半分ずつ狭めるより遠回りになる。"
      },
      "terms": [
        "切り分け"
      ],
      "source": "https://developer.chrome.com/docs/devtools/console"
    },
    {
      "id": "debug-g024",
      "type": "match",
      "level": 1,
      "tags": [
        "用語"
      ],
      "prompt": "店の合計が違う不具合を報告します。項目と、その例を組にしてください。",
      "code": "",
      "pairs": [
        [
          "期待する結果",
          "合計が 1600 円と出る"
        ],
        [
          "実際の結果",
          "合計が 800 円と出た"
        ],
        [
          "再現手順",
          "1. メニューを開く 2. 刺身を2つ入れる。毎回起きる"
        ],
        [
          "環境",
          "Chrome で、ページを開いている"
        ]
      ],
      "explain": "出てほしい結果と、実際の結果は分けます。操作の順と、使っているブラウザも一緒に伝えます。",
      "hint": "出てほしい金額と、実際に出た金額は、別の項目です。",
      "wrongReasons": {},
      "terms": [
        "期待する結果",
        "再現手順"
      ],
      "source": "https://developer.chrome.com/docs/devtools/console"
    },
    {
      "id": "debug-g025",
      "type": "term_request",
      "level": 2,
      "tags": [
        "用語"
      ],
      "prompt": "合計が直らない不具合を、AI に伝える文を書いてください。「再現手順」と「エラー全文」の両方を含めてください。",
      "code": "",
      "keywords": [
        "再現手順",
        "エラー全文"
      ],
      "example": "再現手順は、メニューを開いて合計を押すことです。エラー全文は TypeError: Failed to fetch です。",
      "explain": "再現手順で同じ操作を伝え、エラー全文で Console の文言を渡す。一言より、違いが残る。",
      "wrongReasons": {},
      "terms": [
        "再現手順",
        "期待する結果"
      ],
      "source": "https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch"
    },
    {
      "id": "debug-g028",
      "type": "choice",
      "level": 2,
      "tags": [],
      "prompt": "直したファイルが、再訪問だと古いキャッシュから読まれます。Network の Disable cache は何をしますか?",
      "code": "",
      "choices": [
        "キャッシュを使わず初めてに近くする",
        "サーバー上のファイルを消す",
        "ページ移動のあともログを残す",
        "画面の幅だけを 375 にする"
      ],
      "answer": 0,
      "explain": "Disable cache をオンにすると、開発者ツールはブラウザのキャッシュを使わない。再訪問でキャッシュから読む状態ではなく、初めて来た人に近くなる。",
      "wrongReasons": {
        "1": "サーバーのファイルは消えない。読み込みにキャッシュを使わない。",
        "2": "ページ移動のあとにログを残すのは、Console の Preserve log。",
        "3": "画面幅を変えるのはデバイスツールバー。キャッシュの指定ではない。"
      },
      "terms": [
        "Networkタブ",
        "ハードリロード"
      ],
      "source": "https://developer.chrome.com/docs/devtools/network/reference"
    },
    {
      "id": "debug-g029",
      "type": "choice",
      "level": 2,
      "tags": [
        "用語"
      ],
      "prompt": "localStorage に残った注文名を見たり消したりする場所はどれですか?",
      "code": "",
      "choices": [
        "Console の赤いエラーの一覧",
        "Network の Status の列",
        "Elements の Styles の欄",
        "Application の保存データの欄"
      ],
      "answer": 3,
      "explain": "localStorage は、Application の Storage から Local Storage を開いて見る。キーと値を消すこともできる。",
      "wrongReasons": {
        "0": "Console はログとエラー。保存したキーの一覧ではない。",
        "1": "Network は通信と番号。保存データの中身は出ない。",
        "2": "Styles は当たっている CSS。localStorage の値ではない。"
      },
      "terms": [
        "Applicationタブ"
      ],
      "source": "https://developer.chrome.com/docs/devtools/storage/localstorage"
    },
    {
      "id": "debug-g030",
      "type": "choice",
      "level": 2,
      "tags": [
        "エラー"
      ],
      "prompt": "送信ボタンで別のページへ移ると、Console のエラーが消えて読めません。次のどれをオンにしますか?",
      "code": "",
      "choices": [
        "キャッシュを使わない指定を入れる",
        "ページが移ってもログを残す",
        "API の通信だけに絞って見る",
        "関数の中には入らずに進む"
      ],
      "answer": 1,
      "explain": "初期状態では、新しいページを読むと Console は消える。Preserve log をオンにすると、ページが移ってもメッセージが残る。",
      "wrongReasons": {
        "0": "Disable cache はキャッシュを使わない指定。消えたログは戻らない。",
        "2": "Fetch/XHR は通信の絞り込み。Console のメッセージは残さない。",
        "3": "Step over は、止めたあとの進み方。ページ移動で消えるログとは別。"
      },
      "terms": [
        "Consoleタブ"
      ],
      "source": "https://developer.chrome.com/docs/devtools/console/reference"
    },
    {
      "id": "debug-g031",
      "type": "choice",
      "level": 3,
      "tags": [
        "コードレビュー"
      ],
      "prompt": "合計の関数の中で値がずれています。ブレークポイントで、その関数を呼ぶ行に止まりました。次はどれですか?",
      "code": "",
      "choices": [
        "Step over で、関数の中を見ずに次の行へ進む",
        "Resume で、次のブレークポイントまで飛ばす",
        "Step into で、その関数の中に入る",
        "Step out で、呼び出し元へすぐ戻る"
      ],
      "answer": 2,
      "explain": "怪しい関数の呼び出しで止まっているなら、Step into でその中に入る。関係ない関数なら、Step over で中に入らず実行する。",
      "wrongReasons": {
        "0": "Step over は、その関数の中を1行ずつ見ない。中が怪しいときは入る。",
        "1": "Resume は次のブレークポイントまで進む。中の行は見ない。",
        "3": "Step out は、いまの関数の残りを実行して呼び出し元へ戻る。これから入る場面ではない。"
      },
      "terms": [
        "ステップ実行",
        "ブレークポイント"
      ],
      "source": "https://developer.chrome.com/docs/devtools/javascript/reference"
    },
    {
      "id": "debug-g032",
      "type": "choice",
      "level": 3,
      "tags": [],
      "prompt": "スマホでだけ崩れ、広い画面では再現しません。次の判断はどれですか?",
      "code": "",
      "choices": [
        "幅を変えて試し、出なければ実機で見る",
        "幅は変えず、ログだけを消す",
        "古い見た目のままにする",
        "画面の幅ではなく、処理の中に入る"
      ],
      "answer": 0,
      "explain": "デバイスツールバーは、ページの幅や高さを変えて見る。幅を変えても出ない不具合は、実機で同じ操作をもう一度見る。",
      "wrongReasons": {
        "1": "ログを消しても、狭い幅での崩れは再現しない。",
        "2": "キャッシュを残すと、直した CSS が見えないことがある。幅の再現とは別。",
        "3": "Step into は JavaScript の進み方。画面幅は変わらない。"
      },
      "terms": [
        "デバイスツールバー",
        "再現手順"
      ],
      "source": "https://developer.chrome.com/docs/devtools/device-mode"
    },
    {
      "id": "debug-g033",
      "type": "choice",
      "level": 3,
      "tags": [
        "コードレビュー"
      ],
      "prompt": "お客さんの画面では再現するのに、自分のPCでは再現しません。次の判断はどれですか?",
      "code": "",
      "choices": [
        "再現しないので直さなくてよい",
        "OS を入れ直してから頼む",
        "見ずに、関係するファイルを全部書く",
        "条件を1つずつそろえて見る"
      ],
      "answer": 3,
      "explain": "自分の画面と違う条件を、1つずつそろえると、どの違いで出るかが残る。全部を一度に変えると、どれが原因かがぼやける。",
      "wrongReasons": {
        "0": "再現しないことだけでは、お客さんの画面が直ったかは分からない。",
        "1": "OS の入れ直しは、条件を1つずつ見る前の手段ではない。",
        "2": "違いが分からないまま全部書き直すと、直ったかの確認ができない。"
      },
      "terms": [
        "再現手順",
        "切り分け"
      ],
      "source": "https://developer.chrome.com/docs/devtools/console/reference"
    },
    {
      "id": "debug-g034",
      "type": "choice",
      "level": 1,
      "tags": [],
      "prompt": "Network に画像や CSS も並んで、API の通信が探しにくいです。絞る操作はどれですか?",
      "code": "",
      "choices": [
        "Status の列を隠す",
        "Fetch/XHR だけに絞る",
        "Preserve log をオフにする",
        "Time が長い行を消す"
      ],
      "answer": 1,
      "explain": "Fetch/XHR を選ぶと、その種類の通信だけが残ります。JS や CSS や画像は、その絞り込みでは隠れます。",
      "wrongReasons": {
        "0": "種類は減らず、列が見えなくなるだけだからです。",
        "2": "一覧を残す設定であり、種類では絞れないからです。",
        "3": "時間で消すと、失敗した通信まで隠れることがあるからです。"
      },
      "terms": [
        "Networkタブ"
      ],
      "source": "https://developer.chrome.com/docs/devtools/network/reference"
    },
    {
      "id": "debug-g035",
      "type": "predict",
      "level": 1,
      "tags": [],
      "prompt": "この配列を console.table で出すと、データの行は何行ですか?",
      "code": "const rows = [\n  { name: \"刺身\", price: 800 },\n  { name: \"焼き魚\", price: 900 },\n  { name: \"焼き鳥\", price: 600 }\n]\nconsole.table(rows)",
      "choices": [
        "見出しだけで、データは出ない",
        "2行",
        "3行",
        "4行"
      ],
      "answer": 2,
      "explain": "配列の要素は、1件につき1行になります。この3件なら、見出しの下に3行出ます。",
      "wrongReasons": {
        "0": "見出しだけではなく、3件が行になって出るからです。",
        "1": "2行だと、3件目の焼き鳥が無いからです。",
        "3": "4行だと、配列に無い要素まで数えているからです。"
      },
      "terms": [
        "Consoleタブ"
      ],
      "source": "https://developer.mozilla.org/en-US/docs/Web/API/console/table_static"
    },
    {
      "id": "debug-g036",
      "type": "predict",
      "level": 2,
      "tags": [],
      "prompt": "条件 i === 99 のブレークポイントで止まったとき、items[i] はいくつですか?",
      "code": "const items = []\nfor (let i = 0; i < 100; i++) items.push(i * 10)\n// 条件 i === 99 で止まる",
      "choices": [
        "990",
        "99",
        "100",
        "9"
      ],
      "answer": 0,
      "explain": "i が 99 のとき、この配列の値は i * 10。99 * 10 は 990。",
      "wrongReasons": {
        "1": "99 は添字。値は 10 倍した 990。",
        "2": "100 は配列の個数。止まったときの i は 99。",
        "3": "9 は、99 の十の位。この式の値ではない。"
      },
      "terms": [
        "ブレークポイント"
      ],
      "source": "https://developer.chrome.com/docs/devtools/javascript/breakpoints"
    },
    {
      "id": "debug-g037",
      "type": "predict",
      "level": 3,
      "tags": [
        "エラー"
      ],
      "prompt": "同じ注文の通信が2行あります。失敗の文言を読むのはどれですか?",
      "code": "OPTIONS /order  204\nPOST /order  500  total failed",
      "choices": [
        "OPTIONS 204。本文が無いので、ここが失敗",
        "両方。204 と 500 は同じ失敗",
        "行が2つあること自体が、URL の書き間違い",
        "POST 500。応答の本文が total failed"
      ],
      "answer": 3,
      "explain": "確認の 204 は、本文が無く終わります。失敗の文言は、500 を返した POST の側にあります。",
      "wrongReasons": {
        "0": "204 の OPTIONS は本文が空で終わった。失敗の文言は POST。",
        "1": "204 と 500 は別の応答。失敗の本文は 500 の側。",
        "2": "2行あることだけでは、URL の書き間違いは分からない。"
      },
      "terms": [
        "Networkタブ"
      ],
      "source": "https://developer.chrome.com/docs/devtools/network/reference"
    },
    {
      "id": "debug-g038",
      "type": "next_step",
      "level": 2,
      "tags": [
        "エラー"
      ],
      "prompt": "Network で注文 API が 500 です。サーバーが返したエラー文を読む一手はどれですか?",
      "code": "POST /order  500",
      "choices": [
        "その行を消して無かったことにする",
        "Response で返った本文を読む",
        "Size の列だけ見て本文は開かない",
        "絞り込みを外して画像の行を開く"
      ],
      "answer": 1,
      "explain": "500 の行を開き、Response か Preview で返った本文を読みます。本文に、サーバーのエラーの文章が入っています。",
      "wrongReasons": {
        "0": "行を消すと、サーバーが返した文言が残らない。",
        "2": "Size は大きさ。エラーの文章は本文の側。",
        "3": "画像の行を開いても、注文 API の 500 の本文は出ない。"
      },
      "terms": [
        "Networkタブ"
      ],
      "source": "https://developer.chrome.com/docs/devtools/network/reference"
    },
    {
      "id": "debug-g039",
      "type": "next_step",
      "level": 3,
      "tags": [
        "エラー"
      ],
      "prompt": "本番の Console には index-3f2a.js:1 としか出ません。元のファイルが見えないときの一手はどれですか?",
      "code": "index-3f2a.js:1",
      "choices": [
        "開発で再現するか、元のファイルを見る",
        "本番の1行目を直接書き換える",
        "ログを消して、エラーを隠す",
        "画面の幅を 1 にする"
      ],
      "answer": 0,
      "explain": "ソースマップがあると、まとめたり短くしたりしたあとも、Sources では元のファイルを見られる。開発環境で同じ操作を再現する手もある。",
      "wrongReasons": {
        "1": "本番のまとめた1行を直接直すと、次の反映で戻る。元のファイル側を見る。",
        "2": "ログを消しても、元のファイルの場所は分からない。",
        "3": "幅を変えても、まとめたファイルの中身は元に戻らない。"
      },
      "terms": [
        "スタックトレース"
      ],
      "source": "https://developer.chrome.com/docs/devtools/javascript/source-maps"
    },
    {
      "id": "debug-g040",
      "type": "next_step",
      "level": 2,
      "tags": [
        "エラー",
        "コードレビュー"
      ],
      "prompt": "失敗した通信を Copy as cURL でコピーし、AI に渡したいです。渡す前にする一手はどれですか?",
      "code": "",
      "choices": [
        "Cookie も認可の値もそのまま貼る",
        "コマンドを消して 500 とだけ書く",
        "Cookie と認可の値を消してから渡す",
        "キャッシュを切ってコマンドはそのまま"
      ],
      "answer": 2,
      "explain": "Copy as cURL は、その通信を cURL のコマンドとしてコピーする。Cookie や Authorization の値は消してから渡す。",
      "wrongReasons": {
        "0": "その値を貼ると、ログイン情報が会話に残る。",
        "1": "500 とだけでは、どの URL へ何を送ったかが残らない。秘密の値だけを消す。",
        "3": "キャッシュの指定を変えても、コピーの中の値は消えない。"
      },
      "terms": [
        "Networkタブ"
      ],
      "source": "https://developer.chrome.com/docs/devtools/network/reference"
    },
    {
      "id": "debug-g041",
      "type": "bug_line",
      "level": 2,
      "tags": [
        "コードレビュー"
      ],
      "prompt": "1000円の10%込みを確かめるテストです。期待する値の方が間違っている行はどれですか? この計算は 1100 でした。",
      "code": "function taxIn(price) {\n  return price + price * 0.1\n}\nconst got = taxIn(1000)\nif (got !== 1080) throw new Error(\"tax\")",
      "answer": 4,
      "explain": "1000円の10%は 100 で、込みは 1100。1080 と比べている行が、期待する値の方を外している。",
      "wrongReasons": {
        "0": "関数の始まり。期待する値は書いていない。",
        "1": "10%を足す計算。この式の結果は 1100。",
        "2": "関数の終わり。比べている値は下の行。",
        "3": "1000円で関数を呼んでいる行。1100 になる。"
      },
      "terms": [
        "期待する結果",
        "境界値"
      ],
      "source": "https://developer.mozilla.org/en-US/docs/Web/API/console/table_static"
    },
    {
      "id": "debug-g042",
      "type": "bug_line",
      "level": 3,
      "tags": [
        "コードレビュー"
      ],
      "prompt": "5人以上は団体、という判定です。5人で団体にならない原因の行はどれですか? この式は 5 のとき false でした。",
      "code": "function isGroup(n) {\n  if (n > 5) return true\n  return false\n}\nconsole.log(isGroup(5))",
      "answer": 1,
      "explain": "5人以上は、5人を含む。n > 5 は 5 のとき false なので、この比較が端から外れている。",
      "wrongReasons": {
        "0": "関数の始まり。比較は次の行。",
        "2": "5人を団体にしないときの返り値。端を外している比較は前の行。",
        "3": "関数の終わり。",
        "4": "5人で呼んでいる行。直す比較は関数の中。"
      },
      "terms": [
        "境界値",
        "期待する結果"
      ],
      "source": "https://developer.chrome.com/docs/devtools/javascript/breakpoints"
    },
    {
      "id": "debug-g043",
      "type": "bug_line",
      "level": 3,
      "tags": [
        "エラー",
        "コードレビュー"
      ],
      "prompt": "今日は通っても、別の日には落ちるテストです。日付に依存している行はどれですか? このPCの今日は 2026-11-30 でした。",
      "code": "function todayLabel() {\n  return new Date().toISOString().slice(0, 10)\n}\nif (todayLabel() !== \"2026-11-30\") throw new Error(\"date\")",
      "answer": 1,
      "explain": "new Date() はそのときの日付を返す。このPCでは 2026-11-30 だったので、別の日には同じ比較が合わなくなる。",
      "wrongReasons": {
        "0": "関数の始まり。日付を読んでいるのは次の行。",
        "2": "関数の終わり。",
        "3": "固定の日付と比べている行。日によって変わる値を作っているのは new Date() の行。"
      },
      "terms": [
        "期待する結果"
      ],
      "source": "https://developer.chrome.com/docs/devtools/javascript/reference"
    },
    {
      "id": "debug-g044",
      "type": "fill",
      "level": 1,
      "tags": [],
      "prompt": "Mac の Chrome でハードリロードするキーです。空いているところを書いてください。",
      "code": "Command+Shift+____",
      "accept": [
        "R"
      ],
      "explain": "Mac のハードリロードは Command+Shift+R。普通の再読み込みは Command+R。",
      "wrongReasons": {},
      "terms": [
        "ハードリロード"
      ],
      "source": "https://developer.chrome.com/docs/devtools/shortcuts"
    },
    {
      "id": "debug-g045",
      "type": "fill",
      "level": 2,
      "tags": [],
      "prompt": "1個から10個まで注文できます。上限より1つ大きい境界値です。空いているところを書いてください。",
      "code": "上限の1つ外は ____ 個",
      "accept": [
        "11"
      ],
      "explain": "1から10までなら、上限の端は 10 で、その1つ外は 11。11個は注文できない側。",
      "wrongReasons": {},
      "terms": [
        "境界値"
      ],
      "source": "https://developer.chrome.com/docs/devtools/javascript/breakpoints"
    },
    {
      "id": "debug-g046",
      "type": "order",
      "level": 2,
      "tags": [],
      "prompt": "書いた色がボタンに出ません。Elements の Styles で、打ち消し線から勝っている指定を直す順にタップし、強い指定を全部に足す行は残してください。",
      "code": "",
      "lines": [
        "要素を右クリックして、Inspect でその要素を選ぶ",
        "Elements で、その要素が選ばれているか見る",
        "Styles の打ち消し線を探す",
        "勝っている指定を見る",
        "勝っている指定を直す"
      ],
      "distractors": [
        "すべての要素に !important を付ける"
      ],
      "explain": "要素を選んで、Styles の打ち消し線と、勝っている指定を見る。勝っている側を直す。",
      "wrongReasons": {
        "すべての要素に !important を付ける": "全部に強い指定を足すと、次にどの指定が勝つかがさらに分かりにくくなる。"
      },
      "terms": [
        "Elementsタブ"
      ],
      "source": "https://developer.chrome.com/docs/devtools/css/issues"
    },
    {
      "id": "debug-g047",
      "type": "order",
      "level": 3,
      "tags": [],
      "prompt": "自分のPCでは起きない不具合を、条件を1つずつ変えて探す順です。行う順にタップし、やってはいけない行は残してください。",
      "code": "",
      "lines": [
        "シークレットウィンドウで開く",
        "同じ操作で再現するか見る",
        "拡張機能を止めて試す",
        "サイトの保存データを消して試す",
        "どの条件で出たかを AI に伝える"
      ],
      "distractors": [
        "OS を入れ直す"
      ],
      "explain": "窓、拡張機能、保存データを1つずつ変えると、どの違いで出るかが残る。違いが分かってから伝える。",
      "wrongReasons": {
        "OS を入れ直す": "条件を1つずつ見る前に OS を入れ直すと、どの違いだったかが残らない。"
      },
      "terms": [
        "再現手順",
        "切り分け",
        "Applicationタブ"
      ],
      "source": "https://developer.chrome.com/docs/devtools/storage/localstorage"
    },
    {
      "id": "debug-g048",
      "type": "match",
      "level": 1,
      "tags": [
        "用語"
      ],
      "prompt": "止めたあとのボタンを、その動きと組にしてください。",
      "code": "",
      "pairs": [
        [
          "Resume",
          "次のブレークポイントまで実行を続ける"
        ],
        [
          "Step over",
          "関数の中には入らず、その呼び出しを実行する"
        ],
        [
          "Step into",
          "関数の中に入り、その先頭で止まる"
        ],
        [
          "Step out",
          "いまの関数の残りを実行し、呼び出し元で止まる"
        ]
      ],
      "explain": "Resume は次の停止まで進む。Step over は中に入らず、Step into は中に入り、Step out は呼び出し元へ戻る。",
      "wrongReasons": {},
      "terms": [
        "ステップ実行",
        "ブレークポイント"
      ],
      "source": "https://developer.chrome.com/docs/devtools/javascript/reference"
    },
    {
      "id": "debug-g049",
      "type": "match",
      "level": 1,
      "tags": [
        "用語"
      ],
      "prompt": "Network の列を、その意味と組にしてください。",
      "code": "",
      "pairs": [
        [
          "Status",
          "HTTP の番号。例は 200 や 404"
        ],
        [
          "Type",
          "その通信の MIME タイプ"
        ],
        [
          "Size",
          "サーバーが返したヘッダーと本文を合わせた大きさ"
        ],
        [
          "Time",
          "送り始めから、最後のバイトが届くまで"
        ]
      ],
      "explain": "Status は番号、Type は MIME タイプ。Size は届いたヘッダーと本文の大きさ、Time は始めから最後のバイトまで。",
      "wrongReasons": {},
      "terms": [
        "Networkタブ"
      ],
      "source": "https://developer.chrome.com/docs/devtools/network/reference"
    },
    {
      "id": "debug-g050",
      "type": "term_request",
      "level": 2,
      "tags": [
        "用語"
      ],
      "prompt": "5人以上は団体、という判定の確認を AI に頼む文を書いてください。「境界値」と「テスト」の両方を含めてください。",
      "code": "",
      "keywords": [
        "境界値",
        "テスト"
      ],
      "example": "5人以上は団体、の判定を、境界値のテストで確かめてください。",
      "explain": "端とその1つ外をテストに入れると、5人が団体に入るかが見える。4人、5人、6人を試す。",
      "wrongReasons": {},
      "terms": [
        "境界値",
        "期待する結果"
      ],
      "source": "https://developer.chrome.com/docs/devtools/javascript/breakpoints"
    },
    {
      "id": "debug-g052",
      "type": "choice",
      "level": 1,
      "tags": [
        "用語"
      ],
      "prompt": "税込を直したあと、ほかの画面が壊れていないかを見る確認はどれですか?",
      "code": "",
      "explain": "直した場所以外が壊れていないかを、前に通ったテストでもう一度確かめる。これを回帰テストという。",
      "wrongReasons": {
        "0": "色だけを見ても、前に通っていた計算が残っているかは分からない。",
        "1": "落ちたテストを消すと、壊れた場所が見えなくなる。",
        "3": "本番のデータを空にする操作は、前に通った確認の再実行ではない。"
      },
      "terms": [
        "回帰テスト"
      ],
      "source": "https://vitest.dev/guide/",
      "choices": [
        "新しい画面の色だけを見る",
        "落ちたテストを消して、残りを通ったことにする",
        "前に通ったテストを、もう一度流す",
        "本番のデータを、テストのたびに空にする"
      ],
      "answer": 2
    },
    {
      "id": "debug-g053",
      "type": "choice",
      "level": 2,
      "tags": [],
      "prompt": "0歳から12歳は子ども料金、13歳から大人料金です。同じ結果の範囲から、試す代表を選ぶならどれですか?",
      "code": "",
      "explain": "0歳から12歳は子ども、13歳からは大人、と同じ結果の範囲に分け、各範囲から代表を1つ試す。6歳は子ども側、20歳は大人側。",
      "wrongReasons": {
        "1": "同じ範囲の年齢を全部試さなくても、その範囲の代表で足りる、という分け方。",
        "2": "大人側だけでは、子ども料金の範囲が未確認のまま。",
        "3": "色を変えても、年齢で料金が分かれる確認にはならない。"
      },
      "terms": [
        "同値分割"
      ],
      "source": "https://vitest.dev/guide/",
      "choices": [
        "子ども側の6歳と、大人側の20歳",
        "0歳から100歳まで、1歳ずつ全部",
        "30歳だけ。子ども側は試さない",
        "年齢は試さず、ボタンの色だけを変える"
      ],
      "answer": 0
    },
    {
      "id": "debug-g054",
      "type": "choice",
      "level": 2,
      "tags": [
        "用語"
      ],
      "prompt": "expect や assert は、テストの中で何をしますか?",
      "code": "expect(1080).toBe(1100)",
      "explain": "expect や assert は、実際の値と期待する結果が違うとテストを失敗させる。このPCでは expect(1080).toBe(1100) が失敗した。",
      "wrongReasons": {
        "0": "ファイル名を変えても、値の一致は見ていない。",
        "1": "期待する値を結果に合わせると、失敗させる確認ではなくなる。",
        "2": "色を変える操作は、値を比べる確認ではない。"
      },
      "terms": [
        "アサーション",
        "期待する結果"
      ],
      "source": "https://vitest.dev/api/expect",
      "choices": [
        "テストのファイル名を変える",
        "通るように、期待する値の方を書き換える",
        "画面の色を変える",
        "期待と違えば、そのテストを失敗させる"
      ],
      "answer": 3
    },
    {
      "id": "debug-g055",
      "type": "choice",
      "level": 2,
      "tags": [
        "エラー"
      ],
      "prompt": "この表示で、期待する値はどちらですか? このPCの Vitest 4.1.12 で expect(1080).toBe(1100) を実行しました。",
      "code": "AssertionError: expected 1080 to be 1100 // Object.is equality\n\n- Expected\n+ Received\n\n- 1100\n+ 1080",
      "explain": "このPCの Vitest 4.1.12 は、toBe に渡した 1100 を Expected、実際の 1080 を Received と出した。1行目は、1080 が 1100 であるべきだった、という意味。",
      "wrongReasons": {
        "0": "1080 は Received、つまり実際の値。Expected の行は 1100。",
        "2": "計算結果として出たのは 1080。1100 は toBe に渡した期待する値。",
        "3": "Expected の行に 1100 と出ている。"
      },
      "terms": [
        "アサーション",
        "期待する結果"
      ],
      "source": "https://vitest.dev/api/expect",
      "choices": [
        "1080。expected の直後に書いてあるから",
        "1100。Expected の行と、toBe に渡した値",
        "1080 と 1100 の両方が、計算結果",
        "この表示には、期待する値は出ていない"
      ],
      "answer": 1
    },
    {
      "id": "debug-g056",
      "type": "choice",
      "level": 3,
      "tags": [
        "コードレビュー"
      ],
      "prompt": "テストを通してと頼んだら、AI が期待する値を書き換えました。1000円の10%込みは 1100 です。差分のどこを直させますか?",
      "code": "function taxIn(price) {\n  return price + price * 0.08\n}\n- expect(taxIn(1000)).toBe(1100)\n+ expect(taxIn(1000)).toBe(1080)",
      "explain": "1000円の10%込みは 1100。この差分は期待する値を 1080 に変えて通しているので、直すのは 0.08 の計算。",
      "wrongReasons": {
        "0": "通っても、10%込みの 1100 とは違う値に期待を合わせただけ。",
        "1": "1080 は 8%を足した実際の値。期待する 1100 の方を動かしている。",
        "3": "テストを消すと、1100 と比べる確認が無くなる。"
      },
      "terms": [
        "アサーション",
        "期待する結果"
      ],
      "source": "https://vitest.dev/api/expect",
      "choices": [
        "テストが通るなら、この差分のままにする",
        "期待する値が 1080 になったので、計算は直っている",
        "期待する値の方が変わっている。直すのは 0.08 の計算",
        "テストファイルを消す"
      ],
      "answer": 2
    },
    {
      "id": "debug-g057",
      "type": "choice",
      "level": 3,
      "tags": [],
      "prompt": "大きなページの合計だけが違います。AI に渡す前のファイルは、どれがよいですか?",
      "code": "",
      "explain": "関係ない部分を消しても同じ不具合が出れば、原因の範囲が小さい。その小さなファイルを渡すと、見る場所が減る。",
      "wrongReasons": {
        "1": "ページ全部だと、合計以外の部分まで原因の候補に残る。",
        "2": "再現できないファイルでは、同じ不具合をこちらでやり直せない。",
        "3": "直したあとでは、渡された側が同じ不具合を見られない。"
      },
      "terms": [
        "最小の再現",
        "再現手順"
      ],
      "source": "https://vitest.dev/guide/",
      "choices": [
        "関係ない部分を消しても再現する、小さなファイル",
        "本番のページを、そのまま全部渡す",
        "再現できないまま、画面の写真だけを渡す",
        "直ってから渡す。再現はしない"
      ],
      "answer": 0
    },
    {
      "id": "debug-g058",
      "type": "choice",
      "level": 3,
      "tags": [
        "コードレビュー"
      ],
      "prompt": "API を呼ぶ関数のテストで、AI が呼び出しを全部まねにしました。そのまねで見落とすのはどれですか?",
      "code": "",
      "explain": "呼び出しをまねに差し替えると、自分の関数の分岐は試せる。本物の項目名や形が変わっても、そのまねは古いまま通ることがある。",
      "wrongReasons": {
        "0": "まねでも、自分の関数がどの分岐へ進むかは試せる。",
        "1": "本物を呼ばないので、本物の形が変わっても、そのテストは落ちないことがある。",
        "2": "呼び出しを消すと、その関数が通信へ何を渡すかが見えない。"
      },
      "terms": [
        "モック"
      ],
      "source": "https://vitest.dev/api/expect",
      "choices": [
        "自分の関数の中の分岐は、まねでは1つも試せない",
        "まねにすると、本物の形の変化も毎回テストが落ちる",
        "呼び出しを消せば、API のテストは終わる",
        "本物の項目名や形が変わっても、古いまねのまま通りやすい"
      ],
      "answer": 3
    },
    {
      "id": "debug-g059",
      "type": "choice",
      "level": 1,
      "tags": [],
      "prompt": "不具合を直すための新しいテストは、直す前にどうしますか?",
      "code": "",
      "explain": "直す前に落ちないテストは、その不具合を見つけていないことがある。落ちることを見てからコードを直し、そのあと通るか見る。",
      "wrongReasons": {
        "0": "最初から通るテストは、直す前の不具合を捕まえていないことがある。",
        "2": "落ちたテストを消すと、直したあとに同じ確認ができない。",
        "3": "出してから書くと、直す前に落ちるかが残らない。"
      },
      "terms": [
        "テストケース",
        "アサーション"
      ],
      "source": "https://vitest.dev/guide/",
      "choices": [
        "書く前から、通る状態にしておく",
        "直す前に一度落として、不具合を捕まえているか見る",
        "落ちたテストは、消してからコードを直す",
        "本番に出してから、テストを書く"
      ],
      "answer": 1
    },
    {
      "id": "debug-g060",
      "type": "predict",
      "level": 1,
      "tags": [],
      "prompt": "この最終行で、通ったテストは何本ですか? このPCの pytest 8.4.2 の出力です。",
      "code": "1 failed, 2 passed in 0.01s",
      "explain": "このPCの pytest 8.4.2 は、最後に 1 failed, 2 passed と出した。passed が通った数で、ここでは 2本。",
      "wrongReasons": {
        "0": "passed が 0 ではない。2 passed と出ている。",
        "1": "1 は failed の数。通った数は passed の 2。",
        "3": "3本だと、failed の1本まで通った側に数えている。"
      },
      "terms": [
        "アサーション"
      ],
      "source": "https://docs.pytest.org/en/stable/how-to/assert.html",
      "choices": [
        "0本",
        "1本",
        "2本",
        "3本"
      ],
      "answer": 2
    },
    {
      "id": "debug-g061",
      "type": "predict",
      "level": 2,
      "tags": [],
      "prompt": "4、5、6 をこの順に入れると、戻り値はどうなりますか? このPCでは 一般、団体、団体 でした。",
      "code": "function label(n) {\n  return n >= 5 ? \"団体\" : \"一般\"\n}",
      "explain": "5以上は団体。このPCでは 4 が一般、5 と 6 が団体。",
      "wrongReasons": {
        "1": "4 は 5 未満なので一般。3つとも団体にはならない。",
        "2": "5 も 5以上なので団体。一般なのは 4 だけ。",
        "3": "5 と 6 は団体。全部が一般にはならない。"
      },
      "terms": [
        "境界値"
      ],
      "source": "https://vitest.dev/guide/",
      "choices": [
        "一般、団体、団体",
        "団体、団体、団体",
        "一般、一般、団体",
        "一般、一般、一般"
      ],
      "answer": 0
    },
    {
      "id": "debug-g062",
      "type": "predict",
      "level": 3,
      "tags": [
        "エラー"
      ],
      "prompt": "小数のテストは、このPCの Vitest 4.1.12 でどうなりましたか?",
      "code": "expect(0.1 + 0.2).toBe(0.3)",
      "explain": "このPCでは 0.1 + 0.2 は 0.30000000000000004 になり、toBe は同一かどうかで落とした。小数の近さは toBeCloseTo で確かめ、そのテストは通った。",
      "wrongReasons": {
        "0": "合計は 0.3 と同一ではない。toBe(0.3) は落ちた。",
        "1": "差があると toBe は落とす。Received は 0.30000000000000004。",
        "2": "ファイルは読めている。落ちたのは toBe の比較。"
      },
      "terms": [
        "アサーション"
      ],
      "source": "https://vitest.dev/api/expect",
      "choices": [
        "ちょうど 0.3 なので、このテストは通る",
        "表示の差はあっても、toBe は通す",
        "ファイルが読めず、テストは始まらない",
        "落ちる。0.3 と同一ではない"
      ],
      "answer": 3
    },
    {
      "id": "debug-g063",
      "type": "next_step",
      "level": 2,
      "tags": [
        "エラー"
      ],
      "prompt": "calc.js のままテストを走らせたら、ファイルが見つからないと出ました。次に何をしますか?",
      "code": "No test files found, exiting with code 1\ninclude: **/*.{test,spec}.?(c|m)[jt]s?(x)\nexclude:  **/node_modules/**, **/.git/**",
      "explain": "No test files found は、探す名前のファイルが無い、という意味です。calc.js ではなく、calc.test.js のように include に合う名前にします。",
      "wrongReasons": {
        "0": "入れ直しても、calc.js という名前は include に合わない。",
        "2": "中身を空にしても、ファイル名が合わなければ見つからない。",
        "3": "node_modules を公開しても、テストファイルの名前は変わらない。"
      },
      "terms": [
        "テストケース"
      ],
      "source": "https://vitest.dev/guide/",
      "choices": [
        "npm を消して、入れ直す",
        "calc.test.js のように名前を合わせる",
        "テストの中身を空にする",
        "node_modules を公開フォルダへ出す"
      ],
      "answer": 1
    },
    {
      "id": "debug-g064",
      "type": "next_step",
      "level": 3,
      "tags": [
        "エラー"
      ],
      "prompt": "同じテストが、10回に1回だけ落ちます。時刻や通信の結果が毎回違います。次に何をしますか?",
      "code": "",
      "explain": "時刻や順番や通信が毎回違うと、同じテストでも落ちることがある。その部分を固定してから、落ちる原因を見る。",
      "wrongReasons": {
        "1": "落ちた回だけ消すと、また違う回で同じ確認ができない。",
        "2": "たまに通っても、固定していない値が原因のまま残る。",
        "3": "数を増やしても、毎回違う値は固定されない。"
      },
      "terms": [
        "テストケース",
        "再現手順"
      ],
      "source": "https://vitest.dev/guide/",
      "choices": [
        "時刻、順番、通信の結果を、テストの中では固定する",
        "落ちた回だけ、そのテストを消す",
        "10回に1回なら、気にせず通ったことにする",
        "同じテストを100個に増やして、運で通す"
      ],
      "answer": 0
    },
    {
      "id": "debug-g065",
      "type": "next_step",
      "level": 2,
      "tags": [
        "エラー"
      ],
      "prompt": "npm test が、その名前の作業は無い、と止めました。次に何をしますか?",
      "code": "npm error Missing script: \"test\"",
      "explain": "Missing script は、package.json にその名前の作業が無い、という意味です。npm test は、scripts の test を実行します。",
      "wrongReasons": {
        "0": "Node を消しても、scripts に test が無いことは変わらないからです。",
        "1": "npm tests は、無い名前の代わりにはならないからです。",
        "3": "テストファイルを消しても、scripts の test は増えないからです。"
      },
      "terms": [
        "テストケース"
      ],
      "source": "https://docs.npmjs.com/cli/commands/npm-test",
      "choices": [
        "Node を消して入れ直す",
        "コマンドを npm tests に変える",
        "scripts に test という作業を足す",
        "テストファイルをフォルダから消す"
      ],
      "answer": 2
    },
    {
      "id": "debug-g066",
      "type": "bug_line",
      "level": 2,
      "tags": [
        "コードレビュー"
      ],
      "prompt": "税込のテストです。何も確かめていない行はどれですか? このPCでは、expect だけで toBe が無くても通りました。",
      "code": "import { expect, test } from \"vitest\"\ntest(\"税込\", () => {\n  const result = 1000 + 80\n  expect(result)\n})",
      "explain": "値を toBe などで比べていないので、1080 かどうかは見ていない。このPCでは、このテストはそのまま通った。",
      "wrongReasons": {
        "0": "読み込みの行。値を見ていないのは expect だけの行。",
        "1": "テストの始まり。確かめ方は中の expect。",
        "2": "1080 を作っている行。比べているかどうかは次の行。",
        "4": "テストの終わり。何も比べていないのは expect だけの行。"
      },
      "terms": [
        "アサーション",
        "期待する結果"
      ],
      "source": "https://vitest.dev/api/expect",
      "answer": 3
    },
    {
      "id": "debug-g067",
      "type": "bug_line",
      "level": 3,
      "tags": [
        "コードレビュー"
      ],
      "prompt": "注文を保存するテストです。実行のたびに本番の Slack へ通知が飛ぶ行はどれですか?",
      "code": "test(\"注文を保存\", () => {\n  const text = \"焼き魚を1つ\"\n  saveOrder(text)\n  notifySlack(text)\n  expect(loadOrder()).toBe(text)\n})",
      "explain": "notifySlack は、テストの外の通知を呼んでいる。保存の結果を見る行と、通知を飛ばす行は別。",
      "wrongReasons": {
        "0": "テストの始まり。通知を呼んでいるのは notifySlack の行。",
        "1": "注文の文を作っている行。送信はしていない。",
        "2": "注文を保存している行。Slack へは飛ばしていない。",
        "4": "保存した文を比べている行。通知そのものではない。",
        "5": "テストの終わり。"
      },
      "terms": [
        "モック",
        "テストケース"
      ],
      "source": "https://vitest.dev/api/expect",
      "answer": 3
    },
    {
      "id": "debug-g068",
      "type": "bug_line",
      "level": 3,
      "tags": [
        "エラー",
        "コードレビュー"
      ],
      "prompt": "壊れた入力ではエラーになるべきテストです。エラーが出なくても通ってしまう行はどれですか? このPCでは、長さが 1 なら通りました。",
      "code": "test(\"壊れたJSON\", () => {\n  const text = \"{\"\n  const result = parseMenu(text)\n  expect(result).toBe(1)\n})",
      "explain": "長さが 1 なら通るだけで、エラーが出たことは見ていない。エラーになること自体は toThrow で確かめる。",
      "wrongReasons": {
        "0": "テストの始まり。通る条件を書いているのは expect の行。",
        "1": "入力の文字を作っている行。長さと比べてはいない。",
        "2": "関数を呼んでいる行。通す比べ方は次の行。",
        "4": "テストの終わり。"
      },
      "terms": [
        "アサーション"
      ],
      "source": "https://vitest.dev/api/expect",
      "answer": 3
    },
    {
      "id": "debug-g069",
      "type": "fill",
      "level": 1,
      "tags": [],
      "prompt": "package.json に書いたテストを走らせるコマンドです。空いているところを書いてください。",
      "code": "npm ____",
      "explain": "npm test は、package.json の scripts にある test を実行する。このPCでは、test が無いと npm error Missing script: \"test\" と出た。",
      "wrongReasons": {},
      "terms": [
        "テストケース"
      ],
      "source": "https://docs.npmjs.com/cli/commands/npm-test",
      "accept": [
        "test"
      ]
    },
    {
      "id": "debug-g070",
      "type": "fill",
      "level": 2,
      "tags": [],
      "prompt": "Vitest で、数値が等しいかを確かめるメソッドです。空いているところを書いてください。",
      "code": "expect(total).____(1100)",
      "explain": "このPCでは expect(1100).toBe(1100) も expect(1100).toEqual(1100) も通った。小数の 0.1 + 0.2 は toBe(0.3) では落ちた。",
      "wrongReasons": {},
      "terms": [
        "アサーション"
      ],
      "source": "https://vitest.dev/api/expect",
      "accept": [
        "toBe",
        "toEqual"
      ]
    },
    {
      "id": "debug-g071",
      "type": "order",
      "level": 2,
      "tags": [],
      "prompt": "税込が 1080 になる不具合を、テストで直す順にタップし、落ちたテストを消す行は残してください。",
      "code": "",
      "explain": "先に落ちるテストを作り、計算を直してから通す。ほかのテストも流して、直した場所以外を見る。",
      "wrongReasons": {
        "落ちたテストを消す": "消すと、直したあとに同じ不具合を捕まえられない。"
      },
      "terms": [
        "テストケース",
        "回帰テスト"
      ],
      "source": "https://vitest.dev/guide/",
      "lines": [
        "不具合を再現するテストを書く",
        "直す前に、そのテストが落ちることを確かめる",
        "計算のコードを直す",
        "そのテストが通ることを確かめる",
        "ほかのテストも流す"
      ],
      "distractors": [
        "落ちたテストを消す"
      ]
    },
    {
      "id": "debug-g072",
      "type": "order",
      "level": 3,
      "tags": [],
      "prompt": "大きなページの不具合を、小さなファイルに絞ってから AI に渡す順にタップし、本番のページを直接書き換える行は残してください。",
      "code": "",
      "explain": "関係ない部分を消したファイルで再現できたら、そのファイルを渡す。再現しなければ、消した部分を戻して、まだ残る範囲を探す。",
      "wrongReasons": {
        "本番のページを直接書き換えて試す": "本番を直接変えると、試した差分と、お客さんの画面が混ざる。"
      },
      "terms": [
        "最小の再現",
        "再現手順"
      ],
      "source": "https://vitest.dev/guide/",
      "lines": [
        "新しい HTML ファイルを作る",
        "不具合に関係する部品だけを写す",
        "そのファイルだけで再現するか確かめる",
        "再現したら、その小さなファイルを AI に渡す",
        "再現しなければ、消した部分を少し戻して絞り直す"
      ],
      "distractors": [
        "本番のページを直接書き換えて試す"
      ]
    },
    {
      "id": "debug-g073",
      "type": "match",
      "level": 1,
      "tags": [
        "用語"
      ],
      "prompt": "1つの関数、つないだ部品、操作から結果まで、人の操作。この4つの確かめ方を、説明と組にしてください。",
      "code": "",
      "explain": "単体は1つの関数、結合はつないだ部品、E2E は操作から結果まで。手で確かめるのは、人が画面を操作する確認。",
      "wrongReasons": {},
      "terms": [
        "テストケース"
      ],
      "source": "https://vitest.dev/guide/",
      "pairs": [
        [
          "単体テスト",
          "1つの関数や部品だけを確かめる"
        ],
        [
          "結合テスト",
          "部品をつないだ動きを確かめる"
        ],
        [
          "E2Eテスト",
          "利用者の操作から画面の結果まで通して確かめる"
        ],
        [
          "手で確かめる",
          "人が手順どおりに画面を操作して確かめる"
        ]
      ]
    },
    {
      "id": "debug-g074",
      "type": "match",
      "level": 1,
      "tags": [
        "用語"
      ],
      "prompt": "入力と結果の組、出てほしい値、境目、直したあとの再確認。この4つの言葉を、説明と組にしてください。",
      "code": "",
      "explain": "テストケースは入力と期待する結果の組で、境界値はその境目。回帰テストは、前に通った確認をもう一度流すこと。",
      "wrongReasons": {},
      "terms": [
        "テストケース",
        "期待する結果",
        "境界値",
        "回帰テスト"
      ],
      "source": "https://vitest.dev/guide/",
      "pairs": [
        [
          "テストケース",
          "入力と、そのとき期待する結果の組"
        ],
        [
          "期待する結果",
          "正しく動いたときに出てほしい値"
        ],
        [
          "境界値",
          "結果が変わる境目の値"
        ],
        [
          "回帰テスト",
          "直したあと、前に通った確認をもう一度流すこと"
        ]
      ]
    },
    {
      "id": "debug-g075",
      "type": "term_request",
      "level": 2,
      "tags": [
        "用語"
      ],
      "prompt": "値段の計算を直したあと、ほかの画面が壊れていないかの確認を AI に頼む文を書いてください。「回帰テスト」と「期待する結果」の両方を含めてください。",
      "code": "",
      "explain": "直した場所以外を、前に通ったテストでもう一度確かめるのが回帰テスト。比べる値は、期待する結果として残しておく。",
      "wrongReasons": {},
      "terms": [
        "回帰テスト",
        "期待する結果"
      ],
      "source": "https://vitest.dev/guide/",
      "keywords": [
        "回帰テスト",
        "期待する結果"
      ],
      "example": "直したあと、ほかの画面の回帰テストも流してください。期待する結果は、前に通ったときの値です。"
    }
  ],
  "terms": [
    {
      "name": "Consoleタブ",
      "reading": "こんそーるたぶ",
      "short": "ログとエラーを見る場所",
      "detail": "JavaScript が出したログやエラーを見る場所。赤いエラーも、ここに出る。",
      "confusedWith": [
        "Networkタブ"
      ],
      "example": "console.log の文字は、Consoleタブに出る。"
    },
    {
      "name": "Networkタブ",
      "reading": "ねっとわーくたぶ",
      "short": "通信と返った番号を見る場所",
      "detail": "ページが送った通信と、返ってきた番号を見る場所。ファイルが届いたかどうかも、ここで分かる。",
      "confusedWith": [
        "Consoleタブ"
      ],
      "example": "menu.json が 404 なら、Networkタブの URL とファイルの場所を比べる。"
    },
    {
      "name": "スタックトレース",
      "reading": "すたっくとれーす",
      "short": "エラーまでの呼び出しの履歴",
      "detail": "エラーに至る関数の呼び出しを、新しい順に上から並べたもの。まず上にある自分のファイルの行を開く。",
      "confusedWith": [
        "Consoleタブ"
      ],
      "example": "at loadMenu (app.js:12:5) が一番上なら、まずその行を開く。"
    },
    {
      "name": "再現手順",
      "reading": "さいげんてじゅん",
      "short": "同じ不具合を起こす操作の順",
      "detail": "不具合を同じように起こす操作を、番号つきで書いたもの。毎回起きるかどうかも一緒に書く。",
      "confusedWith": [
        "期待する結果"
      ],
      "example": "1. メニューを開く 2. 刺身を2つ入れる 3. 合計を見る、と書く。"
    },
    {
      "name": "ブレークポイント",
      "reading": "ぶれーくぽいんと",
      "short": "実行を止めて値を見る印",
      "detail": "実行を一時停止して、その時点の値を見るための印。開発者ツールが開いていれば、その行で止まれる。",
      "confusedWith": [
        "切り分け"
      ],
      "example": "for の中で3回目に止まったとき、i は 0 から数えて 2。"
    },
    {
      "name": "期待する結果",
      "reading": "きたいするけっか",
      "short": "出てほしい結果",
      "detail": "正しく動いたときに出てほしい結果。実際の結果と並べると、何が違うかが分かる。",
      "confusedWith": [
        "再現手順"
      ],
      "example": "期待する結果は合計 1600 円、実際は 800 円、と書く。"
    },
    {
      "name": "切り分け",
      "reading": "きりわけ",
      "short": "原因の範囲を半分ずつ狭める",
      "detail": "怪しい範囲を半分ずつ狭めて、原因の場所を探す進め方。200行を一度に読まず、どちら側かを先に決める。",
      "confusedWith": [
        "再現手順"
      ],
      "example": "前半をコメントアウトして、まだ壊れるなら原因は後半にある。"
    },
    {
      "name": "Elementsタブ",
      "reading": "えれめんつたぶ",
      "short": "DOMとCSSを見る場所",
      "detail": "ページの要素と、当たっている CSS を見る場所。Styles では、ほかの指定に負けたプロパティに打ち消し線が付く。",
      "confusedWith": [
        "Consoleタブ"
      ],
      "example": "ボタンの色が変わらないときは、Elements の Styles で打ち消し線を見る。"
    },
    {
      "name": "Applicationタブ",
      "reading": "あぷりけーしょんたぶ",
      "short": "保存データを見たり消したりする",
      "detail": "localStorage などの保存データを、ドメインごとに見たり消したりする場所。Application の Storage から Local Storage を開く。",
      "confusedWith": [
        "Networkタブ"
      ],
      "example": "残った注文名を消すなら、Application の Local Storage を開く。"
    },
    {
      "name": "ハードリロード",
      "reading": "はーどりろーど",
      "short": "古い読み込みを避けて開き直す",
      "detail": "ページを、普通の再読み込みより強く開き直す操作。Mac は Command+Shift+R、Windows と Linux は Control+F5 か Control+Shift+R。",
      "confusedWith": [
        "開発者ツール"
      ],
      "example": "直したのに古いままなら、Command+Shift+R で開き直す。"
    },
    {
      "name": "境界値",
      "reading": "きょうかいち",
      "short": "範囲の端とその1つ外",
      "detail": "許す範囲の端と、その1つ外側を試す値。1から10までなら、端は 1 と 10、1つ外は 0 と 11。",
      "confusedWith": [
        "期待する結果"
      ],
      "example": "5人以上が団体なら、4人、5人、6人を試す。"
    },
    {
      "name": "ステップ実行",
      "reading": "すてっぷじっこう",
      "short": "止めたあと1行ずつ進む",
      "detail": "ブレークポイントで止めたあと、1行ずつ進めて値を見る操作。関数の中に入るか、呼び出しを飛ばすかを選べる。",
      "confusedWith": [
        "ブレークポイント"
      ],
      "example": "合計の関数の中が怪しいなら、Step into でその中へ入る。"
    },
    {
      "name": "デバイスツールバー",
      "reading": "でばいすつーるばー",
      "short": "画面の幅を変えて見る道具",
      "detail": "開発者ツールで、ページの幅や高さを変えて見る道具。幅を数値で入れるか、端をドラッグして変える。",
      "confusedWith": [
        "Elementsタブ"
      ],
      "example": "スマホでだけ崩れるなら、幅を 375 にして同じ操作をする。"
    },
    {
      "name": "テストケース",
      "reading": "てすとけーす",
      "short": "入力と期待する結果の組",
      "detail": "1つの確認で渡す入力と、そのとき出てほしい結果の組。同じ入力なら、同じ結果になるかを見る。",
      "confusedWith": [
        "期待する結果"
      ],
      "example": "入力 1000円、期待する結果 1100円、が1つのテストケース。"
    },
    {
      "name": "回帰テスト",
      "reading": "かいきてすと",
      "short": "前に通った確認をもう一度",
      "detail": "直したあと、前に通ったテストをもう一度流す確認。直した場所以外が壊れていないかを見る。",
      "confusedWith": [
        "テストケース"
      ],
      "example": "税込を直したあと、注文数のテストももう一度流す。"
    },
    {
      "name": "アサーション",
      "reading": "あさーしょん",
      "short": "違えばテストを失敗させる確認",
      "detail": "実際の値と期待する結果が違うときに、テストを失敗させる確認。Vitest では expect、pytest では assert を使う。",
      "confusedWith": [
        "期待する結果"
      ],
      "example": "expect(1080).toBe(1100) は、このPCでは失敗した。"
    },
    {
      "name": "最小の再現",
      "reading": "さいしょうのさいげん",
      "short": "関係ない部分を消した再現",
      "detail": "不具合が残るところまで、関係ない部分を消した小さなファイル。原因の範囲を小さくしてから人や AI に渡す。",
      "confusedWith": [
        "再現手順"
      ],
      "example": "メニュー全体ではなく、合計の関数だけを別ファイルに写して再現する。"
    },
    {
      "name": "同値分割",
      "reading": "どうちぶんかつ",
      "short": "同じ結果の範囲から代表を選ぶ",
      "detail": "同じ結果になる入力を1つの範囲にまとめ、各範囲から代表を1つ試す考え方。0歳から12歳は子ども、13歳からは大人、のように分ける。",
      "confusedWith": [
        "境界値"
      ],
      "example": "子ども側の6歳と、大人側の20歳を代表にする。"
    },
    {
      "name": "モック",
      "reading": "もっく",
      "short": "本物の代わりに置くまね",
      "detail": "テストの中で、本物の API や外部サービスの代わりに置くまね。自分の関数の分岐は試せるが、本物の形が変わってもまねは古いままのことがある。",
      "confusedWith": [
        "アサーション"
      ],
      "example": "通知の送信をまねに置き換えると、テストのたびに本番へは飛ばない。"
    }
  ]
});
