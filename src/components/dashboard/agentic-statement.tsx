"use client";

import { useEffect, useState } from "react";
import { Loader2, Quote } from "lucide-react";

export function AgenticStatement() {
  const [status, setStatus] = useState<"loading" | "done" | "empty">("loading");
  const [statement, setStatement] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    fetch("/api/statement")
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const text = data.statement ?? null;
        setStatement(text);
        setStatus(text ? "done" : "empty");
      })
      .catch(() => {
        if (!cancelled) setStatus("empty");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "loading") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border bg-card/50 px-4 py-3 text-muted-foreground">
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
        <span>Loading agentic statement…</span>
      </div>
    );
  }

  if (status === "empty") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-dashed border-border bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
        <Quote className="h-4 w-4 shrink-0 opacity-60" />
        <span>No agentic statement set yet. Set one in Settings so everyone can see it.</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-3">
      <Quote className="h-4 w-4 shrink-0 text-primary/80" />
      <p className="text-sm font-medium text-foreground">{statement}</p>
    </div>
  );
}
