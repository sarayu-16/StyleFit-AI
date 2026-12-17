import { useEffect, useState } from "react";
import { Trash2, Plus } from "lucide-react";
import api, { garmentImageUrl } from "../services/api";
import { useAuth } from "../context/AuthContextStore";

export default function Admin() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [garments, setGarments] = useState([]);
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("StyleFit Studio");
  const [category, setCategory] = useState("tops");
  const [vtonDesc, setVtonDesc] = useState("casual shirt");
  const [price, setPrice] = useState("49.99");
  const [image, setImage] = useState(null);

  const loadData = async () => {
    const [s, g] = await Promise.all([api.get("/api/garments/admin/stats"), api.get("/api/garments")]);
    setStats(s.data);
    setGarments(g.data);
  };

  useEffect(() => {
    if (user?.role !== "admin") return;

    let ignore = false;
    Promise.all([
      api.get("/api/garments/admin/stats"),
      api.get("/api/garments"),
    ]).then(([statsResponse, garmentsResponse]) => {
      if (ignore) return;
      setStats(statsResponse.data);
      setGarments(garmentsResponse.data);
    });

    return () => {
      ignore = true;
    };
  }, [user]);

  if (user?.role !== "admin") {
    return <div className="max-w-xl mx-auto py-20 text-center text-gray-500">Admin privileges required.</div>;
  }

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!image) return alert("Select a garment image");
    const form = new FormData();
    form.append("name", name);
    form.append("brand", brand);
    form.append("category", category);
    form.append("vton_description", vtonDesc);
    form.append("price", price);
    form.append("image", image);
    await api.post("/api/garments", form);
    setName("");
    setImage(null);
    loadData();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <h1 className="text-3xl font-bold">Admin Dashboard</h1>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            ["Total Garments", stats.total_garments],
            ["Total Try-On Jobs", stats.total_jobs],
            ["Completed Jobs", stats.completed_jobs],
            ["Failed Jobs", stats.failed_jobs],
          ].map(([label, val]) => (
            <div key={label} className="bg-white rounded-2xl border border-purple-100 p-5">
              <p className="text-xs text-gray-500">{label}</p>
              <p className="text-2xl font-bold text-purple-700 mt-1">{val}</p>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleAdd} className="bg-white rounded-3xl border border-purple-100 p-6 grid md:grid-cols-3 gap-4">
        <h2 className="md:col-span-3 font-semibold text-lg flex items-center gap-2"><Plus className="w-4 h-4" /> Add New Garment</h2>
        <input required placeholder="Garment Name" value={name} onChange={(e) => setName(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
        <input required placeholder="Brand" value={brand} onChange={(e) => setBrand(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm">
          <option value="tops">Tops</option>
          <option value="jeans">Jeans & Trousers</option>
          <option value="dresses">Dresses</option>
          <option value="jackets">Jackets</option>
          <option value="accessories">Accessories</option>
        </select>
        <input required placeholder="AI Description (e.g. black jacket)" value={vtonDesc} onChange={(e) => setVtonDesc(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
        <input required type="number" step="0.01" placeholder="Price" value={price} onChange={(e) => setPrice(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
        <input required type="file" accept="image/*" onChange={(e) => setImage(e.target.files?.[0])} className="text-sm py-2" />
        <button className="md:col-span-3 py-2.5 rounded-full bg-black text-white text-sm font-semibold hover:bg-purple-700 cursor-pointer">
          Upload Garment
        </button>
      </form>

      <div className="bg-white rounded-3xl border border-purple-100 p-6 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-gray-500 border-b border-gray-100">
            <tr>
              <th className="pb-3">Garment</th>
              <th className="pb-3">Category</th>
              <th className="pb-3">Price</th>
              <th className="pb-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {garments.map((g) => (
              <tr key={g.id}>
                <td className="py-3 flex items-center gap-3">
                  <img src={garmentImageUrl(g.id)} alt={g.name} className="w-10 h-12 object-cover rounded-lg" />
                  <span className="font-medium">{g.name}</span>
                </td>
                <td className="py-3 capitalize">{g.category}</td>
                <td className="py-3 font-semibold">${g.price.toFixed(2)}</td>
                <td className="py-3 text-right">
                  <button
                    onClick={async () => { await api.delete(`/api/garments/${g.id}`); loadData(); }}
                    className="text-gray-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}