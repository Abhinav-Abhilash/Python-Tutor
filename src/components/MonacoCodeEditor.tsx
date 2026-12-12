"use client";

import { useEffect, useRef } from "react";
import Editor, { type BeforeMount, type OnMount } from "@monaco-editor/react";

interface MonacoCodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  height?: string;
  readOnly?: boolean;
  onRunShortcut?: () => void;
}

const handleBeforeMount: BeforeMount = (monaco) => {
  monaco.editor.defineTheme("pyforge-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6b7280", fontStyle: "italic" },
      { token: "keyword", foreground: "ff1e56", fontStyle: "bold" },
      { token: "string", foreground: "a7f3d0" },
      { token: "number", foreground: "fbbf24" },
      { token: "identifier", foreground: "e4e4e7" },
    ],
    colors: {
      "editor.background": "#050505",
      "editor.foreground": "#ededed",
      "editorCursor.foreground": "#FF1E56",
      "editor.lineHighlightBackground": "#111111",
      "editor.lineHighlightBorder": "#1c1c1c",
      "editorLineNumber.foreground": "#52525b",
      "editorLineNumber.activeForeground": "#FF1E56",
      "editor.selectionBackground": "#FF1E5633",
      "editorGutter.background": "#050505",
      "editorWidget.background": "#111111",
      "editorWidget.border": "#222222",
    },
  });
};

export function MonacoCodeEditor({
  value,
  onChange,
  height = "100%",
  readOnly = false,
  onRunShortcut,
}: MonacoCodeEditorProps) {
  const runShortcutRef = useRef(onRunShortcut);

  useEffect(() => {
    runShortcutRef.current = onRunShortcut;
  }, [onRunShortcut]);

  const handleOnMount: OnMount = (editor, monaco) => {
    editor.updateOptions({
      fontLigatures: false,
    });
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      runShortcutRef.current?.();
    });
  };

  return (
    <Editor
      height={height}
      language="python"
      theme="pyforge-dark"
      value={value}
      onChange={(next) => onChange(next ?? "")}
      beforeMount={handleBeforeMount}
      onMount={handleOnMount}
      loading={
        <div className="h-full w-full bg-[#050505] flex items-center justify-center font-mono text-xs text-zinc-500">
          Initializing Monaco Python Editor...
        </div>
      }
      options={{
        readOnly,
        minimap: { enabled: false },
        fontSize: 13.5,
        lineHeight: 22,
        fontFamily: "var(--font-geist-mono), Consolas, monospace",
        padding: { top: 14, bottom: 14 },
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: 4,
        insertSpaces: true,
        renderLineHighlight: "all",
        bracketPairColorization: { enabled: true },
        smoothScrolling: true,
      }}
    />
  );
}
