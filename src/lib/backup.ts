import type {
  AppSnapshot,
  DismissedPost,
  LikedPost,
} from "@/lib/state";
import { postSchema } from "@/lib/types";

/**
 * The backup file format, and the one parser that reads it.
 *
 * Free of server imports and of `"use client"`.
 *
 * Reading is deliberately forgiving: every field is validated on its own and
 * bad entries are dropped individually — one unreadable like must not cost
 * you the other 499.
 */

export const BACKUP_APP = "r34-browser";
export const BACKUP_VERSION = 2;

/** What an export carries: the state you built, not the caches that rebuild. */
export type BackupContent = Omit<AppSnapshot, "seen">;

export interface BackupEnvelope {
  app: typeof BACKUP_APP;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  data: BackupContent;
}

export interface NormalizedBackup {
  likes: LikedPost[];
  dismissed: DismissedPost[];
  seeds: string[];
  blocked: string[];
}

const FIELDS: (keyof NormalizedBackup)[] = ["likes", "dismissed", "seeds", "blocked"];

export function buildExport(
  content: BackupContent,
  now = new Date(),
): BackupEnvelope {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    data: {
      likes: content.likes,
      dismissed: content.dismissed,
      seeds: content.seeds,
      blocked: content.blocked,
    },
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function readTags(value: unknown): string[] {
  return asArray(value).filter((tag): tag is string => typeof tag === "string");
}

function readLike(entry: unknown, now: number): LikedPost[] {
  if (!isObject(entry) || !isFiniteNumber(entry.id)) return [];
  // A post that doesn't validate costs the like its picture, not its place.
  const post = postSchema.safeParse(entry.post);
  return [
    {
      id: entry.id,
      tags: readTags(entry.tags),
      score: isFiniteNumber(entry.score) ? entry.score : 0,
      rating: typeof entry.rating === "string" ? entry.rating : "",
      likedAt: isFiniteNumber(entry.likedAt) ? entry.likedAt : now,
      post: post.success ? post.data : undefined,
    },
  ];
}

function readDismissed(entry: unknown, now: number): DismissedPost[] {
  if (!isObject(entry) || !isFiniteNumber(entry.id)) return [];
  return [
    {
      id: entry.id,
      tags: readTags(entry.tags),
      dismissedAt: isFiniteNumber(entry.dismissedAt) ? entry.dismissedAt : now,
    },
  ];
}

/**
 * Reads the `data` of a backup envelope. Null means the input isn't marked as
 * this app's backup or names no field an import restores, which is how a caller
 * tells "a backup of an empty store" from "some unrelated JSON".
 */
export function normalizeBackup(input: unknown): NormalizedBackup | null {
  // An import replaces everything, so a file from elsewhere must not pass.
  // `version` can't tell formats apart: the old build already used 1 to 3.
  if (!isObject(input) || input.app !== BACKUP_APP || !isObject(input.data)) {
    return null;
  }

  const { data } = input;
  if (!FIELDS.some((field) => data[field] !== undefined)) return null;

  const now = Date.now();
  return {
    likes: asArray(data.likes).flatMap((entry) => readLike(entry, now)),
    dismissed: asArray(data.dismissed).flatMap((entry) =>
      readDismissed(entry, now),
    ),
    seeds: readTags(data.seeds),
    blocked: readTags(data.blocked),
  };
}
