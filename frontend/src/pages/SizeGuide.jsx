import { useState } from "react";
import { Ruler, CheckCircle2 } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContextStore";

const SIZE_TABLE = [
  { size: "S", chest: [86, 94], waist: [70, 78] },
  { size: "M", chest: [95, 102], waist: [79, 86] },
  { size: "L", chest: [103, 110], waist: [87, 94] },
  { size: "XL", chest: [111, 120], waist: [95, 104] },
];

export default function SizeGuide() {
  const { user, setUser } = useAuth();
  const [height, setHeight] = useState(user?.height_cm || 175);
  const [weight, setWeight] = useState(user?.weight_kg || 70);
  const [chest, setChest] = useState(user?.chest_cm || 96);
  const [waist, setWaist] = useState(user?.waist_cm || 82);
  const [fit, setFit] = useState("regular");
  const [result, setResult] = useState(null);

  const calculate = async (e) => {
    e.preventDefault();
    const c = Number(chest);
    const w = Number(waist);
    let idx = SIZE_TABLE.findIndex((row) => c <= row.chest[1] && w <= row.waist[1]);
    if (idx === -1) idx = SIZE_TABLE.length - 1;
    if (fit === "oversized" && idx < SIZE_TABLE.length - 1) idx += 1;
    if (fit === "slim" && idx > 0 && c <= SIZE_TABLE[idx].chest[0] + 2) idx -= 1;

    const chosen = SIZE_TABLE[idx];
    setResult({
      size: chosen.size,
      note: `Matched Chest ${c} cm & Waist ${w} cm with ${fit} fit preference.`,
    });

    if (user) {
      const { data } = await api.put("/api/auth/me/measurements", {
        height_cm: Number(height),
        weight_kg: Number(weight),
        chest_cm: c,
        waist_cm: w,
      });
      setUser(data);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl border border-purple-100 p-8 shadow-xs">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2.5 rounded-xl bg-purple-100 text-purple-700"><Ruler className="w-5 h-5" /></div>
          <h1 className="text-2xl font-bold">Smart Size Recommendation</h1>
        </div>
        <p className="text-sm text-gray-500 mb-6">
          Enter your measurements and fit preference to find your best StyleFit size.
        </p>

        <form onSubmit={calculate} className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-gray-600">Height (cm)</label>
            <input type="number" value={height} onChange={(e) => setHeight(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-gray-300" />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600">Weight (kg)</label>
            <input type="number" value={weight} onChange={(e) => setWeight(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-gray-300" />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600">Chest (cm)</label>
            <input type="number" value={chest} onChange={(e) => setChest(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-gray-300" />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600">Waist (cm)</label>
            <input type="number" value={waist} onChange={(e) => setWaist(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-gray-300" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-gray-600">Fit Preference</label>
            <select value={fit} onChange={(e) => setFit(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-gray-300">
              <option value="slim">Slim Fit</option>
              <option value="regular">Regular Fit</option>
              <option value="oversized">Oversized / Relaxed</option>
            </select>
          </div>
          <button className="sm:col-span-2 mt-2 py-3 rounded-full bg-purple-600 text-white font-semibold hover:bg-purple-700 cursor-pointer">
            Recommend My Size
          </button>
        </form>

        {result && (
          <div className="mt-6 p-5 rounded-2xl bg-purple-50 border border-purple-200 flex items-center gap-4">
            <CheckCircle2 className="w-8 h-8 text-purple-600 shrink-0" />
            <div>
              <p className="text-lg font-bold">Recommended Size: <span className="text-purple-700">{result.size}</span></p>
              <p className="text-xs text-gray-600 mt-0.5">{result.note}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}