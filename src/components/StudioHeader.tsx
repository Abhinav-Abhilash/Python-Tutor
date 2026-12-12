"use client";

import {
  ChevronDown,
  Code2,
  Eye,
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
  onSelectTopic: (topicId: string) => void;
  onChangeMode: (mode: StudioMode) => void;
  onToggleAutoPause: () => void;
  onGoHome: () => void;
}

export function StudioHeader({
  activeTopic,
  mode,
  autoPause,
  completedTopics,
  onSelectTopic,
  onChangeMode,
  onToggleAutoPause,
  onGoHome,
}: StudioHeaderProps) {
  return (
    <header className="shrink-0 bg-panel px-4 py-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      {/* Brand + Curriculum Selector */}
      <div className="flex items-center gap-4 min-w-0">
        <button
          type="button"
          onClick={onGoHome}
          title="Back to Pylearn overview"
          className="shrink-0 text-lg font-bold tracking-tight text-white hover:opacity-90 cursor-pointer"
        >
          Py<span className="text-sun">learn</span>
        </button>

        <div className="relative flex items-center min-w-0">
          <div className="relative flex items-center">
            <select
              aria-label="Curriculum Day and Topic"
              value={activeTopic.id}
              onChange={(e) => onSelectTopic(e.target.value)}
              className="appearance-none bg-well border border-line hover:border-line-strong focus:border-sun focus:outline-none rounded-lg pl-3 pr-8 py-1.5 text-[13px] text-zinc-100 max-w-[240px] sm:max-w-[310px] truncate cursor-pointer transition-colors"
            >
              {CURRICULUM_DAYS.map((day) => (
                <optgroup
                  key={day.day}
                  label={`${day.title} (${day.timeRangeLabel})`}
                  className="bg-raised text-zinc-300"
                >
                  {day.topics.map((topic) => {
                    const done = Boolean(completedTopics[topic.id]);
                    return (
                      <option
                        key={topic.id}
                        value={topic.id}
                        className="bg-well text-zinc-100"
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
        className="order-last w-full md:order-none md:w-auto flex justify-center gap-1 bg-well rounded-xl p-1"
      >
        {(
          [
            { id: "ide", label: "Learn", Icon: Code2 },
            { id: "visualizer", label: "Visualize", Icon: Eye },
            { id: "projects", label: "Practice", Icon: FolderKanban },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onChangeMode(id)}
            aria-current={mode === id ? "page" : undefined}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
              mode === id
                ? "bg-raised text-sun"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </nav>

      <button
        type="button"
        role="switch"
        aria-checked={autoPause}
        onClick={onToggleAutoPause}
        title="Pause the video at the end of each topic and open its practice tasks"
        className="shrink-0 flex items-center gap-2 text-[13px] text-zinc-300 hover:text-white cursor-pointer"
      >
        <PauseCircle className="w-4 h-4" />
        Auto-pause
        <span
          className={`relative h-5 w-9 rounded-full transition-colors ${
            autoPause ? "bg-sun" : "bg-line"
          }`}
        >
          <span
            className={`absolute top-0.5 h-4 w-4 rounded-full transition-all ${
              autoPause ? "left-[18px] bg-well" : "left-0.5 bg-zinc-300"
            }`}
          />
        </span>
      </button>
    </header>
  );
}
