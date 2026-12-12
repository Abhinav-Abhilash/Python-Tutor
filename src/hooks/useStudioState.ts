"use client";

import { useCallback, useSyncExternalStore } from "react";
import { ALL_TOPICS, getTopicById } from "@/data/curriculum";
import type { StudioMode } from "@/types/studio";

const STORAGE_KEY = "pyforge_studio_state_v1";

export interface PersistedStudioState {
  hasStarted: boolean;
  activeTopicId: string;
  mode: StudioMode;
  autoPause: boolean;
  codeDrafts: Record<string, string>;
  stdinDrafts: Record<string, string>;
  completedTopics: Record<string, boolean>;
  solvedPracticeIds: Record<number, boolean>;
  completed30DaysItems: Record<string, boolean>;
  completedMiniProjects: Record<string, boolean>;
}

const DEFAULT_STATE: PersistedStudioState = {
  hasStarted: false,
  activeTopicId: ALL_TOPICS[0].id,
  mode: "ide",
  autoPause: true,
  codeDrafts: {},
  stdinDrafts: {},
  completedTopics: {},
  solvedPracticeIds: {},
  completed30DaysItems: {},
  completedMiniProjects: {},
};

let cachedRaw: string | null = null;
let cachedParsed: PersistedStudioState = DEFAULT_STATE;
const listeners = new Set<() => void>();

function readSnapshot(): PersistedStudioState {
  if (typeof window === "undefined") {
    return DEFAULT_STATE;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedParsed;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = DEFAULT_STATE;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedStudioState>;
    cachedParsed = {
      ...DEFAULT_STATE,
      ...parsed,
      activeTopicId: parsed.activeTopicId
        ? getTopicById(parsed.activeTopicId).id
        : DEFAULT_STATE.activeTopicId,
    };
    return cachedParsed;
  } catch {
    return DEFAULT_STATE;
  }
}

function getServerSnapshot(): PersistedStudioState {
  return DEFAULT_STATE;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function updateStoredState(
  updater: (prev: PersistedStudioState) => PersistedStudioState
) {
  const prev = readSnapshot();
  const next = updater(prev);
  try {
    const serialized = JSON.stringify(next);
    cachedRaw = serialized;
    cachedParsed = next;
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    cachedParsed = next;
  }
  for (const listener of listeners) {
    listener();
  }
}

export function useStudioState() {
  const state = useSyncExternalStore(
    subscribe,
    readSnapshot,
    getServerSnapshot
  );

  const activeTopic = getTopicById(state.activeTopicId);
  const currentCode =
    state.codeDrafts[activeTopic.id] ?? activeTopic.starterCode;
  const currentStdin =
    state.stdinDrafts[activeTopic.id] ?? activeTopic.defaultStdin;

  const setHasStarted = useCallback((hasStarted: boolean) => {
    updateStoredState((prev) => ({ ...prev, hasStarted }));
  }, []);

  const setActiveTopicId = useCallback((topicId: string) => {
    updateStoredState((prev) => ({ ...prev, activeTopicId: topicId }));
  }, []);

  const setMode = useCallback((mode: StudioMode) => {
    updateStoredState((prev) => ({ ...prev, mode }));
  }, []);

  const setAutoPause = useCallback((autoPause: boolean) => {
    updateStoredState((prev) => ({ ...prev, autoPause }));
  }, []);

  const setTopicCode = useCallback((topicId: string, code: string) => {
    updateStoredState((prev) => ({
      ...prev,
      codeDrafts: { ...prev.codeDrafts, [topicId]: code },
    }));
  }, []);

  const resetTopicCode = useCallback((topicId: string) => {
    const topic = getTopicById(topicId);
    updateStoredState((prev) => ({
      ...prev,
      codeDrafts: { ...prev.codeDrafts, [topicId]: topic.starterCode },
      stdinDrafts: { ...prev.stdinDrafts, [topicId]: topic.defaultStdin },
    }));
  }, []);

  const setTopicStdin = useCallback((topicId: string, stdin: string) => {
    updateStoredState((prev) => ({
      ...prev,
      stdinDrafts: { ...prev.stdinDrafts, [topicId]: stdin },
    }));
  }, []);

  const toggleTopicCompleted = useCallback(
    (topicId: string, value?: boolean) => {
      updateStoredState((prev) => {
        const nextVal =
          typeof value === "boolean" ? value : !prev.completedTopics[topicId];
        return {
          ...prev,
          completedTopics: { ...prev.completedTopics, [topicId]: nextVal },
        };
      });
    },
    []
  );

  const togglePracticeSolved = useCallback((exerciseId: number) => {
    updateStoredState((prev) => ({
      ...prev,
      solvedPracticeIds: {
        ...prev.solvedPracticeIds,
        [exerciseId]: !prev.solvedPracticeIds[exerciseId],
      },
    }));
  }, []);

  const toggle30DaysItem = useCallback((key: string) => {
    updateStoredState((prev) => ({
      ...prev,
      completed30DaysItems: {
        ...prev.completed30DaysItems,
        [key]: !prev.completed30DaysItems[key],
      },
    }));
  }, []);

  const toggleMiniProjectCompleted = useCallback((topicId: string) => {
    updateStoredState((prev) => ({
      ...prev,
      completedMiniProjects: {
        ...prev.completedMiniProjects,
        [topicId]: !prev.completedMiniProjects[topicId],
      },
    }));
  }, []);

  const completedCount = ALL_TOPICS.filter(
    (t) => state.completedTopics[t.id]
  ).length;

  return {
    state,
    activeTopic,
    currentCode,
    currentStdin,
    completedCount,
    totalTopics: ALL_TOPICS.length,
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
  };
}
