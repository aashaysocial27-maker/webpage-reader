// GET /api/read?url=<article-url>
// Fetches the page and extracts the main readable article (Mozilla Readability).
// Runs as a Vercel serverless function; server.js reuses it for local dev.
const { parseHTML } = require("linkedom");
const { Readability } = require("@mozilla/readability");

async function extract(url) {
  const u = new URL(url);
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("Only http/https URLs are supported");

  const res = await fetch(u, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; WebpageReader/1.0)",
      Accept: "text/html,application/xhtml+xml",
    },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`Site responded with ${res.status}`);
  const html = await res.text();

  const { document } = parseHTML(html);
  // Make relative links/images absolute so they work on our page
  document.querySelectorAll("a[href], img[src]").forEach((el) => {
    const attr = el.hasAttribute("href") ? "href" : "src";
    try { el.setAttribute(attr, new URL(el.getAttribute(attr), res.url).href); } catch {}
  });
  const article = new Readability(document).parse();
  if (!article || !article.content) throw new Error("Couldn't find readable content on that page");

  // Strip anything script-like that could survive extraction
  const clean = parseHTML(`<!doctype html><html><body>${article.content}</body></html>`).document;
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


module.exports = async function handler(req, res) {
  const target = req.query.url;
  res.setHeader("Content-Type", "application/json");
  try {
    if (!target) throw new Error("Missing ?url=");
    const data = await extract(target);
    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).send(JSON.stringify(data));
  } catch (e) {
    res.status(400).send(JSON.stringify({ error: e.message }));
  }
};
