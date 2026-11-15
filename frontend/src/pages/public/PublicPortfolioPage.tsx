import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { PortfolioView, type PortfolioSnapshot } from "../../components/portfolio/PortfolioView";
import { Loader2, AlertCircle, LogIn } from "lucide-react";

export function PublicPortfolioPage() {
  const { slug } = useParams<{ slug?: string }>();
  const [data, setData] = useState<PortfolioSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notPublished, setNotPublished] = useState(false);

  const targetSlug = slug || "default";

  useEffect(() => {
    const fetchPortfolio = async () => {
      try {
        setLoading(true);
        setError(null);
        setNotPublished(false);

        const res = await fetch(`/api/v1/public/portfolio/${targetSlug}`, {
          cache: "no-cache",
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          if (res.status === 404 && errData.detail?.includes("not been published")) {
            setNotPublished(true);
            setLoading(false);
            return;
          }
          throw new Error(errData.detail || "Portfolio not found or unavailable.");
        }

        const json = await res.json();
        setData(json);
        setLoading(false);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Error fetching portfolio.");
        setLoading(false);
      }
    };

    fetchPortfolio();
  }, [targetSlug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0F17] text-gray-100 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500 mr-3" />
        <span className="text-sm font-mono">Delivering edge snapshot...</span>
      </div>
    );
  }

  if (notPublished) {
    return (
      <div className="min-h-screen bg-[#0B0F17] text-gray-100 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-6">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          Portfolio Not Yet Published
        </h1>
        <p className="mt-2 text-sm text-gray-400 max-w-md">
          This portfolio is currently in active draft mode. Log in to the SR Portfolio OS Studio to review and publish the initial release snapshot.
        </p>

        <div className="mt-8 flex items-center space-x-3">
          <Link
            to="/admin/login"
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white shadow-lg shadow-blue-600/30 transition-all"
          >
            <LogIn className="w-4 h-4" />
            <span>Owner Studio Sign In</span>
          </Link>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#0B0F17] text-gray-100 flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle className="w-12 h-12 text-rose-400 mb-4" />
        <h2 className="text-xl font-bold">Portfolio Unavailable</h2>
        <p className="mt-1 text-xs text-gray-400 max-w-md">{error}</p>
        <Link
          to="/"
          className="mt-6 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-semibold text-white"
        >
          Return Home
        </Link>
      </div>
    );
  }

  return <PortfolioView data={data} />;
}
