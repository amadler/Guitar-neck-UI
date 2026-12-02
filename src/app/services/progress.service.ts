import { Injectable, inject } from '@angular/core';
import { Observable, map, catchError, of } from 'rxjs';
import { ProgressApiService, LessonProgress, ExerciseResult } from './progress-api.service';

@Injectable({ providedIn: 'root' })
export class ProgressService {
  private api = inject(ProgressApiService);

  getAllProgress(): Observable<LessonProgress[]> {
    return this.api.getProgress().pipe(map(res => res.progress));
  }

  getLessonProgress(lessonId: string): Observable<LessonProgress | null> {
    return this.api.getLessonProgress(lessonId).pipe(
      map(res => res.progress),
      catchError(() => of(null))
    );
  }

  updateProgress(
    lessonId: string,
    data: { status?: string; currentStep?: number; data?: Record<string, unknown> },
  ): Observable<void> {
    return this.api.updateLessonProgress(lessonId, data);
  }

  saveExerciseResult(
    lessonId: string,
    exerciseId: string,
    result: Record<string, unknown>,
  ): Observable<void> {
    return this.api.saveExerciseResult(lessonId, exerciseId, result);
  }

  getExerciseHistory(limit = 50): Observable<ExerciseResult[]> {
    return this.api.getExerciseHistory(limit).pipe(map(res => res.history));
  }
}