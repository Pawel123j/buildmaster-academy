"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Cpu, HelpCircle, ShieldCheck } from "lucide-react";
import biosSupportData from "@/data/biosSupport.json";
import compatibilityData from "@/data/compatibility.json";
import type { BiosSupportData, CompatibilityData, RamType } from "@/types/buildmaster";
import { biosStatus, biosStatusLabel, cpusForSocket } from "@/lib/biosSupport";
import {
  boardSummary,
  boardsForSocket,
  hasRamMismatch,
  selectionMessage
} from "@/lib/compatibility";
import { cn } from "@/lib/utils";
import { SectionHeader } from "./SectionHeader";

const data = compatibilityData as CompatibilityData;
const biosData = biosSupportData as BiosSupportData;

export function CompatibilityChecker() {
  const [socket, setSocket] = useState(data.sockets[0] ?? "AM5");
  const [ramType, setRamType] = useState<RamType>(data.ramTypes[0] ?? "DDR4");
  const socketCpus = useMemo(() => cpusForSocket(biosData, socket), [socket]);
  const [cpuId, setCpuId] = useState(socketCpus[0]?.id ?? "");
  const cpu = socketCpus.find((item) => item.id === cpuId) ?? socketCpus[0];

  const socketBoards = useMemo(() => boardsForSocket(data, socket), [socket]);
  const hasWarning = useMemo(() => hasRamMismatch(data, socket, ramType), [ramType, socket]);

  return (
    <section id="checker" className="border-b border-white/10 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Compatibility checker"
          title="Match the platform before buying"
          description="Filter this example catalog by CPU socket and RAM generation, then pick a CPU to see the minimum BIOS where the manufacturer list confirms it."
        />

        <div className="mt-10 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="rounded-lg border border-white/10 bg-white/[0.045] p-5 shadow-panel">
            <div className="flex items-center gap-3">
              <Cpu className="size-5 text-mint" aria-hidden="true" />
              <h3 className="text-xl font-bold text-white">Selections</h3>
            </div>

            <div className="mt-6 space-y-6">
              <fieldset>
                <legend className="text-sm font-semibold text-slate-300">CPU socket</legend>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {data.sockets.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setSocket(item);
                        setCpuId(cpusForSocket(biosData, item)[0]?.id ?? "");
                      }}
                      className={cn(
                        "rounded-lg border px-3 py-3 text-sm font-bold transition",
                        socket === item
                          ? "border-plasma bg-plasma/18 text-white"
                          : "border-white/10 bg-white/6 text-slate-300 hover:border-plasma/45 hover:text-white"
                      )}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-sm font-semibold text-slate-300">RAM type</legend>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {data.ramTypes.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setRamType(item)}
                      className={cn(
                        "rounded-lg border px-3 py-3 text-sm font-bold transition",
                        ramType === item
                          ? "border-mint bg-mint/14 text-white"
                          : "border-white/10 bg-white/6 text-slate-300 hover:border-mint/45 hover:text-white"
                      )}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </fieldset>

              {socketCpus.length > 0 ? (
                <fieldset>
                  <legend className="text-sm font-semibold text-slate-300">CPU (BIOS check)</legend>
                  <div className="mt-3 grid gap-2">
                    {socketCpus.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setCpuId(item.id)}
                        aria-pressed={cpu?.id === item.id}
                        className={cn(
                          "rounded-lg border px-3 py-2.5 text-left text-sm font-bold transition",
                          cpu?.id === item.id
                            ? "border-plasma bg-plasma/18 text-white"
                            : "border-white/10 bg-white/6 text-slate-300 hover:border-plasma/45 hover:text-white"
                        )}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ) : null}
            </div>

            <div
              className={cn(
                "mt-6 rounded-lg border p-4",
                hasWarning ? "border-warning/40 bg-warning/10" : "border-mint/30 bg-mint/10"
              )}
            >
              <div className="flex gap-3">
                {hasWarning ? (
                  <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="mt-0.5 size-5 shrink-0 text-mint" aria-hidden="true" />
                )}
                <p className="text-sm leading-6 text-slate-200">
                  {selectionMessage(data, socket, ramType)}
                </p>
              </div>
            </div>
          </div>

          <div>
            <p className="mb-4 text-sm leading-6 text-slate-300">Checked: socket, RAM generation and, for a few CPU–board pairs, the minimum BIOS from the manufacturer&apos;s official CPU support list (checked {biosData.checkedOn}). Not checked: BIOS for pairs without confirmed data, RAM QVL/capacity, case and cooler clearance, power supply wattage/connectors, GPU fit or storage lanes. Confirm exact models against manufacturer documentation before purchase.</p>
          <div className="grid gap-4 md:grid-cols-2">
            {socketBoards.map((board) => {
              const isCompatible = board.ramType === ramType;
              return (
                <article
                  key={board.id}
                  className={cn(
                    "rounded-lg border bg-white/[0.045] p-5 transition hover:-translate-y-1 hover:bg-white/8",
                    isCompatible ? "border-mint/35" : "border-warning/35"
                  )}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                        {board.chipset} / {board.formFactor}
                      </p>
                      <h3 className="mt-2 text-lg font-bold text-white">{board.name}</h3>
                    </div>
                    <span
                      className={cn(
                        "rounded-lg border px-2.5 py-1 text-xs font-bold",
                        isCompatible ? "border-mint/35 bg-mint/10 text-mint" : "border-warning/35 bg-warning/10 text-warning"
                      )}
                    >
                      {board.ramType}
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-slate-300">{board.notes}</p>
                  <p className={cn("mt-4 text-sm font-semibold", isCompatible ? "text-mint" : "text-warning")}>
                    {boardSummary(board, ramType)}
                  </p>
                  {cpu ? <BiosLine status={biosStatus(biosData, cpu, board)} cpuName={cpu.name} /> : null}
                </article>
              );
            })}
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BiosLine({ status, cpuName }: { status: ReturnType<typeof biosStatus>; cpuName: string }) {
  const tone =
    status.kind === "ready" ? "text-mint" : status.kind === "update" ? "text-warning" : "text-slate-400";
  const Icon = status.kind === "ready" ? ShieldCheck : status.kind === "update" ? AlertTriangle : HelpCircle;
  return (
    <div className="mt-3 border-t border-white/10 pt-3" data-bios-status={status.kind}>
      <p className={cn("flex items-start gap-2 text-sm font-semibold", tone)}>
        <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          {cpuName}: {biosStatusLabel(status)}
        </span>
      </p>
      {status.kind === "update" ? (
        <p className="mt-1 text-xs leading-5 text-slate-400">
          A board still on a BIOS older than {status.minBios} (the earliest listed is {status.baselineBios}) will not
          boot this CPU until the BIOS is updated, e.g. with BIOS Flashback or a CPU that is already supported.
        </p>
      ) : null}
      {status.kind === "unknown" ? (
        <p className="mt-1 text-xs leading-5 text-slate-400">
          Not in this dataset. Check the board&apos;s official CPU support list before buying.
        </p>
      ) : (
        <ul className="mt-1 space-y-1 text-xs">
          {status.sources.map((source) => (
            <li key={source.url}>
              <a className="text-plasma underline underline-offset-2" href={source.url} target="_blank" rel="noreferrer">
                {source.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
