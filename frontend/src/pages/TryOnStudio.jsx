import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Upload, Sparkles, Download, Bookmark, Layers,
  AlertCircle, CheckCircle2, Clock, Loader2
} from "lucide-react";
import api, { authMediaUrl, garmentImageUrl } from "../services/api";
import { useAuth } from "../context/AuthContextStore";

const parseUtc = (iso) => new Date(iso?.endsWith("Z") ? iso : `${iso}Z`);

export default function TryOnStudio() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [garments, setGarments] = useState([]);
  const [selectedGarmentId, setSelectedGarmentId] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [baseJobId, setBaseJobId] = useState("");
  const [consent, setConsent] = useState(false);

  const [job, setJob] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sliderPos, setSliderPos] = useState(50);
  const [savedMsg, setSavedMsg] = useState("");
  const [countdownNow, setCountdownNow] = useState(0);

  useEffect(() => {
    api.get("/api/garments").then(({ data }) => {
      setGarments(data);
      const qId = searchParams.get("garment");
      if (qId && data.some((g) => String(g.id) === qId)) {
        setSelectedGarmentId(qId);
      } else if (data.length > 0) {
        setSelectedGarmentId(String(data[0].id));
      }
    });
  }, [searchParams]);

  // Poll job status every 2s while PENDING or PROCESSING
  useEffect(() => {
    if (!job || (job.status !== "PENDING" && job.status !== "PROCESSING")) return;
    const timer = setInterval(async () => {
      try {
        const { data } = await api.get(`/api/tryon/${job.id}`);
        setJob(data);
        if (data.status === "FAILED") {
          setError(data.error_message || "AI generation failed.");
        }
      } catch {
        clearInterval(timer);
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [job]);

  useEffect(() => {
    if (!job?.expires_at) return;
    const updateCountdown = () => setCountdownNow(Date.now());
    const initialTimer = setTimeout(updateCountdown, 0);
    const timer = setInterval(updateCountdown, 60000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(timer);
    };
  }, [job]);

  const handleFileChange = (file) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return setError("Please upload a JPG, PNG, or WEBP image.");
    }
    if (file.size > 5 * 1024 * 1024) {
      return setError("Image must be under 5 MB.");
    }
    setError("");
    setBaseJobId("");
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleGenerate = async () => {
    if (!user) return setError("Please log in first to run AI Virtual Try-On.");
    if (!photoFile && !baseJobId) return setError("Upload your photo first.");
    if (!selectedGarmentId) return setError("Select a garment.");
    if (!consent) return setError("Please accept the 24-hour privacy consent checkbox.");

    setError("");
    setSavedMsg("");
    setSubmitting(true);
    try {
      const form = new FormData();
      form.append("garment_id", selectedGarmentId);
      form.append("consent_accepted", "true");
      if (photoFile) form.append("person_image", photoFile);
      if (baseJobId) form.append("base_job_id", baseJobId);

      const { data } = await api.post("/api/tryon", form);
      setJob({
        id: data.job_id,
        garment_id: Number(selectedGarmentId),
        status: data.status,
        stage_message: data.stage_message,
      });
    } catch (err) {
      setError(err.response?.data?.detail || "Could not start try-on job.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveLook = async () => {
    if (!job?.id) return;
    const gName = garments.find((g) => String(g.id) === selectedGarmentId)?.name || "Styled Look";
    await api.post("/api/looks", { tryon_job_id: job.id, title: gName });
    setSavedMsg("Saved to your Virtual Wardrobe!");
  };

  const handleLayerNext = () => {
    if (!job?.id || job.status !== "COMPLETED") return;
    setBaseJobId(job.id);
    setPhotoFile(null);
    setPhotoPreview(authMediaUrl(job.result_url));
    setSavedMsg("Loaded result as base! Now pick another item to layer.");
  };

  const selectedGarment = garments.find((g) => String(g.id) === selectedGarmentId);

  const getCountdown = () => {
    if (!job?.expires_at || countdownNow === 0) return "";
    const diffMs = parseUtc(job.expires_at) - countdownNow;
    if (diffMs <= 0) return "Expiring soon";
    const hrs = Math.floor(diffMs / 3600000);
    const mins = Math.floor((diffMs % 3600000) / 60000);
    return `Auto-deletes in ${hrs}h ${mins}m`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8">
        <div>
          <h1 className="text-3xl font-bold">AI Virtual Try-On Studio</h1>
          <p className="text-sm text-gray-500 mt-1">
            Upload your photo, pick an outfit, compare before & after, and download in HD.
          </p>
        </div>
        {!user && (
          <Link to="/login" className="text-sm font-semibold bg-purple-600 text-white px-4 py-2 rounded-full">
            Log in to Generate
          </Link>
        )}
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}
      {savedMsg && (
        <div className="mb-6 flex items-center gap-2 p-4 rounded-2xl bg-green-50 border border-green-200 text-green-700 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {savedMsg}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* LEFT: Upload User Photo */}
        <div className="bg-white rounded-3xl border border-purple-100 p-6 shadow-xs flex flex-col">
          <h2 className="font-semibold text-lg mb-4">1. Your Photo</h2>
          <label className="flex-1 min-h-72 border-2 border-dashed border-purple-200 rounded-2xl flex flex-col items-center justify-center p-4 cursor-pointer hover:border-purple-500 transition overflow-hidden bg-purple-50/40">
            {photoPreview ? (
              <img src={photoPreview} alt="Uploaded person" className="max-h-80 rounded-xl object-contain" />
            ) : (
              <div className="text-center">
                <Upload className="w-8 h-8 text-purple-500 mx-auto mb-2" />
                <p className="text-sm font-medium text-gray-800">Click to upload photo</p>
                <p className="text-xs text-gray-400 mt-1">JPG, PNG, WEBP up to 5 MB</p>
              </div>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />
          </label>

          <label className="mt-4 flex items-start gap-2.5 text-xs text-gray-600 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 accent-purple-600"
            />
            <span>
              I consent to temporary AI try-on processing. My photo & result will be auto-deleted after 24 hours.
            </span>
          </label>
        </div>

        {/* MIDDLE: Select Garment & Generate */}
        <div className="bg-white rounded-3xl border border-purple-100 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="font-semibold text-lg mb-4">2. Choose Outfit</h2>
            <select
              value={selectedGarmentId}
              onChange={(e) => setSelectedGarmentId(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:border-purple-600"
            >
              {garments.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.category}) — ${g.price.toFixed(2)}
                </option>
              ))}
            </select>

            {selectedGarment && (
              <div className="mt-5 rounded-2xl bg-purple-50/50 border border-purple-100 p-4">
                <img
                  src={garmentImageUrl(selectedGarment.id, true)}
                  alt={selectedGarment.name}
                  className="w-full h-56 object-contain rounded-xl bg-white"
                />
                <div className="mt-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-purple-600 uppercase">{selectedGarment.brand}</p>
                    <p className="font-semibold text-sm">{selectedGarment.name}</p>
                  </div>
                  <span className="font-bold text-sm">${selectedGarment.price.toFixed(2)}</span>
                </div>
                {selectedGarment.category === "accessories" && (
                  <p className="mt-2 text-xs text-amber-700 bg-amber-50 p-2 rounded-lg">
                    Note: IDM-VTON is optimized for clothing (tops, jackets, dresses, trousers).
                  </p>
                )}
              </div>
            )}
          </div>

          <button
            onClick={handleGenerate}
            disabled={submitting || job?.status === "PENDING" || job?.status === "PROCESSING"}
            className="mt-6 w-full py-3.5 rounded-full bg-purple-600 text-white font-semibold flex items-center justify-center gap-2 hover:bg-purple-700 transition disabled:opacity-60 cursor-pointer"
          >
            {submitting || job?.status === "PENDING" || job?.status === "PROCESSING" ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
            ) : (
              <><Sparkles className="w-4 h-4" /> Generate Virtual Try-On</>
            )}
          </button>
        </div>

        {/* RIGHT: AI Result & Before/After Slider */}
        <div className="bg-white rounded-3xl border border-purple-100 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg">3. AI Result</h2>
              {job?.expires_at && (
                <span className="inline-flex items-center gap-1 text-xs text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full">
                  <Clock className="w-3 h-3" /> {getCountdown()}
                </span>
              )}
            </div>

            {!job && (
              <div className="h-80 rounded-2xl bg-purple-50/40 border border-purple-100 flex items-center justify-center text-center p-6 text-sm text-gray-400">
                Your AI-generated try-on result & before/after comparison slider will appear here.
              </div>
            )}

            {(job?.status === "PENDING" || job?.status === "PROCESSING") && (
              <div className="h-80 rounded-2xl bg-purple-50 border border-purple-100 flex flex-col items-center justify-center p-6 text-center">
                <Loader2 className="w-10 h-10 text-purple-600 animate-spin mb-3" />
                <p className="font-semibold text-sm text-gray-800">{job.status}</p>
                <p className="text-xs text-gray-500 mt-1">{job.stage_message}</p>
              </div>
            )}

            {job?.status === "COMPLETED" && job.result_url && (
              <div>
                {/* Interactive Before / After Slider */}
                <div className="relative w-full h-80 rounded-2xl overflow-hidden bg-gray-100 select-none">
                  <img
                    src={authMediaUrl(job.person_url)}
                    alt="Before"
                    className="absolute inset-0 w-full h-full object-contain"
                  />
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                  >
                    <img
                      src={authMediaUrl(job.result_url)}
                      alt="After AI Try-On"
                      className="w-full h-full object-contain bg-gray-100"
                    />
                  </div>
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-purple-600 pointer-events-none"
                    style={{ left: `${sliderPos}%` }}
                  />
                  <span className="absolute top-2 left-2 text-[10px] font-bold bg-purple-600 text-white px-2 py-0.5 rounded-full">
                    AFTER
                  </span>
                  <span className="absolute top-2 right-2 text-[10px] font-bold bg-black/70 text-white px-2 py-0.5 rounded-full">
                    BEFORE
                  </span>
                </div>

                <div className="mt-3">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={sliderPos}
                    onChange={(e) => setSliderPos(Number(e.target.value))}
                    className="w-full accent-purple-600 cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          {job?.status === "COMPLETED" && (
            <div className="mt-4 space-y-2">
              <div className="flex gap-2">
                <a
                  href={authMediaUrl(`/api/tryon/${job.id}/download`)}
                  download={`stylefit-tryon-${job.id.slice(0, 8)}.png`}
                  className="flex-1 py-2.5 rounded-xl bg-black text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-purple-700 transition"
                >
                  <Download className="w-4 h-4" /> Download
                </a>
                <button
                  onClick={handleSaveLook}
                  className="flex-1 py-2.5 rounded-xl border border-purple-200 text-purple-700 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-purple-50 cursor-pointer"
                >
                  <Bookmark className="w-4 h-4" /> Save Look
                </button>
              </div>
              <button
                onClick={handleLayerNext}
                className="w-full py-2.5 rounded-xl bg-purple-50 text-purple-700 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-purple-100 cursor-pointer"
              >
                <Layers className="w-4 h-4" /> Use Result as Base (Layer Another Item)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}