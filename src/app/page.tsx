import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import DualEngine from "./components/DualEngine";
import Architecture from "./components/Architecture";
import PricingDisruptor from "./components/PricingDisruptor";
import Footer from "./components/Footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <Hero />
        <DualEngine />
        <Architecture />
        <PricingDisruptor />
      </main>
      <Footer />
    </>
  );
}
