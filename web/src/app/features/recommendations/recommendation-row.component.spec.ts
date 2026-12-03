import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { RecommendationDto, RecommendationReasonKind } from '../../core/api/api-types';
import { RecommendationRowComponent } from './recommendation-row.component';

/**
 * The shared recommendation row (1.53.0) - 1.55.0: the caption of "More like this" when the server had nothing to compare (a series with
 * no authors, tags or genres) and listed the same folder, then the same library instead.
 */
describe('RecommendationRowComponent', () => {
  const pick = (id: string, kind: RecommendationReasonKind, display: string): RecommendationDto => ({
    node: { id, parentId: '', libraryId: 'lib-1', kind: 'Folder', displayName: `Series ${id}`, availability: 'Available', isRead: false,
      isFavorite: false } as RecommendationDto['node'],
    reason: { kind, display },
  });

  function render(items: RecommendationDto[], variant: 'home' | 'page' = 'page') {
    TestBed.configureTestingModule({
      imports: [RecommendationRowComponent],
      providers: [provideNoopAnimations(), provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(RecommendationRowComponent);
    fixture.componentRef.setInput('heading', 'More like this');
    fixture.componentRef.setInput('variant', variant);
    fixture.componentRef.setInput('items', items);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { el, caption: el.querySelector('[data-testid="recommendation-caption"]') as HTMLElement | null };
  }

  it('says "From the same folder, then the same library" under the heading for the fallback, with each card\'s own reason', () => {
    const { el, caption } = render([
      pick('a', 'SameFolder', 'Same folder'), pick('b', 'SameFolder', 'Same folder'), pick('c', 'SameLibrary', 'Same library'),
    ]);
    expect(caption?.textContent?.trim()).toBe('From the same folder, then the same library');
    expect(caption?.getAttribute('title')).toContain('no authors, tags or genres');
    // Under the heading line, before the cards.
    const heading = el.querySelector('.rec-head') as HTMLElement;
    expect(heading.nextElementSibling).toBe(caption);
    expect(Array.from(el.querySelectorAll('[data-testid="recommendation-reason"]')).map((r) => r.textContent!.trim()))
      .toEqual(['Same folder', 'Same folder', 'Same library']);
  });

  it('names only the group the row holds', () => {
    expect(render([pick('a', 'SameFolder', 'Same folder')]).caption?.textContent?.trim()).toBe('From the same folder');
    TestBed.resetTestingModule();
    expect(render([pick('a', 'SameLibrary', 'Same library')]).caption?.textContent?.trim()).toBe('From the same library');
  });

  it('shows no caption for content-based picks (series page or Home), nor without items', () => {
    expect(render([pick('a', 'Creator', 'Same author: Naoki Urasawa'), pick('b', 'SharedValues', 'Horror')]).caption).toBeNull();
    TestBed.resetTestingModule();
    expect(render([pick('a', 'CommunityScore', 'Well rated on MangaUpdates: 9.0')], 'home').caption).toBeNull();
    TestBed.resetTestingModule();
    const empty = render([]);
    expect(empty.caption).toBeNull();
    expect(empty.el.textContent?.trim()).toBe('');
  });
});
