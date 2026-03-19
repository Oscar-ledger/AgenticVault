"use client";

import Link from "next/link";
import { useAgentsStore } from "@/stores/agents";
import { formatShortAddress } from "@/lib/utils";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bot, Plus } from "lucide-react";

export function AgentCards() {
  const agents = useAgentsStore((s) => s.agents);
  const activeCount = agents.filter((a) => !a.paused).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">
          Active agents
        </span>
        <span className="text-2xl font-semibold text-foreground">
          {activeCount}
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {agents.slice(0, 4).map((agent) => (
          <Card key={agent.id} className="border-border bg-card/50">
            <CardHeader className="pb-1">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{agent.name}</span>
                {agent.paused && (
                  <span className="text-xs text-amber-400">Paused</span>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="text-xs text-muted-foreground font-mono">
                {formatShortAddress(agent.walletAddress)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {agent.allowedChains.join(", ")}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Button variant="outline" size="sm" className="w-full" asChild>
        <Link href="/agents">
          <Plus className="mr-2 h-4 w-4" />
          Manage agents
        </Link>
      </Button>
    </div>
  );
}
