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
  YOUTUBE_COURSE_TITLE,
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
      className="flex-1 min-h-0 flex flex-col lg:flex-row bg-[#050505] overflow-hidden"
    >
      {/* Left Pane: Video + Syllabus */}
      <section
        style={{ "--left-pane-w": `${leftPct}%` } as React.CSSProperties}
        className="w-full lg:w-[var(--left-pane-w)] shrink-0 flex flex-col min-h-0 border-b lg:border-b-0 border-[#222222] bg-[#050505]"
      >
        {/* YouTube Video Container */}
        <div className="bg-[#0d0d0d] border-b border-[#222222] p-3 space-y-2.5 shrink-0">
          <div className="relative w-full aspect-video rounded-md overflow-hidden border border-[#222222] bg-black shadow-lg">
            <div ref={playerMountRef} className="w-full h-full" />
          </div>

          {/* Active Segment Timeline Bar */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#FF1E56]/15 border border-[#FF1E56]/40 text-[#FF1E56]">
                    DAY {activeTopic.day}
                  </span>
                  <span className="text-xs font-medium text-zinc-200 truncate">
                    {activeTopic.title}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono text-[11px] mt-1">
                  <span className="text-[#FF1E56] font-semibold tabular-nums">
                    {formatSeconds(currentTimeSec)}
                  </span>
                  <span className="text-zinc-600">→</span>
                  <span className="text-zinc-400 tabular-nums">
                    Checkpoint @ {activeTopic.endLabel}
                  </span>
                  <span className="text-[10px] text-zinc-600 hidden sm:inline truncate">
                    · {YOUTUBE_COURSE_TITLE}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleJumpToStart}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#050505] border border-[#222222] hover:border-[#FF1E56] text-[11px] font-mono text-zinc-300 transition-colors cursor-pointer"
                >
                  <SkipBack className="w-3 h-3 text-[#FF1E56]" />
                  {activeTopic.startLabel}
                </button>
                <button
                  type="button"
                  onClick={() => onTriggerCheckpoint(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#FF1E56]/15 border border-[#FF1E56]/40 hover:bg-[#FF1E56] text-[11px] font-mono text-white transition-colors cursor-pointer"
                >
                  <FolderKanban className="w-3 h-3" />
                  Day Tasks
                </button>
              </div>
            </div>

            {/* Segment Progress Strip */}
            <div
              className="h-1 w-full bg-[#181818] rounded-full overflow-hidden"
              title="Playback position within active topic window"
            >
              <div
                className="h-full bg-[#FF1E56] transition-all duration-300"
                style={{ width: `${chapterProgressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Scrollable Syllabus */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="px-3 py-2 bg-[#0a0a0a] border-b border-[#222222] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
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
                  className={`px-2 py-0.5 rounded font-mono text-[10px] cursor-pointer transition-colors ${
                    phaseFilter === p.id
                      ? "bg-[#FF1E56] text-white"
                      : "bg-[#141414] text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {visibleDays.map((day) => (
              <div
                key={day.day}
                className="rounded-md border border-[#222222] bg-[#0d0d0d] overflow-hidden"
              >
                <div className="px-3 py-2 bg-[#121212] border-b border-[#1e1e1e] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#050505] border border-[#262626] text-zinc-400 shrink-0">
                      P{day.phase}
                    </span>
                    <span className="text-xs font-semibold text-zinc-200 truncate">
                      {day.title}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-zinc-500 shrink-0">
                    {day.timeRangeLabel}
                  </span>
                </div>
                <div className="divide-y divide-[#181818]">
                  {day.topics.map((topic) => {
                    const isActive = topic.id === activeTopic.id;
                    const isDone = Boolean(completedTopics[topic.id]);
                    return (
                      <div
                        key={topic.id}
                        className={`px-3 py-2 flex items-center gap-2.5 transition-colors ${
                          isActive
                            ? "bg-gradient-to-r from-[#FF1E56]/15 to-transparent border-l-2 border-l-[#FF1E56]"
                            : "hover:bg-[#141414]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleTopicCompleted(topic.id)}
                          aria-label={`Mark ${topic.title} complete`}
                          className="text-zinc-400 hover:text-[#FF1E56] shrink-0 cursor-pointer"
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Circle className="w-4 h-4 text-zinc-600" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectTopic(topic.id)}
                          className="flex-1 text-left min-w-0 cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs font-medium truncate ${
                                isActive ? "text-white" : "text-zinc-300"
                              }`}
                            >
                              {topic.title}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {topic.runMode === "vscode" && (
                                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/40 text-sky-300">
                                  VS Code
                                </span>
                              )}
                              <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                                {topic.startLabel}–{topic.endLabel}
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                            {topic.subtitle}
                          </p>
                        </button>
                      </div>
                    );
                  })}
                </div>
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
        className="hidden lg:flex w-1.5 bg-[#0d0d0d] hover:bg-[#FF1E56]/70 border-x border-[#222222] cursor-col-resize items-center justify-center transition-colors shrink-0"
        title="Drag to resize panes"
      >
        <div className="w-0.5 h-8 rounded-full bg-zinc-700" />
      </div>

      {/* Right Pane: Monaco IDE + Stdin + Pyodide Console */}
      <section className="flex-1 min-w-0 min-h-0 flex flex-col bg-[#050505]">
        {/* Editor File Tab & Action Bar */}
        <div className="px-3 py-2 bg-[#0d0d0d] border-b border-[#222222] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#050505] border border-[#222222] font-mono text-[11px] text-zinc-300">
              <FileCode2 className="w-3.5 h-3.5 text-[#FF1E56]" />
              <span>{activeTopic.id}.py</span>
            </div>

            {activeTopic.runMode === "pyodide" && (
              <button
                type="button"
                onClick={handleRunCode}
                disabled={isRunning}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#FF1E56] hover:bg-[#ff3568] disabled:opacity-60 text-white text-xs font-medium shadow-[0_0_12px_rgba(255,30,86,0.25)] transition-all cursor-pointer"
              >
                {isRunning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>
                  {isRunning
                    ? pyStatus === "loading"
                      ? "Loading Pyodide..."
                      : "Running..."
                    : "Run Code"}
                </span>
                <kbd className="hidden xl:inline ml-1 px-1 py-0.2 rounded bg-black/25 font-mono text-[9px] text-white/80">
                  Ctrl+↵
                </kbd>
              </button>
            )}

            <button
              type="button"
              onClick={onResetCode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#050505] border border-[#222222] hover:border-zinc-500 text-zinc-300 text-xs transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Starter
            </button>

            <button
              type="button"
              onClick={onVisualizeCode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#050505] border border-[#222222] hover:border-[#FF1E56] text-zinc-200 text-xs transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#FF1E56]" />
              Visualize This Code
            </button>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border ${
                activeTopic.runMode === "vscode"
                  ? "border-sky-500/40 bg-sky-500/10 text-sky-300"
                  : pyStatus === "ready"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-[#222222] bg-[#050505] text-zinc-400"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  activeTopic.runMode === "vscode"
                    ? "bg-sky-400"
                    : pyStatus === "ready"
                      ? "bg-emerald-400"
                      : pyStatus === "loading"
                        ? "bg-amber-400 animate-pulse"
                        : "bg-zinc-600"
                }`}
              />
              {activeTopic.runMode === "vscode"
                ? "VS Code Native"
                : pyStatus === "ready"
                  ? "Pyodide Ready"
                  : pyStatus === "loading"
                    ? "Pyodide Loading"
                    : "Pyodide Lazy"}
            </span>
          </div>
        </div>

        {/* VS Code Banner for GUI/Server Topics */}
        {activeTopic.runMode === "vscode" && (
          <div className="mx-3 mt-3 rounded-md border border-[#FF1E56]/40 bg-[#111111] p-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="space-y-0.5 min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Terminal className="w-3.5 h-3.5 text-[#FF1E56]" />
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
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#050505] border border-[#222222] hover:border-zinc-500 text-xs font-mono text-zinc-200 cursor-pointer"
              >
                {copiedVscode ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedVscode ? "Copied!" : "Copy Code"}
              </button>
              <a
                href={vscodeUri}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#FF1E56] hover:bg-[#ff3568] text-xs font-medium text-white transition-colors"
              >
                Open in VS Code
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        {/* Monaco Code Editor */}
        <div className="flex-1 min-h-[220px] border-b border-[#222222]">
          <MonacoCodeEditor
            value={code}
            onChange={onChangeCode}
            onRunShortcut={handleRunCode}
          />
        </div>

        {/* Stdin & Console Output Panel */}
        <div className="h-52 shrink-0 grid grid-cols-1 md:grid-cols-12 bg-[#0d0d0d]">
          {/* Stdin */}
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#222222] flex flex-col min-h-0">
            <div className="px-3 py-1.5 border-b border-[#222222] bg-[#111111] flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                Stdin (1 line / input())
              </span>
            </div>
            <textarea
              aria-label="Standard Input"
              value={stdin}
              onChange={(e) => onChangeStdin(e.target.value)}
              placeholder={"Enter input() lines here...\ne.g.\nMaya\n22"}
              spellCheck={false}
              className="flex-1 w-full bg-[#050505] text-zinc-200 font-mono text-xs p-3 resize-none focus:outline-none"
            />
          </div>

          {/* Console Output */}
          <div className="md:col-span-8 flex flex-col min-h-0">
            <div className="px-3 py-1.5 border-b border-[#222222] bg-[#111111] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                  Console Output
                </span>
                {runDurationMs !== null && (
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.2 rounded ${
                      stderr
                        ? "bg-[#FF1E56]/15 text-[#FF1E56]"
                        : "bg-emerald-500/15 text-emerald-300"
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
                className="font-mono text-[10px] text-zinc-500 hover:text-zinc-200 cursor-pointer"
              >
                Clear
              </button>
            </div>
            <div
              data-testid="ide-console-output"
              className="flex-1 overflow-y-auto bg-[#050505] p-3 font-mono text-xs whitespace-pre-wrap leading-relaxed"
            >
              {stdout && <div className="text-zinc-100">{stdout}</div>}
              {stderr && <div className="text-[#FF1E56] mt-1">{stderr}</div>}
              {!stdout && !stderr && (
                <span className="text-zinc-600">
                  Press Run Code (or Ctrl+Enter) to execute Python in Pyodide.
                </span>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
