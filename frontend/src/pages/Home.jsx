import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles, Camera, SlidersHorizontal, Ruler, ArrowRight, Shield } from "lucide-react";

export default function Home() {
  const steps = [
    { icon: Camera, title: "1. Upload Your Photo", desc: "Upload a front-facing photo with built-in AI quality validation and 24h auto-deletion." },
    { icon: Sparkles, title: "2. Pick Any Outfit", desc: "Choose tops, jackets, dresses, or jeans from the catalog and layer complete looks." },
    { icon: SlidersHorizontal, title: "3. Compare & Download", desc: "Inspect the before/after slider, save to your wardrobe, or download in HD." },
  ];

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 md:py-24 grid md:grid-cols-2 gap-12 items-center">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-semibold mb-5">
            <Sparkles className="w-3.5 h-3.5" /> Powered by Generative AI & Computer Vision
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-black leading-tight">
            Try Your Outfit with <span className="text-purple-600">AI</span> Before You Buy.
          </h1>
          <p className="mt-5 text-lg text-gray-600 leading-relaxed">
            StyleFit AI lets you virtually try on curated fashion pieces on your own photo, compare looks side-by-side,
            and get smart size guidance in seconds.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/studio"
              className="inline-flex items-center gap-2 bg-purple-600 text-white px-6 py-3.5 rounded-full font-semibold hover:bg-purple-700 transition shadow-sm"
            >
              Start Virtual Try-On <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/catalog"
              className="inline-flex items-center gap-2 bg-white border border-gray-300 text-black px-6 py-3.5 rounded-full font-semibold hover:border-purple-400 transition"
            >
              Browse Catalog
            </Link>
          </div>
          <div className="mt-6 flex items-center gap-2 text-xs text-gray-500">
            <Shield className="w-4 h-4 text-purple-600" />
            Private by design: EXIF stripped & temporary photos purged automatically after 24 hours.
          </div>
        </motion.div>

        <div className="relative rounded-3xl bg-gradient-to-br from-purple-100 via-white to-purple-50 border border-purple-200 p-8 shadow-sm">
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white p-5 border border-purple-100 shadow-xs">
              <Ruler className="w-6 h-6 text-purple-600 mb-3" />
              <h3 className="font-semibold text-sm">Smart Size Fit</h3>
              <p className="text-xs text-gray-500 mt-1">Body-chart & fit preference recommendations</p>
            </div>
            <div className="rounded-2xl bg-white p-5 border border-purple-100 shadow-xs">
              <SlidersHorizontal className="w-6 h-6 text-purple-600 mb-3" />
              <h3 className="font-semibold text-sm">Before / After</h3>
              <p className="text-xs text-gray-500 mt-1">Interactive slider & look comparison</p>
            </div>
            <div className="col-span-2 rounded-2xl bg-black text-white p-6">
              <p className="text-xs uppercase tracking-wider text-purple-300 font-semibold">Try-On Studio</p>
              <p className="text-lg font-bold mt-1">Realistic Cloth Overlay with IDM-VTON</p>
              <p className="text-xs text-gray-300 mt-2">Supports multi-garment outfit layering, instant download, and virtual wardrobe saving.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="text-2xl font-bold text-center mb-10">How StyleFit AI Works</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {steps.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-white rounded-2xl p-6 border border-purple-100 shadow-xs">
              <div className="w-11 h-11 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mb-4">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-lg">{title}</h3>
              <p className="text-sm text-gray-600 mt-2">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}