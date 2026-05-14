const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "gallery.db");

let db = null;

async function getDb() {
  if (db) return db;

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run("PRAGMA journal_mode = WAL");

  db.run(`
    CREATE TABLE IF NOT EXISTS artworks (
      id          TEXT PRIMARY KEY,
      title       TEXT NOT NULL,
      artist      TEXT NOT NULL,
      year        INTEGER,
      movement    TEXT,
      origin      TEXT,
      medium      TEXT,
      museum      TEXT,
      image_url   TEXT,
      dimensions  TEXT,
      description TEXT,
      description_long TEXT,
      audio_narration  TEXT,
      tags        TEXT,
      highlight   INTEGER DEFAULT 0,
      room_id     TEXT,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS favorites (
      session_id  TEXT,
      artwork_id  TEXT,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (session_id, artwork_id)
    )
  `);

  db.run("CREATE INDEX IF NOT EXISTS idx_artworks_movement ON artworks(movement)");
  db.run("CREATE INDEX IF NOT EXISTS idx_artworks_artist ON artworks(artist)");

  return db;
}

function saveDb() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

module.exports = { getDb, saveDb };
