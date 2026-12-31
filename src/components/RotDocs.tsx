"use client";

import Link from "next/link";
import React, { useMemo, useState } from "react";
import { STD_MODULES, STDLIB_GROUPS } from "@/lib/docs-data";

export function RotDocs() {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();

  const totalBuiltins = useMemo(
    () => STDLIB_GROUPS.reduce((acc, g) => acc + g.items.length, 0),
    [],
  );

  const filteredGroups = useMemo(() => {
    if (!needle) return STDLIB_GROUPS;
    return STDLIB_GROUPS.map((group) => {
      const groupMatch =
        group.title.toLowerCase().includes(needle) ||
        group.summary.toLowerCase().includes(needle);
      const items = groupMatch
        ? group.items
        : group.items.filter(
            (item) =>
              item.name.toLowerCase().includes(needle) ||
              item.signature.toLowerCase().includes(needle) ||
              item.description.toLowerCase().includes(needle) ||
              (item.badge && item.badge.toLowerCase().includes(needle)),
          );
      return { ...group, items };
    }).filter((group) => group.items.length > 0);
  }, [needle]);

  const filteredModules = useMemo(() => {
    if (!needle) return STD_MODULES;
    return STD_MODULES.map((mod) => {
      const modMatch =
        mod.path.toLowerCase().includes(needle) ||
        mod.title.toLowerCase().includes(needle) ||
        mod.description.toLowerCase().includes(needle);
      const functions = modMatch
        ? mod.functions
        : mod.functions.filter(
            (fn) =>
              fn.name.toLowerCase().includes(needle) ||
              fn.signature.toLowerCase().includes(needle) ||
              fn.description.toLowerCase().includes(needle),
          );
      return { ...mod, functions };
    }).filter((mod) => mod.functions.length > 0);
  }, [needle]);

  const matchedBuiltinsCount = useMemo(
    () => filteredGroups.reduce((acc, g) => acc + g.items.length, 0),
    [filteredGroups],
  );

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
          <Link
            href="/"
            className="font-mono text-sm font-semibold tracking-tight text-white hover:text-zinc-200"
          >
            ROT
          </Link>
          <span className="rounded-md border border-white/15 bg-white/8 px-2 py-0.5 font-mono text-[11px] text-zinc-200">
            v1.4.0
          </span>
          <span className="hidden font-mono text-xs text-zinc-400 sm:inline">
            / docs
          </span>
        </div>

        <nav className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="glass-btn rounded-lg px-3 py-1.5 text-xs font-medium text-white"
          >
            Playground
          </Link>
          <a
            href="https://github.com/theneotic/rot/releases/tag/v1.4.0"
            target="_blank"
            rel="noreferrer"
            className="glass-btn rounded-lg px-3 py-1.5 text-xs font-medium text-[#cbd5e1] hover:text-white"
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

      {/* Title + Search Bar */}
      <div className="mt-7 mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Standard Library &amp; Builtins
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-zinc-400">
            Complete reference for all {STDLIB_GROUPS.length} stdlib groups, {totalBuiltins} callable builtins
            (including <code className="font-mono text-xs text-zinc-100">win_key_down</code>,{" "}
            <code className="font-mono text-xs text-zinc-100">rand_int</code>,{" "}
            <code className="font-mono text-xs text-zinc-100">input</code>, and the 10 Flow Syntax aliases), plus the{" "}
            {STD_MODULES.length} official <code className="font-mono text-xs text-zinc-100">std/</code> modules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#98a2b3]">
          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-1">
            {STDLIB_GROUPS.length} Groups
          </span>
          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-1">
            {totalBuiltins} Builtins
          </span>
          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-1">
            {STD_MODULES.length} std/ Modules
          </span>
        </div>
      </div>

      {/* Search Filter Panel */}
      <div className="glass-bar mb-6 flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3">
        <label htmlFor="docs-search" className="sr-only">
          Filter builtins and std modules
        </label>
        <input
          id="docs-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter builtins, aliases, or std/ modules (e.g. rand_int, win_key_down, pipe, json)..."
          spellCheck={false}
          autoComplete="off"
          className="min-w-[220px] flex-1 border-0 bg-transparent font-mono text-xs text-white caret-white outline-none placeholder:text-zinc-500"
        />
        <span className="font-mono text-[11px] text-zinc-400">
          {matchedBuiltinsCount} / {totalBuiltins} builtins
        </span>
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="glass-btn cursor-pointer rounded-md px-2.5 py-1 font-mono text-[11px] text-zinc-200"
          >
            Clear
          </button>
        )}
      </div>

      {/* Builtin Groups */}
      <section aria-label="Builtin groups" className="space-y-5">
        {filteredGroups.map((group) => (
          <article
            key={group.id}
            className="glass-panel overflow-hidden rounded-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
              <div>
                <h2 className="font-mono text-sm font-semibold text-white">
                  {group.title}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">{group.summary}</p>
              </div>
              <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                {group.items.length} {group.items.length === 1 ? "fn" : "fns"}
              </span>
            </div>

            <div className="divide-y divide-white/8 bg-[#050507]/45">
              {group.items.map((item) => (
                <div
                  key={item.name}
                  className="grid grid-cols-1 gap-1.5 px-5 py-3 md:grid-cols-12 md:items-baseline md:gap-4"
                >
                  <div className="flex flex-wrap items-center gap-2 md:col-span-5">
                    <code className="font-mono text-xs font-semibold text-white break-all">
                      {item.signature}
                    </code>
                    {item.badge && (
                      <span className="rounded border border-white/20 bg-white/8 px-1.5 py-0.5 font-mono text-[10px] text-zinc-200">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-400 md:col-span-7">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>

      {/* Official std/ Modules */}
      {filteredModules.length > 0 && (
        <section aria-label="Official std modules" className="mt-8 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
            <h2 className="font-mono text-base font-semibold text-white">
              Official <code className="text-zinc-200">std/</code> Modules
            </h2>
            <span className="font-mono text-xs text-zinc-400">
              Pure Rot libraries included in the standard distribution
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {filteredModules.map((mod) => (
              <article
                key={mod.path}
                className="glass-panel flex flex-col overflow-hidden rounded-2xl"
              >
                <div className="border-b border-white/10 px-5 py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-mono text-sm font-semibold text-white">
                      {mod.path}
                    </h3>
                    <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                      {mod.title}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">{mod.description}</p>
                  <pre className="mt-2.5 overflow-x-auto rounded-lg border border-white/10 bg-[#050507]/70 px-3 py-1.5 font-mono text-[11px] text-zinc-200">
                    {mod.importLine}
                  </pre>
                </div>

                <div className="flex-1 divide-y divide-white/8 bg-[#050507]/45">
                  {mod.functions.map((fn) => (
                    <div key={fn.name} className="px-5 py-2.5">
                      <code className="block font-mono text-xs font-semibold text-white break-all">
                        {fn.signature}
                      </code>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        {fn.description}
                      </p>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {filteredGroups.length === 0 && filteredModules.length === 0 && (
        <div className="glass-panel mt-4 rounded-2xl px-6 py-10 text-center">
          <p className="font-mono text-sm text-zinc-300">
            No builtins or modules matched &ldquo;{query}&rdquo;.
          </p>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[11px] text-[#64748b]">
        <span>Rot v1.4.0 — Easy scripts + native systems compiler</span>
        <div className="flex items-center gap-4">
          <Link href="/" className="hover:text-[#cbd5e1]">
            Playground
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
            href="https://github.com/theneotic/rot/tree/main/std"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#cbd5e1]"
          >
            std/
          </a>
        </div>
      </footer>
    </div>
  );
}
