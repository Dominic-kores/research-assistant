import { useState } from "react";

import {
  Search,
  Sparkles,
  LoaderCircle,
  Square,
} from "lucide-react";

const suggestions = [
  "AI adoption in Kenyan agriculture",
  "Smart livestock farming in Africa",
  "Future of supply chain technology",
];

export default function ResearchInput({
  onResearch,
  onCancel,
  loading,
}) {
  const [topic, setTopic] = useState("");
  const [depth, setDepth] = useState("standard");
  const [provider, setProvider] = useState("tavily");

  function handleSubmit(event) {
    event.preventDefault();

    if (topic.trim().length < 5 || loading) return;

    onResearch(topic.trim(), depth, provider);
  }

  return (
    <section className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-8">

      <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-emerald-700">
        <Sparkles size={18} />
        AI-POWERED RESEARCH
      </div>

      <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        Discover. Research. Understand.
      </h1>

      <p className="mt-3 max-w-2xl text-slate-500">
        Turn any topic into an evidence-based research
        report with real sources, citations and actionable insights.
      </p>

      <form onSubmit={handleSubmit} className="mt-7">

        <label
          htmlFor="topic"
          className="mb-2 block text-sm font-semibold"
        >
          What would you like to research?
        </label>

        <textarea
          id="topic"
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          disabled={loading}
          minLength={5}
          maxLength={500}
          rows={3}
          required
          placeholder="e.g. Opportunities for AI-powered goat farming in Kenya"
          className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-4 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
        />

        <p className="mt-1 text-right text-xs text-slate-400">
          {topic.length}/500
        </p>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">

          <div>
            <label
              htmlFor="depth"
              className="mb-2 block text-sm font-medium"
            >
              Research depth
            </label>

            <select
              id="depth"
              value={depth}
              disabled={loading}
              onChange={(event) =>
                setDepth(event.target.value)
              }
              className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm"
            >
              <option value="quick">
                Quick research
              </option>

              <option value="standard">
                Standard research
              </option>

              <option value="deep">
                Deep research
              </option>
            </select>
          </div>

          {loading ? (
            <button
              type="button"
              onClick={onCancel}
              className="flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3 font-semibold text-white"
            >
              <Square size={16} />
              Cancel
            </button>
          ) : (
            <button
              type="submit"
              disabled={topic.trim().length < 5 || !provider}
              className="flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-40"
              onClick={() => setProvider("tavily")}
            >
              <Search size={18} />
              Start Research
            </button>
          )}
        </div>
      </form>

      {loading && (
        <div className="mt-4 flex items-center gap-2 text-sm text-emerald-700">
          <LoaderCircle size={16} className="animate-spin" />
          Research agent is working...
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={loading}
            onClick={() => setTopic(suggestion)}
            className="rounded-full border border-slate-200 px-3 py-2 text-xs text-slate-600 transition hover:border-emerald-500 hover:bg-emerald-50"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </section>
  );
}