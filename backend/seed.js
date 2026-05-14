const { getDb, saveDb } = require("./db");
const fs = require("fs");
const path = require("path");

async function seed() {
  const dataPath = path.join(__dirname, "../data/artworks.json");

  if (!fs.existsSync(dataPath)) {
    console.error("data/artworks.json not found. Run the agent pipeline first.");
    process.exit(1);
  }

  const data = JSON.parse(fs.readFileSync(dataPath, "utf-8"));
  const db = await getDb();

  const roomMap = {};
  for (const room of data.gallery.layout) {
    for (const artId of room.artwork_ids) {
      roomMap[artId] = room.id;
    }
  }

  for (const art of data.artworks) {
    db.run(
      `INSERT OR REPLACE INTO artworks
        (id, title, artist, year, movement, origin, medium, museum,
         image_url, dimensions, description, description_long,
         audio_narration, tags, highlight, room_id)
      VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        art.id,
        art.title,
        art.artist,
        art.year,
        art.movement,
        art.origin,
        art.medium,
        art.museum,
        art.image_url,
        art.dimensions || null,
        art.description || null,
        art.description_long || null,
        art.audio_narration || null,
        JSON.stringify(art.tags || []),
        art.highlight ? 1 : 0,
        roomMap[art.id] || null,
      ]
    );
  }

  saveDb();

  const count = db.exec("SELECT COUNT(*) as c FROM artworks")[0].values[0][0];
  console.log(`Seeded ${count} artworks into the database.`);
}

seed().catch(console.error);
