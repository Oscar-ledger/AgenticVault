import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Agent, ChainId } from "@/types";

function generateId(): string {
  return `agent_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

interface AgentsState {
  agents: Agent[];
  addAgent: (agent: Omit<Agent, "id" | "createdAt" | "updatedAt">) => Agent;
  updateAgent: (id: string, patch: Partial<Agent>) => void;
  removeAgent: (id: string) => void;
  getAgent: (id: string) => Agent | undefined;
  setPaused: (id: string, paused: boolean) => void;
  /** Replace all agents (e.g. after fetching from API). */
  setAgents: (agents: Agent[]) => void;
}

export const useAgentsStore = create<AgentsState>()(
  persist(
    (set, get) => ({
      agents: [],

      addAgent: (agent) => {
        const now = Date.now();
        const newAgent: Agent = {
          ...agent,
          id: generateId(),
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({
          agents: [...state.agents, newAgent],
        }));
        return newAgent;
      },

      updateAgent: (id, patch) => {
        const now = Date.now();
        set((state) => ({
          agents: state.agents.map((a) =>
            a.id === id ? { ...a, ...patch, updatedAt: now } : a
          ),
        }));
      },

      removeAgent: (id) => {
        set((state) => ({
          agents: state.agents.filter((a) => a.id !== id),
        }));
      },

      getAgent: (id) => get().agents.find((a) => a.id === id),

      setPaused: (id, paused) => {
        get().updateAgent(id, { paused });
      },

      setAgents: (agents) => set({ agents: [...agents] }),
    }),
    { name: "agenticvault-agents" }
  )
);
