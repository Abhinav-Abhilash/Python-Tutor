"use client";

import {
  ChevronDown,
  Code2,
  Eye,
  Flame,
  FolderKanban,
  PauseCircle,
} from "lucide-react";
import { CURRICULUM_DAYS } from "@/data/curriculum";
import type { CurriculumTopic, StudioMode } from "@/types/studio";

interface StudioHeaderProps {
  activeTopic: CurriculumTopic;
  mode: StudioMode;
  autoPause: boolean;
  completedTopics: Record<string, boolean>;
  completedCount: number;
  totalTopics: number;
  onSelectTopic: (topicId: string) => void;
  onChangeMode: (mode: StudioMode) => void;
  onToggleAutoPause: () => void;
}

export function StudioHeader({
  activeTopic,
  mode,
  autoPause,
  completedTopics,
  completedCount,
  totalTopics,
  onSelectTopic,
  onChangeMode,
  onToggleAutoPause,
}: StudioHeaderProps) {
  const progressPct =
    totalTopics > 0 ? Math.round((completedCount / totalTopics) * 100) : 0;

  return (
    <header className="h-14 shrink-0 bg-[#0c0c0c] border-b border-[#222222] px-4 flex items-center justify-between gap-3 overflow-x-auto">
      {/* Brand + Curriculum Selector */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-md bg-gradient-to-br from-[#FF1E56]/25 to-[#FF1E56]/5 border border-[#FF1E56]/50 shadow-[0_0_16px_rgba(255,30,86,0.18)] flex items-center justify-center text-[#FF1E56]">
            <Flame className="w-4 h-4" />
          </div>
          <div className="leading-none">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm tracking-tight text-white">
                PyForge
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#141414] border border-[#262626] text-[#FF1E56]">
                Studio
              </span>
            </div>
            <span className="text-[10px] font-mono text-zinc-500 hidden sm:block mt-0.5">
              local-first python lab
            </span>
          </div>
        </div>

        <div className="h-6 w-px bg-[#222222] shrink-0" />

        <div className="relative flex items-center min-w-0">
          <span className="font-mono text-[10px] font-semibold px-1.5 py-1 rounded-l bg-[#161616] border border-r-0 border-[#262626] text-[#FF1E56] shrink-0">
            D{String(activeTopic.day).padStart(2, "0")}
          </span>
          <div className="relative flex items-center">
            <select
              aria-label="Curriculum Day and Topic"
              value={activeTopic.id}
              onChange={(e) => onSelectTopic(e.target.value)}
              className="appearance-none bg-[#050505] border border-[#262626] hover:border-[#383838] focus:border-[#FF1E56] focus:outline-none rounded-r pl-2.5 pr-7 py-1 text-xs font-mono text-zinc-100 max-w-[240px] sm:max-w-[310px] truncate cursor-pointer transition-colors"
            >
              {CURRICULUM_DAYS.map((day) => (
                <optgroup
                  key={day.day}
                  label={`${day.title} (${day.timeRangeLabel})`}
                  className="bg-[#111111] text-zinc-300"
                >
                  {day.topics.map((topic) => {
                    const done = Boolean(completedTopics[topic.id]);
                    return (
                      <option
                        key={topic.id}
                        value={topic.id}
                        className="bg-[#050505] text-zinc-100"
                      >
                        {done ? "✓ " : ""}
                        Day {topic.day}: {topic.title} [{topic.startLabel}–
                        {topic.endLabel}]
                      </option>
                    );
                  })}
                </optgroup>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-500 pointer-events-none absolute right-2" />
          </div>
        </div>
      </div>

      {/* Mode Switcher: IDE Studio | Python Visualizer | Projects / Tasks */}
      <nav
        aria-label="Studio Workspace Modes"
        className="flex items-center bg-[#050505] border border-[#222222] rounded-lg p-1 gap-0.5 shrink-0"
      >
        <button
          type="button"
          onClick={() => onChangeMode("ide")}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
            mode === "ide"
              ? "bg-[#FF1E56] text-white shadow-[0_0_12px_rgba(255,30,86,0.3)]"
              : "text-zinc-400 hover:text-zinc-100 hover:bg-[#111111]"
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          IDE Studio
        </button>
        <button
          type="button"
          onClick={() => onChangeMode("visualizer")}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
            mode === "visualizer"
              ? "bg-[#FF1E56] text-white shadow-[0_0_12px_rgba(255,30,86,0.3)]"
              : "text-zinc-400 hover:text-zinc-100 hover:bg-[#111111]"
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          Python Visualizer
        </button>
        <button
          type="button"
          onClick={() => onChangeMode("projects")}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
            mode === "projects"
              ? "bg-[#FF1E56] text-white shadow-[0_0_12px_rgba(255,30,86,0.3)]"
              : "text-zinc-400 hover:text-zinc-100 hover:bg-[#111111]"
          }`}
        >
          <FolderKanban className="w-3.5 h-3.5" />
          Projects / Tasks
        </button>
      </nav>

      {/* Controls & Progress */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          role="switch"
          aria-checked={autoPause}
          onClick={onToggleAutoPause}
          title="Automatically pause the video and open Projects / Tasks at topic endSec"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs transition-all cursor-pointer ${
            autoPause
              ? "bg-[#FF1E56]/10 border-[#FF1E56]/40 text-zinc-100 hover:border-[#FF1E56]"
              : "bg-[#050505] border-[#222222] text-zinc-400 hover:text-zinc-200 hover:border-[#333333]"
          }`}
        >
          <PauseCircle
            className={`w-3.5 h-3.5 ${
              autoPause ? "text-[#FF1E56]" : "text-zinc-500"
            }`}
          />
          <span className="hidden xl:inline">Auto-Pause at Checkpoints</span>
          <span className="xl:hidden">Auto-Pause</span>
          <span
            className={`ml-0.5 font-mono text-[10px] px-1.5 py-0.2 rounded ${
              autoPause
                ? "bg-[#FF1E56] text-white"
                : "bg-[#1c1c1c] text-zinc-400"
            }`}
          >
            {autoPause ? "ON" : "OFF"}
          </span>
        </button>

        {/* Overall Progress Bar */}
        <div
          className="hidden md:flex items-center gap-2.5 pl-3 border-l border-[#222222]"
          title={`${completedCount} of ${totalTopics} curriculum topics completed`}
        >
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2 font-mono text-[10px] leading-none">
              <span className="text-zinc-500 uppercase">Progress</span>
              <span className="text-zinc-200 tabular-nums">
                {completedCount}/{totalTopics} ({progressPct}%)
              </span>
            </div>
            <div className="w-28 h-1.5 bg-[#050505] border border-[#222222] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#FF1E56] to-[#ff557f] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
