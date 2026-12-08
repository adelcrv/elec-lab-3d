import { TP_PRESETS, getAllTpPresets } from '../workshop/tpPresets.js';

/**
 * Single Unified Curriculum Manifest derived directly from TP_PRESETS.
 * Supports unlimited curriculum entries without hardcoded `/6` caps.
 */
export function buildCurriculumSections() {
  return getAllTpPresets().map((tp) => ({
    id: tp.id,
    tpCode: tp.code,
    parallelId: tp.parallelId,
    title: tp.titleAr,
    sub: tp.subAr ?? tp.goalAr,
    labReady: Boolean(tp.labReady),
    ready: tp.ready !== false
  }));
}

export const CURRICULUM_MANIFEST = buildCurriculumSections();

export function getCurriculumCount() {
  return CURRICULUM_MANIFEST.length;
}

export function getCurriculumExercise(id) {
  return CURRICULUM_MANIFEST.find((item) => item.id === Number(id)) ?? null;
}

export function registerExercisePreset(preset) {
  if (!preset || preset.id == null) return null;
  TP_PRESETS[Number(preset.id)] = preset;
  CURRICULUM_MANIFEST.length = 0;
  CURRICULUM_MANIFEST.push(...buildCurriculumSections());
  return getCurriculumExercise(preset.id);
}
