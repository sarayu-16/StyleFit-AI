import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, Search, Sparkles, ShoppingBag } from "lucide-react";
import api, { garmentImageUrl } from "../services/api";
import { useAuth } from "../context/AuthContextStore";

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "tops", label: "Tops" },
  { id: "jeans", label: "Jeans & Trousers" },
  { id: "dresses", label: "Dresses" },
  { id: "jackets", label: "Jackets" },
  { id: "accessories", label: "Accessories" },
];

export default function Catalog() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [garments, setGarments] = useState([]);
  const [favIds, setFavIds] = useState(new Set());
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");

  const loadGarments = async () => {
    const params = {};
    if (category !== "all") params.category = category;
    if (search.trim()) params.search = search.trim();
    const { data } = await api.get("/api/garments", { params });
    setGarments(data);
  };

  useEffect(() => {
    let ignore = false;
    const params = {};
    if (category !== "all") params.category = category;
    api.get("/api/garments", { params }).then(({ data }) => {
      if (!ignore) setGarments(data);
    });
    return () => {
      ignore = true;
    };
  }, [category]);

  useEffect(() => {
    if (!user) return;
    api.get("/api/favourites").then(({ data }) => setFavIds(new Set(data.map((g) => g.id)))).catch(() => {});
  }, [user]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const toggleFav = async (garmentId) => {
    if (!user) return navigate("/login");
    if (favIds.has(garmentId)) {
      await api.delete(`/api/favourites/${garmentId}`);
      setFavIds((prev) => { const n = new Set(prev); n.delete(garmentId); return n; });
    } else {
      await api.post(`/api/favourites/${garmentId}`);
      setFavIds((prev) => new Set(prev).add(garmentId));
      showToast("Saved to Favourites");
    }
  };

  const addToCart = async (garmentId) => {
    if (!user) return navigate("/login");
    await api.post("/api/cart", { garment_id: garmentId, selected_size: "M", quantity: 1 });
    showToast("Added to Shopping Cart");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-black text-white px-4 py-2.5 rounded-full text-sm shadow-lg">
          {toast}
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Fashion Catalog</h1>
          <p className="text-sm text-gray-500 mt-1">Select any piece to try it on virtually in the Studio.</p>
        </div>
        <form
          onSubmit={(e) => { e.preventDefault(); loadGarments(); }}
          className="flex items-center gap-2 bg-white border border-purple-200 rounded-full px-4 py-2 w-full md:w-80"
        >
          <Search className="w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search outfits or brands..."
            className="text-sm w-full focus:outline-none"
          />
        </form>
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setCategory(cat.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition cursor-pointer ${
              category === cat.id
                ? "bg-purple-600 text-white"
                : "bg-white border border-purple-100 text-gray-700 hover:border-purple-400"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {garments.map((g) => (
          <div key={g.id} className="bg-white rounded-2xl border border-purple-100 overflow-hidden shadow-xs flex flex-col">
            <div className="relative aspect-[3/4] bg-purple-50 overflow-hidden">
              <img src={garmentImageUrl(g.id, true)} alt={g.name} className="w-full h-full object-cover" />
              <button
                onClick={() => toggleFav(g.id)}
                className="absolute top-3 right-3 p-2 rounded-full bg-white/90 hover:bg-white shadow-xs cursor-pointer"
                title="Save to Favourites"
              >
                <Heart className={`w-4 h-4 ${favIds.has(g.id) ? "fill-purple-600 text-purple-600" : "text-gray-600"}`} />
              </button>
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-purple-600 font-semibold">{g.brand}</p>
                <h3 className="font-semibold text-base mt-0.5">{g.name}</h3>
                <p className="text-sm font-bold text-gray-900 mt-1">${g.price.toFixed(2)}</p>
              </div>
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => navigate(`/studio?garment=${g.id}`)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 bg-purple-600 text-white text-xs font-semibold py-2.5 rounded-xl hover:bg-purple-700 transition cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Try On
                </button>
                <button
                  onClick={() => addToCart(g.id)}
                  className="p-2.5 rounded-xl border border-gray-200 hover:border-purple-400 text-gray-700 cursor-pointer"
                  title="Add to Cart"
                >
                  <ShoppingBag className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}