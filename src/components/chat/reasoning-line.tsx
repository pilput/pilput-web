"use client";

import { useState } from "react";
import { BrainIcon, LoaderCircleIcon } from "lucide-react";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace";

interface ReasoningLineProps {
  text: string;
  /** True while the model is still thinking (before the answer starts). */
  running: boolean;
  /** Seconds spent thinking. */
  duration?: number;
}

/**
 * Collapsible "Thinking / Thought for Ns" row (shadcn AI Elements Reasoning,
 * built on Trace). Open while running unless the reader toggled it.
 */
export function ReasoningLine({ text, running, duration }: ReasoningLineProps) {
  const [open, setOpen] = useState<boolean | undefined>(undefined);

  return (
    <Trace className="py-1">
      <TraceCollapsible open={open ?? running} onOpenChange={setOpen}>
        <TraceCollapsibleTrigger>
          <TraceLine status={running ? "running" : undefined}>
            <TraceIcon>
              {running ? (
                <LoaderCircleIcon className="animate-spin" />
              ) : (
                <BrainIcon />
              )}
            </TraceIcon>
            <TraceTitle>{running ? "Thinking…" : "Thought"}</TraceTitle>
            {!running && duration !== undefined && (
              <TraceDescription>for {duration}s</TraceDescription>
            )}
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="max-h-80 overflow-y-auto text-xs whitespace-pre-wrap">
          {text}
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
