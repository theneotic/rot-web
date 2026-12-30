"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ROT_EXAMPLES } from "@/lib/examples";
import { compileRot, runRotInteractive, type CompileResult } from "@/lib/rot-compiler";

type Tab = "output" | "js" | "c";

export function RotPlayground() {
  const [selectedId, setSelectedId] = useState(ROT_EXAMPLES[0].id);
  const [code, setCode] = useState(ROT_EXAMPLES[0].code);
  const [tab, setTab] = useState<Tab>("output");
  const [copied, setCopied] = useState(false);
  const [lines, setLines] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [compiled, setCompiled] = useState<{ js: string; c: string }>(() => {
    const preview = compileRot(ROT_EXAMPLES[0].code);
    return { js: preview.js, c: preview.c };
  });
  const [result, setResult] = useState<CompileResult | null>(null);

  const runIdRef = useRef(0);
  const pendingResolveRef = useRef<((val: string) => void) | null>(null);
  const terminalRef = useRef<HTMLDivElement | null>(null);
  const inlineInputRef = useRef<HTMLInputElement | null>(null);

  const cancelPendingInput = useCallback(() => {
    if (pendingResolveRef.current) {
      const resolve = pendingResolveRef.current;
      pendingResolveRef.current = null;
      resolve("");
    }
    setPendingPrompt(null);
    setInputValue("");
  }, []);

  const runCode = useCallback(
    async (src: string) => {
      const runId = ++runIdRef.current;
      cancelPendingInput();
      setLines([]);
      setIsRunning(true);
      setResult(null);

      const preview = compileRot(src);
      setCompiled({ js: preview.js, c: preview.c });

      const res = await runRotInteractive(src, {
        onOutput: (text) => {
          if (runIdRef.current !== runId) return;
          setLines((prev) => [...prev, text]);
        },
        onInput: (prompt) => {
          if (runIdRef.current !== runId) return Promise.resolve("");
          return new Promise<string>((resolve) => {
            pendingResolveRef.current = resolve;
            setInputValue("");
            setPendingPrompt(prompt);
          });
        },
        isCancelled: () => runIdRef.current !== runId,
      });

      if (runIdRef.current !== runId) return;
      setIsRunning(false);
      setPendingPrompt(null);
      setResult(res);
    },
    [cancelPendingInput],
  );

  useEffect(() => {
    const runId = ++runIdRef.current;
    let active = true;

    void runRotInteractive(ROT_EXAMPLES[0].code, {
      onOutput: (text) => {
        if (!active || runIdRef.current !== runId) return;
        setLines((prev) => [...prev, text]);
      },
      onInput: (prompt) => {
        if (!active || runIdRef.current !== runId) return Promise.resolve("");
        return new Promise<string>((resolve) => {
          pendingResolveRef.current = resolve;
          setInputValue("");
          setPendingPrompt(prompt);
        });
      },
      isCancelled: () => !active || runIdRef.current !== runId,
    }).then((res) => {
      if (!active || runIdRef.current !== runId) return;
      setIsRunning(false);
      setPendingPrompt(null);
      setResult(res);
    });

    return () => {
      active = false;
      if (pendingResolveRef.current) {
        const resolve = pendingResolveRef.current;
        pendingResolveRef.current = null;
        resolve("");
      }
    };
  }, []);

  useEffect(() => {
    if (pendingPrompt !== null && tab === "output") {
      inlineInputRef.current?.focus();
    }
  }, [pendingPrompt, tab]);

  useEffect(() => {
    if (tab === "output" && terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [lines, pendingPrompt, result, tab]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        void runCode(code);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [code, runCode]);

  const handleExampleChange = (id: string) => {
    const found = ROT_EXAMPLES.find((ex) => ex.id === id);
    if (!found) return;
    setSelectedId(found.id);
    setCode(found.code);
    setTab("output");
    void runCode(found.code);
  };

  const submitInlineInput = () => {
    if (pendingPrompt === null || !pendingResolveRef.current) return;
    const prompt = pendingPrompt;
    const value = inputValue;
    const resolve = pendingResolveRef.current;
    pendingResolveRef.current = null;
    setPendingPrompt(null);
    setInputValue("");
    setLines((prev) => [...prev, `${prompt}${value}`]);
    resolve(value);
  };

  const handleTerminalClick = () => {
    if (pendingPrompt === null) return;
    const sel = window.getSelection();
    if (sel && sel.toString().length > 0) return;
    inlineInputRef.current?.focus();
  };

  const activeRightText = (() => {
    if (tab === "js") {
      return compiled.js || "// Fix syntax errors to view JavaScript output";
    }
    if (tab === "c") {
      return compiled.c || "// Fix syntax errors to view C99 output";
    }
    const transcript = [...lines];
    if (pendingPrompt !== null) {
      transcript.push(`${pendingPrompt}${inputValue}`);
    }
    if (!isRunning && result && !result.ok) {
      transcript.push(result.error ?? "Compilation failed");
    }
    if (transcript.length === 0) {
      return isRunning ? "Running..." : "(no output)";
    }
    return transcript.join("\n");
  })();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeRightText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  const lineCount = Math.max(1, code.split("\n").length);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-6">
      {/* Subtle optical SVG refraction filter for Liquid Glass edges */}
      <svg className="pointer-events-none fixed h-0 w-0" aria-hidden="true">
        <defs>
          <filter id="liquid-glass-refract" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.012 0.018"
              numOctaves="2"
              seed="7"
              result="noise"
            />
            <feGaussianBlur in="noise" stdDeviation="2.4" result="smooth" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="smooth"
              scale="6"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Liquid Glass Header */}
      <header className="glass-bar flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full bg-white"
            aria-hidden="true"
          />
          <span className="font-mono text-sm font-semibold tracking-tight text-white">
            ROT
          </span>
          <span className="rounded-md border border-white/15 bg-white/8 px-2 py-0.5 font-mono text-[11px] text-zinc-200">
            v1.3.0
          </span>
        </div>

        <nav className="flex flex-wrap items-center gap-2">
          <label htmlFor="rot-example" className="sr-only">
            Example program
          </label>
          <select
            id="rot-example"
            value={selectedId}
            onChange={(e) => handleExampleChange(e.target.value)}
            className="glass-btn cursor-pointer rounded-lg bg-[#121215] px-3 py-1.5 font-mono text-xs text-white outline-none focus:border-white/40"
          >
            {ROT_EXAMPLES.map((ex) => (
              <option key={ex.id} value={ex.id} className="bg-[#0a0b0e] text-white">
                {ex.label}
              </option>
            ))}
          </select>

          <a
            href="https://github.com/theneotic/rot/releases/tag/v1.3.0"
            target="_blank"
            rel="noreferrer"
            className="glass-btn rounded-lg px-3 py-1.5 text-xs font-medium text-white"
          >
            Download
          </a>
          <a
            href="https://github.com/theneotic/rot"
            target="_blank"
            rel="noreferrer"
            className="glass-btn rounded-lg px-3 py-1.5 text-xs font-medium text-[#cbd5e1] hover:text-white"
          >
            GitHub
          </a>
        </nav>
      </header>

      {/* Compact Headline */}
      <div className="mt-7 mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Write Rot. Run it here.
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-zinc-400">
            Edit any <code className="font-mono text-xs text-zinc-100">.rot</code> snippet and inspect live output, JavaScript, or C99.
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] text-[#98a2b3]">
          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-1">
            Native .exe
          </span>
          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-1">
            ISO C99
          </span>
          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-1">
            ES2020+ JS
          </span>
        </div>
      </div>

      {/* Main Liquid Glass Compiler Workspace */}
      <main className="glass-panel grid flex-1 grid-cols-1 overflow-hidden rounded-2xl lg:grid-cols-2">
        {/* Left: Code Editor */}
        <section className="flex min-h-[420px] flex-col border-b border-white/10 lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
            <span className="font-mono text-xs text-[#98a2b3]">main.rot</span>
            <div className="flex items-center gap-2.5">
              <span className="hidden font-mono text-[11px] text-[#64748b] sm:inline">
                Ctrl+Enter
              </span>
              <button
                type="button"
                onClick={() => void runCode(code)}
                className="run-btn cursor-pointer rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold text-[#09090b]"
              >
                Run ▶
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 overflow-auto bg-[#07080b]/40 font-mono text-[13px] leading-6">
            <div
              aria-hidden="true"
              className="select-none border-r border-white/5 px-3 py-4 text-right text-[#475569]"
            >
              {Array.from({ length: lineCount }, (_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              aria-label="Rot source code editor"
              className="min-h-[380px] flex-1 resize-none bg-transparent p-4 text-[#e2e8f0] outline-none placeholder:text-[#475569]"
            />
          </div>
        </section>

        {/* Right: Output / JS / C99 */}
        <section className="flex min-h-[320px] flex-col">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
            <div className="flex items-center gap-1" role="tablist" aria-label="Compiler output">
              {(
                [
                  ["output", "Output"],
                  ["js", "JS"],
                  ["c", "C99"],
                ] as const
              ).map(([id, label]) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(id)}
                    className={`cursor-pointer rounded-md px-3 py-1 font-mono text-xs transition ${
                      active
                        ? "border border-white/30 bg-white/12 text-white"
                        : "border border-transparent text-zinc-400 hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5">
              <span
                className={`font-mono text-[11px] ${
                  isRunning || !result
                    ? "text-zinc-400"
                    : result.ok
                      ? "text-zinc-300"
                      : "text-white underline decoration-zinc-400"
                }`}
              >
                {pendingPrompt !== null
                  ? "awaiting input"
                  : isRunning || !result
                    ? "..."
                    : result.ok
                      ? `${result.durationMs}ms`
                      : "error"}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="glass-btn cursor-pointer rounded-md px-2.5 py-1 font-mono text-[11px] text-[#cbd5e1]"
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          {tab === "output" ? (
            <div
              ref={terminalRef}
              onClick={handleTerminalClick}
              className={`flex-1 overflow-auto bg-[#050507]/55 p-4 font-mono text-[13px] leading-6 text-zinc-100 ${
                pendingPrompt !== null ? "cursor-text" : ""
              }`}
            >
              {lines.map((line, idx) => (
                <div key={idx} className="whitespace-pre-wrap break-words">
                  {line === "" ? "\u00A0" : line}
                </div>
              ))}

              {pendingPrompt !== null && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitInlineInput();
                  }}
                  className="flex flex-wrap items-baseline"
                >
                  {pendingPrompt && (
                    <span className="whitespace-pre text-zinc-100">
                      {pendingPrompt}
                    </span>
                  )}
                  <input
                    ref={inlineInputRef}
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    spellCheck={false}
                    autoComplete="off"
                    aria-label={pendingPrompt || "Terminal input"}
                    className="min-w-[8ch] flex-1 border-0 bg-transparent p-0 font-mono text-[13px] leading-6 text-white caret-white outline-none placeholder:text-zinc-600"
                  />
                </form>
              )}

              {!isRunning && result && !result.ok && (
                <div className="whitespace-pre-wrap break-words text-zinc-200">
                  {result.error ?? "Compilation failed"}
                </div>
              )}

              {!isRunning &&
                lines.length === 0 &&
                pendingPrompt === null &&
                result?.ok && (
                  <div className="text-zinc-500">(no output)</div>
                )}

              {isRunning && lines.length === 0 && pendingPrompt === null && (
                <div className="text-zinc-500">Running...</div>
              )}
            </div>
          ) : (
            <pre className="flex-1 overflow-auto bg-[#050507]/55 p-4 font-mono text-[13px] leading-6 whitespace-pre-wrap break-words text-zinc-100">
              {activeRightText}
            </pre>
          )}
        </section>
      </main>

      {/* Simple Footer */}
      <footer className="mt-5 flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[11px] text-[#64748b]">
        <span>Rot v1.3.0 — Easy scripts + native systems compiler</span>
        <div className="flex items-center gap-4">
          <a
            href="https://github.com/theneotic/rot/blob/main/SPEC.md"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#cbd5e1]"
          >
            SPEC.md
          </a>
          <a
            href="https://github.com/theneotic/rot/tree/main/examples"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#cbd5e1]"
          >
            Examples
          </a>
          <a
            href="https://github.com/theneotic/rot/tree/main/editors/vscode-rot"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#cbd5e1]"
          >
            VS Code
          </a>
        </div>
      </footer>
    </div>
  );
}
