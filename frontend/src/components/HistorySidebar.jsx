import { useEffect, useState } from "react";

import {
  History,
  Plus,
  BookOpen,
  RefreshCw,
} from "lucide-react";

import { Link, useLocation } from "react-router-dom";
import { fetchHistory } from "../api";

export default function HistorySidebar({
  refreshKey,
}) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const location = useLocation();

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      setLoading(true);
      setError("");

      try {
        const data = await fetchHistory();

        if (active) {
          setSessions(data);
        }

      } catch (error) {
        if (active) {
          setError(error.message);
        }

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadHistory();

    return () => {
      active = false;
    };

  }, [refreshKey, reload]);

  return (
    <aside className="rounded-2xl bg-slate-900 p-5 text-white lg:sticky lg:top-6">

      <Link
        to="/"
        className="flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 font-semibold transition hover:bg-emerald-500"
      >
        <Plus size={18} />
        New Research
      </Link>

      <div className="mb-4 mt-8 flex items-center justify-between">

        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-300">
          <History size={17} />
          Research History
        </h2>

        <button
          type="button"
          aria-label="Refresh history"
          onClick={() => setReload((value) => value + 1)}
          className="text-slate-400 hover:text-white"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {loading && (
        <p className="text-sm text-slate-400">
          Loading history...
        </p>
      )}

      {error && (
        <p className="text-sm text-red-300">
          {error}
        </p>
      )}

      {!loading && !error && !sessions.length && (
        <p className="text-sm text-slate-400">
          Your research reports will appear here.
        </p>
      )}

      <div className="max-h-[65vh] space-y-2 overflow-y-auto">

        {sessions.map((session) => {
          const path = `/history/${session.id}`;

          const selected =
            location.pathname === path;

          return (
            <Link
              key={session.id}
              to={path}
              className={`block rounded-lg border p-3 transition ${
                selected
                  ? "border-emerald-500 bg-emerald-900/50"
                  : "border-slate-700 bg-slate-800 hover:bg-slate-700"
              }`}
            >

              <div className="flex items-start gap-2">

                <BookOpen
                  size={16}
                  className="mt-1 shrink-0 text-emerald-400"
                />

                <div>
                  <p className="line-clamp-2 text-sm font-medium">
                    {session.title || session.topic}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    {new Date(
                      session.generatedAt
                    ).toLocaleDateString("en-AU")}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {session.sourcesConsulted} sources
                  </p>
                </div>

              </div>
            </Link>
          );
        })}

      </div>

      <Link
        to="/history"
        className="mt-5 block text-center text-sm text-emerald-400 hover:underline"
      >
        View all research
      </Link>

    </aside>
  );
}