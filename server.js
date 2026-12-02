// Local dev server (on Vercel, api/read.js + public/ are used instead).
const http = require("http");
const fs = require("fs");
const path = require("path");
const readHandler = require("./api/read");

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, "public");

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

http
  .createServer(async (req, res) => {
    const reqUrl = new URL(req.url, `http://${req.headers.host}`);

    if (reqUrl.pathname === "/api/read") {
      // Give the Vercel-style handler the req.query / res.status / res.send it expects
      req.query = Object.fromEntries(reqUrl.searchParams);
      res.status = (code) => ((res.statusCode = code), res);
      res.send = (body) => res.end(body);
      return readHandler(req, res);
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
