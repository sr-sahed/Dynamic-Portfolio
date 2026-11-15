import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PortfolioView, type PortfolioSnapshot } from "../../components/portfolio/PortfolioView";
import { Eye, ArrowLeft, Send, Loader2, AlertCircle } from "lucide-react";

export function PreviewPage() {
  const [data, setData] = useState<PortfolioSnapshot | null>(null);
  const [draftVersion, setDraftVersion] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [publishedSuccess, setPublishedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchPreview = async () => {
    try {
      const res = await fetch("/api/v1/admin/publishing/preview", {
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 401) {
          navigate("/admin/login");
          return;
        }
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to load draft preview snapshot");
      }
      const json = await res.json();
      setDraftVersion(json.draft_version);
      setData(json.snapshot_data);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error loading draft preview");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPreview();
  }, []);

  const handlePublishFromPreview = async () => {
    setPublishing(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/admin/publishing/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ changelog_note: "Published directly from Private Preview" }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Publication failed");
      }
      setPublishedSuccess(true);
      setTimeout(() => setPublishedSuccess(false), 4000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error publishing snapshot");
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0F17] text-gray-100 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500 mr-3" />
        <span className="text-sm font-mono">Assembling live draft snapshot...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#0B0F17] text-gray-100 flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle className="w-12 h-12 text-rose-400 mb-3" />
        <h2 className="text-lg font-bold">Unable to Load Preview</h2>
        <p className="text-xs text-gray-400 mt-1 max-w-md">{error}</p>
        <Link
          to="/admin"
          className="mt-6 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
        >
          Return to Studio Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Floating Studio Control Bar */}
      <div className="sticky top-0 z-50 bg-[#0B0F17]/95 border-b border-amber-500/30 backdrop-blur-md px-6 py-2.5 shadow-xl">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <Link
              to="/admin"
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-gray-900 border border-gray-800 hover:bg-gray-800 text-xs text-gray-300 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Studio</span>
            </Link>

            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono">
              <Eye className="w-3.5 h-3.5 text-amber-400" />
              <span>Private Preview Mode (Draft #{draftVersion})</span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {publishedSuccess ? (
              <span className="text-xs text-emerald-400 font-medium">
                Snapshot published to live production!
              </span>
            ) : null}

            <button
              onClick={handlePublishFromPreview}
              disabled={publishing}
              className="inline-flex items-center space-x-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white shadow-md shadow-blue-600/30 transition-all disabled:opacity-50"
            >
              {publishing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Publish Now</span>
            </button>
          </div>
        </div>
      </div>

      {/* Render the assembled Portfolio view */}
      <PortfolioView data={data} />
    </div>
  );
}
