"use client";

import { CURRICULUM_DAYS } from "@/data/curriculum";

interface CourseRailProps {
  activeTopicId: string;
  completedTopics: Record<string, boolean>;
  completedCount: number;
  totalTopics: number;
  onSelectTopic: (topicId: string) => void;
}

/** The whole course as one strip: each block is a topic, as wide as it is long. */
export function CourseRail({
  activeTopicId,
  completedTopics,
  completedCount,
  totalTopics,
  onSelectTopic,
}: CourseRailProps) {
  return (
    <div className="shrink-0 flex items-end gap-4 px-4 pt-2.5 pb-2 bg-panel border-b border-line">
      <div className="flex-1 min-w-0 overflow-x-auto">
        <ol aria-label="Course map" className="flex gap-2 min-w-[560px] py-1">
          {CURRICULUM_DAYS.map((day) => {
            const seconds = day.topics.reduce((n, t) => n + t.endSec - t.startSec, 0);
            const isCurrentDay = day.topics.some((t) => t.id === activeTopicId);
            return (
              <li key={day.day} style={{ flexGrow: seconds }} className="basis-0 min-w-0">
                <div className="flex gap-0.5">
                  {day.topics.map((topic) => {
                    const active = topic.id === activeTopicId;
                    const done = Boolean(completedTopics[topic.id]);
                    const label = `Day ${day.day}: ${topic.title} (${topic.startLabel} to ${topic.endLabel})${done ? ", done" : ""}`;
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => onSelectTopic(topic.id)}
                        aria-label={label}
                        aria-current={active ? "step" : undefined}
                        title={label}
                        style={{ flexGrow: topic.endSec - topic.startSec }}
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
                    isCurrentDay ? "text-sun font-medium" : "text-zinc-500"
                  }`}
                >
                  <span className="hidden sm:inline">Day </span>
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
  );
}
