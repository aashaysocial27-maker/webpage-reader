// Simple "Reader" server: fetches a URL, extracts the main article, returns clean HTML.
const http = require("http");
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { Readability } = require("@mozilla/readability");

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, "public");

async function extract(url) {
  const u = new URL(url);
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("Only http/https URLs are supported");

  const res = await fetch(u, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; URLReader/1.0)",
      Accept: "text/html,application/xhtml+xml",
    },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`Site responded with ${res.status}`);
  const html = await res.text();

  const dom = new JSDOM(html, { url: res.url });
  const article = new Readability(dom.window.document).parse();
  if (!article || !article.content) throw new Error("Couldn't find readable content on that page");

  // Strip anything script-like that could survive extraction
  const clean = new JSDOM(article.content).window.document;
  clean.querySelectorAll("script,style,iframe,object,embed,form").forEach((n) => n.remove());
  clean.querySelectorAll("*").forEach((el) => {
    [...el.attributes].forEach((a) => {
      if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) el.removeAttribute(a.name);
    });
  });

  return {
    title: article.title,
    byline: article.byline,
    siteName: article.siteName,
    excerpt: article.excerpt,
    length: article.length,
    url: res.url,
    content: clean.body.innerHTML,
  };
}

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

http
  .createServer(async (req, res) => {
    const reqUrl = new URL(req.url, `http://${req.headers.host}`);

    if (reqUrl.pathname === "/api/read") {
      const target = reqUrl.searchParams.get("url");
      res.setHeader("Content-Type", "application/json");
      try {
        if (!target) throw new Error("Missing ?url=");
        res.end(JSON.stringify(await extract(target)));
      } catch (e) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: e.message }));
      }
      return;
    }

    const file = path.join(PUBLIC, reqUrl.pathname === "/" ? "index.html" : reqUrl.pathname);
    if (!file.startsWith(PUBLIC) || !fs.existsSync(file)) {
      res.statusCode = 404;
      return res.end("Not found");
    }
    res.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
    fs.createReadStream(file).pipe(res);
  })
  .listen(PORT, () => console.log(`Reader running at http://localhost:${PORT}`));
