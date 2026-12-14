import { describe, expect, it } from "vitest";
import { addNewConvo, allConvos, emptyConvoStore, isSaved, normalizeConvoStore, toggleSaved, MAX_RECENT } from "./store";

describe("convo store", () => {
  it("makes a new conversation every time and keeps the history bounded", () => {
    let store = emptyConvoStore();
    const texts = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const r = addNewConvo(store, [4, 5], 1_700_000_000_000 + i * 1000);
      expect(r.convo).not.toBeNull();
      texts.add(r.convo!.lines.map((l) => l.ja).join("\n"));
      store = r.store;
    }
    expect(texts.size).toBe(60);
    expect(store.recent.length).toBe(MAX_RECENT);
    expect(store.fingerprints.length).toBe(60);
    expect(store.recent[0].lessons).toEqual([4, 5]);
  });

  it("saves, unsaves and survives a round trip through JSON", () => {
    const { store, convo } = addNewConvo(emptyConvoStore(), [10], 5);
    const saved = toggleSaved(store, convo!);
    expect(isSaved(saved, convo!.id)).toBe(true);
    const back = normalizeConvoStore(JSON.parse(JSON.stringify(saved)));
    expect(back).toEqual(saved);
    expect(allConvos(back).length).toBe(1);
    expect(isSaved(toggleSaved(back, convo!), convo!.id)).toBe(false);
  });

  it("drops broken data", () => {
    expect(normalizeConvoStore(null)).toEqual(emptyConvoStore());
    const s = normalizeConvoStore({ recent: [{ id: "x" }, 3], saved: "no", length: "huge", theme: "space", seed: -4, fingerprints: [1, "a"] });
    expect(s.recent).toEqual([]);
    expect(s.saved).toEqual([]);
    expect(s.length).toBe("medium");
    expect(s.theme).toBe("all");
    expect(s.seed).toBe(1);
    expect(s.fingerprints).toEqual(["a"]);
  });

  it("returns the store unchanged for lessons without scenes", () => {
    const store = emptyConvoStore();
    expect(addNewConvo(store, [40]).convo).toBeNull();
  });
});
