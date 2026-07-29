import Database from "bun:sqlite";
import { mkdirSync } from "fs";

mkdirSync("./data", { recursive: true });
const db = new Database(process.env.DATABASE_URL || "./data/app.db");

db.exec(`
  CREATE TABLE IF NOT EXISTS favorites (
    date TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    media_type TEXT NOT NULL,
    saved_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

export default db;
