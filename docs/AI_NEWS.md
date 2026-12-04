# 週刊 Claude・AIニュース（/news/）の更新手順

ymd dev 名義で公開する週刊ニュース。中身は「AI運用の本部」が毎週土曜 8:43 に作る公開版のページを元にする。
ここ（ホームページ）は公開だけを担当する。毎週日曜の朝に予約の Claude が下の手順でプルリクエストを出し、ymd がマージして公開する。

## ファイル
- `news/issues.json` … 号の一覧（no・period・published・headline・points）と `updated`（最終更新日）
- `news/issues/<号>.html` … 各号の本文（見出し以下の HTML の断片。script や style は入れない）
- `scripts/build-news.mjs` … 上の2つから `news/index.html`（最新号＋過去号）と `news/<号>.html` を作り、sitemap に足す。
  注記「個人がAIの手を借りてまとめたもの。Anthropic社の公式ページではありません」は型に固定で入る（本文から消しても消えない）。
  公開できない語（名前・住む所・持ち物・内部の運用・ほかの名義）や参考ページのリンク抜けがあると止まる。
- `news/news.css` … ニュースだけの見た目

## 毎週の手順
1. 公開版のページを読み、号数と対象期間を見る。前の号と同じなら何もしない。
2. 公開前チェック: 名前・家族・住んでいる所・持ち物・内部の運用（状況モニター、PC名、プロジェクト名）が入っていないか読む。入っていたら公開せず、本部に直してもらうよう ymd に伝える。
3. 新しい号なら `news/issues/<号>.html` を作る（公開版の要点〜参考ページまで。クラス名は 4.html に合わせる）。`issues.json` に号を足し、`updated` を公開日にする。
4. 新情報がほとんどない週は、`updated` だけ変える（X の告知はなし）。
5. `node scripts/build-news.mjs` → コミット → プルリクエスト。お試し版は `https://<ブランチ名>.ymd-portfolio-site.pages.dev/news/`（Actions のログにも URL が出る）。
6. X（@ymddev_jp）の告知文の下書きを `issues.json` の `xPost` に書く（https://ymd-portfolio-site.pages.dev/news/<号>.html 付き）。
   `build-news.mjs` が X の数え方（日本語2・URL23、合計280まで）で長さを確かめ、押すと X の投稿画面が下書き入りで開くリンクを出す。投稿は ymd 本人。
7. `node scripts/news-phone-shot.mjs <フォルダ>` でスマホ表示の画面写真を撮る（横はみ出しも確かめる）。

## ymd への毎週の報告（スマホだけで済む形）
ymd はスマホで確認・マージ・投稿する。報告には次をそろえる。
- スマホ表示の画面写真（上の方）を添付
- お試し版のURL（https://claude-project-thread-88hhod.ymd-portfolio-site.pages.dev/news/ など。Actions のログでも確認）
- プルリクエストのURLと、スマホでのマージ手順（「Merge pull request（取り込む）」→「Confirm merge（確定）」）
- 告知文の本文と「押すと X の投稿画面が開くリンク」（X アプリで @ymddev_jp にログインしていればそのまま投稿できる）

## 守ること
- ymd dev 名義だけ。ほかのアカウント・サイトとは相互にリンクしない。
- ほかのサイトの文章をそのまま貼らない。参考ページのリンクは消さない。
