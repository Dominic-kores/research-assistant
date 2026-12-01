import { useEffect, useRef } from "react";

import {
  Terminal,
  Search,
  Globe,
  NotebookPen,
  FileText,
  CheckCircle2,
  AlertTriangle,
  LoaderCircle,
} from "lucide-react";

const toolIcons = {
  web_search: Search,
  read_url: Globe,
  save_note: NotebookPen,
  compile_report: FileText,
};

export default function ProgressFeed({
  events,
  loading,
  completed,
}) {
  const bottomRef = useRef(null);

  // Automatically scroll to the latest activity
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }, [events]);

  const latestIteration = [...events]
    .reverse()
    .find((event) => event.iteration);

  const iteration = latestIteration?.iteration || 0;
  const max = latestIteration?.maxIterations || 20;

  if (!events.length && !loading) {
    return null;
  }

  const progress = completed
    ? 100
    : Math.min(95, (iteration / max) * 100);

  return (
    <section className="overflow-hidden rounded-2xl bg-slate-950 text-white shadow-lg">

      <header className="flex items-center justify-between border-b border-slate-800 px-5 py-4">

        <div className="flex items-center gap-2">
          <Terminal
            size={20}
            className="text-emerald-400"
          />

          <h2 className="font-semibold">
            Research Activity
          </h2>
        </div>

        {loading && (
          <LoaderCircle
            size={18}
            className="animate-spin text-emerald-400"
          />
        )}

        {completed && (
          <CheckCircle2
            size={20}
            className="text-emerald-400"
          />
        )}
      </header>

      <div className="p-5">

        <div className="mb-3 flex justify-between text-xs text-slate-400">
          <span>
            {completed
              ? "Research completed"
              : `Iteration ${iteration} of ${max}`}
          </span>

          <span>
            {completed
              ? "Complete"
              : "Iteration budget"}
          </span>
        </div>

        <div className="mb-5 h-2 overflow-hidden rounded-full bg-slate-800">

          <div
            className="h-full rounded-full bg-emerald-400 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />

        </div>

        <div className="max-h-80 space-y-3 overflow-y-auto font-mono text-xs sm:text-sm">

          {events.map((event, index) => {
            if (!event.message) return null;

            const Icon =
              event.type === "warning" ||
              event.type === "error"
                ? AlertTriangle
                : event.type === "complete" ||
                  event.type === "tool_result"
                ? CheckCircle2
                : toolIcons[event.tool] || Terminal;

            const color =
              event.type === "error"
                ? "text-red-400"
                : event.type === "warning"
                ? "text-amber-400"
                : "text-emerald-400";

            return (
              <div
                key={index}
                className="flex items-start gap-3"
              >
                <span className="text-slate-500">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <Icon
                  size={15}
                  className={`${color} mt-0.5 shrink-0`}
                />

                <span className="break-all text-slate-300">
                  {event.message}
                </span>
              </div>
            );
          })}

          <div ref={bottomRef} />
        </div>
      </div>
    </section>
  );
}