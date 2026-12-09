import { Component, computed, ViewChild, ChangeDetectionStrategy, inject, OnInit, AfterViewInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { DomainService } from '../domain/domain.service';
import { DomainCommand } from '../domain/commands';
import { GuitarNeckComponent } from '../guitar-neck/guitar-neck.component';
import { RangeToolbarComponent } from '../range-toolbar/range-toolbar.component';
import { FooterComponent } from '../footer/footer.component';
import { LegendComponent } from '../legend/legend.component';
import { PatternDisplayComponent } from '../pattern-display/pattern-display.component';
import { MetronomeComponent } from '../metronome/metronome.component';
import { RelationshipStripComponent } from '../relationship-strip/relationship-strip.component';
import { ToolboxBuilderComponent } from '../toolbox/toolbox-builder.component';
import { ChatComponent } from '../chat/chat.component';
import { HeaderComponent } from '../header/header.component';
import { ChatService } from '../chat/services/chat.service';
import { FreeChatService } from '../chat/services/free-chat.service';
import { LessonChatService } from '../chat/services/lesson-chat.service';
import { LessonRegistryService } from '../services/lesson-registry.service';
import { FretboardStateService } from '../services/fretboard-state.service';

export type DisplayMode = 'legend' | 'relationship' | null;

@Component({
  selector: 'app-app-page',
  imports: [
    GuitarNeckComponent,
    RangeToolbarComponent,
    HeaderComponent,
    FooterComponent,
    LegendComponent,
    PatternDisplayComponent,
    MetronomeComponent,
    RelationshipStripComponent,
    ToolboxBuilderComponent,
    ChatComponent,
  ],
  templateUrl: './app-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './app-page.component.scss'
})
export class AppPageComponent implements OnInit, AfterViewInit {
  private domainService = inject(DomainService);
  private route = inject(ActivatedRoute);
  private chatService = inject(ChatService);
  private freeChatService = inject(FreeChatService);
  private lessonChatService = inject(LessonChatService);
  private lessonRegistry = inject(LessonRegistryService);
  private guitarNeckService = inject(FretboardStateService);

  @ViewChild(ToolboxBuilderComponent) toolbox?: ToolboxBuilderComponent;

  /** Whether AI chat mode is active — metronome hides, chat gets fixed width. */
  aiMode = computed(() => this.domainService.currentState().aiModeEnabled);

  /**
   * Controls which overlay is shown: legend (for Show) or relationship strip (for Compare).
   * Read from DomainState.displayMode — set by DomainService handlers for both Toolbox and AI paths.
   */
  displayMode = computed<DisplayMode>(() => this.domainService.currentState().displayMode);

  /** Whether the Range toolbar should be disabled (e.g. in Shape/positions mode or during exercise). */
  rangeDisabled = computed(() =>
    this.domainService.currentState().mode === 'positions' ||
    this.domainService.currentState().exerciseMode
  );

  /** Whether the fretboard is in exercise selection mode. */
  exerciseMode = computed(() => this.domainService.currentState().exerciseMode);

  /** Exercise feedback summary text from the current snapshot (e.g. "7 znalezionych, 5 pominiętych"). */
  exerciseSummary = computed(() => this.guitarNeckService.currentSnapshot()?.summary ?? '');

  /** Whether exercise feedback is currently displayed on the fretboard. */
  hasExerciseFeedback = computed(() => !!this.guitarNeckService.currentSnapshot()?.exerciseResult);

  async ngOnInit(): Promise<void> {
    const lessonId = this.route.snapshot.queryParamMap.get('lesson');
    if (lessonId) {
      const lesson = this.lessonRegistry.getLesson(lessonId);
      if (lesson) {
        // Enable AI mode
        this.domainService.execute({ type: 'set-ai-mode', enabled: true });

        // Set LessonChatService as the active service
        this.chatService.setActiveService(this.lessonChatService);

        // Try to restore a previous session for this lesson
        const restored = await this.lessonChatService.tryRestoreSession(lessonId);
        if (!restored) {
          // No saved state — start a fresh lesson
          await this.lessonChatService.startLesson(lessonId);
        }
      }
    }
  }

  ngAfterViewInit(): void {
    const action = this.route.snapshot.queryParamMap.get('action');
    const lesson = this.route.snapshot.queryParamMap.get('lesson');
    if (!action && !lesson) {
      this.chatService.setActiveService(null);
      return;
    }

    switch (action) {
      case 'show-pattern':
        if (!this.toolbox) break;
        this.chatService.setActiveService(null);
        this.toolbox.setIntent('show');
        this.toolbox.setShowKind('scale');
        this.toolbox.submit();
        break;
      case 'show-intervals':
        if (!this.toolbox) break;
        this.chatService.setActiveService(null);
        this.toolbox.setIntent('show');
        this.toolbox.setShowKind('interval');
        this.toolbox.submit();
        break;
      case 'compare':
        if (!this.toolbox) break;
        this.chatService.setActiveService(null);
        this.toolbox.setIntent('compare');
        this.toolbox.submit();
        break;
      case 'ai-mode':
        this.domainService.execute({ type: 'set-ai-mode', enabled: true });
        this.chatService.setActiveService(this.freeChatService);
        // Start or resume Free Chat (restore saved state or create new thread)
        void this.freeChatService.startOrResume();
        break;
    }
  }

  onRangeChange(range: { minFret: number; maxFret: number }): void {
    this.domainService.execute({ type: 'set-view', fretRange: { min: range.minFret, max: range.maxFret } });
  }

  /**
   * Handle DomainCommand from Toolbox (or any client).
   * Delegates to DomainService — displayMode and rangeDisabled are now computed from state.
   */
  onToolboxEvent(command: DomainCommand): void {
    this.domainService.execute(command);
  }

  /** Clear exercise feedback and return to the chat view. */
  continueAfterExercise(): void {
    this.domainService.execute({ type: 'clear-view' });
  }

  /** Retry the last exercise with the same parameters. */
  retryExercise(): void {
    const lastCmd = this.domainService.currentState().lastExerciseCommand;
    if (lastCmd) {
      this.domainService.execute(lastCmd);
    }
  }
}