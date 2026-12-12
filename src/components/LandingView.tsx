"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { CURRICULUM_DAYS } from "@/data/curriculum";
import type { StudioMode } from "@/types/studio";

interface LandingViewProps {
  activeTopicId: string;
  completedTopics: Record<string, boolean>;
  completedCount: number;
  totalTopics: number;
  onStartLearning: (mode?: StudioMode, topicId?: string) => void;
}

const DEMO_STEPS = [
  {
    line: 2,
    cells: [72, 88],
    highlightLast: false,
    caption: "Both names point to the same list object.",
    output: null,
  },
  {
    line: 3,
    cells: [72, 88, 95],
    highlightLast: true,
    caption: "Mutating scores changes the shared list in place.",
    output: null,
  },
  {
    line: 4,
    cells: [72, 88, 95],
    highlightLast: true,
    caption: "So backup prints 95 as well.",
    output: "[72, 88, 95]",
  },
] as const;

export function LandingView({
  activeTopicId,
  completedTopics,
  completedCount,
  totalTopics,
  onStartLearning,
}: LandingViewProps) {
  const [stepIdx, setStepIdx] = useState(2);
  const demo = DEMO_STEPS[stepIdx];

  return (
    <div className="min-h-dvh w-full bg-well text-[#ededed] overflow-y-auto">
      <div className="max-w-5xl mx-auto px-6 py-7 flex flex-col">
        {/* Top Wordmark */}
        <header className="flex items-center justify-between">
          <span className="text-lg font-bold tracking-tight text-white">
            Py<span className="text-sun">Forge</span>
          </span>
        </header>

        {/* Hero Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center py-12 lg:py-16">
          <div className="lg:col-span-6 space-y-6">
            <h1 className="text-4xl sm:text-[3.1rem] font-bold tracking-tight text-white leading-[1.06]">
              See what your Python is actually doing
            </h1>
            <p className="text-[15px] text-zinc-400 leading-relaxed max-w-md">
              A 12-hour video course, a live editor and a step-by-step
              visualizer in one place. Nothing to install to start.
            </p>
            <div>
              <button
                type="button"
                onClick={() => onStartLearning("ide")}
                className="px-6 py-3 rounded-xl bg-sun hover:bg-sun-soft text-well font-semibold text-sm transition-colors cursor-pointer"
              >
                Start learning
              </button>
            </div>
          </div>

          {/* Interactive Aliasing Preview Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-line bg-panel overflow-hidden shadow-2xl">
              {/* Code Preview Lines */}
              <div className="py-3 font-mono text-[13px] leading-6">
                {[
                  "scores = [72, 88]",
                  "backup = scores",
                  "scores.append(95)",
                  "print(backup)",
                ].map((lineText, i) => {
                  const lineNo = i + 1;
                  const active = demo.line === lineNo;
                  return (
                    <div
                      key={lineNo}
                      className={`flex items-center px-4 py-0.5 transition-colors ${
                        active
                          ? "bg-sun/15 border-l-2 border-l-sun"
                          : "border-l-2 border-l-transparent"
                      }`}
                    >
                      <span className="w-6 shrink-0 text-zinc-500 text-xs select-none">
                        {lineNo}
                      </span>
                      <span
                        className={
                          active ? "text-zinc-100" : "text-zinc-400"
                        }
                      >
                        {lineText}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Stack -> List Heap Visual */}
              <div className="relative border-t border-line px-6 py-6 bg-well/40">
                <div className="grid grid-cols-2 items-center gap-6">
                  <div className="space-y-3">
                    {["scores", "backup"].map((name) => (
                      <div
                        key={name}
                        className="flex items-center justify-between rounded-lg border border-line bg-raised px-3.5 py-2 font-mono text-xs text-zinc-100"
                      >
                        <span>{name}</span>
                        <span className="w-2.5 h-2.5 rounded-full bg-sun ring-2 ring-sun/25" />
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col items-start">
                    <span className="font-mono text-[11px] text-zinc-400 mb-1.5">
                      list
                    </span>
                    <div className="flex items-center gap-1.5">
                      {demo.cells.map((val, idx) => {
                        const isNew =
                          demo.highlightLast && idx === demo.cells.length - 1;
                        return (
                          <div
                            key={`${idx}-${val}`}
                            className={`w-11 h-11 rounded-lg border flex items-center justify-center font-mono text-xs font-medium transition-colors ${
                              isNew
                                ? "border-sun bg-sun/10 text-white"
                                : "border-line bg-raised text-zinc-200"
                            }`}
                          >
                            {val}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Connecting Arrows */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 400 120"
                  className="pointer-events-none absolute inset-0 w-full h-full"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <marker
                      id="landing-arrow"
                      markerWidth="7"
                      markerHeight="7"
                      refX="5.5"
                      refY="3.5"
                      orient="auto"
                    >
                      <polygon points="0 0, 7 3.5, 0 7" fill="#ffd43b" />
                    </marker>
                  </defs>
                  <path
                    d="M 164 41 C 192 41, 195 66, 214 66"
                    fill="none"
                    stroke="#ffd43b"
                    strokeWidth="2"
                    markerEnd="url(#landing-arrow)"
                  />
                  <path
                    d="M 164 84 C 192 84, 195 72, 214 72"
                    fill="none"
                    stroke="#ffd43b"
                    strokeWidth="2"
                    markerEnd="url(#landing-arrow)"
                  />
                </svg>
              </div>

              {/* Caption + Step Replay */}
              <div className="border-t border-line px-5 py-3.5 flex items-center gap-3 bg-panel">
                <button
                  type="button"
                  onClick={() =>
                    setStepIdx((prev) => (prev + 1) % DEMO_STEPS.length)
                  }
                  aria-label="Cycle demo step"
                  title="Step aliasing preview"
                  className="w-8 h-8 rounded-lg bg-raised border border-line hover:border-sun flex items-center justify-center text-sky transition-colors shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <div className="text-xs leading-snug">
                  <div className="text-zinc-300">{demo.caption}</div>
                  {demo.output && (
                    <div className="font-mono text-leaf mt-0.5">
                      {demo.output}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Course Map Section */}
        <section className="space-y-3.5 pt-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              The whole course on one line
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              {totalTopics} topics, each as wide as it is long. Pick any block to
              begin there.
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-panel px-4 py-3 flex items-end gap-4">
            <div className="flex-1 min-w-0 overflow-x-auto">
              <ol
                aria-label="Course map"
                className="flex gap-2 min-w-[560px] py-1"
              >
                {CURRICULUM_DAYS.map((day) => {
                  const seconds = day.topics.reduce(
                    (n, t) => n + t.endSec - t.startSec,
                    0
                  );
                  const isCurrentDay = day.topics.some(
                    (t) => t.id === activeTopicId
                  );
                  return (
                    <li
                      key={day.day}
                      style={{ flexGrow: seconds }}
                      className="basis-0 min-w-0"
                    >
                      <div className="flex gap-0.5">
                        {day.topics.map((topic) => {
                          const active = topic.id === activeTopicId;
                          const done = Boolean(completedTopics[topic.id]);
                          const label = `Day ${day.day}: ${topic.title} (${topic.startLabel} to ${topic.endLabel})`;
                          return (
                            <button
                              key={topic.id}
                              type="button"
                              onClick={() => onStartLearning("ide", topic.id)}
                              aria-label={label}
                              title={label}
                              style={{
                                flexGrow: topic.endSec - topic.startSec,
                              }}
                              className="group basis-0 min-w-1.5 py-1 cursor-pointer"
                            >
                              <span
                                className={`block h-2 rounded-sm transition-colors ${
                                  active
                                    ? "bg-sun"
                                    : done
                                      ? "bg-leaf"
                                      : "bg-line group-hover:bg-line-strong"
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                      <div
                        className={`text-[11px] leading-none truncate ${
                          isCurrentDay
                            ? "text-sun font-medium"
                            : "text-zinc-500"
                        }`}
                      >
                        {day.day}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
            <p className="hidden sm:block shrink-0 pb-0.5 text-xs text-zinc-400 tabular-nums">
              {completedCount} of {totalTopics} done
            </p>
          </div>
        </section>

        {/* Bottom 3-Column Mode Overview */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-10 pb-8 mt-10 border-t border-line/60">
          <button
            type="button"
            onClick={() => onStartLearning("ide")}
            className="text-left group space-y-1.5 cursor-pointer"
          >
            <h3 className="text-sm font-semibold text-white group-hover:text-sun transition-colors">
              Learn
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Watch the Bro Code course and write code beside it.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onStartLearning("visualizer")}
            className="text-left group space-y-1.5 cursor-pointer"
          >
            <h3 className="text-sm font-semibold text-white group-hover:text-sun transition-colors">
              Visualize
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Step through your code and watch variables, lists and dicts update
              in memory.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onStartLearning("projects")}
            className="text-left group space-y-1.5 cursor-pointer"
          >
            <h3 className="text-sm font-semibold text-white group-hover:text-sun transition-colors">
              Practice
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Work through the 30 Days of Python exercises and 40 PracticePython
              projects.
            </p>
          </button>
        </section>
      </div>
    </div>
  );
}
