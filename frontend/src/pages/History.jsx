import { useEffect, useState } from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import {
  BookOpen,
  ArrowLeft,
  LoaderCircle,
} from "lucide-react";

import {
  fetchHistory,
  fetchSession,
} from "../api";

import ReportViewer from "../components/ReportViewer";

export default function History() {
  const { id } = useParams();

  const [sessions, setSessions] = useState([]);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setError("");
      setSession(null);

      try {
        if (id) {
          const data = await fetchSession(id);

          if (active) setSession(data);

        } else {
          const data = await fetchHistory();

          if (active) setSessions(data);
        }

      } catch (error) {
        if (active) setError(error.message);

      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();

    return () => {
      active = false;
    };

  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-white p-6 text-emerald-700">
        <LoaderCircle className="animate-spin" />
        Loading research...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl bg-red-50 p-5 text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">

      <Link
        to={id ? "/history" : "/"}
        className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700"
      >
        <ArrowLeft size={17} />

        {id ? "All research" : "New research"}
      </Link>

      {id ? (
        <ReportViewer
          key={session?.id}
          session={session}
        />
      ) : (
        <section className="rounded-2xl bg-white p-6 shadow-sm">

          <h1 className="text-3xl font-bold">
            Research History
          </h1>

          <p className="mt-2 text-slate-500">
            Revisit your previously generated reports.
          </p>

          {!sessions.length && (
            <p className="mt-8 text-slate-500">
              No research reports have been saved yet.
            </p>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">

            {sessions.map((item) => (
              <Link
                key={item.id}
                to={`/history/${item.id}`}
                className="rounded-xl border border-slate-200 p-5 transition hover:border-emerald-500 hover:bg-emerald-50"
              >

                <BookOpen
                  size={24}
                  className="mb-3 text-emerald-700"
                />

                <h2 className="font-bold">
                  {item.title}
                </h2>

                <p className="mt-3 text-sm text-slate-500">
                  {item.sourcesConsulted} sources
                  {" · "}
                  {item.iterations} iterations
                </p>

                <p className="mt-2 text-xs text-slate-400">
                  {new Date(
                    item.generatedAt
                  ).toLocaleString("en-AU")}
                </p>

              </Link>
            ))}

          </div>
        </section>
      )}
    </div>
  );
}