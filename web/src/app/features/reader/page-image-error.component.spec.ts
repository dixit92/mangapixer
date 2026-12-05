import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { PageImageErrorComponent } from './page-image-error.component';

/** The reader's failed-page state (1.55.0, visual audit V15): icon, message naming the page, Retry. */
@Component({
  imports: [PageImageErrorComponent],
  template: `<app-page-image-error [pageNumber]="page()" [failedAgain]="again()" (retry)="retries = retries + 1" />`,
})
class HostComponent {
  readonly page = signal(3);
  readonly again = signal(false);
  retries = 0;
}

describe('PageImageErrorComponent', () => {
  function create() {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement.querySelector('app-page-image-error') as HTMLElement;
    return { fixture, root };
  }

  it('names the page in a polite status message, with an icon and a Retry button that carries the page number', () => {
    const { root } = create();
    expect(root.getAttribute('data-testid')).toBe('page-image-error');
    const status = root.querySelector('[role="status"]') as HTMLElement;
    expect(status.textContent?.trim()).toBe('Page 3 could not be loaded.');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(root.querySelector('mat-icon.icon')?.textContent?.trim()).toBe('broken_image');
    const retry = root.querySelector('button.retry') as HTMLButtonElement;
    expect(retry.type).toBe('button');
    expect(retry.textContent).toContain('Retry');
    expect(retry.getAttribute('aria-label')).toBe('Retry page 3');
  });

  it('emits retry once per press and follows the page number', () => {
    const { fixture, root } = create();
    const retry = root.querySelector('button.retry') as HTMLButtonElement;
    retry.click();
    retry.click();
    expect(fixture.componentInstance.retries).toBe(2);
    fixture.componentInstance.page.set(12);
    fixture.detectChanges();
    expect(root.querySelector('[role="status"]')!.textContent?.trim()).toBe('Page 12 could not be loaded.');
    expect(retry.getAttribute('aria-label')).toBe('Retry page 12');
  });

  it('adds "The file may be damaged." inside the status message only when the page failed again, and keeps Retry (1.55.0 follow-up)', () => {
    const { fixture, root } = create();
    expect(root.querySelector('[data-testid="page-image-error-hint"]')).toBeNull();
    fixture.componentInstance.again.set(true);
    fixture.detectChanges();
    const hint = root.querySelector('[data-testid="page-image-error-hint"]') as HTMLElement;
    expect(hint.textContent?.trim()).toBe('The file may be damaged.');
    expect(root.querySelector('[role="status"]')!.contains(hint)).toBe(true);
    expect(root.querySelector('button.retry')).toBeTruthy();
  });
});
