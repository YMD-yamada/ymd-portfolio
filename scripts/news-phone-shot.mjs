// AIニュースをスマホ（iPhone 13 相当）で見たときの画面写真を撮る。毎週の報告に添える用。
// 使い方: node scripts/news-phone-shot.mjs <出力フォルダ>
//   リポジトリの直下を http で配り、/news/ の上の方と全体を撮る。Playwright が要る。
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = process.argv[2] || ".";
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json" };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  try {
    const body = await readFile(join(root, p.replace(/\.\.+/g, "")));
    res.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream" });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const port = server.address().port;
const { chromium, devices } = createRequire(import.meta.url)("playwright");
const b = await chromium.launch();
const p = await (await b.newContext({ ...devices["iPhone 13"] })).newPage();
await p.goto(`http://localhost:${port}/news/`);
await p.waitForTimeout(1200);
await p.screenshot({ path: join(out, "news-phone-top.png") });
await p.screenshot({ path: join(out, "news-phone-full.png"), fullPage: true });
const wide = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
console.log(wide ? "注意: スマホで横にはみ出しています" : "スマホ幅で横のはみ出しなし");
await b.close();
server.close();
