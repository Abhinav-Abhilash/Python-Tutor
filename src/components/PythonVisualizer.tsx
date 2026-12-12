"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowDownToLine,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Code2,
  ExternalLink,
  Loader2,
  Pause,
  Play,
  Sparkles,
} from "lucide-react";
import { MonacoCodeEditor } from "@/components/MonacoCodeEditor";
import { ALL_TOPICS } from "@/data/curriculum";
import { tracePythonCode } from "@/lib/pyodideClient";
import type { CurriculumTopic, TraceResult } from "@/types/studio";

type VisualizerEngine = "native" | "pythontutor";

interface ArrowPath {
  key: string;
  d: string;
  isNested: boolean;
}

interface PythonVisualizerProps {
  activeTopic: CurriculumTopic;
  ideCode: string;
  ideStdin: string;
  initialCodeFromIde?: string | null;
  onClearInitialIdeCode: () => void;
}

export function PythonVisualizer({
  activeTopic,
  ideCode,
  ideStdin,
  initialCodeFromIde,
  onClearInitialIdeCode,
}: PythonVisualizerProps) {
  const [engine, setEngine] = useState<VisualizerEngine>("native");
  const [selectedTopicId, setSelectedTopicId] = useState(activeTopic.id);
  const [code, setCode] = useState(
    initialCodeFromIde ?? activeTopic.visualizerPreset.code
  );
  const [isEditing, setIsEditing] = useState(false);

  const [tracing, setTracing] = useState(false);
  const [traceResult, setTraceResult] = useState<TraceResult | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const runTrace = useCallback(
    async (sourceCode: string) => {
      setIsPlaying(false);
      setTracing(true);
      setIsEditing(false);
      try {
        const res = await tracePythonCode(sourceCode, ideStdin);
        setTraceResult(res);
        setStepIdx(0);
      } catch (err) {
        setTraceResult({
          steps: [],
          truncated: false,
          error:
            err instanceof Error
              ? err.message
              : "Failed to trace Python execution.",
        });
        setStepIdx(0);
      } finally {
        setTracing(false);
      }
    },
    [ideStdin]
  );

  // Run initial trace on mount (and consume initialCodeFromIde if provided)
  useEffect(() => {
    let cancelled = false;
    const initialSnippet =
      initialCodeFromIde !== null && initialCodeFromIde !== undefined
        ? initialCodeFromIde
        : activeTopic.visualizerPreset.code;

    if (initialCodeFromIde !== null && initialCodeFromIde !== undefined) {
      onClearInitialIdeCode();
    }

    if (engine === "native") {
      Promise.resolve().then(async () => {
        if (cancelled) return;
        await runTrace(initialSnippet);
      });
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Playback timer
  const totalSteps = traceResult?.steps.length ?? 0;
  useEffect(() => {
    if (!isPlaying || totalSteps === 0) return;
    const id = window.setTimeout(() => {
      setStepIdx((prev) => {
        const next = Math.min(totalSteps - 1, prev + 1);
        if (next >= totalSteps - 1) {
          setIsPlaying(false);
        }
        return next;
      });
    }, 600);
    return () => window.clearTimeout(id);
  }, [isPlaying, stepIdx, totalSteps]);

  const handleSelectPreset = (topicId: string) => {
    setSelectedTopicId(topicId);
    const topic = ALL_TOPICS.find((t) => t.id === topicId) ?? activeTopic;
    setCode(topic.visualizerPreset.code);
    if (engine === "native") {
      void runTrace(topic.visualizerPreset.code);
    }
  };

  const handleLoadIdeCode = () => {
    setCode(ideCode);
    if (engine === "native") {
      void runTrace(ideCode);
    }
  };

  const currentStep =
    traceResult && traceResult.steps.length > 0
      ? traceResult.steps[Math.min(stepIdx, traceResult.steps.length - 1)]
      : null;

  // SVG Arrow computation between [data-ref-source] and [data-heap-target]
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [arrows, setArrows] = useState<ArrowPath[]>([]);

  const recomputeArrows = useCallback(() => {
    const container = canvasRef.current;
    if (!container || !currentStep) {
      setArrows([]);
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const sources = container.querySelectorAll<HTMLElement>("[data-ref-source]");
    const nextArrows: ArrowPath[] = [];

    sources.forEach((srcEl, idx) => {
      const targetId = srcEl.getAttribute("data-ref-source");
      if (!targetId) return;
      const targetEl = container.querySelector<HTMLElement>(
        `[data-heap-target="${targetId}"]`
      );
      if (!targetEl) return;

      const sRect = srcEl.getBoundingClientRect();
      const tRect = targetEl.getBoundingClientRect();

      const x1 = sRect.left + sRect.width / 2 - containerRect.left + container.scrollLeft;
      const y1 = sRect.top + sRect.height / 2 - containerRect.top + container.scrollTop;
      const x2 = tRect.left - containerRect.left + container.scrollLeft - 2;
      const y2 = tRect.top + 18 - containerRect.top + container.scrollTop;

      const dx = Math.max(36, Math.abs(x2 - x1) * 0.5);
      const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
      const isNested = srcEl.getAttribute("data-ref-nested") === "true";

      nextArrows.push({
        key: `${targetId}-${idx}`,
        d,
        isNested,
      });
    });

    setArrows(nextArrows);
  }, [currentStep]);

  useLayoutEffect(() => {
    recomputeArrows();
  }, [recomputeArrows, stepIdx, traceResult]);

  useEffect(() => {
    const container = canvasRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => recomputeArrows());
    ro.observe(container);
    const onScroll = () => recomputeArrows();
    container.addEventListener("scroll", onScroll);
    return () => {
      ro.disconnect();
      container.removeEventListener("scroll", onScroll);
    };
  }, [recomputeArrows]);

  const codeLines = useMemo(() => code.split(/\r?\n/), [code]);

  const pythonTutorUrl = useMemo(() => {
    const encoded = encodeURIComponent(code);
    return `https://pythontutor.com/iframe-embed.html#code=${encoded}&cumulative=false&curInstr=0&heapPrimitives=nevernest&origin=opt-frontend.js&py=3&rawInputLstJSON=%5B%5D&textReferences=false`;
  }, [code]);

  const selectedPresetTopic =
    ALL_TOPICS.find((t) => t.id === selectedTopicId) ?? activeTopic;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#050505] overflow-hidden">
      {/* Visualizer Control Bar */}
      <div className="px-4 py-2.5 bg-[#111111] border-b border-[#222222] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              Snippet
            </span>
            <select
              aria-label="Visualizer Topic Snippet Selector"
              value={selectedTopicId}
              onChange={(e) => handleSelectPreset(e.target.value)}
              className="bg-[#050505] border border-[#222222] hover:border-[#333333] focus:border-[#FF1E56] focus:outline-none rounded px-2.5 py-1.5 text-xs font-mono text-zinc-100 max-w-[290px] truncate cursor-pointer"
            >
              {ALL_TOPICS.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  Day {topic.day}: {topic.visualizerPreset.title}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={handleLoadIdeCode}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#050505] border border-[#222222] hover:border-[#FF1E56] text-xs text-zinc-200 transition-colors cursor-pointer"
          >
            <ArrowDownToLine className="w-3.5 h-3.5 text-[#FF1E56]" />
            Load My Current IDE Code
          </button>

          {engine === "native" && (
            <button
              type="button"
              onClick={() => void runTrace(code)}
              disabled={tracing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#FF1E56] hover:bg-[#ff3568] disabled:opacity-60 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              {tracing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              {tracing ? "Tracing..." : "Trace Execution"}
            </button>
          )}
        </div>

        {/* Engine Switcher */}
        <div className="flex items-center bg-[#050505] border border-[#222222] rounded-md p-0.5">
          <button
            type="button"
            onClick={() => {
              setEngine("native");
              if (traceResult === null && !tracing) {
                void runTrace(code);
              }
            }}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
              engine === "native"
                ? "bg-[#FF1E56] text-white"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            Native Dark Tracer
          </button>
          <button
            type="button"
            onClick={() => setEngine("pythontutor")}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
              engine === "pythontutor"
                ? "bg-[#FF1E56] text-white"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            Official Python Tutor Embed
          </button>
        </div>
      </div>

      {/* Mode B1: Official Python Tutor Embed */}
      {engine === "pythontutor" ? (
        <div className="flex-1 min-h-0 flex flex-col bg-[#050505] p-3 gap-2">
          <div className="flex items-center justify-between px-1">
            <span className="font-mono text-[11px] text-zinc-400">
              Embedded from pythontutor.com (Python 3) — {selectedPresetTopic.visualizerPreset.title}
            </span>
            <a
              href={pythonTutorUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FF1E56] hover:underline"
            >
              Open in New Tab
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="flex-1 min-h-0 rounded-md overflow-hidden border border-[#222222] bg-white">
            <iframe
              title="Official Python Tutor Embed"
              src={pythonTutorUrl}
              className="w-full h-full border-0"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            />
          </div>
        </div>
      ) : (
        /* Mode B2: Native Dark Tracer */
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Pane: Code + Execution Line Highlighting + Step Scrubber */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#222222] flex flex-col min-h-0 bg-[#050505]">
            <div className="px-3 py-2 bg-[#111111] border-b border-[#222222] flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <div className="text-xs font-medium text-white truncate">
                  {selectedPresetTopic.visualizerPreset.title}
                </div>
                <div className="text-[11px] text-zinc-500 truncate">
                  {selectedPresetTopic.visualizerPreset.description}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditing((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#050505] border border-[#222222] hover:border-[#FF1E56] text-[11px] font-mono text-zinc-200 shrink-0 cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5 text-[#FF1E56]" />
                {isEditing ? "Step View" : "Edit Code"}
              </button>
            </div>

            {/* Code View or Editor */}
            <div className="px-3 py-1.5 bg-[#0b0b0b] border-b border-[#1c1c1c] flex items-center justify-between font-mono text-[10px] text-zinc-500 shrink-0">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="text-[#FF1E56]">▶</span> next line
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="text-zinc-500">↳</span> just executed
                </span>
              </div>
              {currentStep && (
                <span className="text-zinc-400">
                  {currentStep.funcName === "<module>"
                    ? "module"
                    : `${currentStep.funcName}()`}
                </span>
              )}
            </div>
            <div className="flex-1 min-h-[200px] overflow-y-auto">
              {isEditing ? (
                <MonacoCodeEditor value={code} onChange={setCode} />
              ) : (
                <div className="py-2 font-mono text-[13px] leading-6">
                  {codeLines.map((lineText, i) => {
                    const lineNo = i + 1;
                    const isCurrent = currentStep?.line === lineNo;
                    const isPrev =
                      !isCurrent && currentStep?.prevLine === lineNo;

                    return (
                      <div
                        key={lineNo}
                        data-line-number={lineNo}
                        data-line-active={isCurrent ? "true" : "false"}
                        className={`flex items-start px-3 transition-colors ${
                          isCurrent
                            ? "bg-[#FF1E56]/20 border-l-2 border-l-[#FF1E56]"
                            : isPrev
                              ? "bg-zinc-900/80 border-l-2 border-l-zinc-500"
                              : "border-l-2 border-l-transparent"
                        }`}
                      >
                        <span className="w-5 shrink-0 select-none text-center text-xs leading-6">
                          {isCurrent ? (
                            <span className="text-[#FF1E56]">▶</span>
                          ) : isPrev ? (
                            <span className="text-zinc-500">↳</span>
                          ) : (
                            ""
                          )}
                        </span>
                        <span className="w-8 shrink-0 select-none text-right pr-3 text-zinc-600 text-xs leading-6">
                          {lineNo}
                        </span>
                        <pre className="flex-1 whitespace-pre-wrap break-all text-zinc-100">
                          {lineText || " "}
                        </pre>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step Scrubber Controls */}
            <div className="p-3 bg-[#111111] border-t border-[#222222] space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx(0);
                    }}
                    disabled={totalSteps === 0 || stepIdx === 0}
                    aria-label="First step"
                    className="p-1.5 rounded bg-[#050505] border border-[#222222] hover:border-[#FF1E56] disabled:opacity-40 text-zinc-200 cursor-pointer"
                  >
                    <ChevronsLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx((s) => Math.max(0, s - 1));
                    }}
                    disabled={totalSteps === 0 || stepIdx === 0}
                    aria-label="Previous step"
                    className="p-1.5 rounded bg-[#050505] border border-[#222222] hover:border-[#FF1E56] disabled:opacity-40 text-zinc-200 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    disabled={totalSteps === 0}
                    aria-label={isPlaying ? "Pause playback" : "Play steps"}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#FF1E56] hover:bg-[#ff3568] disabled:opacity-40 text-white text-xs font-medium cursor-pointer"
                  >
                    {isPlaying ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    {isPlaying ? "Pause" : "Play"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx((s) => Math.min(totalSteps - 1, s + 1));
                    }}
                    disabled={totalSteps === 0 || stepIdx >= totalSteps - 1}
                    aria-label="Next step"
                    className="p-1.5 rounded bg-[#050505] border border-[#222222] hover:border-[#FF1E56] disabled:opacity-40 text-zinc-200 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx(Math.max(0, totalSteps - 1));
                    }}
                    disabled={totalSteps === 0 || stepIdx >= totalSteps - 1}
                    aria-label="Last step"
                    className="p-1.5 rounded bg-[#050505] border border-[#222222] hover:border-[#FF1E56] disabled:opacity-40 text-zinc-200 cursor-pointer"
                  >
                    <ChevronsRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-2 font-mono text-xs">
                  {currentStep && (
                    <span className="px-1.5 py-0.5 rounded bg-[#050505] border border-[#222222] text-[#FF1E56] text-[10px] uppercase">
                      {currentStep.event} · L{currentStep.line}
                    </span>
                  )}
                  <span className="text-zinc-300 tabular-nums">
                    Step {totalSteps > 0 ? stepIdx + 1 : 0} / {totalSteps}
                  </span>
                </div>
              </div>

              <input
                type="range"
                aria-label="Execution Step Slider"
                min={0}
                max={Math.max(0, totalSteps - 1)}
                value={stepIdx}
                disabled={totalSteps <= 1}
                onChange={(e) => {
                  setIsPlaying(false);
                  setStepIdx(Number(e.target.value));
                }}
                className="w-full accent-[#FF1E56] cursor-pointer"
              />

              {traceResult?.truncated && (
                <div className="font-mono text-[11px] text-amber-400">
                  Trace capped at 300 steps to keep browser execution responsive.
                </div>
              )}
            </div>
          </div>

          {/* Right Pane: Frames + Heap Objects + SVG Arrows + Stdout */}
          <div className="lg:col-span-7 flex flex-col min-h-0 bg-[#050505]">
            {/* Frames + Heap SVG Canvas */}
            <div
              ref={canvasRef}
              data-testid="visualizer-memory-canvas"
              className="relative flex-1 min-h-0 overflow-auto p-6 pyforge-dot-grid"
            >
              {/* SVG Reference Arrows Overlay */}
              <svg
                data-testid="visualizer-svg-arrows"
                className="pointer-events-none absolute inset-0 w-full h-full z-10 overflow-visible"
              >
                <defs>
                  <marker
                    id="pyforge-arrow-head"
                    markerWidth="8"
                    markerHeight="8"
                    refX="6"
                    refY="3.5"
                    orient="auto"
                  >
                    <polygon points="0 0, 7 3.5, 0 7" fill="#FF1E56" />
                  </marker>
                  <marker
                    id="pyforge-arrow-head-nested"
                    markerWidth="8"
                    markerHeight="8"
                    refX="6"
                    refY="3.5"
                    orient="auto"
                  >
                    <polygon points="0 0, 7 3.5, 0 7" fill="#fb7185" />
                  </marker>
                </defs>
                {arrows.map((arrow) => (
                  <path
                    key={arrow.key}
                    d={arrow.d}
                    fill="none"
                    stroke={arrow.isNested ? "#fb7185" : "#FF1E56"}
                    strokeWidth={arrow.isNested ? 1.5 : 2}
                    strokeDasharray={arrow.isNested ? "4 3" : undefined}
                    markerEnd={
                      arrow.isNested
                        ? "url(#pyforge-arrow-head-nested)"
                        : "url(#pyforge-arrow-head)"
                    }
                  />
                ))}
              </svg>

              {tracing ? (
                <div className="h-full flex items-center justify-center gap-2 font-mono text-xs text-zinc-400">
                  <Loader2 className="w-4 h-4 animate-spin text-[#FF1E56]" />
                  Loading Pyodide & tracing execution frames...
                </div>
              ) : !currentStep ? (
                <div className="h-full flex items-center justify-center font-mono text-xs text-zinc-500">
                  {traceResult?.error
                    ? `Trace Error: ${traceResult.error}`
                    : "Click Trace Execution to visualize memory frames and heap references."}
                </div>
              ) : (
                <div className="relative z-20 grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
                  {/* Stack Frames Column */}
                  <div className="space-y-4">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                      Frames (Stack)
                    </div>
                    {currentStep.frames.map((frame, fIdx) => {
                      const isTopFrame = fIdx === currentStep.frames.length - 1;
                      return (
                        <div
                          key={`${frame.name}-${fIdx}`}
                          className={`rounded-md border bg-[#111111]/95 backdrop-blur-sm overflow-hidden shadow-lg ${
                            isTopFrame
                              ? "border-[#FF1E56]/50"
                              : "border-[#222222]"
                          }`}
                        >
                          <div className="px-3 py-1.5 bg-[#0b0b0b] border-b border-[#222222] flex items-center justify-between">
                            <span className="font-mono text-xs font-semibold text-white">
                              {frame.name}
                            </span>
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#FF1E56]/15 text-[#FF1E56]">
                              line {frame.line}
                            </span>
                          </div>
                        <div className="divide-y divide-[#1a1a1a]">
                          {frame.locals.length === 0 ? (
                            <div className="px-3 py-2 font-mono text-[11px] text-zinc-600">
                              (no variables yet)
                            </div>
                          ) : (
                            frame.locals.map((v) => (
                              <div
                                key={v.name}
                                className="px-3 py-2 flex items-center justify-between gap-3 font-mono text-xs"
                              >
                                <span className="text-zinc-300 truncate">
                                  {v.name}
                                </span>
                                {v.refId ? (
                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="text-[10px] text-zinc-500">
                                      {v.type}
                                    </span>
                                    <span
                                      data-ref-source={v.refId}
                                      className="w-2.5 h-2.5 rounded-full bg-[#FF1E56] ring-2 ring-[#FF1E56]/30 inline-block"
                                      title={`References ${v.refId}`}
                                    />
                                  </div>
                                ) : (
                                  <span className="text-emerald-300 truncate max-w-[180px]">
                                    {v.value}
                                  </span>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                      );
                    })}
                  </div>

                  {/* Heap Objects Column */}
                  <div className="space-y-4">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                      Objects (Heap)
                    </div>
                    {Object.keys(currentStep.heap).length === 0 ? (
                      <div className="rounded-md border border-dashed border-[#222222] bg-[#111111]/40 p-4 font-mono text-[11px] text-zinc-600">
                        No heap objects allocated at this step (primitives live inline in frames).
                      </div>
                    ) : (
                      Object.values(currentStep.heap).map((obj) => (
                        <div
                          key={obj.id}
                          data-heap-target={obj.id}
                          className="rounded-md border border-[#262626] bg-[#111111]/95 backdrop-blur-sm overflow-hidden shadow-lg"
                        >
                          <div className="px-3 py-1.5 bg-[#0b0b0b] border-b border-[#222222] flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-[#FF1E56]">
                              {obj.label}
                            </span>
                            <span className="font-mono text-[10px] text-zinc-500">
                              {obj.id}
                            </span>
                          </div>

                          {obj.items && obj.items.length > 0 ? (
                            <div className="divide-y divide-[#1a1a1a]">
                              {obj.items.map((item, idx) => (
                                <div
                                  key={idx}
                                  className="px-3 py-1.5 flex items-center justify-between gap-3 font-mono text-xs"
                                >
                                  {item.key !== undefined ? (
                                    <span className="px-1.5 py-0.5 rounded bg-[#050505] border border-[#222222] text-zinc-400 text-[11px]">
                                      {item.key}
                                    </span>
                                  ) : (
                                    <span className="text-zinc-600 text-[11px]">
                                      •
                                    </span>
                                  )}

                                  {item.refId ? (
                                    <div className="flex items-center gap-2">
                                      <span className="text-[11px] text-zinc-400">
                                        {item.value}
                                      </span>
                                      <span
                                        data-ref-source={item.refId}
                                        data-ref-nested="true"
                                        className="w-2 h-2 rounded-full bg-rose-400 inline-block"
                                      />
                                    </div>
                                  ) : (
                                    <span className="text-zinc-100 truncate">
                                      {item.value}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="px-3 py-2 font-mono text-xs text-zinc-400">
                              empty {obj.type}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Synchronized Stdout Panel */}
            <div className="h-36 shrink-0 border-t border-[#222222] bg-[#111111] flex flex-col">
              <div className="px-3 py-1.5 bg-[#0b0b0b] border-b border-[#222222] flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  Program Output (Synchronized to Step {totalSteps > 0 ? stepIdx + 1 : 0})
                </span>
              </div>
              <div
                data-testid="visualizer-stdout"
                className="flex-1 overflow-y-auto bg-[#050505] p-3 font-mono text-xs whitespace-pre-wrap"
              >
                {currentStep?.stdout && (
                  <div className="text-zinc-100">{currentStep.stdout}</div>
                )}
                {(currentStep?.exceptionMessage || traceResult?.error) && (
                  <div className="text-[#FF1E56] mt-1">
                    {currentStep?.exceptionMessage || traceResult?.error}
                  </div>
                )}
                {!currentStep?.stdout &&
                  !currentStep?.exceptionMessage &&
                  !traceResult?.error && (
                    <span className="text-zinc-600">
                      (no stdout printed up to this step)
                    </span>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
