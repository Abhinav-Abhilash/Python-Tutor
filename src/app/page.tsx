"use client";

import { useCallback, useState } from "react";
import { CourseRail } from "@/components/CourseRail";
import { IdeStudio } from "@/components/IdeStudio";
import { LandingView } from "@/components/LandingView";
import { ProjectsTasksView } from "@/components/ProjectsTasksView";
import { PythonVisualizer } from "@/components/PythonVisualizer";
import { StudioHeader } from "@/components/StudioHeader";
import { getTopicById } from "@/data/curriculum";
import { useStudioState } from "@/hooks/useStudioState";

export default function HomePage() {
  const {
    state,
    activeTopic,
    currentCode,
    currentStdin,
    completedCount,
    totalTopics,
    setHasStarted,
    setActiveTopicId,
    setMode,
    setAutoPause,
    setTopicCode,
    resetTopicCode,
    setTopicStdin,
    toggleTopicCompleted,
    togglePracticeSolved,
    toggle30DaysItem,
    toggleMiniProjectCompleted,
  } = useStudioState();

  const [selectedProjectsDay, setSelectedProjectsDay] = useState<number>(
    activeTopic.thirtyDaysChapters[0] ?? activeTopic.day
  );
  const [checkpointBanner, setCheckpointBanner] = useState<{
    topicTitle: string;
    endLabel: string;
  } | null>(null);
  const [pendingVisualizerCode, setPendingVisualizerCode] = useState<
    string | null
  >(null);

  const handleSelectTopic = useCallback(
    (topicId: string) => {
      setActiveTopicId(topicId);
      const nextTopic = getTopicById(topicId);
      setSelectedProjectsDay(nextTopic.thirtyDaysChapters[0] ?? nextTopic.day);
    },
    [setActiveTopicId]
  );

  const handleTriggerCheckpoint = useCallback(
    (byTimestamp: boolean) => {
      setSelectedProjectsDay(
        activeTopic.thirtyDaysChapters[0] ?? activeTopic.day
      );
      if (byTimestamp) {
        setCheckpointBanner({
          topicTitle: activeTopic.title,
          endLabel: activeTopic.endLabel,
        });
      } else {
        setCheckpointBanner(null);
      }
      setMode("projects");
    },
    [activeTopic, setMode]
  );

  const handleVisualizeIdeCode = useCallback(() => {
    setPendingVisualizerCode(currentCode);
    setMode("visualizer");
  }, [currentCode, setMode]);

  const handleSendCodeToIde = useCallback(
    (newCode: string) => {
      setTopicCode(activeTopic.id, newCode);
      setCheckpointBanner(null);
      setMode("ide");
    },
    [activeTopic.id, setTopicCode, setMode]
  );

  const handleStartLearning = useCallback(
    (targetMode: "ide" | "visualizer" | "projects" = "ide", topicId?: string) => {
      if (topicId) {
        handleSelectTopic(topicId);
      }
      if (targetMode === "projects") {
        setSelectedProjectsDay(
          activeTopic.thirtyDaysChapters[0] ?? activeTopic.day
        );
      }
      setMode(targetMode);
      setHasStarted(true);
    },
    [activeTopic, handleSelectTopic, setHasStarted, setMode]
  );

  if (!state.hasStarted) {
    return (
      <LandingView
        activeTopicId={activeTopic.id}
        completedTopics={state.completedTopics}
        completedCount={completedCount}
        totalTopics={totalTopics}
        onStartLearning={handleStartLearning}
      />
    );
  }

  return (
    <div className="h-dvh w-full flex flex-col bg-well text-[#ededed] overflow-hidden">
      <StudioHeader
        activeTopic={activeTopic}
        mode={state.mode}
        autoPause={state.autoPause}
        completedTopics={state.completedTopics}
        onSelectTopic={handleSelectTopic}
        onChangeMode={(nextMode) => {
          if (nextMode === "projects") {
            setSelectedProjectsDay(
              activeTopic.thirtyDaysChapters[0] ?? activeTopic.day
            );
          } else {
            setCheckpointBanner(null);
          }
          setMode(nextMode);
        }}
        onToggleAutoPause={() => setAutoPause(!state.autoPause)}
        onGoHome={() => setHasStarted(false)}
      />

      <CourseRail
        activeTopicId={activeTopic.id}
        completedTopics={state.completedTopics}
        completedCount={completedCount}
        totalTopics={totalTopics}
        onSelectTopic={handleSelectTopic}
      />

      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {state.mode === "ide" && (
          <IdeStudio
            activeTopic={activeTopic}
            code={currentCode}
            stdin={currentStdin}
            autoPause={state.autoPause}
            completedTopics={state.completedTopics}
            onSelectTopic={handleSelectTopic}
            onChangeCode={(next) => setTopicCode(activeTopic.id, next)}
            onResetCode={() => resetTopicCode(activeTopic.id)}
            onChangeStdin={(next) => setTopicStdin(activeTopic.id, next)}
            onToggleTopicCompleted={(id) => toggleTopicCompleted(id)}
            onVisualizeCode={handleVisualizeIdeCode}
            onTriggerCheckpoint={handleTriggerCheckpoint}
          />
        )}

        {state.mode === "visualizer" && (
          <PythonVisualizer
            activeTopic={activeTopic}
            ideCode={currentCode}
            ideStdin={currentStdin}
            initialCodeFromIde={pendingVisualizerCode}
            onClearInitialIdeCode={() => setPendingVisualizerCode(null)}
          />
        )}

        {state.mode === "projects" && (
          <ProjectsTasksView
            activeTopic={activeTopic}
            selectedDay={selectedProjectsDay}
            checkpointBanner={checkpointBanner}
            solvedPracticeIds={state.solvedPracticeIds}
            completed30DaysItems={state.completed30DaysItems}
            completedMiniProjects={state.completedMiniProjects}
            onSelectDay={setSelectedProjectsDay}
            onDismissCheckpointBanner={() => setCheckpointBanner(null)}
            onBackToIde={() => {
              setCheckpointBanner(null);
              setMode("ide");
            }}
            onSendCodeToIde={handleSendCodeToIde}
            onTogglePracticeSolved={togglePracticeSolved}
            onToggle30DaysItem={toggle30DaysItem}
            onToggleMiniProjectCompleted={toggleMiniProjectCompleted}
          />
        )}
      </main>
    </div>
  );
}
