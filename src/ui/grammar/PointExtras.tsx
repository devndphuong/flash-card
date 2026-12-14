"use client";
import React, { useMemo, useState } from "react";
import { AlertTriangle, Dumbbell, RefreshCw, Shuffle, Volume2 } from "lucide-react";
import { GRAMMAR_NOTES } from "@/data/grammarNotes";
import type { GrammarPoint } from "@/data/grammar";
import { hasExamples, pointExamples } from "@/lib/convo/engine";
import { formTable } from "@/lib/convo/forms";
import { pointDrill } from "@/lib/convo/practice";
import { annotate } from "@/lib/convo/ruby";
import { sayText } from "@/lib/grammar";
import { canSpeak, speakJapanese, speakLines } from "@/lib/speech";
import { Button, Panel, Segmented, cx } from "../common/ui";
import { ExerciseSession } from "./PracticeView";
import { Avatar, MarkedText, RubyText, Toggle } from "./shared";

type Section = "examples" | "table" | "notes" | "drill";

/** More about one grammar point: new example dialogues, conjugation, pitfalls and a quick drill. */
const PointExtras: React.FC<{ point: GrammarPoint }> = ({ point }) => {
  const table = useMemo(() => formTable(point.id, point.lesson), [point.id, point.lesson]);
  const note = GRAMMAR_NOTES[point.id];
  const examplesOk = point.lesson <= 25 && hasExamples(point.id);
  const sections = (
    [
      examplesOk && { value: "examples" as const, label: "Ví dụ mới" },
      table.length > 0 && { value: "table" as const, label: "Bảng chia" },
      note && { value: "notes" as const, label: "Dễ nhầm · lỗi sai" },
      examplesOk && { value: "drill" as const, label: "Luyện nhanh" },
    ] as const
  ).filter((s): s is { value: Section; label: string } => !!s);
  const [section, setSection] = useState<Section | null>(null);
  const [seed, setSeed] = useState(1);
  const [furigana, setFurigana] = useState(true);
  if (sections.length === 0) return null;
  const current = section && sections.some((s) => s.value === section) ? section : sections[0].value;

  return (
    <Panel className="space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented label="Học sâu mẫu này" value={current} onChange={setSection} options={sections} />
        <Toggle on={furigana} onChange={setFurigana} title="Hiện cách đọc trên chữ Hán">
          <span className="font-jp text-[11px] leading-none">あ</span> Furigana
        </Toggle>
      </div>
      <div key={`${current}-${point.id}`} className="animate-fade-in">
        {current === "examples" && <Examples point={point} seed={seed} furigana={furigana} onMore={() => setSeed((s) => s + 1)} />}
        {current === "table" && <FormTables table={table} furigana={furigana} />}
        {current === "notes" && note && <Notes note={note} />}
        {current === "drill" && <Drill point={point} seed={seed} furigana={furigana} onMore={() => setSeed((s) => s + 1)} />}
      </div>
    </Panel>
  );
};

const Examples: React.FC<{ point: GrammarPoint; seed: number; furigana: boolean; onMore: () => void }> = ({ point, seed, furigana, onMore }) => {
  const examples = useMemo(() => pointExamples(point.id, seed, 3), [point.id, seed]);
  const speech = canSpeak();
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Hội thoại ngắn mới, chỉ dùng từ đến bài {point.lesson}. Bấm “Ví dụ khác” để có câu mới.</p>
      {examples.map((ex, k) => (
        <div key={k} className="space-y-1.5 rounded-2xl border border-line p-3">
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className="font-semibold">{ex.title}</span>
            {speech && (
              <button
                type="button"
                onClick={() => speakLines(ex.lines.map((l) => ({ text: sayText(l.ja), who: l.who })))}
                className="ml-auto inline-flex items-center gap-1 rounded-full px-2 py-1 font-medium text-brand hover:bg-brand-soft cursor-pointer"
              >
                <Volume2 className="size-3.5" /> Nghe
              </button>
            )}
          </div>
          {ex.lines.map((l, i) => (
            <div key={i} className={cx("flex items-start gap-2", l.who === "B" && "flex-row-reverse text-right")}>
              <Avatar who={l.who} name={l.name} className="size-7 text-xs" />
              <p className={cx("min-w-0 rounded-2xl px-3 py-1.5", l.who === "A" ? "rounded-tl-sm bg-orange-500/10" : "rounded-tr-sm bg-sky-500/10")}>
                <span className="block font-card text-lg leading-loose">
                  <MarkedText source={l.ja} furigana={furigana} />
                </span>
                <span className="block text-xs text-muted">{l.vi}</span>
              </p>
            </div>
          ))}
        </div>
      ))}
      <Button size="sm" tone="secondary" onClick={onMore}>
        <RefreshCw className="size-4" /> Ví dụ khác
      </Button>
    </div>
  );
};

const FormTables: React.FC<{ table: ReturnType<typeof formTable>; furigana: boolean }> = ({ table, furigana }) => {
  const speech = canSpeak();
  return (
    <div className="space-y-4">
      {table.map(({ rows }, t) => (
        <div key={t} className="overflow-x-auto">
          <table className="w-full min-w-[22rem] text-left text-sm">
            <thead className="text-xs text-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-2 font-medium">Nhóm</th>
                <th className="py-2 pr-2 font-medium">Dạng gốc</th>
                <th className="py-2 pr-2 font-medium">Chia thành</th>
                <th className="py-2 font-medium">Nghĩa</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.word.id} className="border-b border-line/60 last:border-0">
                  <td className="py-2 pr-2 text-xs text-muted">{r.group}</td>
                  <td className="py-2 pr-2 font-card text-base">
                    <RubyText source={r.from} furigana={furigana} />
                  </td>
                  <td className="py-2 pr-2 font-card text-base font-semibold text-brand">
                    {speech ? (
                      <button type="button" onClick={() => speakJapanese(r.reading)} className="inline-flex items-center gap-1 cursor-pointer hover:underline">
                        <RubyText source={r.to} furigana={furigana} />
                        <Volume2 className="size-3.5 shrink-0 opacity-60" />
                      </button>
                    ) : (
                      <RubyText source={r.to} furigana={furigana} />
                    )}
                  </td>
                  <td className="py-2 text-muted">{r.word.vi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      <p className="text-xs text-muted">
        Ví dụ lấy từ từ vựng các bài đã học. Động từ nhóm 3 bất quy tắc: <RubyText source={annotate("来る", "くる")} furigana={furigana} />, する.
      </p>
    </div>
  );
};

const Notes: React.FC<{ note: NonNullable<(typeof GRAMMAR_NOTES)[string]> }> = ({ note }) => (
  <div className="space-y-4">
    {note.confuse && note.confuse.length > 0 && (
      <section className="space-y-2">
        <h4 className="flex items-center gap-2 text-sm font-semibold">
          <Shuffle className="size-4 text-brand" /> Dễ nhầm với
        </h4>
        {note.confuse.map((c, i) => (
          <div key={i} className="rounded-xl bg-surface-2 px-3 py-2 text-sm">
            <span className="font-jp font-semibold">{c.with}</span>
            <span className="block text-muted">{c.tip}</span>
          </div>
        ))}
      </section>
    )}
    {note.mistakes && note.mistakes.length > 0 && (
      <section className="space-y-2">
        <h4 className="flex items-center gap-2 text-sm font-semibold">
          <AlertTriangle className="size-4 text-warn" /> Lỗi hay gặp
        </h4>
        {note.mistakes.map((m, i) => (
          <div key={i} className="rounded-xl border border-line px-3 py-2 text-sm">
            <p className="font-jp">
              <span className="mr-1 font-bold text-bad">✗</span>
              <span className="text-bad line-through decoration-bad/50">{m.wrong}</span>
            </p>
            <p className="font-jp">
              <span className="mr-1 font-bold text-good">✓</span>
              {m.right}
            </p>
            <p className="mt-1 text-muted">{m.why}</p>
          </div>
        ))}
      </section>
    )}
  </div>
);

const Drill: React.FC<{ point: GrammarPoint; seed: number; furigana: boolean; onMore: () => void }> = ({ point, seed, furigana, onMore }) => {
  const exercises = useMemo(() => pointDrill(point.id, seed), [point.id, seed]);
  if (exercises.length === 0) return <p className="text-sm text-muted">Chưa đủ câu để luyện mẫu này.</p>;
  return (
    <div className="space-y-3">
      <p className="flex items-center gap-2 text-sm text-muted">
        <Dumbbell className="size-4" /> {exercises.length} câu mới dùng mẫu {point.pattern}.
      </p>
      <ExerciseSession key={seed} exercises={exercises} furigana={furigana} onNewSet={onMore} newSetLabel="Luyện bộ khác" />
    </div>
  );
};

export default PointExtras;

