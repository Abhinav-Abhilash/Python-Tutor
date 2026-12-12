"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Circle,
  Copy,
  ExternalLink,
  Eye,
  FileCode2,
  FolderKanban,
  Loader2,
  Play,
  RotateCcw,
  SkipBack,
  Terminal,
} from "lucide-react";
import { MonacoCodeEditor } from "@/components/MonacoCodeEditor";
import {
  CURRICULUM_DAYS,
  YOUTUBE_COURSE_VIDEO_ID,
} from "@/data/curriculum";
import { runPythonCode } from "@/lib/pyodideClient";
import type { CurriculumTopic } from "@/types/studio";

interface YTPlayerInstance {
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  pauseVideo: () => void;
  playVideo: () => void;
  getCurrentTime: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: {
              data: number;
              target: YTPlayerInstance;
            }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        PLAYING: number;
        PAUSED: number;
        ENDED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

interface IdeStudioProps {
  activeTopic: CurriculumTopic;
  code: string;
  stdin: string;
  autoPause: boolean;
  completedTopics: Record<string, boolean>;
  onSelectTopic: (topicId: string) => void;
  onChangeCode: (code: string) => void;
  onResetCode: () => void;
  onChangeStdin: (stdin: string) => void;
  onToggleTopicCompleted: (topicId: string) => void;
  onVisualizeCode: () => void;
  onTriggerCheckpoint: (byTimestamp: boolean) => void;
}

export function IdeStudio({
  activeTopic,
  code,
  stdin,
  autoPause,
  completedTopics,
  onSelectTopic,
  onChangeCode,
  onResetCode,
  onChangeStdin,
  onToggleTopicCompleted,
  onVisualizeCode,
  onTriggerCheckpoint,
}: IdeStudioProps) {
  const [leftPct, setLeftPct] = useState(44);
  const [phaseFilter, setPhaseFilter] = useState<0 | 1 | 2 | 3 | 4>(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  // YouTube player state
  const playerMountRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const [ytReady, setYtReady] = useState(false);
  const [timeState, setTimeState] = useState<{ topicId: string; sec: number }>({
    topicId: activeTopic.id,
    sec: activeTopic.startSec,
  });
  const currentTimeSec =
    timeState.topicId === activeTopic.id ? timeState.sec : activeTopic.startSec;

  const activeTopicRef = useRef(activeTopic);
  const autoPauseRef = useRef(autoPause);
  const checkpointFiredRef = useRef(false);
  const lastTopicSwitchAtRef = useRef(0);

  useEffect(() => {
    activeTopicRef.current = activeTopic;
  }, [activeTopic]);

  useEffect(() => {
    autoPauseRef.current = autoPause;
  }, [autoPause]);

  // Pyodide execution state
  const [isRunning, setIsRunning] = useState(false);
  const [pyStatus, setPyStatus] = useState<"idle" | "loading" | "ready">(
    "idle"
  );
  const [stdout, setStdout] = useState("");
  const [stderr, setStderr] = useState("");
  const [runDurationMs, setRunDurationMs] = useState<number | null>(null);
  const [copiedVscode, setCopiedVscode] = useState(false);

  // Horizontal split resize handlers
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setLeftPct(Math.min(72, Math.max(28, pct)));
    };
    const handleMouseUp = () => {
      draggingRef.current = false;
      document.body.style.cursor = "";
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  // Load YouTube IFrame Player API once
  useEffect(() => {
    let destroyed = false;

    const createPlayer = () => {
      if (destroyed || !playerMountRef.current || !window.YT?.Player) return;
      if (playerRef.current) return;

      playerRef.current = new window.YT.Player(playerMountRef.current, {
        videoId: YOUTUBE_COURSE_VIDEO_ID,
        playerVars: {
          start: activeTopicRef.current.startSec,
          rel: 0,
          modestbranding: 1,
          enablejsapi: 1,
        },
        events: {
          onReady: () => {
            if (destroyed) return;
            setYtReady(true);
            setTimeState({
              topicId: activeTopicRef.current.id,
              sec: activeTopicRef.current.startSec,
            });
          },
        },
      });
    };

    if (window.YT?.Player) {
      createPlayer();
    } else {
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevCallback?.();
        createPlayer();
      };

      const existingScript = document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existingScript) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        tag.async = true;
        document.head.appendChild(tag);
      }
    }

    return () => {
      destroyed = true;
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, []);

  // Seek YouTube player when activeTopic changes
  useEffect(() => {
    checkpointFiredRef.current = false;
    lastTopicSwitchAtRef.current = Date.now();
    if (ytReady && playerRef.current) {
      try {
        playerRef.current.seekTo(activeTopic.startSec, true);
      } catch {
        // ignore if player not yet seekable
      }
    }
  }, [activeTopic.id, activeTopic.startSec, ytReady]);

  // Poll getCurrentTime() every 500ms for timestamp checkpoint trigger
  useEffect(() => {
    if (!ytReady) return;
    const timer = window.setInterval(() => {
      const player = playerRef.current;
      if (!player || typeof player.getCurrentTime !== "function") return;
      const t = player.getCurrentTime();
      if (!Number.isFinite(t)) return;
      const topic = activeTopicRef.current;
      setTimeState({ topicId: topic.id, sec: t });

      if (Date.now() - lastTopicSwitchAtRef.current < 1200) return;

      if (
        autoPauseRef.current &&
        !checkpointFiredRef.current &&
        t >= topic.endSec
      ) {
        checkpointFiredRef.current = true;
        try {
          player.pauseVideo();
        } catch {
          // ignore
        }
        onTriggerCheckpoint(true);
      }
    }, 500);

    return () => window.clearInterval(timer);
  }, [ytReady, onTriggerCheckpoint]);

  const handleJumpToStart = useCallback(() => {
    checkpointFiredRef.current = false;
    lastTopicSwitchAtRef.current = Date.now();
    setTimeState({ topicId: activeTopic.id, sec: activeTopic.startSec });
    if (playerRef.current) {
      playerRef.current.seekTo(activeTopic.startSec, true);
      playerRef.current.playVideo();
    }
  }, [activeTopic.id, activeTopic.startSec]);

  const handleRunCode = useCallback(async () => {
    if (activeTopic.runMode !== "pyodide") return;
    setIsRunning(true);
    setPyStatus((prev) => (prev === "ready" ? "ready" : "loading"));
    setStdout("");
    setStderr("");

    try {
      const res = await runPythonCode(code, stdin);
      setPyStatus("ready");
      setStdout(res.stdout);
      const combinedErr = [res.stderr, res.error].filter(Boolean).join("\n");
      setStderr(combinedErr);
      setRunDurationMs(res.durationMs);
    } catch (err) {
      setPyStatus("idle");
      setStderr(
        err instanceof Error ? err.message : "Failed to execute Python code."
      );
    } finally {
      setIsRunning(false);
    }
  }, [activeTopic.runMode, code, stdin]);

  const handleCopyVscodeCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedVscode(true);
      window.setTimeout(() => setCopiedVscode(false), 1800);
    } catch {
      // ignore
    }
  };

  const chapterSpan = Math.max(1, activeTopic.endSec - activeTopic.startSec);
  const chapterProgressPct = Math.min(
    100,
    Math.max(0, ((currentTimeSec - activeTopic.startSec) / chapterSpan) * 100)
  );

  const visibleDays = useMemo(
    () =>
      phaseFilter === 0
        ? CURRICULUM_DAYS
        : CURRICULUM_DAYS.filter((d) => d.phase === phaseFilter),
    [phaseFilter]
  );

  const vscodeUri = `vscode://file/e:/pythonjourney/scratch/${activeTopic.id}.py`;

  return (
    <div
      ref={containerRef}
      className="flex-1 min-h-0 flex flex-col lg:flex-row bg-well overflow-y-auto lg:overflow-hidden lg:p-2"
    >
      {/* Left Pane: Video + Syllabus */}
      <section
        style={{ "--left-pane-w": `${leftPct}%` } as React.CSSProperties}
        className="w-full lg:w-[var(--left-pane-w)] shrink-0 flex flex-col lg:min-h-0 bg-panel lg:rounded-xl overflow-hidden"
      >
        {/* YouTube Video Container */}
        <div className="bg-panel border-b border-line p-3 space-y-2.5 shrink-0">
          <div className="relative w-full aspect-video rounded-md overflow-hidden border border-line bg-black shadow-lg">
            <div ref={playerMountRef} className="w-full h-full" />
          </div>

          {/* Active Segment Timeline Bar */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-sun/15 border border-sun/40 text-sun">
                    Day {activeTopic.day}
                  </span>
                  <span className="text-xs font-medium text-zinc-200 truncate">
                    {activeTopic.title}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono text-[11px] mt-1">
                  <span className="text-sun font-semibold tabular-nums">
                    {formatSeconds(currentTimeSec)}
                  </span>
                  <span className="text-zinc-500">/</span>
                  <span className="text-zinc-400 tabular-nums">
                    checkpoint at {activeTopic.endLabel}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleJumpToStart}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-well border border-line hover:border-sun text-[11px] font-mono text-zinc-300 transition-colors cursor-pointer"
                >
                  <SkipBack className="w-3 h-3 text-sun" />
                  Restart topic
                </button>
                <button
                  type="button"
                  onClick={() => onTriggerCheckpoint(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-sun/15 border border-sun/40 hover:bg-sun hover:text-well text-[11px] font-mono text-white transition-colors cursor-pointer"
                >
                  <FolderKanban className="w-3 h-3" />
                  Practice tasks
                </button>
              </div>
            </div>

            {/* Segment Progress Strip */}
            <div
              className="h-1 w-full bg-line rounded-full overflow-hidden"
              title="Playback position within active topic window"
            >
              <div
                className="h-full bg-sun transition-all duration-300"
                style={{ width: `${chapterProgressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Scrollable Syllabus */}
        <div className="h-80 lg:h-auto lg:flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="px-4 py-2 bg-panel border-b border-line flex flex-wrap items-center justify-between gap-2 shrink-0">
            <span className="text-[11px]  text-zinc-400">
              Syllabus
            </span>
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 0, label: "All" },
                  { id: 1, label: "P1" },
                  { id: 2, label: "P2" },
                  { id: 3, label: "P3" },
                  { id: 4, label: "P4" },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPhaseFilter(p.id)}
                  className={`px-2 py-0.5 rounded font-mono text-[11px] cursor-pointer transition-colors ${
                    phaseFilter === p.id
                      ? "bg-sun text-well"
                      : "bg-raised text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pb-3">
            {visibleDays.map((day) => (
              <div key={day.day}>
                <h3 className="sticky top-0 z-10 bg-panel px-4 pt-3 pb-1.5 text-[13px] font-semibold text-white">
                  {day.title}
                </h3>
                <ul>
                  {day.topics.map((topic) => {
                    const isActive = topic.id === activeTopic.id;
                    const isDone = Boolean(completedTopics[topic.id]);
                    return (
                      <li
                        key={topic.id}
                        className={`mx-2 rounded-lg px-2 py-2 flex items-start gap-3 transition-colors ${
                          isActive ? "bg-raised" : "hover:bg-raised/60"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleTopicCompleted(topic.id)}
                          aria-label={`Mark ${topic.title} complete`}
                          aria-pressed={isDone}
                          className="mt-0.5 shrink-0 cursor-pointer"
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-4 h-4 text-leaf" />
                          ) : (
                            <Circle
                              className={`w-4 h-4 hover:text-sun ${
                                isActive ? "text-sun" : "text-zinc-600"
                              }`}
                            />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectTopic(topic.id)}
                          className="flex-1 text-left min-w-0 cursor-pointer"
                        >
                          <span className="flex items-baseline justify-between gap-3">
                            <span
                              className={`text-[13px] font-medium ${
                                isActive ? "text-white" : "text-zinc-300"
                              }`}
                            >
                              {topic.title}
                            </span>
                            <span className="shrink-0 text-[11px] text-zinc-500 tabular-nums">
                              {topic.startLabel}
                            </span>
                          </span>
                          <span className="block text-xs text-zinc-500 mt-0.5">
                            {topic.subtitle}
                            {topic.runMode === "vscode" && (
                              <span className="ml-2 text-sky">Runs in VS Code</span>
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Resizable Divider */}
      <div
        role="separator"
        aria-orientation="vertical"
        onMouseDown={() => {
          draggingRef.current = true;
          document.body.style.cursor = "col-resize";
        }}
        className="hidden lg:flex w-2 group cursor-col-resize items-center justify-center transition-colors shrink-0"
        title="Drag to resize panes"
      >
        <div className="w-1 h-10 rounded-full bg-line group-hover:bg-sun" />
      </div>

      {/* Right Pane: Monaco IDE + Stdin + Pyodide Console */}
      <section className="shrink-0 lg:shrink lg:flex-1 h-[640px] lg:h-auto min-w-0 min-h-0 flex flex-col bg-panel lg:rounded-xl overflow-hidden">
        {/* Editor File Tab & Action Bar */}
        <div className="px-3 py-2 bg-panel border-b border-line flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded bg-well border border-line font-mono text-[11px] text-zinc-300">
              <FileCode2 className="w-3.5 h-3.5 text-sun" />
              <span>{activeTopic.id}.py</span>
            </div>

            {activeTopic.runMode === "pyodide" && (
              <button
                type="button"
                onClick={handleRunCode}
                disabled={isRunning}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sun hover:bg-sun-soft disabled:opacity-60 text-well text-xs font-medium transition-all cursor-pointer"
              >
                {isRunning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>
                  {isRunning
                    ? pyStatus === "loading"
                      ? "Loading Python..."
                      : "Running..."
                    : "Run code"}
                </span>
                <kbd className="hidden xl:inline ml-1 px-1 py-0.2 rounded bg-black/25 font-mono text-[11px] text-white/80">
                  Ctrl+↵
                </kbd>
              </button>
            )}

            <button
              type="button"
              onClick={onResetCode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-well border border-line hover:border-zinc-500 text-zinc-300 text-xs transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset code
            </button>

            <button
              type="button"
              onClick={onVisualizeCode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-well border border-line hover:border-sun text-zinc-200 text-xs transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-sun" />
              Visualize
            </button>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border ${
                activeTopic.runMode === "vscode"
                  ? "border-sky/40 bg-sky/10 text-sky"
                  : pyStatus === "ready"
                    ? "border-leaf/40 bg-leaf/10 text-leaf"
                    : "border-line bg-well text-zinc-400"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  activeTopic.runMode === "vscode"
                    ? "bg-sky"
                    : pyStatus === "ready"
                      ? "bg-leaf"
                      : pyStatus === "loading"
                        ? "bg-amber-400 animate-pulse"
                        : "bg-zinc-600"
                }`}
              />
              {activeTopic.runMode === "vscode"
                ? "Runs in VS Code"
                : pyStatus === "ready"
                  ? "Python ready"
                  : pyStatus === "loading"
                    ? "Loading Python"
                    : "Python loads on first run"}
            </span>
          </div>
        </div>

        {/* VS Code Banner for GUI/Server Topics */}
        {activeTopic.runMode === "vscode" && (
          <div className="mx-3 mt-3 rounded-md border border-sun/40 bg-raised p-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="space-y-0.5 min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Terminal className="w-3.5 h-3.5 text-sun" />
                Desktop / Local Runtime Required (VS Code Mode)
              </div>
              <p className="text-xs text-zinc-400">
                {activeTopic.vscodeReason ||
                  "This chapter uses PyQt5, pygame, or Flask, which requires your local Python interpreter rather than browser Pyodide."}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyVscodeCode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-well border border-line hover:border-zinc-500 text-xs font-mono text-zinc-200 cursor-pointer"
              >
                {copiedVscode ? (
                  <Check className="w-3.5 h-3.5 text-leaf" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedVscode ? "Copied!" : "Copy Code"}
              </button>
              <a
                href={vscodeUri}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sun hover:bg-sun-soft text-xs font-medium text-well transition-colors"
              >
                Open in VS Code
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        {/* Monaco Code Editor */}
        <div className="flex-1 min-h-[220px] border-b border-line">
          <MonacoCodeEditor
            value={code}
            onChange={onChangeCode}
            onRunShortcut={handleRunCode}
          />
        </div>

        {/* Stdin & Output Panel */}
        <div className="h-52 shrink-0 grid grid-cols-1 md:grid-cols-12 bg-panel">
          {/* Stdin */}
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-line flex flex-col min-h-0">
            <div className="px-3 py-1.5 border-b border-line bg-raised flex items-center justify-between">
              <span className="text-[11px]  text-zinc-400">
                Input (one line per input())
              </span>
            </div>
            <textarea
              aria-label="Standard Input"
              value={stdin}
              onChange={(e) => onChangeStdin(e.target.value)}
              placeholder={"Maya\n22"}
              spellCheck={false}
              className="flex-1 w-full bg-well text-zinc-200 font-mono text-xs p-3 resize-none focus:outline-none"
            />
          </div>

          {/* Output */}
          <div className="md:col-span-8 flex flex-col min-h-0">
            <div className="px-3 py-1.5 border-b border-line bg-raised flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[11px]  text-zinc-400">
                  Output
                </span>
                {runDurationMs !== null && (
                  <span
                    className={`font-mono text-[11px] px-1.5 py-0.2 rounded ${
                      stderr
                        ? "bg-sun/15 text-sun"
                        : "bg-leaf/15 text-leaf"
                    }`}
                  >
                    {stderr ? "ERROR" : "EXIT 0"} · {runDurationMs}ms
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setStdout("");
                  setStderr("");
                  setRunDurationMs(null);
                }}
                className="font-mono text-[11px] text-zinc-500 hover:text-zinc-200 cursor-pointer"
              >
                Clear
              </button>
            </div>
            <div
              data-testid="ide-console-output"
              className="flex-1 overflow-y-auto bg-well p-3 font-mono text-xs whitespace-pre-wrap leading-relaxed"
            >
              {stdout && <div className="text-zinc-100">{stdout}</div>}
              {stderr && <div className="text-sun mt-1">{stderr}</div>}
              {!stdout && !stderr && (
                <span className="text-zinc-600">
                  Run your code to see its output here. Ctrl+Enter also works.
                </span>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
