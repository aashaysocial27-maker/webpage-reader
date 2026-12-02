// Vercel serverless function: GET /api/read?url=<article-url>
const { extract } = require("../lib/extract");

module.exports = async (req, res) => {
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
