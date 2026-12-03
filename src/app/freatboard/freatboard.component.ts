import { Component, inject, output, computed } from '@angular/core';
import type { GuitarNote } from '../shared/model/guitarNote';
import { DomainService } from '../domain/domain.service';
import { FretboardStateService } from '../services/fretboard-state.service';
import { FretboardNoteQueryService } from '../services/fretboard-note-query.service';
import { FretboardDisplayService } from '../services/fretboard-display.service';
import { NgClass } from '@angular/common';
import { neckConfig } from 'guitar-neck-shared';
import { StringToggleComponent } from '../string-toggle/string-toggle.component';

@Component({
  selector: 'app-freatboard',
  templateUrl: './freatboard.component.html',
  imports: [NgClass, StringToggleComponent],
  styleUrls: ['./freatboard.component.scss']
})
export class FreatboardComponent {
  /** Display labels for each string index (0=high E, 5=low E). */
  static readonly STRING_LABELS = ['E (wysokie)', 'B', 'G', 'D', 'A', 'E (niskie)'];

  private domainService = inject(DomainService);
  private guitarNeckService = inject(FretboardStateService);
  private noteQueryService = inject(FretboardNoteQueryService);
  private displayService = inject(FretboardDisplayService);

  onNoteClicked$ = output<GuitarNote>();
  strings: string[] = [];
  frets: number[] = [];

  constructor() {
    this.strings = neckConfig.stringNotes;
    this.frets = Array.from({ length: neckConfig.numberOfFrets }, (_, i) => i + 1);
  }

  /** Returns the disambiguated display label for a string index. */
  getStringLabel(stringIndex: number): string {
    return FreatboardComponent.STRING_LABELS[stringIndex] ?? this.strings[stringIndex] ?? '';
  }

  /** Returns true when the fretboard has been initialized with a snapshot. */
  get hasSnapshot(): boolean {
    return this.guitarNeckService.currentSnapshot() !== null;
  }

  get fretRange() {
    return this.domainService.currentState().fretRange;
  }

  // -- Delegating properties: shield template from direct service access --

  get activeStrings(): boolean[] {
    return this.domainService.currentState().enabledStrings;
  }

  get showNoteLabels(): boolean {
    return this.displayService.showNoteLabels;
  }

  /** Whether the fretboard is in exercise selection mode. */
  exerciseMode = computed(() => this.domainService.currentState().exerciseMode);

  protected getMarkerCssClass(interval: string | undefined): string {
    return this.displayService.getMarkerCssClass(interval);
  }

  /** Returns the marker-role CSS class for a note at the given position, or empty string. */
  protected getRoleCssClass(stringIndex: number, fret: number): string {
    return this.displayService.getRoleCssClass(stringIndex, fret);
  }

  // -- End delegating properties --

  protected isNoteInRange(fret: number): boolean {
    return fret >= this.fretRange.min && fret <= this.fretRange.max;
  }

  protected isNoteOnFret(stringIndex: number, fret: number) {
    return this.noteQueryService.isNoteOnFret(stringIndex, fret);
  }

  /**
   * Returns true if a physical position exists at (stringIndex, fret)
   * and is within the current fret range.
   * Unlike isNoteOnFret(), this does NOT check note.visible — it works
   * even with an empty snapshot. Used in exercise mode.
   */
  protected isPhysicalPositionInRange(stringIndex: number, fret: number): boolean {
    if (stringIndex < 0 || stringIndex > 5) return false;
    if (fret < 0 || fret > 24) return false;
    // Check if the string is enabled
    if (!this.activeStrings[stringIndex]) return false;
    return fret >= this.fretRange.min && fret <= this.fretRange.max;
  }

  protected isNoteSelected(stringIndex: number, fret: number): boolean | undefined {
    const note = this.getNote(stringIndex, fret);
    return note ? note.selected : false;
  }

  /** Check if a position is in the exercise selectedNotes list. */
  protected isExerciseSelected(stringIndex: number, fret: number): boolean {
    const selected = this.domainService.currentState().selectedNotes ?? [];
    return selected.some(n => n.string === stringIndex + 1 && n.fret === fret);
  }

  /** Check if a position is a reference interval marker (not clickable). */
  protected isReferencePosition(stringIndex: number, fret: number): boolean {
    const task = this.domainService.currentState().exerciseTask;
    if (!task?.referencePositions) return false;
    return task.referencePositions.some(p => p.string === stringIndex + 1 && p.fret === fret);
  }

  getNoteInterval(stringIndex: number, fret: number): string | undefined {
    const note = this.getNote(stringIndex, fret);
    return note ? note.interval : undefined;
  }

  /**
   * Returns a tooltip for exercise feedback markers.
   * - feedback-correct: "{note} (poprawny)"
   * - feedback-incorrect: "{note} (błędny)"
   * - feedback-missing: "Pozycja (pominięty)"
   * - otherwise: empty string (no tooltip)
   */
  protected getFeedbackTooltip(stringIndex: number, fret: number): string {
    const interval = this.getNoteInterval(stringIndex, fret);
    if (!interval) return '';
    if (interval === 'feedback-correct') {
      const noteName = this.getNoteName(stringIndex, fret);
      return `${noteName} (poprawny)`;
    }
    if (interval === 'feedback-incorrect') {
      const noteName = this.getNoteName(stringIndex, fret);
      return `${noteName} (błędny)`;
    }
    if (interval === 'feedback-missing') {
      return 'Pozycja (pominięty)';
    }
    return '';
  }

  protected isMarkedFret(stringIndex: number, fret: number) {
    const markedFrets = neckConfig.markedFrets;
    return this.strings[stringIndex] === 'D' && markedFrets.includes(fret);
  }

  protected isMarkedTwelffeFret(stringIndex: number, fret: number) {
    const markedFrets = neckConfig.markedTwelffeFrets;
    return this.strings[stringIndex] === 'D' && markedFrets.includes(fret);
  }

  protected getNoteName(stringIndex: number, fret: number) {
    // In exercise mode, fall back to physical position if snapshot has no visible note
    if (this.exerciseMode()) {
      const physical = this.noteQueryService.getNoteAtPhysicalPosition(stringIndex, fret);
      if (physical) return physical.note;
    }
    return this.noteQueryService.getNoteName(stringIndex, fret);
  }

  protected fretNoteClicked(stringIndex: number, fret: number) {
    // Ignore clicks on reference interval markers
    if (this.isReferencePosition(stringIndex, fret)) return;

    // In exercise mode, use physical position (works even with empty snapshot)
    if (this.exerciseMode()) {
      const physicalNote = this.noteQueryService.getNoteAtPhysicalPosition(stringIndex, fret);
      if (!physicalNote) return;
      const isSelected = this.isExerciseSelected(stringIndex, fret);
      if (isSelected) {
        this.domainService.execute({
          type: 'deselect-note',
          string: stringIndex + 1,
          fret,
        });
      } else {
        this.domainService.execute({
          type: 'select-note',
          note: physicalNote.note,
          string: stringIndex + 1,
          fret,
        });
      }
      return;
    }

    // Normal mode: only clickable if note is visible in snapshot
    const note = this.noteQueryService.fretNoteClicked(stringIndex, fret);
    if (note) {
      this.onNoteClicked$.emit(note);
    }
  }

  protected getNote(stringIndex: number, fret: number) {
    return this.noteQueryService.getNote(stringIndex, fret);
  }

  /** Handle string toggle checkbox events from StringToggleComponent. */
  protected onStringToggled(event: { stringIndex: number; active: boolean }): void {
    const enabled = [...this.domainService.currentState().enabledStrings];
    if (event.stringIndex >= 0 && event.stringIndex < enabled.length) {
      enabled[event.stringIndex] = event.active;
    }
    this.domainService.execute({ type: 'set-view', enabledStrings: enabled });
  }
}