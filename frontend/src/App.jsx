import { useState } from "react";

import {
  Routes,
  Route,
  Link,
  Navigate,
} from "react-router-dom";

import { BookOpen, Sparkles } from "lucide-react";

import Home from "./pages/Home";
import History from "./pages/History";

import HistorySidebar from "./components/HistorySidebar";

export default function App() {
  const [refreshKey, setRefreshKey] = useState(0);

  function refreshHistory() {
    setRefreshKey((previous) => previous + 1);
  }

  return (
    <div className="min-h-screen">

      {/* Application navigation */}
      <header className="border-b border-emerald-900 bg-emerald-950 text-white">

        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-5 py-5">

          <Link to="/" className="flex items-center gap-3">

            <div className="rounded-xl bg-emerald-700 p-3">
              <BookOpen size={24} />
            </div>

            <div>
              <h1 className="text-xl font-bold">
                ResearchHub AI
              </h1>

              <p className="text-xs text-emerald-300">
                Autonomous research workspace
              </p>
            </div>

          </Link>

          <span className="flex items-center gap-2 text-xs text-emerald-200">
            <Sparkles size={15} />
            Powered by Claude
          </span>
        </div>
      </header>

      {/* Responsive application layout */}
      <main className="mx-auto grid max-w-[1500px] items-start gap-6 px-4 py-7 lg:grid-cols-[270px_minmax(0,1fr)] lg:px-6">

        <HistorySidebar
          refreshKey={refreshKey}
        />

        <div className="min-w-0">

          <Routes>

            <Route
              path="/"
              element={
                <Home onComplete={refreshHistory} />
              }
            />

            <Route
              path="/history"
              element={<History />}
            />

            <Route
              path="/history/:id"
              element={<History />}
            />

            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />

          </Routes>

        </div>
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        ResearchHub AI · Full-Stack AI Engineering · Week 15
      </footer>

    </div>
  );
}