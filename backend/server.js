const express = require("express");
const cors = require("cors");
const { WebSocketServer } = require("ws");
const http = require("http");
const path = require("path");
const fs = require("fs");
const { getDb, saveDb } = require("./db");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;
let db = null;

function queryAll(sql, params = []) {
  if (!db) return [];
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

async function init() {
  db = await getDb();

  app.get("/api/gallery", (req, res) => {
    const dataPath = path.join(__dirname, "../data/artworks.json");
    if (!fs.existsSync(dataPath)) return res.json({ rooms: [] });
    const data = JSON.parse(fs.readFileSync(dataPath, "utf-8"));
    res.json(data.gallery);
  });

  app.get("/api/artworks", (req, res) => {
    const { movement, artist, search, room, limit, offset } = req.query;

    let sql = "SELECT * FROM artworks WHERE 1=1";
    const params = [];

    if (movement) {
      sql += " AND movement = ?";
      params.push(movement);
    }
    if (artist) {
      sql += " AND artist LIKE ?";
      params.push(`%${artist}%`);
    }
    if (search) {
      sql += " AND (title LIKE ? OR artist LIKE ? OR description LIKE ?)";
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (room) {
      sql += " AND room_id = ?";
      params.push(room);
    }

    sql += " ORDER BY year ASC";

    if (limit) {
      sql += " LIMIT ? OFFSET ?";
      params.push(parseInt(limit), parseInt(offset || 0));
    }

    const rows = queryAll(sql, params);
    for (const art of rows) {
      art.tags = JSON.parse(art.tags || "[]");
      art.highlight = !!art.highlight;
    }
    res.json(rows);
  });

  app.get("/api/artworks/:id", (req, res) => {
    const art = queryOne("SELECT * FROM artworks WHERE id = ?", [req.params.id]);
    if (!art) return res.status(404).json({ error: "Artwork not found" });
    art.tags = JSON.parse(art.tags || "[]");
    art.highlight = !!art.highlight;
    res.json(art);
  });

  app.get("/api/movements", (req, res) => {
    const rows = queryAll(
      "SELECT movement, COUNT(*) as count FROM artworks GROUP BY movement ORDER BY count DESC"
    );
    res.json(rows.map((r) => ({ movement: r.movement, count: r.count })));
  });

  app.post("/api/favorites", (req, res) => {
    const { session_id, artwork_id } = req.body;
    const existing = queryOne(
      "SELECT * FROM favorites WHERE session_id = ? AND artwork_id = ?",
      [session_id, artwork_id]
    );

    if (existing) {
      db.run("DELETE FROM favorites WHERE session_id = ? AND artwork_id = ?",
        [session_id, artwork_id]);
      saveDb();
      res.json({ favorited: false });
    } else {
      db.run("INSERT INTO favorites (session_id, artwork_id) VALUES (?, ?)",
        [session_id, artwork_id]);
      saveDb();
      res.json({ favorited: true });
    }
  });

  app.get("/api/favorites/:session_id", (req, res) => {
    const rows = queryAll(`
      SELECT a.* FROM artworks a
      JOIN favorites f ON a.id = f.artwork_id
      WHERE f.session_id = ?
    `, [req.params.session_id]);
    for (const art of rows) {
      art.tags = JSON.parse(art.tags || "[]");
    }
    res.json(rows);
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: "/ws" });

  let visitorCount = 0;
  const clients = new Set();

  wss.on("connection", (ws) => {
    clients.add(ws);
    visitorCount++;
    broadcast({ type: "visitors", count: visitorCount });

    ws.on("close", () => {
      clients.delete(ws);
      visitorCount = Math.max(0, visitorCount - 1);
      broadcast({ type: "visitors", count: visitorCount });
    });
  });

  function broadcast(data) {
    const msg = JSON.stringify(data);
    for (const client of clients) {
      if (client.readyState === 1) client.send(msg);
    }
  }

  server.listen(PORT, () => {
    console.log(`Virtual Gallery API running on http://localhost:${PORT}`);
  });
}

init().catch(console.error);
