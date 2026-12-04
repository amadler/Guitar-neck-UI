import { MusicSelection } from './music-selection';
import { GuitarNote } from './guitarNote';
import { ExerciseResult } from '../../domain/state';

/** Dual selection state when both a scale and a chord are displayed. */
export interface ScaleChordState {
  scale: MusicSelection;
  chord: MusicSelection | null;
}

/**
 * Immutable snapshot of the complete fretboard rendering state at a point in time.
 * Replaces the mutable GuitarNote[] + separate signals pattern.
 *
 * notes is readonly GuitarNote[] — the array itself is immutable,
 * and each GuitarNote has readonly fields.
 */
export interface FretboardSnapshot {
  readonly notes: readonly GuitarNote[];
  readonly hasActiveResult: boolean;
  readonly currentSelection: MusicSelection | null;
  readonly scaleChordState: ScaleChordState | null;
  /** Exercise feedback result — present after exercise submission. */
  readonly exerciseResult?: ExerciseResult;
  /** Human-readable summary of exercise feedback (e.g. "7 znalezionych, 5 pominiętych"). */
  readonly summary?: string;
}