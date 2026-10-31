/**
 * DEMO-ONLY persistence layer.
 *
 * A single JSON file under `.data/` acts as the database while the app
 * runs without Supabase credentials. It is replaced entirely by the
 * Supabase schema + RLS policies in `supabase/migrations/` once official
 * credentials are configured. It is NOT a production data store.
 */
import "server-only";
import fs from "fs";
import path from "path";
import { buildSeed, DemoDB } from "./seed";

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "demo-db.json");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

function load(): DemoDB {
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    return JSON.parse(raw) as DemoDB;
  } catch {
    const seed = buildSeed();
    save(seed);
    return seed;
  }
}

function save(db: DemoDB) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

/** Runs a set of mutations atomically (single process demo semantics). */
export function withDB<T>(fn: (db: DemoDB) => T): T {
  const db = load();
  const result = fn(db);
  save(db);
  return result;
}

/** Read-only access. */
export function getDB(): DemoDB {
  return load();
}

export function uploadsDir(): string {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  return UPLOADS_DIR;
}

export function isDemoMode(): boolean {
  return !process.env.NEXT_PUBLIC_SUPABASE_URL;
}
