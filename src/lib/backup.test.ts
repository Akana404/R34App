import { describe, expect, it } from "vitest";
import {
  BACKUP_APP,
  BACKUP_VERSION,
  buildExport,
  normalizeBackup,
} from "@/lib/backup";
import type { Post } from "@/lib/types";

function post(id: number): Post {
  return {
    id,
    preview_url: "p",
    sample_url: "s",
    file_url: "f",
    width: 1,
    height: 1,
    sample_width: 1,
    sample_height: 1,
    rating: "safe",
    score: 0,
    tags: "a b",
    owner: "o",
    change: 0,
    comment_count: 0,
  };
}

const like = (id: number) => ({
  id,
  tags: ["a"],
  score: 3,
  rating: "safe",
  likedAt: 5,
  post: post(id),
});

describe("buildExport", () => {
  it("wraps the content in a versioned envelope without the caches", () => {
    const content = { likes: [like(1)], dismissed: [], seeds: ["s"], blocked: ["b"] };
    // Extra fields a caller hands over must not leak into the file.
    const envelope = buildExport(
      { ...content, seen: [1, 2] } as typeof content,
      new Date("2026-09-17T10:00:00Z"),
    );

    expect(envelope).toEqual({
      app: BACKUP_APP,
      version: BACKUP_VERSION,
      exportedAt: "2026-09-17T10:00:00.000Z",
      data: content,
    });
  });
});

describe("normalizeBackup", () => {
  it("reads back what buildExport wrote", () => {
    const content = {
      likes: [like(1)],
      dismissed: [{ id: 2, tags: ["x"], dismissedAt: 6 }],
      seeds: ["s"],
      blocked: ["b"],
    };
    const result = normalizeBackup(
      JSON.parse(JSON.stringify(buildExport(content))),
    );

    expect(result).toEqual(content);
  });

  it("drops broken entries one at a time, and an invalid post without its like", () => {
    const result = normalizeBackup({
      app: BACKUP_APP,
      data: {
        likes: [{ id: 1, post: post(1) }, { id: "nope" }, null, { id: 3, post: { id: 3 } }],
        dismissed: [{ tags: [] }, { id: 4 }],
        seeds: ["ok", 5],
      },
    });

    expect(result?.likes.map((entry) => entry.id)).toEqual([1, 3]);
    expect(result?.likes[0].post).toEqual(post(1));
    expect(result?.likes[1].post).toBeUndefined();
    expect(result?.dismissed.map((entry) => entry.id)).toEqual([4]);
    expect(result?.seeds).toEqual(["ok"]);
  });

  it("returns null for input that names no field at all", () => {
    expect(normalizeBackup({ hello: "world" })).toBeNull();
    expect(normalizeBackup([1, 2])).toBeNull();
    expect(normalizeBackup("text")).toBeNull();
  });

  it("accepts an empty backup but not a file carrying only caches", () => {
    const empty = { likes: [], dismissed: [], seeds: [], blocked: [] };
    expect(normalizeBackup(buildExport(empty))).toEqual(empty);

    expect(normalizeBackup({ app: BACKUP_APP, data: { seen: [1] } })).toBeNull();
  });

  it("refuses an envelope that isn't marked as this app's", () => {
    const { app, ...unmarked } = buildExport({
      likes: [like(1)],
      dismissed: [],
      seeds: [],
      blocked: [],
    });
    expect(normalizeBackup({ ...unmarked, app })).not.toBeNull();
    expect(normalizeBackup(unmarked)).toBeNull();
    expect(normalizeBackup({ ...unmarked, app: "something-else" })).toBeNull();
  });

  it("refuses a raw localStorage dump", () => {
    expect(normalizeBackup({ "forYou:likes": "[]" })).toBeNull();
  });
});
