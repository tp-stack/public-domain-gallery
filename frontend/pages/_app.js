import "../styles/globals.css";
import { AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";

export default function App({ Component, pageProps }) {
  return (
    <div className="min-h-screen bg-gallery-900">
      <Navbar />
      <AnimatePresence mode="wait">
        <Component {...pageProps} />
      </AnimatePresence>
    </div>
  );
}
