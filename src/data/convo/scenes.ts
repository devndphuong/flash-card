/** All conversation scenes, lessons 1–25. */
import type { SceneDef } from "@/lib/convo/types";
import { SCENES_1_5 } from "./scenes1";
import { SCENES_6_10 } from "./scenes2";
import { SCENES_11_15 } from "./scenes3";
import { SCENES_16_20 } from "./scenes4";
import { SCENES_21_25 } from "./scenes5";

export const SCENES: SceneDef[] = [...SCENES_1_5, ...SCENES_6_10, ...SCENES_11_15, ...SCENES_16_20, ...SCENES_21_25];
