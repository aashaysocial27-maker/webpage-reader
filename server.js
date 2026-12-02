// Local dev server (on Vercel, api/read.js + public/ are used instead).
const http = require("http");
const fs = require("fs");
const path = require("path");
const { extract } = require("./lib/extract");

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, "public");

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
