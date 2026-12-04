// 週刊 Claude・AIニュースのページを作る。
//   入力: news/issues.json（号の一覧）と news/issues/<号>.html（本文）
//   出力: news/index.html（最新号＋過去号の一覧）と news/<号>.html（各号の固定ページ）
// 使い方: node scripts/build-news.mjs
// 公開前チェック: 個人情報や内部の運用に関わる語が本文にあれば、止めて知らせる。
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const newsDir = join(root, "news");
const SITE = "https://ymd-portfolio-site.pages.dev";
const meta = JSON.parse(readFileSync(join(newsDir, "issues.json"), "utf8"));
const issues = [...meta.issues].sort((a, b) => b.no - a.no);
if (!issues.length) throw new Error("issues.json に号がありません");

// 公開してはいけない語（名前・住む所・持ち物・内部の運用・ほかの名義）
const BLOCK = [
  "本庄", "いえラボ", "ielab", "よるラボ", "yorulab", "Surface", "Dell", "NAS", "DXP",
  "UGREEN", "状況モニター", "状況ボード", "司令塔", "AI運用の本部", "work-ops-hub",
  "gmail.com", "ymd.hude", "kakei", "Pixel", "claude.ai/artifact", "claude.ai/code/project",
];
const NOTICE =
  "このページは個人がAIの手を借りてまとめたもので、Anthropic社の公式ページではありません。内容は各社の公式発表をもとにしていますが、正確な情報は参考ページでご確認ください。";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const jpDate = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y}年${m}月${d}日`;
};

function loadBody(no) {
  const p = join(newsDir, "issues", `${no}.html`);
  if (!existsSync(p)) throw new Error(`本文がありません: news/issues/${no}.html`);
  const body = readFileSync(p, "utf8");
  const hits = BLOCK.filter((w) => body.toLowerCase().includes(w.toLowerCase()));
  if (hits.length) throw new Error(`第${no}号に公開できない語があります: ${hits.join("、")}`);
  if (/<script|on\w+=|javascript:/i.test(body)) throw new Error(`第${no}号にスクリプトが入っています`);
  if (!/id="refs"/.test(body) || !/<a href="https?:\/\//.test(body))
    throw new Error(`第${no}号に参考ページのリンクがありません`);
  return addDiagramText(body);
}

// 図（横長の SVG）はスマホでは小さくて読めないので、説明文を箇条書きにして並べる（スマホでは図の代わりに出す）
function addDiagramText(body) {
  return body.replace(
    /(<div class="news-diagram" role="img" aria-label="([^"]+)">[\s\S]*?<\/svg>\s*<\/div>)/g,
    (all, block, label) => {
      const items = label.split("。").map((t) => t.trim()).filter(Boolean);
      const list = items.map((t) => `      <li>${t}。</li>`).join("\n");
      return `${block}\n    <ul class="news-diagram__text">\n${list}\n    </ul>`;
    }
  );
}

function page({ title, desc, canonical, main }) {
  return `<!DOCTYPE html>
<html lang="ja">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <meta name="description" content="${esc(desc)}" />
    <meta name="theme-color" content="#1a2a4a" />
    <link rel="canonical" href="${canonical}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="ymd dev" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${SITE}/og.png" />
    <meta property="og:locale" content="ja_JP" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@ymddev_jp" />
    <title>${esc(title)}</title>
    <link rel="icon" href="../favicon.svg" type="image/svg+xml" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600;700&family=Shippori+Mincho:wght@500;600&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="../styles.css" />
    <link rel="stylesheet" href="./news.css" />
  </head>
  <body>
    <a class="skip" href="#main">本文へスキップ</a>
    <header class="site-header">
      <div class="site-header__inner">
        <a class="logo" href="../">ymd dev</a>
        <nav class="nav" aria-label="主なナビゲーション">
          <a href="../#apps">アプリ</a>
          <a href="./" aria-current="page">AIニュース</a>
          <a href="../#follow">開発のようす</a>
          <a href="../#support">応援・ご意見</a>
        </nav>
      </div>
    </header>
    <main id="main" class="news-wrap">
${main}
    </main>
    <footer class="site-footer">
      <div class="site-footer__inner">
        <p class="site-footer__line">© ${new Date().getFullYear()} ymd dev</p>
        <p class="site-footer__links">
          <a href="../legal/privacy.html">プライバシーポリシー</a>
          <a href="../legal/terms.html">利用規約</a>
          <a href="../legal/support.html">サポート</a>
        </p>
      </div>
    </footer>
  </body>
</html>
`;
}

function issueArticle(it, body, headingTag) {
  return `      <article class="news-issue" aria-labelledby="issue-${it.no}">
        <header class="news-head">
          <p class="news-eyebrow">第${it.no}号 ・ 対象期間 ${esc(it.period)} ・ ${jpDate(it.published)}公開</p>
          <${headingTag} id="issue-${it.no}" class="news-title">${esc(it.headline)}</${headingTag}>
        </header>
${body}
        <p class="news-notice">${NOTICE}</p>
        <p class="news-share"><a class="btn btn--ghost" href="${shareUrl(it)}" target="_blank" rel="noopener noreferrer">この号を X でシェア</a></p>
      </article>`;
}

function shareUrl(it) {
  const text = `週刊 Claude・AIニュース 第${it.no}号「${it.headline}」`;
  return `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(`${SITE}/news/${it.no}.html`)}`;
}

const intro = `      <section class="news-intro" aria-labelledby="news-top">
        <p class="news-eyebrow">ymd dev ・ 毎週日曜更新</p>
        <h1 id="news-top" class="news-h1">週刊 Claude・AIニュース</h1>
        <p class="news-lede">Claudeをふだん使いする人向けに、その週の大事な更新を平易な日本語でまとめています。情報はAIで集め、公式発表で確かめています。1つの情報源だけで確かめた内容には「報道による」「まとめサイト経由」と書いています。</p>
        <p class="news-updated">最終更新：${jpDate(meta.updated)}</p>
      </section>`;

const archive = `      <section class="news-archive" aria-labelledby="archive">
        <h2 id="archive">これまでの号</h2>
        <ul>
${issues
  .map(
    (it) =>
      `          <li><a href="./${it.no}.html"><span class="news-archive__no">第${it.no}号</span><span class="news-archive__t">${esc(it.headline)}</span><span class="news-archive__d">${esc(it.period)}</span></a></li>`
  )
  .join("\n")}
        </ul>
      </section>`;

const latest = issues[0];
const latestBody = loadBody(latest.no);
writeFileSync(
  join(newsDir, "index.html"),
  page({
    title: "週刊 Claude・AIニュース | ymd dev",
    desc: `最新号（第${latest.no}号）：${latest.points.join("／")}`,
    canonical: `${SITE}/news/`,
    main: `${intro}\n${issueArticle(latest, latestBody, "h2")}\n${archive}`,
  })
);

for (const it of issues) {
  const body = it.no === latest.no ? latestBody : loadBody(it.no);
  writeFileSync(
    join(newsDir, `${it.no}.html`),
    page({
      title: `第${it.no}号 ${it.headline} | 週刊 Claude・AIニュース`,
      desc: it.points.join("／"),
      canonical: `${SITE}/news/${it.no}.html`,
      main: `      <p class="news-back"><a href="./">← 最新号と過去の号の一覧へ</a></p>\n${issueArticle(it, body, "h1")}`,
    })
  );
}

// sitemap に各号を足す（無ければ）
const smPath = join(root, "sitemap.xml");
let sm = readFileSync(smPath, "utf8");
const urls = [`${SITE}/news/`, ...issues.map((it) => `${SITE}/news/${it.no}.html`)];
for (const u of urls) {
  if (!sm.includes(`<loc>${u}</loc>`)) {
    sm = sm.replace(
      "</urlset>",
      `  <url>\n    <loc>${u}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>\n</urlset>`
    );
  }
}
writeFileSync(smPath, sm);
console.log(`AIニュース: 第${latest.no}号を最新にして ${issues.length} 号ぶん作りました`);
// 告知文の下書き（issues.json の xPost）があれば、スマホで1回押すと X の投稿画面が開くリンクを出す
if (latest.xPost) {
  // X の数え方: URL は23、全角（日本語）は2、半角は1。合計280まで
  const noUrl = latest.xPost.replace(/https?:\/\/\S+/g, "");
  const urls = (latest.xPost.match(/https?:\/\/\S+/g) || []).length;
  const w = [...noUrl].reduce((a, c) => a + (c.codePointAt(0) <= 0x10ff ? 1 : 2), 0) + urls * 23;
  console.log(`X の告知文: 重み ${w}/280${w > 280 ? "（長すぎます。短くしてください）" : ""}`);
  if (w > 280) process.exitCode = 1;
  console.log(`X 投稿リンク: https://x.com/intent/post?text=${encodeURIComponent(latest.xPost)}`);
}
