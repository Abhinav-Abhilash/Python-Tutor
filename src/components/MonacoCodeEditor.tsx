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
      { token: "comment", foreground: "7f8db0", fontStyle: "italic" },
      { token: "keyword", foreground: "6ea8fe", fontStyle: "bold" },
      { token: "string", foreground: "8fe3b4" },
      { token: "number", foreground: "ffd43b" },
      { token: "identifier", foreground: "e8ecf6" },
    ],
    colors: {
      "editor.background": "#0c111d",
      "editor.foreground": "#e8ecf6",
      "editorCursor.foreground": "#ffd43b",
      "editor.lineHighlightBackground": "#151d30",
      "editor.lineHighlightBorder": "#151d30",
      "editorLineNumber.foreground": "#56648a",
      "editorLineNumber.activeForeground": "#ffd43b",
      "editor.selectionBackground": "#6ea8fe40",
      "editorGutter.background": "#0c111d",
      "editorWidget.background": "#151d30",
      "editorWidget.border": "#2a3654",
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
        <div className="h-full w-full bg-well flex items-center justify-center font-mono text-xs text-zinc-500">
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
