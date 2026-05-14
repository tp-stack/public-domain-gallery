import { useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { motion } from "framer-motion";
import { supabase } from "../lib/supabase";

export async function getServerSideProps() {
  const { data: artworks } = await supabase
    .from("artworks")
    .select("id, source_id, title, artist, year, movement, origin, museum, image_url_hd, description, highlight, room_id")
    .not("image_url_hd", "is", null)
    .order("year", { ascending: true, nullsFirst: false });

  const { data: layout } = await supabase
    .from("gallery_layout")
    .select("*")
    .order("sort_order");

  const gallery = {
    layout: (layout || []).map((r) => ({
      id: r.id,
      name: r.name,
      movement: r.movement,
      artwork_ids: r.artwork_ids || [],
      style: r.style || {},
    })),
  };

  const lookup = {};
  for (const art of artworks || []) {
    lookup[art.id] = { ...art, image_url: art.image_url_hd, highlight: !!art.highlight };
  }

  return { props: { artworks: lookup, gallery } };
}

export default function Tour({ artworks, gallery }) {
  const [currentRoom, setCurrentRoom] = useState(0);
  const [currentArtIndex, setCurrentArtIndex] = useState(0);

  const rooms = gallery?.layout || [];
  const currentRoomData = rooms[currentRoom];
  const roomArtworks = currentRoomData
    ? currentRoomData.artwork_ids.map((id) => artworks[id]).filter(Boolean)
    : [];
  const currentArt = roomArtworks[currentArtIndex] || null;

  const navigate = (direction) => {
    if (direction === "prev" && currentArtIndex > 0) {
      setCurrentArtIndex(currentArtIndex - 1);
    } else if (direction === "next" && currentArtIndex < roomArtworks.length - 1) {
      setCurrentArtIndex(currentArtIndex + 1);
    }
  };

  return (
    <>
      <Head>
        <title>3D Tour - Virtual Gallery</title>
      </Head>

      <div className="min-h-screen pt-24 pb-16">
        <div className="px-6 max-w-7xl mx-auto mb-8">
          <Link href="/" className="text-gallery-400 hover:text-gold-400 transition-colors text-sm">
            Back to Home
          </Link>
        </div>

        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <p className="text-gold-500 uppercase tracking-widest text-xs mb-3">3D Walkthrough</p>
            <h1 className="font-display text-5xl md:text-6xl text-gallery-50 mb-4">
              Gallery Tour
            </h1>
          </motion.div>

          <div className="gold-line mb-12" />

          {rooms.length > 0 ? (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                  <motion.div
                    key={`${currentRoom}-${currentArtIndex}`}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                    className="relative rounded-2xl overflow-hidden gold-glow aspect-[4/3] bg-gallery-800"
                  >
                    {currentArt && (
                      <img
                        src={currentArt.image_url}
                        alt={currentArt.title}
                        className="w-full h-full object-contain p-4"
                      />
                    )}
                  </motion.div>

                  <div className="flex justify-between items-center mt-6">
                    <button
                      onClick={() => navigate("prev")}
                      disabled={currentArtIndex === 0}
                      className="px-6 py-2 border border-gallery-600 text-gallery-300 rounded-full disabled:opacity-30 disabled:cursor-not-allowed hover:border-gold-500 hover:text-gold-400 transition-all"
                    >
                      Previous
                    </button>
                    <span className="text-gallery-400 text-sm">
                      {currentArtIndex + 1} of {roomArtworks.length}
                    </span>
                    <button
                      onClick={() => navigate("next")}
                      disabled={currentArtIndex === roomArtworks.length - 1}
                      className="px-6 py-2 border border-gallery-600 text-gallery-300 rounded-full disabled:opacity-30 disabled:cursor-not-allowed hover:border-gold-500 hover:text-gold-400 transition-all"
                    >
                      Next
                    </button>
                  </div>
                </div>

                <div>
                  <div className="sticky top-28">
                    <h2 className="font-display text-2xl text-gallery-50 mb-2">
                      {currentRoomData?.name || "Gallery"}
                    </h2>
                    <p className="text-gallery-400 text-sm mb-6">
                      Room {currentRoom + 1} of {rooms.length} ({roomArtworks.length} artworks)
                    </p>

                    {currentArt && (
                      <Link href={`/artwork/${currentArt.source_id}`}>
                        <div className="p-4 rounded-xl bg-gallery-800 border border-gallery-700 hover:border-gold-500/30 transition-all cursor-pointer mb-6">
                          <h3 className="font-display text-xl text-gallery-50 mb-1">
                            {currentArt.title}
                          </h3>
                          <p className="text-gallery-400">{currentArt.artist}, {currentArt.year}</p>
                          <p className="text-gallery-500 text-sm mt-2">{currentArt.description}</p>
                        </div>
                      </Link>
                    )}

                    <div className="flex flex-wrap gap-2 mb-6">
                      {rooms.map((room, i) => (
                        <button
                          key={room.id}
                          onClick={() => { setCurrentRoom(i); setCurrentArtIndex(0); }}
                          className={`px-3 py-1 text-xs rounded-full border transition-all ${
                            i === currentRoom
                              ? "border-gold-500 text-gold-400 bg-gold-500/10"
                              : "border-gallery-600 text-gallery-400 hover:border-gallery-400"
                          }`}
                        >
                          {room.movement}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-24">
              <p className="text-gallery-400 text-xl">No gallery rooms available.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
