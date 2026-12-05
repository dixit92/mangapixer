import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/**
 * A reader page image that did not load (1.55.0, visual audit V15). The paged and double-page views used to leave the browser's
 * broken-image icon and the alt text "Page" in the corner; the vertical strip had its own "did not load" button. Every view now
 * shows this state in the failed page's place: an icon, "Page N could not be loaded." and Retry, which asks for that one page image
 * again (`retry`) - like the reader's own archive-level error ("This page could not be loaded." / "Try again").
 *
 * Its own component, so its styles stay out of the reader's style budget. It fills the box its host gives it and centres itself:
 * the paged view sizes the host like a page (the whole row, or half of it in a spread), the strip lays it over the failed page's
 * reserved box (`app-webtoon-page`), so nothing around it moves. Colours are the reader's own tokens (the reader backdrop follows the
 * base theme). When the same image fails again after Retry (`failedAgain`), a second line says the file may be damaged; Retry stays.
 * Retry is a 40 px Material button; it takes the click even where the paged view's page-turn zones lie, because the
 * paged view lifts the row above them while a page is failed (and lets every other point of the row fall through to them).
 */
@Component({
  selector: 'app-page-image-error',
  imports: [MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'data-testid': 'page-image-error' },
  template: `
    <div class="box">
      <mat-icon class="icon" aria-hidden="true">broken_image</mat-icon>
      <div class="message" role="status" aria-live="polite">
        <p>Page {{ pageNumber() }} could not be loaded.</p>
        @if (failedAgain()) {
          <p class="hint" data-testid="page-image-error-hint">The file may be damaged.</p>
        }
      </div>
      <button mat-stroked-button type="button" class="retry" [attr.aria-label]="'Retry page ' + pageNumber()" (click)="retry.emit()">
        <mat-icon aria-hidden="true">refresh</mat-icon>
        Retry
      </button>
    </div>
  `,
  styles: `
    :host {
      display: flex; align-items: center; justify-content: center; box-sizing: border-box;
      width: 100%; height: 100%; min-width: 0; padding: 16px; color: var(--mp-reader-text-muted);
    }
    .box {
      display: flex; flex-direction: column; align-items: center; gap: 8px; max-width: 280px; text-align: center;
      pointer-events: auto;
    }
    .icon { width: 40px; height: 40px; font-size: 40px; opacity: 0.8; }
    .message { margin: 0 0 4px; font-size: 14px; line-height: 20px; color: var(--mp-reader-text); }
    .message p { margin: 0; }
    .hint { margin-top: 2px; font-size: 13px; color: var(--mp-reader-text-secondary); }
    .retry { min-height: 40px; min-width: 96px; }
  `,
})
export class PageImageErrorComponent {
  /** One-based, for the message and Retry's name. */
  readonly pageNumber = input.required<number>();
  /** The same page image failed again after Retry (1.55.0 follow-up): adds "The file may be damaged." under the message. */
  readonly failedAgain = input(false);
  /** Retry pressed: ask for the page image again. */
  readonly retry = output<void>();
}
