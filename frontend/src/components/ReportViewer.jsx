import { useState } from "react";

import {
  FileDown,
  BookOpen,
  CalendarDays,
  Layers,
  ExternalLink,
  Send,
} from "lucide-react";

import {
  getPDFUrl,
  askFollowUp,
} from "../api";

export default function ReportViewer({ session }) {
  const [question, setQuestion] = useState("");
  const [answers, setAnswers] = useState([]);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");

  if (!session) return null;

  const { report } = session;

  function getReference(id) {
    return report.references.find(
      (reference) => reference.id === id
    );
  }

  // Ask Claude using saved notes instead of new searches
  async function handleFollowUp(event) {
    event.preventDefault();

    if (question.trim().length < 3 || asking) return;

    const currentQuestion = question.trim();

    setAsking(true);
    setError("");

    try {
      const data = await askFollowUp(
        session.id,
        currentQuestion
      );

      setAnswers((previous) => [
        ...previous,
        {
          question: currentQuestion,
          answer: data.answer,
        },
      ]);

      setQuestion("");

    } catch (error) {
      setError(error.message);

    } finally {
      setAsking(false);
    }
  }

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">

      <header className="border-b border-slate-200 pb-6">

        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">

          <span className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
            <BookOpen size={18} />
            RESEARCH REPORT
          </span>

          <a
            href={getPDFUrl(session.id)}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <FileDown size={18} />
            Download PDF
          </a>
        </div>

        <h2 className="text-3xl font-bold tracking-tight">
          {report.title}
        </h2>

        <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-500">

          <span className="flex items-center gap-2">
            <CalendarDays size={16} />

            {new Date(
              session.generatedAt
            ).toLocaleDateString("en-AU")}
          </span>

          <span className="flex items-center gap-2">
            <BookOpen size={16} />

            {session.sourcesConsulted} sources
          </span>

          <span className="flex items-center gap-2">
            <Layers size={16} />

            {session.iterations} iterations
          </span>
        </div>
      </header>

      {/* Render structured research sections */}
      {report.sections.map((section) => (
        <section
          key={section.heading}
          className="border-b border-slate-100 py-7"
        >

          <h3 className="mb-4 text-xl font-bold text-emerald-800">
            {section.heading}
          </h3>

          <p className="whitespace-pre-wrap leading-relaxed text-slate-700">
            {section.content}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">

            {section.citations.map((id) => (
              <a
                key={id}
                href={getReference(id)?.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-md bg-emerald-50 px-2 py-1 text-sm font-semibold text-emerald-700"
              >
                [{id}]
              </a>
            ))}

          </div>

          {/* Supporting evidence for each finding */}
          <div className="mt-5 space-y-3">

            {section.evidence.map((note, index) => (
              <div
                key={index}
                className="rounded-lg border-l-4 border-emerald-400 bg-slate-50 p-4"
              >

                <h4 className="font-semibold">
                  {note.title}
                </h4>

                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                  {note.content}

                  <a
                    href={getReference(note.citation)?.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-2 font-semibold text-emerald-700"
                  >
                    [{note.citation}]
                  </a>
                </p>

              </div>
            ))}

          </div>
        </section>
      ))}

      {/* Numbered references */}
      <section className="py-7">

        <h3 className="mb-4 text-xl font-bold text-emerald-800">
          References
        </h3>

        <ol className="space-y-4">

          {report.references.map((reference) => (
            <li
              key={reference.id}
              className="rounded-lg border border-slate-100 p-4"
            >

              <p className="font-semibold text-slate-700">
                [{reference.id}] {reference.title}
              </p>

              <a
                href={reference.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 flex items-center gap-2 break-all text-sm text-blue-600 hover:underline"
              >
                <ExternalLink
                  size={14}
                  className="shrink-0"
                />

                {reference.url}
              </a>
            </li>
          ))}

        </ol>
      </section>

      {/* Optional follow-up questions */}
      <section className="rounded-xl bg-emerald-50 p-5">

        <h3 className="text-lg font-bold text-emerald-900">
          Ask a follow-up question
        </h3>

        <p className="mt-2 text-sm text-emerald-800">
          Explore the existing findings without
          starting another web search.
        </p>

        {answers.map((item, index) => (
          <div
            key={index}
            className="mt-4 rounded-xl bg-white p-4"
          >
            <p className="font-semibold">
              {item.question}
            </p>

            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
              {item.answer}
            </p>
          </div>
        ))}

        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <form
          onSubmit={handleFollowUp}
          className="mt-5 flex flex-col gap-2 sm:flex-row"
        >

          <input
            value={question}
            onChange={(event) =>
              setQuestion(event.target.value)
            }
            maxLength={1000}
            placeholder="What are the main challenges?"
            className="min-w-0 flex-1 rounded-lg border border-emerald-200 bg-white p-3 text-sm outline-none"
          />

          <button
            type="submit"
            disabled={
              asking || question.trim().length < 3
            }
            className="flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-40"
          >
            <Send size={16} />

            {asking ? "Thinking..." : "Ask"}
          </button>
        </form>
      </section>

      <p className="mt-6 text-xs text-slate-400">
        AI-generated research. Always verify important
        claims against the original sources.
      </p>

    </article>
  );
}