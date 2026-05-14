import { useState, useEffect } from "react";
import Head from "next/head";
import { motion, AnimatePresence } from "framer-motion";
import ArtworkCard from "../components/ArtworkCard";
import ArtworkModal from "../components/ArtworkModal";
import FilterBar from "../components/FilterBar";
import { supabase } from "../lib/supabase";

const PAGE_SIZE = 50;

export async function getServerSideProps() {
  const { data: artworks } = await supabase
    .from("artworks")
    .select("id, source_id, title, artist, year, movement, origin, medium, museum, image_url_hd, dimensions, description, tags, highlight, room_id, source_api")
    .not("image_url_hd", "is", null)
    .order("year", { ascending: true, nullsFirst: false })
    .range(0, PAGE_SIZE - 1);

  const { data: movements } = await supabase
    .from("artworks")
    .select("movement");

  const { count: total } = await supabase
    .from("artworks")
    .select("*", { count: "exact", head: true })
    .not("image_url_hd", "is", null);

  const counts = {};
  for (const row of movements || []) {
    let m = row.movement;
    if (m?.startsWith("[")) { try { m = JSON.parse(m)[0] } catch { m = m.replace(/[\[\]"]/g, "").split(",")[0].trim() } }
    const key = m?.trim() || "Unknown";
    counts[key] = (counts[key] || 0) + 1;
  }

  const movementList = Object.entries(counts)
    .map(([movement, count]) => ({ movement, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 50);

  return {
    props: {
      artworks: (artworks || []).map((a) => ({ ...a, image_url: a.image_url_hd, highlight: !!a.highlight })),
      movements: movementList,
      total: total || 0,
    },
  };
}

export default function Gallery({ artworks: initialArtworks, movements, total }) {
  const [artworks, setArtworks] = useState(initialArtworks);
  const [selected, setSelected] = useState(null);
  const [activeMovement, setActiveMovement] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("masonry");
  const [loading, setLoading] = useState(false);
  const [offset, setOffset] = useState(PAGE_SIZE);
  const [hasMore, setHasMore] = useState(initialArtworks.length >= PAGE_SIZE);

  useEffect(() => {
    if (!activeMovement && !searchQuery) {
      setArtworks(initialArtworks);
      setOffset(PAGE_SIZE);
      setHasMore(initialArtworks.length >= PAGE_SIZE);
      return;
    }
    setLoading(true);
    setOffset(PAGE_SIZE);
    const params = new URLSearchParams();
    if (activeMovement) params.set("movement", activeMovement);
    if (searchQuery) params.set("search", searchQuery);
    params.set("limit", String(PAGE_SIZE));
    fetch(`/api/artworks?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setArtworks(data);
        setHasMore(data.length >= PAGE_SIZE);
        setLoading(false);
      });
  }, [activeMovement, searchQuery, initialArtworks]);

  const loadMore = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (activeMovement) params.set("movement", activeMovement);
    if (searchQuery) params.set("search", searchQuery);
    params.set("limit", String(PAGE_SIZE));
    params.set("offset", String(offset));
    fetch(`/api/artworks?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setArtworks((prev) => [...prev, ...data]);
        setOffset((prev) => prev + PAGE_SIZE);
        setHasMore(data.length >= PAGE_SIZE);
        setLoading(false);
      });
  };

  return (
    <>
      <Head>
        <title>Gallery - {total.toLocaleString()} Public Domain Masterpieces</title>
      </Head>

      <div className="min-h-screen pt-24 pb-16 px-6 max-w-7xl mx-auto">
        <div className="mb-12">
          <p className="text-gold-500 uppercase tracking-widest text-xs mb-3">Browse</p>
          <h1 className="font-display text-5xl md:text-6xl text-gallery-50">The Collection</h1>
          <p className="text-gallery-400 mt-4 text-lg">
            {total.toLocaleString()} artworks — {artworks.length > 0 ? `showing ${artworks.length}` : ""}
          </p>
        </div>

        <div className="gold-line mb-8" />

        <FilterBar
          movements={movements}
          activeMovement={activeMovement}
          onMovementChange={setActiveMovement}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          viewMode={viewMode}
          onViewChange={setViewMode}
        />

        <AnimatePresence mode="wait">
          <motion.div
            key={activeMovement || searchQuery || "all"}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className={
              viewMode === "masonry" ? "masonry mt-8"
                : viewMode === "grid" ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-8"
                : "flex flex-col gap-4 mt-8"
            }
          >
            {artworks.map((art, i) => (
              <ArtworkCard
                key={art.id}
                artwork={{ ...art, image_url: art.image_url_hd || art.image_url }}
                index={i}
                viewMode={viewMode}
                onClick={() => setSelected(art)}
              />
            ))}
          </motion.div>
        </AnimatePresence>

        {hasMore && !loading && (
          <div className="text-center mt-12">
            <button
              onClick={loadMore}
              className="px-8 py-3 border border-gold-500 text-gold-400 rounded-full hover:bg-gold-500/10 transition-all"
            >
              Load More
            </button>
          </div>
        )}

        {loading && (
          <div className="text-center mt-12">
            <p className="text-gallery-400 animate-pulse">Loading...</p>
          </div>
        )}

        {artworks.length === 0 && !loading && (
          <div className="text-center py-24">
            <p className="text-gallery-400 text-xl">No artworks found matching your criteria.</p>
            <button
              onClick={() => { setActiveMovement(null); setSearchQuery(""); }}
              className="mt-4 text-gold-500 hover:text-gold-400 transition-colors"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {selected && (
          <ArtworkModal artwork={{ ...selected, image_url: selected.image_url_hd || selected.image_url }} onClose={() => setSelected(null)} />
        )}
      </AnimatePresence>
    </>
  );
}
