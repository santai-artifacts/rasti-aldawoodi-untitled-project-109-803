import { Hono } from "hono";
import { serveStatic } from "hono/bun";
import db from "./db";

const app = new Hono();
const NASA_API_KEY = process.env.NASA_API_KEY;

if (!NASA_API_KEY) {
  console.error("NASA_API_KEY is not set — set it in your secrets before deploying.");
}

// Proxy NASA APOD API to keep the key server-side
app.get("/api/apod", async (c) => {
  if (!NASA_API_KEY) {
    return c.json({ error: "NASA_API_KEY secret is not configured." }, 503);
  }

  const date = c.req.query("date") || "";
  const url = new URL("https://api.nasa.gov/planetary/apod");
  url.searchParams.set("api_key", NASA_API_KEY);
  if (date) url.searchParams.set("date", date);
  url.searchParams.set("thumbs", "true"); // get video thumbnails

  try {
    const res = await fetch(url.toString());
    const data = await res.json();
    if (!res.ok) return c.json(data, res.status as any);
    return c.json(data);
  } catch (e) {
    return c.json({ error: "Failed to reach NASA API." }, 502);
  }
});

// Favorites endpoints
app.get("/api/favorites", (c) => {
  const rows = db.query("SELECT * FROM favorites ORDER BY date DESC").all();
  return c.json(rows);
});

app.post("/api/favorites", async (c) => {
  const body = await c.req.json();
  const { date, title, url, media_type } = body;
  if (!date || !title || !url || !media_type) {
    return c.json({ error: "Missing fields" }, 400);
  }
  db.query(
    "INSERT OR REPLACE INTO favorites (date, title, url, media_type) VALUES (?, ?, ?, ?)"
  ).run(date, title, url, media_type);
  return c.json({ ok: true });
});

app.delete("/api/favorites/:date", (c) => {
  const date = c.req.param("date");
  db.query("DELETE FROM favorites WHERE date = ?").run(date);
  return c.json({ ok: true });
});

// Serve frontend
app.use("/*", serveStatic({ root: `${import.meta.dir}/public` }));

export default { port: process.env.PORT || 3000, fetch: app.fetch };
