"use client";

import type { TraceResult, TraceStep } from "@/types/studio";

interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: {
    set: (key: string, value: unknown) => void;
    get: (key: string) => unknown;
    delete: (key: string) => void;
  };
}

declare global {
  interface Window {
    loadPyodide?: (options?: { indexURL?: string }) => Promise<PyodideInstance>;
  }
}

const PYODIDE_INDEX_URL = "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/";
const PYODIDE_SCRIPT_URL = `${PYODIDE_INDEX_URL}pyodide.js`;

let pyodidePromise: Promise<PyodideInstance> | null = null;
let scriptLoadPromise: Promise<void> | null = null;

function ensurePyodideScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Pyodide can only run in the browser."));
  }
  if (window.loadPyodide) {
    return Promise.resolve();
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  scriptLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${PYODIDE_SCRIPT_URL}"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () =>
        reject(new Error("Failed to load Pyodide script from CDN."))
      );
      return;
    }

    const script = document.createElement("script");
    script.src = PYODIDE_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Failed to load Pyodide script from CDN."));
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

export async function getPyodide(): Promise<PyodideInstance> {
  if (pyodidePromise) {
    return pyodidePromise;
  }

  pyodidePromise = (async () => {
    await ensurePyodideScript();
    if (!window.loadPyodide) {
      throw new Error("window.loadPyodide is unavailable after script load.");
    }
    const pyodide = await window.loadPyodide({
      indexURL: PYODIDE_INDEX_URL,
    });
    return pyodide;
  })();

  try {
    return await pyodidePromise;
  } catch (err) {
    pyodidePromise = null;
    throw err;
  }
}

export interface PythonRunResult {
  stdout: string;
  stderr: string;
  error: string | null;
  durationMs: number;
}

export async function runPythonCode(
  code: string,
  stdinText: string
): Promise<PythonRunResult> {
  const start = performance.now();
  const pyodide = await getPyodide();

  const normalizedStdin = stdinText.replace(/\r\n/g, "\n");
  const lines = normalizedStdin.endsWith("\n")
    ? normalizedStdin.slice(0, -1).split("\n")
    : normalizedStdin.length > 0
      ? normalizedStdin.split("\n")
      : [];

  pyodide.globals.set("__pyforge_user_code", code);
  pyodide.globals.set("__pyforge_stdin_lines", lines);

  const runnerScript = `
import builtins
import io
import json
import sys
import traceback

_stdout_buf = io.StringIO()
_stderr_buf = io.StringIO()
_orig_stdout = sys.stdout
_orig_stderr = sys.stderr
_orig_input = builtins.input

_stdin_queue = list(__pyforge_stdin_lines)
_stdin_idx = 0

def _pyforge_input(prompt=""):
    global _stdin_idx
    if prompt:
        _stdout_buf.write(str(prompt))
    if _stdin_idx < len(_stdin_queue):
        val = str(_stdin_queue[_stdin_idx])
        _stdin_idx += 1
        _stdout_buf.write(val + "\\n")
        return val
    raise EOFError("EOF when reading a line (add more lines to the Stdin box)")

_error_text = None
sys.stdout = _stdout_buf
sys.stderr = _stderr_buf
builtins.input = _pyforge_input

try:
    _ns = {"__name__": "__main__"}
    _compiled = compile(__pyforge_user_code, "<main.py>", "exec")
    exec(_compiled, _ns, _ns)
except BaseException:
    _error_text = traceback.format_exc()
finally:
    sys.stdout = _orig_stdout
    sys.stderr = _orig_stderr
    builtins.input = _orig_input

json.dumps({
    "stdout": _stdout_buf.getvalue(),
    "stderr": _stderr_buf.getvalue(),
    "error": _error_text,
})
`;

  try {
    const rawJson = (await pyodide.runPythonAsync(runnerScript)) as string;
    const parsed = JSON.parse(rawJson) as {
      stdout: string;
      stderr: string;
      error: string | null;
    };
    return {
      stdout: parsed.stdout,
      stderr: parsed.stderr,
      error: parsed.error,
      durationMs: Math.round(performance.now() - start),
    };
  } finally {
    try {
      pyodide.globals.delete("__pyforge_user_code");
      pyodide.globals.delete("__pyforge_stdin_lines");
    } catch {
      // ignore cleanup errors
    }
  }
}

export async function tracePythonCode(
  code: string,
  stdinText = ""
): Promise<TraceResult> {
  const pyodide = await getPyodide();

  const normalizedStdin = stdinText.replace(/\r\n/g, "\n");
  const lines = normalizedStdin.endsWith("\n")
    ? normalizedStdin.slice(0, -1).split("\n")
    : normalizedStdin.length > 0
      ? normalizedStdin.split("\n")
      : [];

  pyodide.globals.set("__pyforge_trace_code", code);
  pyodide.globals.set("__pyforge_trace_stdin", lines);

  const tracerScript = `
import builtins
import io
import json
import sys
import types
import traceback

MAX_STEPS = 300
_stdout_buf = io.StringIO()
_orig_stdout = sys.stdout
_orig_stderr = sys.stderr
_orig_input = builtins.input

_stdin_queue = list(__pyforge_trace_stdin)
_stdin_idx = 0

def _trace_input(prompt=""):
    global _stdin_idx
    if prompt:
        _stdout_buf.write(str(prompt))
    if _stdin_idx < len(_stdin_queue):
        val = str(_stdin_queue[_stdin_idx])
        _stdin_idx += 1
        _stdout_buf.write(val + "\\n")
        return val
    return ""

_SKIP_NAMES = {"__builtins__", "__name__", "__doc__", "__package__", "__loader__", "__spec__"}
_PRIMITIVES = (int, float, bool, str, type(None))

def _short_repr(val):
    try:
        r = repr(val)
    except Exception:
        r = f"<{type(val).__name__}>"
    if len(r) > 60:
        return r[:57] + "..."
    return r

def _serialize_value(val, heap, seen):
    if isinstance(val, _PRIMITIVES):
        return {
            "value": repr(val) if val is not None else "None",
            "type": type(val).__name__,
            "refId": None,
        }

    if isinstance(val, (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, type)):
        return {
            "value": f"<{type(val).__name__} {getattr(val, '__name__', '')}>".strip(),
            "type": type(val).__name__,
            "refId": None,
        }

    obj_id = f"obj_{id(val)}"
    if obj_id in heap or obj_id in seen:
        return {
            "value": f"-> {type(val).__name__}",
            "type": type(val).__name__,
            "refId": obj_id,
        }

    seen.add(obj_id)
    items = []
    tname = type(val).__name__

    if isinstance(val, (list, tuple)):
        for idx, elem in enumerate(val[:24]):
            sub = _serialize_value(elem, heap, seen)
            items.append({
                "key": str(idx),
                "value": sub["value"],
                "refId": sub["refId"],
            })
        if len(val) > 24:
            items.append({"key": "...", "value": f"+{len(val) - 24} more", "refId": None})
    elif isinstance(val, (set, frozenset)):
        for elem in list(val)[:24]:
            sub = _serialize_value(elem, heap, seen)
            items.append({
                "value": sub["value"],
                "refId": sub["refId"],
            })
    elif isinstance(val, dict):
        for k, v in list(val.items())[:24]:
            sub = _serialize_value(v, heap, seen)
            items.append({
                "key": _short_repr(k),
                "value": sub["value"],
                "refId": sub["refId"],
            })
    elif hasattr(val, "__dict__"):
        for k, v in list(vars(val).items())[:24]:
            if str(k).startswith("__"):
                continue
            sub = _serialize_value(v, heap, seen)
            items.append({
                "key": str(k),
                "value": sub["value"],
                "refId": sub["refId"],
            })
    else:
        return {
            "value": _short_repr(val),
            "type": tname,
            "refId": None,
        }

    heap[obj_id] = {
        "id": obj_id,
        "type": tname,
        "label": f"{tname} (len={len(val)})" if hasattr(val, "__len__") else tname,
        "items": items,
        "rawRepr": _short_repr(val),
    }

    return {
        "value": f"-> {tname}",
        "type": tname,
        "refId": obj_id,
    }

def _capture_frames(frame):
    stack = []
    cur = frame
    while cur is not None:
        if cur.f_code.co_filename == "<user_code>":
            stack.append(cur)
        cur = cur.f_back
    stack.reverse()

    heap = {}
    seen = set()
    frames_out = []
    for f in stack:
        is_global = f.f_code.co_name == "<module>"
        raw_locals = f.f_globals if is_global else f.f_locals
        vars_out = []
        for k, v in raw_locals.items():
            if str(k) in _SKIP_NAMES or str(k).startswith("__pyforge"):
                continue
            if isinstance(v, (types.ModuleType, types.FunctionType, types.BuiltinFunctionType)):
                # Only show user-defined functions if helpful, skip modules to keep heap clean
                if isinstance(v, types.FunctionType) and v.__code__.co_filename == "<user_code>":
                    vars_out.append({
                        "name": str(k),
                        "value": f"fn {k}()",
                        "type": "function",
                    })
                continue
            ser = _serialize_value(v, heap, seen)
            entry = {
                "name": str(k),
                "value": ser["value"],
                "type": ser["type"],
            }
            if ser["refId"]:
                entry["refId"] = ser["refId"]
            vars_out.append(entry)

        frames_out.append({
            "name": "Global Frame" if is_global else f.f_code.co_name,
            "line": f.f_lineno,
            "isGlobal": is_global,
            "locals": vars_out,
        })
    return frames_out, heap

_steps = []
_truncated = False
_prev_line = None
_error_msg = None

class _TraceLimitReached(Exception):
    pass

def _tracer(frame, event, arg):
    global _truncated, _prev_line
    if frame.f_code.co_filename != "<user_code>":
        return None
    if event not in ("line", "call", "return", "exception"):
        return _tracer
    if len(_steps) >= MAX_STEPS:
        _truncated = True
        raise _TraceLimitReached()

    frames_out, heap = _capture_frames(frame)
    exc_msg = None
    if event == "exception" and isinstance(arg, tuple) and len(arg) >= 2:
        exc_msg = f"{arg[0].__name__}: {arg[1]}"

    _steps.append({
        "stepIndex": len(_steps),
        "line": frame.f_lineno,
        "prevLine": _prev_line,
        "event": event,
        "funcName": frame.f_code.co_name,
        "stdout": _stdout_buf.getvalue(),
        "frames": frames_out,
        "heap": heap,
        "exceptionMessage": exc_msg,
    })
    _prev_line = frame.f_lineno
    return _tracer

sys.stdout = _stdout_buf
sys.stderr = _stdout_buf
builtins.input = _trace_input

try:
    _compiled = compile(__pyforge_trace_code, "<user_code>", "exec")
    _ns = {"__name__": "__main__"}
    sys.settrace(_tracer)
    exec(_compiled, _ns, _ns)
except _TraceLimitReached:
    pass
except SyntaxError as se:
    _error_msg = f"SyntaxError (line {se.lineno}): {se.msg}"
except BaseException as exc:
    _error_msg = f"{type(exc).__name__}: {exc}"
finally:
    sys.settrace(None)
    sys.stdout = _orig_stdout
    sys.stderr = _orig_stderr
    builtins.input = _orig_input

json.dumps({
    "steps": _steps,
    "truncated": _truncated,
    "error": _error_msg,
})
`;

  try {
    const rawJson = (await pyodide.runPythonAsync(tracerScript)) as string;
    const parsed = JSON.parse(rawJson) as {
      steps: TraceStep[];
      truncated: boolean;
      error: string | null;
    };
    return {
      steps: parsed.steps,
      truncated: parsed.truncated,
      error: parsed.error ?? undefined,
    };
  } finally {
    try {
      pyodide.globals.delete("__pyforge_trace_code");
      pyodide.globals.delete("__pyforge_trace_stdin");
    } catch {
      // ignore
    }
  }
}
