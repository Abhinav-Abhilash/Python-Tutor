"use client";

import { useEffect, useMemo, useState, type ComponentPropsWithoutRef } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Code2,
  FolderGit2,
  Layers,
  Lightbulb,
  Play,
  Rocket,
  Search,
  Terminal,
  X,
} from "lucide-react";
import { CURRICULUM_DAYS } from "@/data/curriculum";
import type {
  CurriculumTopic,
  PracticePythonExercise,
  ThirtyDaysChapter,
  ThirtyDaysIndexSummary,
} from "@/types/studio";

type ProjectsSection = "30days" | "addon";

interface ProjectsTasksViewProps {
  activeTopic: CurriculumTopic;
  selectedDay: number;
  checkpointBanner: { topicTitle: string; endLabel: string } | null;
  solvedPracticeIds: Record<number, boolean>;
  completed30DaysItems: Record<string, boolean>;
  completedMiniProjects: Record<string, boolean>;
  onSelectDay: (day: number) => void;
  onDismissCheckpointBanner: () => void;
  onBackToIde: () => void;
  onSendCodeToIde: (code: string) => void;
  onTogglePracticeSolved: (id: number) => void;
  onToggle30DaysItem: (key: string) => void;
  onToggleMiniProjectCompleted: (topicId: string) => void;
}

interface DaysListPayload {
  synced: boolean;
  days: ThirtyDaysIndexSummary[];
  message?: string;
}

interface PracticeListPayload {
  synced: boolean;
  exercises: PracticePythonExercise[];
  message?: string;
}

const RAW_GITHUB_BASE =
  "https://raw.githubusercontent.com/Asabeneh/30-Days-Of-Python/master/";

function cleanThirtyDaysMarkdown(raw: string): string {
  if (!raw) return "";
  let text = raw;

  // Slice from `# 📘 Day N` heading to skip badge headers & global TOC
  const dayStartMatch = text.match(/^#\s*📘\s*Day\s+\d+/m);
  if (dayStartMatch && dayStartMatch.index !== undefined) {
    text = text.slice(dayStartMatch.index);
  }

  // Rewrite relative image paths to GitHub raw URLs
  text = text
    .replace(/!\[([^\]]*)\]\(\.\.\/images\/([^)]+)\)/g, `![$1](${RAW_GITHUB_BASE}images/$2)`)
    .replace(/!\[([^\]]*)\]\(\.\/images\/([^)]+)\)/g, `![$1](${RAW_GITHUB_BASE}images/$2)`)
    // Convert simple inline HTML links to Markdown links
    .replace(/<a\s+[^>]*href=["']([^"']+)["'][^>]*>([^<]+)<\/a>/gi, "[$2]($1)")
    // Remove HTML comments
    .replace(/<!--[\s\S]*?-->/g, "");

  return text.trim();
}

function DifficultyPips({ difficulty }: { difficulty: string }) {
  const level = Number.parseInt(difficulty.split("/")[0] || "1", 10) || 1;
  return (
    <span
      className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-400"
      title={`Difficulty ${difficulty}`}
    >
      <span className="inline-flex items-center gap-0.5">
        {[1, 2, 3, 4].map((pip) => (
          <span
            key={pip}
            className={`w-1.5 h-2 rounded-[1px] ${
              pip <= level ? "bg-[#FF1E56]" : "bg-[#262626]"
            }`}
          />
        ))}
      </span>
      <span>{difficulty}</span>
    </span>
  );
}

export function ProjectsTasksView({
  activeTopic,
  selectedDay,
  checkpointBanner,
  solvedPracticeIds,
  completed30DaysItems,
  completedMiniProjects,
  onSelectDay,
  onDismissCheckpointBanner,
  onBackToIde,
  onSendCodeToIde,
  onTogglePracticeSolved,
  onToggle30DaysItem,
  onToggleMiniProjectCompleted,
}: ProjectsTasksViewProps) {
  const [section, setSection] = useState<ProjectsSection>("30days");

  // 30-Days state
  const [daysIndex, setDaysIndex] = useState<DaysListPayload | null>(null);
  const [dayDetailsCache, setDayDetailsCache] = useState<
    Record<number, ThirtyDaysChapter>
  >({});

  // PracticePython Addon state
  const [ppList, setPpList] = useState<PracticeListPayload | null>(null);
  const [selectedPpId, setSelectedPpId] = useState<number>(
    activeTopic.practicePythonIds[0] ?? 1
  );
  const [ppSearch, setPpSearch] = useState("");
  const [ppDifficulty, setPpDifficulty] = useState<string>("all");
  const [ppOnlyActiveTopic, setPpOnlyActiveTopic] = useState(false);
  const [showPpConcepts, setShowPpConcepts] = useState(false);

  // Fetch 30-days index once
  useEffect(() => {
    let cancelled = false;
    fetch("/api/content/30days")
      .then((res) => res.json() as Promise<DaysListPayload>)
      .then((data) => {
        if (!cancelled) setDaysIndex(data);
      })
      .catch(() => {
        if (!cancelled) {
          setDaysIndex({
            synced: false,
            days: [],
            message: "Failed to load 30-Days index from local API.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch selected day detail on demand
  useEffect(() => {
    if (section !== "30days" || dayDetailsCache[selectedDay]) return;
    let cancelled = false;
    fetch(`/api/content/30days/${selectedDay}`)
      .then((res) => res.json() as Promise<ThirtyDaysChapter>)
      .then((data) => {
        if (!cancelled) {
          setDayDetailsCache((prev) => ({ ...prev, [selectedDay]: data }));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDayDetailsCache((prev) => ({
            ...prev,
            [selectedDay]: {
              synced: false,
              day: selectedDay,
              title: `Day ${selectedDay}`,
              markdown: "",
              exercises: { level1: [], level2: [], level3: [] },
              message: "Failed to load Day markdown from local API.",
            },
          }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [section, selectedDay, dayDetailsCache]);

  // Fetch all 40 PracticePython addon projects once
  useEffect(() => {
    if (ppList !== null) return;
    let cancelled = false;
    fetch("/api/content/practicepython")
      .then((res) => res.json() as Promise<PracticeListPayload>)
      .then((data) => {
        if (!cancelled) setPpList(data);
      })
      .catch(() => {
        if (!cancelled) {
          setPpList({
            synced: false,
            exercises: [],
            message: "Failed to load PracticePython projects from local API.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [ppList]);

  const activeDayDetail = dayDetailsCache[selectedDay];
  const dayLoading = section === "30days" && !activeDayDetail;

  const cleanedDayMarkdown = useMemo(
    () => cleanThirtyDaysMarkdown(activeDayDetail?.markdown ?? ""),
    [activeDayDetail?.markdown]
  );

  // Matching video topics for the selected 30-Days day (for Mini-Projects)
  const matchingVideoTopics = useMemo(
    () =>
      CURRICULUM_DAYS.flatMap((d) => d.topics).filter((t) =>
        t.thirtyDaysChapters.includes(selectedDay)
      ),
    [selectedDay]
  );

  const filteredAddonProjects = useMemo(() => {
    const items = ppList?.exercises ?? [];
    const q = ppSearch.trim().toLowerCase();
    return items.filter((ex) => {
      if (ppOnlyActiveTopic && !activeTopic.practicePythonIds.includes(ex.id)) {
        return false;
      }
      if (ppDifficulty !== "all" && ex.difficulty !== ppDifficulty) {
        return false;
      }
      if (q) {
        return (
          ex.title.toLowerCase().includes(q) ||
          String(ex.id).includes(q) ||
          ex.problemMarkdown.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [
    ppList?.exercises,
    ppSearch,
    ppDifficulty,
    ppOnlyActiveTopic,
    activeTopic.practicePythonIds,
  ]);

  const selectedAddonProject = useMemo(() => {
    const list = ppList?.exercises ?? [];
    return (
      list.find((e) => e.id === selectedPpId) ??
      filteredAddonProjects[0] ??
      list[0] ??
      null
    );
  }, [ppList?.exercises, selectedPpId, filteredAddonProjects]);

  const solvedAddonCount = useMemo(
    () =>
      (ppList?.exercises ?? []).filter((ex) => solvedPracticeIds[ex.id]).length,
    [ppList?.exercises, solvedPracticeIds]
  );

  const dayListItems: ThirtyDaysIndexSummary[] = useMemo(() => {
    if (daysIndex?.synced && daysIndex.days.length > 0) {
      return daysIndex.days;
    }
    return Array.from({ length: 30 }, (_, idx) => ({
      day: idx + 1,
      title: `Day ${idx + 1}`,
      counts: { level1: 0, level2: 0, level3: 0 },
    }));
  }, [daysIndex]);

  const practiceMarkdownComponents = useMemo<Components>(
    () => ({
      pre({ children }) {
        return <>{children}</>;
      },
      a({ href, children, ...props }: ComponentPropsWithoutRef<"a">) {
        const match = href?.match(
          /practicepython\.org\/exercise\/\d{4}\/\d{2}\/\d{2}\/(\d+)-/i
        );
        if (match) {
          const targetId = Number.parseInt(match[1], 10);
          return (
            <button
              type="button"
              onClick={() => setSelectedPpId(targetId)}
              className="text-[#FF1E56] underline underline-offset-2 hover:text-[#ff4f7d] font-medium cursor-pointer"
            >
              {children}
            </button>
          );
        }
        return (
          <a href={href} target="_blank" rel="noreferrer" {...props}>
            {children}
          </a>
        );
      },
      code({ className, children, ...props }: ComponentPropsWithoutRef<"code">) {
        const rawCode = String(children).replace(/\n$/, "");
        const isBlock = Boolean(className) || rawCode.includes("\n");
        if (!isBlock) {
          return (
            <code className={className} {...props}>
              {children}
            </code>
          );
        }
        return (
          <div className="my-3 rounded-md border border-[#222222] bg-[#0a0a0a] overflow-hidden">
            <div className="px-3 py-1.5 bg-[#161616] border-b border-[#222222] flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                python
              </span>
              <button
                type="button"
                onClick={() => onSendCodeToIde(rawCode)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FF1E56]/15 border border-[#FF1E56]/40 hover:bg-[#FF1E56] text-[#FF1E56] hover:text-white font-mono text-[10px] transition-colors cursor-pointer"
              >
                <Play className="w-2.5 h-2.5" />
                Try in IDE
              </button>
            </div>
            <pre className="!m-0 !border-0 !rounded-none !bg-transparent p-3 overflow-x-auto">
              <code className={className} {...props}>
                {rawCode}
              </code>
            </pre>
          </div>
        );
      },
    }),
    [onSendCodeToIde]
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#050505] overflow-hidden">
      {/* Checkpoint Triggered Banner (when Auto-Pause brings user here) */}
      {checkpointBanner && (
        <div className="px-4 py-2 bg-[#FF1E56]/15 border-b border-[#FF1E56]/40 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#FF1E56] text-white text-[10px]">
              Checkpoint @ {checkpointBanner.endLabel}
            </span>
            <span className="text-zinc-100 font-medium">
              Video paused for {checkpointBanner.topicTitle} — complete today&apos;s tasks or an addon project.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToIde}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#050505] border border-[#222222] hover:border-[#FF1E56] text-xs font-mono text-zinc-100 cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3 text-[#FF1E56]" />
              Back to IDE Studio
            </button>
            <button
              type="button"
              onClick={onDismissCheckpointBanner}
              aria-label="Dismiss checkpoint banner"
              className="p-1 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Projects / Tasks Sub-Navigation Bar */}
      <div className="px-4 py-2.5 bg-[#111111] border-b border-[#222222] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSection("30days")}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded text-xs font-medium border transition-colors cursor-pointer ${
              section === "30days"
                ? "bg-[#FF1E56] border-[#FF1E56] text-white"
                : "bg-[#050505] border-[#222222] text-zinc-300 hover:border-zinc-500"
            }`}
          >
            <FolderGit2 className="w-3.5 h-3.5" />
            Daily Repo Tasks (Day 1 – Day 30)
          </button>

          <button
            type="button"
            onClick={() => setSection("addon")}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded text-xs font-medium border transition-colors cursor-pointer ${
              section === "addon"
                ? "bg-[#FF1E56] border-[#FF1E56] text-white"
                : "bg-[#050505] border-[#222222] text-zinc-300 hover:border-zinc-500"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Addon Projects (PracticePython · {ppList?.exercises.length || 40})
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/30">
              {solvedAddonCount} solved
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-400">
          <span>
            Active Video: Day {activeTopic.day} ({activeTopic.title})
          </span>
        </div>
      </div>

      {/* SECTION A: 30-Days GitHub Repo (Day 1 .. Day 30) */}
      {section === "30days" ? (
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Left Sidebar: Day 1 .. Day 30 */}
          <aside className="w-full lg:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-[#222222] bg-[#0b0b0b] overflow-y-auto max-h-56 lg:max-h-none">
            <div className="px-3 py-2.5 border-b border-[#222222] flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                30-Days-Of-Python Repo
              </span>
              <span className="font-mono text-[10px] text-zinc-500">
                30 Days
              </span>
            </div>
            <div className="divide-y divide-[#181818]">
              {dayListItems.map((d) => {
                const isSelected = d.day === selectedDay;
                const isVideoMapped =
                  activeTopic.thirtyDaysChapters.includes(d.day);
                const totalEx =
                  d.counts.level1 + d.counts.level2 + d.counts.level3;

                let doneEx = 0;
                for (let i = 0; i < d.counts.level1; i++) {
                  if (completed30DaysItems[`day-${d.day}-level1-${i}`]) doneEx++;
                }
                for (let i = 0; i < d.counts.level2; i++) {
                  if (completed30DaysItems[`day-${d.day}-level2-${i}`]) doneEx++;
                }
                for (let i = 0; i < d.counts.level3; i++) {
                  if (completed30DaysItems[`day-${d.day}-level3-${i}`]) doneEx++;
                }

                const dayPct =
                  totalEx > 0 ? Math.round((doneEx / totalEx) * 100) : 0;

                return (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => onSelectDay(d.day)}
                    className={`w-full text-left px-3 py-2.5 transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-gradient-to-r from-[#FF1E56]/15 to-transparent border-l-2 border-l-[#FF1E56]"
                        : "hover:bg-[#141414]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-xs font-semibold ${
                          isSelected ? "text-[#FF1E56]" : "text-zinc-200"
                        }`}
                      >
                        Day {String(d.day).padStart(2, "0")}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {isVideoMapped && (
                          <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded bg-[#FF1E56]/20 text-[#FF1E56] border border-[#FF1E56]/40">
                            Video
                          </span>
                        )}
                        {totalEx > 0 && (
                          <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                            {doneEx}/{totalEx}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-xs text-zinc-400 truncate mt-0.5">
                      {d.title}
                    </div>
                    {totalEx > 0 && (
                      <div className="mt-1.5 h-0.5 w-full bg-[#1a1a1a] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#FF1E56] transition-all duration-300"
                          style={{ width: `${dayPct}%` }}
                        />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Workspace: Selected Day Repo Guide + Exercises + Mini-Project */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col xl:flex-row overflow-hidden">
            {/* GitHub Repo Lesson & Code Examples */}
            <div className="flex-1 min-w-0 min-h-0 overflow-y-auto p-5 border-b xl:border-b-0 xl:border-r border-[#222222]">
              {dayLoading ? (
                <div className="py-12 text-center font-mono text-xs text-zinc-400">
                  Loading Day {selectedDay} from local 30-Days-Of-Python repo...
                </div>
              ) : !activeDayDetail?.synced ? (
                <div className="rounded-lg border border-amber-500/30 bg-[#111111] p-5 space-y-2 max-w-xl">
                  <div className="flex items-center gap-2 text-amber-400 font-mono text-xs">
                    <Terminal className="w-4 h-4" />
                    30-Days-Of-Python Repo Not Synced
                  </div>
                  <p className="text-xs text-zinc-300">
                    {activeDayDetail?.message ||
                      "Run the content sync script to clone the GitHub repository locally."}
                  </p>
                  <code className="block bg-[#050505] border border-[#222222] rounded px-3 py-2 text-xs font-mono text-zinc-100">
                    npm run sync:content
                  </code>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#222222]">
                    <div>
                      <div className="font-mono text-[11px] uppercase tracking-wider text-[#FF1E56]">
                        30-Days-Of-Python · Day {activeDayDetail.day}
                      </div>
                      <h2 className="text-lg font-semibold text-white">
                        {activeDayDetail.title}
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400 bg-[#111111] border border-[#222222] px-2.5 py-1 rounded">
                      <BookOpen className="w-3.5 h-3.5 text-[#FF1E56]" />
                      Click &quot;Try in IDE&quot; on any code block
                    </span>
                  </div>

                  <div className="pyforge-prose">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        pre({ children }) {
                          return <>{children}</>;
                        },
                        code({ className, children, ...props }) {
                          const rawCode = String(children).replace(/\n$/, "");
                          const isBlock =
                            Boolean(className) || rawCode.includes("\n");
                          if (!isBlock) {
                            return (
                              <code className={className} {...props}>
                                {children}
                              </code>
                            );
                          }
                          const isPython =
                            !className ||
                            className.includes("python") ||
                            className.includes("py");
                          return (
                            <div className="my-3 rounded-md border border-[#222222] bg-[#0a0a0a] overflow-hidden">
                              <div className="px-3 py-1.5 bg-[#111111] border-b border-[#222222] flex items-center justify-between">
                                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                                  {className?.replace("language-", "") || "code"}
                                </span>
                                {isPython && (
                                  <button
                                    type="button"
                                    onClick={() => onSendCodeToIde(rawCode)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FF1E56]/15 border border-[#FF1E56]/40 hover:bg-[#FF1E56] text-[#FF1E56] hover:text-white font-mono text-[10px] transition-colors cursor-pointer"
                                  >
                                    <Play className="w-2.5 h-2.5" />
                                    Try in IDE
                                  </button>
                                )}
                              </div>
                              <pre className="!m-0 !border-0 !rounded-none !bg-transparent p-3 overflow-x-auto">
                                <code className={className} {...props}>
                                  {rawCode}
                                </code>
                              </pre>
                            </div>
                          );
                        },
                      }}
                    >
                      {cleanedDayMarkdown}
                    </ReactMarkdown>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Day Tasks (Level 1/2/3) + Matching Video Mini-Projects */}
            <aside className="w-full xl:w-[420px] shrink-0 overflow-y-auto p-4 space-y-4 bg-[#0b0b0b]">
              <div className="rounded-md border border-[#222222] bg-[#111111] px-3.5 py-2.5 flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-300">
                  Day {selectedDay} Tasks &amp; Exercises
                </span>
                {activeDayDetail?.synced && (
                  <span className="font-mono text-[10px] text-[#FF1E56]">
                    {activeDayDetail.exercises.level1.length +
                      activeDayDetail.exercises.level2.length +
                      activeDayDetail.exercises.level3.length}{" "}
                    items
                  </span>
                )}
              </div>

              {activeDayDetail?.synced &&
                (["level1", "level2", "level3"] as const).map((lvlKey, idx) => {
                  const items = activeDayDetail.exercises[lvlKey];
                  if (!items || items.length === 0) return null;
                  return (
                    <div
                      key={lvlKey}
                      className="rounded-md border border-[#222222] bg-[#111111] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-white">
                          Exercises: Level {idx + 1}
                        </span>
                        <span className="font-mono text-[10px] text-zinc-500">
                          {
                            items.filter(
                              (_, i) =>
                                completed30DaysItems[
                                  `day-${selectedDay}-${lvlKey}-${i}`
                                ]
                            ).length
                          }
                          /{items.length}
                        </span>
                      </div>
                      <ul className="space-y-2">
                        {items.map((text, itemIdx) => {
                          const key = `day-${selectedDay}-${lvlKey}-${itemIdx}`;
                          const checked = Boolean(completed30DaysItems[key]);
                          return (
                            <li key={key}>
                              <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer hover:text-white">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => onToggle30DaysItem(key)}
                                  className="mt-0.5 accent-[#FF1E56] cursor-pointer"
                                />
                                <span
                                  className={
                                    checked ? "line-through text-zinc-500" : ""
                                  }
                                >
                                  {text}
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}

              {activeDayDetail?.synced &&
                activeDayDetail.exercises.level1.length === 0 &&
                activeDayDetail.exercises.level2.length === 0 &&
                activeDayDetail.exercises.level3.length === 0 && (
                  <div className="rounded-md border border-[#222222] bg-[#111111] p-4 text-xs text-zinc-400">
                    No separate Level 1/2/3 checklist items were extracted for Day{" "}
                    {selectedDay}. Read the lesson guide on the left and test the code examples in the IDE.
                  </div>
                )}

              {/* Video Chapter Mini-Projects mapped to this Day */}
              {matchingVideoTopics.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-[#222222]">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-[#FF1E56]">
                    Video Chapter Mini-Projects
                  </div>
                  {matchingVideoTopics.map((topic) => {
                    const built = Boolean(completedMiniProjects[topic.id]);
                    return (
                      <div
                        key={topic.id}
                        className="rounded-md border border-[#222222] bg-[#111111] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-mono text-[10px] text-zinc-500">
                              Video Day {topic.day} · {topic.startLabel}–
                              {topic.endLabel}
                            </div>
                            <h3 className="text-xs font-semibold text-white mt-0.5">
                              {topic.miniProject.title}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onToggleMiniProjectCompleted(topic.id)
                            }
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-mono text-[10px] cursor-pointer ${
                              built
                                ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300"
                                : "bg-[#050505] border-[#222222] text-zinc-400 hover:border-[#FF1E56]"
                            }`}
                          >
                            {built ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <Circle className="w-3 h-3" />
                            )}
                            {built ? "Built" : "Mark Built"}
                          </button>
                        </div>
                        <p className="text-xs text-zinc-400">
                          {topic.miniProject.summary}
                        </p>
                        <ul className="text-[11px] text-zinc-300 list-disc ml-4 space-y-1">
                          {topic.miniProject.requirements.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          onClick={() =>
                            onSendCodeToIde(topic.miniProject.starterCode)
                          }
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#FF1E56] hover:bg-[#ff3568] text-white text-xs font-medium cursor-pointer"
                        >
                          <Rocket className="w-3.5 h-3.5" />
                          Load Mini-Project in IDE Studio
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </aside>
          </div>
        </div>
      ) : (
        /* SECTION B: Addon Projects (All 40 PracticePython Exercises) */
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Addon Filter Bar */}
          <div className="px-4 py-2.5 bg-[#0b0b0b] border-b border-[#222222] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={ppSearch}
                  onChange={(e) => setPpSearch(e.target.value)}
                  placeholder="Search 40 PracticePython projects..."
                  className="bg-[#050505] border border-[#222222] focus:border-[#FF1E56] focus:outline-none rounded pl-8 pr-3 py-1 text-xs text-zinc-100 w-64"
                />
              </div>

              <div className="flex items-center gap-1 bg-[#050505] border border-[#222222] rounded p-0.5">
                {["all", "1/4", "2/4", "3/4", "4/4"].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setPpDifficulty(lvl)}
                    className={`px-2 py-0.5 rounded font-mono text-[11px] cursor-pointer ${
                      ppDifficulty === lvl
                        ? "bg-[#FF1E56] text-white"
                        : "text-zinc-400 hover:text-zinc-100"
                    }`}
                  >
                    {lvl === "all" ? "All" : `Chili ${lvl}`}
                  </button>
                ))}
              </div>

              {activeTopic.practicePythonIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPpOnlyActiveTopic((v) => !v)}
                  className={`px-2.5 py-1 rounded border font-mono text-[11px] cursor-pointer ${
                    ppOnlyActiveTopic
                      ? "bg-[#FF1E56]/15 border-[#FF1E56] text-white"
                      : "bg-[#050505] border-[#222222] text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Mapped to Active Topic ({activeTopic.practicePythonIds.length})
                </button>
              )}
            </div>

            <span className="font-mono text-[11px] text-zinc-400">
              Showing {filteredAddonProjects.length} projects
            </span>
          </div>

          {!ppList?.synced ? (
            <div className="p-6">
              <div className="rounded-lg border border-amber-500/30 bg-[#111111] p-5 space-y-2 max-w-xl">
                <div className="flex items-center gap-2 text-amber-400 font-mono text-xs">
                  <Terminal className="w-4 h-4" />
                  PracticePython Addon Projects Not Synced
                </div>
                <p className="text-xs text-zinc-300">
                  {ppList?.message ||
                    "Run the local sync script to download all 40 PracticePython projects."}
                </p>
                <code className="block bg-[#050505] border border-[#222222] rounded px-3 py-2 text-xs font-mono text-zinc-100">
                  npm run sync:content
                </code>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
              {/* Project List */}
              <aside className="w-full lg:w-80 shrink-0 border-b lg:border-b-0 lg:border-r border-[#222222] bg-[#0b0b0b] overflow-y-auto max-h-60 lg:max-h-none divide-y divide-[#181818]">
                {filteredAddonProjects.map((ex) => {
                  const isSelected = selectedAddonProject?.id === ex.id;
                  const solved = Boolean(solvedPracticeIds[ex.id]);
                  const isMapped = activeTopic.practicePythonIds.includes(ex.id);
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => setSelectedPpId(ex.id)}
                      className={`w-full text-left px-3.5 py-2.5 flex items-start justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#FF1E56]/12 border-l-2 border-l-[#FF1E56]"
                          : "hover:bg-[#141414]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[11px] text-[#FF1E56]">
                            #{ex.id}
                          </span>
                          <span className="text-xs font-medium text-zinc-100 truncate">
                            {ex.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-1.5">
                          <DifficultyPips difficulty={ex.difficulty} />
                          {isMapped && (
                            <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded bg-[#FF1E56]/15 text-[#FF1E56] border border-[#FF1E56]/40">
                              Active Topic
                            </span>
                          )}
                        </div>
                      </div>

                      {solved ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-zinc-700 shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </aside>

              {/* Selected Addon Project Spec */}
              <div className="flex-1 min-w-0 overflow-y-auto p-6">
                {!selectedAddonProject ? (
                  <div className="font-mono text-xs text-zinc-500">
                    No PracticePython projects match your filter.
                  </div>
                ) : (
                  <div className="max-w-3xl space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#222222]">
                      <div>
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#FF1E56]/15 border border-[#FF1E56]/40 text-[#FF1E56]">
                            Addon Project #{selectedAddonProject.id}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#111111] border border-[#222222] inline-flex items-center">
                            <DifficultyPips
                              difficulty={selectedAddonProject.difficulty}
                            />
                          </span>
                        </div>
                        <h2 className="text-xl font-semibold text-white">
                          {selectedAddonProject.title}
                        </h2>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onTogglePracticeSolved(selectedAddonProject.id)
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-mono cursor-pointer ${
                            solvedPracticeIds[selectedAddonProject.id]
                              ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300"
                              : "bg-[#111111] border-[#222222] text-zinc-200 hover:border-[#FF1E56]"
                          }`}
                        >
                          {solvedPracticeIds[selectedAddonProject.id] ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Circle className="w-3.5 h-3.5" />
                          )}
                          {solvedPracticeIds[selectedAddonProject.id]
                            ? "Solved"
                            : "Mark Solved"}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onSendCodeToIde(
                              `# PracticePython #${selectedAddonProject.id}: ${selectedAddonProject.title}\n\n# Write your solution below:\n`
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#FF1E56] hover:bg-[#ff3568] text-white text-xs font-medium cursor-pointer"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          Open in IDE Studio
                        </button>
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#222222] bg-[#111111] p-5 pyforge-prose">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={practiceMarkdownComponents}
                      >
                        {selectedAddonProject.problemMarkdown}
                      </ReactMarkdown>
                    </div>

                    {selectedAddonProject.extrasMarkdown && (
                      <div className="rounded-lg border border-[#222222] bg-[#111111] p-5 space-y-2">
                        <div className="font-mono text-xs uppercase tracking-wider text-[#FF1E56]">
                          Bonus Extras
                        </div>
                        <div className="pyforge-prose">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={practiceMarkdownComponents}
                          >
                            {selectedAddonProject.extrasMarkdown}
                          </ReactMarkdown>
                        </div>
                      </div>
                    )}

                    {selectedAddonProject.conceptsMarkdown && (
                      <div className="rounded-lg border border-[#222222] bg-[#111111] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setShowPpConcepts((v) => !v)}
                          className="w-full px-5 py-3 flex items-center justify-between text-left hover:bg-[#161616] transition-colors cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-zinc-200">
                            <Lightbulb className="w-3.5 h-3.5 text-[#FF1E56]" />
                            Concepts &amp; Discussion Guide (Synced Offline)
                          </span>
                          {showPpConcepts ? (
                            <ChevronDown className="w-4 h-4 text-zinc-400" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-zinc-400" />
                          )}
                        </button>
                        {showPpConcepts && (
                          <div className="px-5 pb-5 pt-2 border-t border-[#222222] pyforge-prose">
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={practiceMarkdownComponents}
                            >
                              {selectedAddonProject.conceptsMarkdown}
                            </ReactMarkdown>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
