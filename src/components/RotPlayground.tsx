"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ROT_EXAMPLES } from "@/lib/examples";
import { HIGHLIGHT_CLASSES, tokenizeRot } from "@/lib/highlight";
import { compileRot, runRotInteractive, type CompileResult } from "@/lib/rot-compiler";

type Tab = "output" | "js" | "c";

function encodeCodeToBase64Url(src: string): string {
  const bytes = new TextEncoder().encode(src);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeCodeFromBase64Url(encoded: string): string | null {
  try {
    let b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4 !== 0) b64 += "=";
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

export function RotPlayground() {
  const [selectedId, setSelectedId] = useState(ROT_EXAMPLES[0].id);
  const [code, setCode] = useState(ROT_EXAMPLES[0].code);
  const [tab, setTab] = useState<Tab>("output");
  const [copied, setCopied] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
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
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const highlightRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  const highlightedTokens = useMemo(() => tokenizeRot(code), [code]);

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

    const param = new URLSearchParams(window.location.search).get("code");
    const decoded = param ? decodeCodeFromBase64Url(param) : null;
    const initialSource = decoded !== null && decoded.length > 0 ? decoded : ROT_EXAMPLES[0].code;

    Promise.resolve().then(() => {
      if (!active || runIdRef.current !== runId) return;
      if (decoded !== null && decoded.length > 0) {
        setCode(decoded);
        const preview = compileRot(decoded);
        setCompiled({ js: preview.js, c: preview.c });
      }
    });

    void runRotInteractive(initialSource, {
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

  const handleEditorScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    const { scrollTop, scrollLeft } = e.currentTarget;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = scrollTop;
      highlightRef.current.scrollLeft = scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const nextCode = code.slice(0, start) + "    " + code.slice(end);
      setCode(nextCode);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 4;
          textareaRef.current.selectionEnd = start + 4;
        }
      });
    }
  };

  const handleShare = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("code", encodeCodeToBase64Url(code));
    const shareUrl = url.toString();
    window.history.replaceState(null, "", shareUrl);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 1400);
    } catch {
      setShareCopied(false);
    }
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
            v1.4.0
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

          <button
            type="button"
            onClick={() => void handleShare()}
            className="glass-btn cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-white"
          >
            {shareCopied ? "Copied" : "Share"}
          </button>
          <Link
            href="/docs"
            className="glass-btn rounded-lg px-3 py-1.5 text-xs font-medium text-[#cbd5e1] hover:text-white"
          >
            Docs
          </Link>
          <a
            href="https://github.com/theneotic/rot/releases/tag/v1.4.0"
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

          <div className="relative flex min-h-[380px] flex-1 overflow-hidden bg-[#07080b]/40 font-mono text-[13px] leading-6">
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="select-none overflow-hidden border-r border-white/5 px-3 py-4 text-right text-[#475569]"
            >
              {Array.from({ length: lineCount }, (_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>

            <div className="relative flex-1 overflow-hidden">
              <pre
                ref={highlightRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 m-0 overflow-hidden whitespace-pre p-4 font-mono text-[13px] leading-6 text-[#d4d4d8]"
                style={{ tabSize: 4, fontVariantLigatures: "none" }}
              >
                {highlightedTokens.map((tok, idx) => (
                  <span key={idx} className={HIGHLIGHT_CLASSES[tok.kind]}>
                    {tok.text}
                  </span>
                ))}
                {code.endsWith("\n") ? " " : null}
              </pre>

              <textarea
                ref={textareaRef}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onScroll={handleEditorScroll}
                onKeyDown={handleEditorKeyDown}
                wrap="off"
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                aria-label="Rot source code editor"
                className="relative z-10 h-full w-full resize-none overflow-auto whitespace-pre border-0 bg-transparent p-4 font-mono text-[13px] leading-6 text-transparent caret-white outline-none selection:bg-white/20 placeholder:text-[#475569]"
                style={{
                  WebkitTextFillColor: "transparent",
                  tabSize: 4,
                  fontVariantLigatures: "none",
                }}
              />
            </div>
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
        <span>Rot v1.4.0 — Easy scripts + native systems compiler</span>
        <div className="flex items-center gap-4">
          <Link href="/docs" className="hover:text-[#cbd5e1]">
            Docs
          </Link>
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
