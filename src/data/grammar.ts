/**
 * Grammar by lesson: lessons 1–25 are JLPT N5, lessons 26–50 are N4, in the
 * order the classic beginner course teaches them. Every explanation, example
 * and dialogue here was written for this app.
 *
 * In Japanese text the part that shows the grammar point is wrapped in
 * [square brackets]; the brackets are stripped for display and speech.
 */
import { LESSONS_N5 } from "./grammarN5";
import { LESSONS_N4 } from "./grammarN4";

export { DEFAULT_CAST } from "./grammarBuild";

import type { GrammarLesson } from "./grammarBuild";
export type { Dialogue, DialogueLine, GrammarLesson, GrammarPoint, Sentence, Speaker } from "./grammarBuild";

export const GRAMMAR_LESSONS: GrammarLesson[] = [...LESSONS_N5, ...LESSONS_N4];
