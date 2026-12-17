import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Download, Trash2, Columns2, Heart, ShoppingBag, History, Bookmark } from "lucide-react";
import api, { authMediaUrl, garmentImageUrl } from "../services/api";
import { useAuth } from "../context/AuthContextStore";

export default function Dashboard() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get("tab") || "history");
  const [history, setHistory] = useState([]);
  const [looks, setLooks] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [cart, setCart] = useState([]);
  const [compareIds, setCompareIds] = useState([]);

  useEffect(() => {
    if (!user) return;

    let ignore = false;
    Promise.all([
      api.get("/api/tryon/history"),
      api.get("/api/looks"),
      api.get("/api/favourites"),
      api.get("/api/cart"),
    ]).then(([h, l, f, c]) => {
      if (ignore) return;
      setHistory(h.data);
      setLooks(l.data);
      setFavourites(f.data);
      setCart(c.data);
    });

    return () => {
      ignore = true;
    };
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-md mx-auto text-center py-20 px-4">
        <p className="text-gray-600 mb-4">Please log in to view your wardrobe, history, and cart.</p>
        <Link to="/login" className="bg-purple-600 text-white px-6 py-2.5 rounded-full font-semibold">Log in</Link>
      </div>
    );
  }

  const toggleCompare = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 2 ? [...prev, id] : [prev[1], id]
    );
  };

  const comparedJobs = history.filter((j) => compareIds.includes(j.id));

  const tabs = [
    { id: "history", label: "Try-On History", icon: History },
    { id: "looks", label: "Saved Looks", icon: Bookmark },
    { id: "favourites", label: "Favourites", icon: Heart },
    { id: "cart", label: `Cart (${cart.length})`, icon: ShoppingBag },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">{user.name}'s Wardrobe</h1>
        <p className="text-sm text-gray-500 mt-1">{user.email}</p>
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium cursor-pointer ${
              tab === id ? "bg-purple-600 text-white" : "bg-white border border-purple-100 text-gray-700"
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {/* Compare Banner */}
      {tab === "history" && comparedJobs.length === 2 && (
        <div className="mb-8 bg-white rounded-3xl border border-purple-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold flex items-center gap-2">
              <Columns2 className="w-4 h-4 text-purple-600" /> Side-by-Side Look Comparison
            </h2>
            <button onClick={() => setCompareIds([])} className="text-xs text-gray-500 hover:text-black cursor-pointer">
              Clear Compare
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {comparedJobs.map((j) => (
              <img key={j.id} src={authMediaUrl(j.result_url)} alt="Compared look" className="w-full max-h-96 object-contain rounded-2xl bg-purple-50" />
            ))}
          </div>
        </div>
      )}

      {tab === "history" && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {history.map((j) => (
            <div key={j.id} className="bg-white rounded-2xl border border-purple-100 p-4 shadow-xs">
              {j.result_url ? (
                <img src={authMediaUrl(j.result_url)} alt="Try-on" className="w-full h-64 object-contain rounded-xl bg-purple-50" />
              ) : (
                <div className="w-full h-64 rounded-xl bg-gray-100 flex items-center justify-center text-xs text-gray-500">{j.status}</div>
              )}
              <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
                <span className="font-semibold text-gray-800">{j.status}</span>
                <span>{new Date(j.created_at).toLocaleTimeString()}</span>
              </div>
              {j.status === "COMPLETED" && (
                <div className="mt-3 flex gap-2">
                  <a
                    href={authMediaUrl(`/api/tryon/${j.id}/download`)}
                    download
                    className="flex-1 py-2 rounded-lg bg-black text-white text-xs font-semibold flex items-center justify-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> Download
                  </a>
                  <button
                    onClick={() => toggleCompare(j.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                      compareIds.includes(j.id) ? "bg-purple-600 text-white border-purple-600" : "border-gray-200 text-gray-700"
                    }`}
                  >
                    Compare
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "looks" && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {looks.map((l) => (
            <div key={l.id} className="bg-white rounded-2xl border border-purple-100 p-4 flex flex-col justify-between">
              <img
                src={authMediaUrl(`/api/tryon/${l.tryon_job_id}/result`)}
                alt={l.title}
                className="w-full h-64 object-contain rounded-xl bg-purple-50"
              />
              <div className="mt-3 flex items-center justify-between">
                <span className="font-semibold text-sm">{l.title}</span>
                <button
                onClick={async () => { await api.delete(`/api/looks/${l.id}`); setLooks((prev) => prev.filter((x) => x.id !== l.id)); }}
                  className="text-gray-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "favourites" && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {favourites.map((g) => (
            <div key={g.id} className="bg-white rounded-2xl border border-purple-100 p-4">
              <img src={garmentImageUrl(g.id, true)} alt={g.name} className="w-full h-56 object-cover rounded-xl" />
              <h3 className="font-semibold text-sm mt-3">{g.name}</h3>
              <div className="mt-3 flex gap-2">
                <Link to={`/studio?garment=${g.id}`} className="flex-1 text-center py-2 rounded-lg bg-purple-600 text-white text-xs font-semibold">
                  Try On
                </Link>
                <button
                  onClick={async () => { await api.delete(`/api/favourites/${g.id}`); setFavourites((prev) => prev.filter((x) => x.id !== g.id)); }}
                  className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "cart" && (
        <div className="bg-white rounded-3xl border border-purple-100 p-6">
          {cart.length === 0 ? (
            <p className="text-sm text-gray-500">Your shopping cart is empty.</p>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center justify-between border-b border-gray-100 pb-4">
                  <div className="flex items-center gap-4">
                    <img src={garmentImageUrl(item.garment.id)} alt={item.garment.name} className="w-16 h-20 object-cover rounded-xl" />
                    <div>
                      <p className="font-semibold">{item.garment.name}</p>
                      <p className="text-xs text-gray-500">Size {item.selected_size} · Qty {item.quantity}</p>
                      <p className="text-sm font-bold text-purple-700">${(item.garment.price * item.quantity).toFixed(2)}</p>
                    </div>
                  </div>
                  <button
                    onClick={async () => { await api.delete(`/api/cart/${item.id}`); setCart((prev) => prev.filter((x) => x.id !== item.id)); }}
                    className="text-gray-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <div className="pt-2 flex items-center justify-between">
                <p className="text-lg font-bold">
                  Total: ${cart.reduce((sum, i) => sum + i.garment.price * i.quantity, 0).toFixed(2)}
                </p>
                <button
                  onClick={() => alert("Checkout integration placeholder — ready for Stripe/Razorpay!")}
                  className="bg-black text-white px-6 py-2.5 rounded-full text-sm font-semibold hover:bg-purple-700 cursor-pointer"
                >
                  Proceed to Checkout
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}