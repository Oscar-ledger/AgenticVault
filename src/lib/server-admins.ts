/**
 * Admin list for role-based access. Stored in .data/admins.json.
 * Empty or missing file = all authenticated users are admin (backward compatible).
 */
import { readJsonFile, writeJsonFile } from "@/lib/persistence";

const FILE = "admins.json";

let cache: string[] | null = null;

function load(): string[] {
  if (cache) return cache;
  const data = readJsonFile<string[]>(FILE);
  const raw = Array.isArray(data) ? data : [];
  cache = raw.map((a) => (typeof a === "string" ? a.toLowerCase().trim() : "")).filter(Boolean);
  return cache;
}

function persist(addresses: string[]): void {
  cache = addresses;
  writeJsonFile(FILE, addresses);
}

/** Returns current admin addresses (lowercase). */
export function getAdminAddresses(): string[] {
  return [...load()];
}

/** True if address is in the admin list (case-insensitive). */
export function isAdmin(address: string | undefined): boolean {
  if (!address || typeof address !== "string") return false;
  const list = load();
  if (list.length === 0) return true; // backward compat: no list = everyone is admin
  return list.includes(address.toLowerCase().trim());
}

/** Set the admin list (overwrites). Use from Settings or bootstrap. */
export function setAdmins(addresses: string[]): void {
  const normalized = [...new Set(addresses.map((a) => a.toLowerCase().trim()).filter(Boolean))];
  persist(normalized);
}
