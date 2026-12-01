import {
  useEffect,
  useRef,
  useState,
} from "react";

import { AlertCircle } from "lucide-react";

import ResearchInput from "../components/ResearchInput";
import ProgressFeed from "../components/ProgressFeed";
import ReportViewer from "../components/ReportViewer";

import { streamResearch } from "../api";

export default function Home({ onComplete }) {
  const [events, setEvents] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState("");

  const controllerRef = useRef(null);

  // Cancel active research when leaving the page
  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  async function handleResearch(topic, depth, provider) {
    if (controllerRef.current) return;

    setEvents([]);
    setReport(null);
    setError("");
    setCompleted(false);
    setLoading(true);

    const controller = new AbortController();

    controllerRef.current = controller;

    try {
      await streamResearch(
        topic,
        depth,
        provider,

        // Handle every incoming SSE event
        (event) => {
          if (event.type === "result") {
            setReport(event.data);
            setCompleted(true);

            // Refresh the research history sidebar
            onComplete();

          } else if (event.type !== "done") {
            setEvents((previous) => [
              ...previous,
              event,
            ]);
          }
        },

        controller.signal
      );

    } catch (error) {
      if (controller.signal.aborted) {
        setEvents((previous) => [
          ...previous,
          {
            type: "warning",
            message: "Research cancelled.",
          },
        ]);

      } else {
        setError(error.message);
      }

    } finally {
      controllerRef.current = null;
      setLoading(false);
    }
  }

  function cancelResearch() {
    controllerRef.current?.abort();
  }

  return (
    <div className="space-y-6">

      <ResearchInput
        onResearch={handleResearch}
        onCancel={cancelResearch}
        loading={loading}
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
        >
          <AlertCircle size={20} />

          <div>
            <p className="font-semibold">
              Research failed
            </p>

            <p className="mt-1 text-sm">
              {error}
            </p>
          </div>
        </div>
      )}

      <ProgressFeed
        events={events}
        loading={loading}
        completed={completed}
      />

      {report && (
        <ReportViewer
          key={report.id}
          session={report}
        />
      )}

    </div>
  );
}