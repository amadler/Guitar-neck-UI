import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';

@Component({
  selector: 'app-string-toggle',
  template: `
    <label class="string-toggle" [attr.title]="stringLabel()">
      <input type="checkbox"
             [checked]="active()"
             [disabled]="disabled()"
             (change)="onToggle($event)"
             [attr.aria-label]="ariaLabel()">
    </label>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .string-toggle {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 30px;
      min-width: 30px;
      height: 22px;
    }
    .string-toggle input {
      margin: 0;
      cursor: pointer;
      accent-color: var(--guitar-neck-dot-color, #555);
    }
    .string-toggle input:disabled {
      cursor: default;
      opacity: 0.3;
    }
  `]
})
export class StringToggleComponent {
  /** Display labels for each string index (0=high E, 5=low E). */
  static readonly STRING_LABELS = ['E (wysokie)', 'B', 'G', 'D', 'A', 'E (niskie)'];

  readonly stringName = input.required<string>();
  readonly stringIndex = input.required<number>();
  readonly active = input(true);
  readonly disabled = input(false);

  readonly stringToggled = output<{ stringIndex: number; active: boolean }>();

  /** Returns the disambiguated display name for this string index. */
  displayName(): string {
    return StringToggleComponent.STRING_LABELS[this.stringIndex()] ?? this.stringName();
  }

  stringLabel(): string {
    return $localize`:string-toggle.title@@string-toggle-title:${this.displayName()} struna`;
  }

  ariaLabel(): string {
    return $localize`:string-toggle.aria@@string-toggle-aria:Pokaż nuty na ${this.displayName()} strunie`;
  }

  onToggle(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.stringToggled.emit({ stringIndex: this.stringIndex(), active: checked });
  }
}