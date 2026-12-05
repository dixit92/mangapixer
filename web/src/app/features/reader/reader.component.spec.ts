import { vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { MatBottomSheet, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, Subject } from 'rxjs';

import { ReaderComponent } from './reader.component';
import { ReaderOptionsSheetComponent } from './reader-settings-menu.component';
import { DoubleTapWindowMs } from './double-tap';
import { ReadStateService } from '../../core/reading/read-state.service';
import { FavoritesStateService } from '../../core/favorites/favorites-state.service';
import { ReaderPreferencesService } from '../../core/reading/reader-preferences.service';
import { WebtoonNavPreferencesService } from './webtoon-nav.service';
import { UpscaleDirective, UpscaleSupportService } from './upscale.directive';
import { WebtoonEnhanceHostDirective, WebtoonUpscaleDirective } from './webtoon-upscale.directive';
import { WebtoonEnhanceCoordinator } from './webtoon-enhance-coordinator';
import { WebtoonPageComponent } from './page-load-state.component';
import { By } from '@angular/platform-browser';
import { ManifestPageEntry, CatalogNodeDto, ItemReadiness } from '../../core/api/api-types';

function makePages(n: number): ManifestPageEntry[] {
  return Array.from({ length: n }, (_, i) => ({
    entryKey: `p${i}`,
    pageIndex: i,
    mediaType: 'image/png',
    width: 800,
    height: 1200,
    animationState: 'None',
    byteSize: 1000,
  }));
}

function makeNode(overrides: Partial<CatalogNodeDto> = {}): CatalogNodeDto {
  return {
    id: 'item-1',
    parentId: 'folder-9',
    libraryId: 'lib-1',
    kind: 'Archive',
    displayName: 'Chapter 1',
    availability: 'Available',
    coverUrl: null,
    childFolderCount: null,
    childArchiveCount: null,
    pageCount: null,
    readingState: null,
    lastReadPage: null,
    readerDefault: null,
    isRead: false,
    readRollup: null,
    ...overrides,
  };
}

/**
 * These tests read the public `spreads()` computed directly. We deliberately do
 * NOT call detectChanges(), so ngOnInit (which fires the preferences/manifest
 * HTTP calls) never runs — the pairing logic is pure and testable in isolation.
 */
describe('ReaderComponent double-spread pairing', () => {
  function create() {
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { paramMap: of({ get: () => 'item-1' }) } },
      ],
    });
    return TestBed.createComponent(ReaderComponent).componentInstance;
  }

  it('pairs after a standalone cover: [0],[1,2],[3,4]', () => {
    const c = create();
    c.pages.set(makePages(5));
    c.view.set('spread');
    c.coverIsStandalone.set(true);
    expect(c.spreads()).toEqual([[0], [1, 2], [3, 4]]);
  });

  it('leaves an odd trailing page alone: [0],[1,2],[3,4],[5]', () => {
    const c = create();
    c.pages.set(makePages(6));
    c.view.set('spread');
    c.coverIsStandalone.set(true);
    expect(c.spreads()).toEqual([[0], [1, 2], [3, 4], [5]]);
  });

  it('pairs from the first page when there is no standalone cover: [0,1],[2,3],[4]', () => {
    const c = create();
    c.pages.set(makePages(5));
    c.view.set('spread');
    c.coverIsStandalone.set(false);
    expect(c.spreads()).toEqual([[0, 1], [2, 3], [4]]);
  });

  it('direction does not change the pairing data (RTL is presentation-only)', () => {
    const c = create();
    c.pages.set(makePages(4));
    c.view.set('spread');
    c.coverIsStandalone.set(true);
    const ltr = c.spreads();
    c.direction.set('rtl');
    expect(c.spreads()).toEqual(ltr); // grouping identical; only CSS flow differs
  });

  it('currentSpreadEntries returns both pages of the active pair', () => {
    const c = create();
    c.pages.set(makePages(5));
    c.view.set('spread');
    c.coverIsStandalone.set(true);
    c.currentPage.set(2); // page 2 is in the [1,2] pair
    expect(c.currentSpreadEntries().map((e) => e.entryKey)).toEqual(['p1', 'p2']);
  });

  it('paged view always shows exactly one page', () => {
    const c = create();
    c.pages.set(makePages(5));
    c.view.set('paged');
    c.currentPage.set(3);
    expect(c.currentSpreadEntries().map((e) => e.entryKey)).toEqual(['p3']);
  });

  it('setSpread(false/true) selects double-page view and toggles the offset', () => {
    const c = create();
    c.pages.set(makePages(5));

    c.setSpread(false); // no offset: pair from the first page
    expect(c.view()).toBe('spread');
    expect(c.coverIsStandalone()).toBe(false);
    expect(c.spreads()).toEqual([[0, 1], [2, 3], [4]]);

    c.setSpread(true); // offset: cover standalone, then pairs
    expect(c.view()).toBe('spread');
    expect(c.coverIsStandalone()).toBe(true);
    expect(c.spreads()).toEqual([[0], [1, 2], [3, 4]]);
  });

  it('chrome only hides in fullscreen; windowed stays visible', () => {
    const c = create();
    expect(c.chromeVisible()).toBe(true); // shown on entry

    // Windowed: toggling never hides — immersion is fullscreen-only.
    c.isFullscreen.set(false);
    c.toggleChrome();
    expect(c.chromeVisible()).toBe(true);

    // Fullscreen: centre tap / 'm' hides, then shows again.
    c.isFullscreen.set(true);
    c.toggleChrome();
    expect(c.chromeVisible()).toBe(false);
    c.toggleChrome();
    expect(c.chromeVisible()).toBe(true);
  });

  it('progressPct reflects the current page within the chapter', () => {
    const c = create();
    c.pages.set(makePages(4));
    c.currentPage.set(0);
    expect(c.progressPct()).toBe(25);
    c.currentPage.set(3);
    expect(c.progressPct()).toBe(100);
  });

  describe('currentPageIndicator (double-page page numbers)', () => {
    it('shows both page numbers in spread mode with two distinct pages: "12-13"', () => {
      const c = create();
      c.pages.set(makePages(6));
      c.view.set('spread');
      c.coverIsStandalone.set(true); // [0],[1,2],[3,4],[5]
      c.currentPage.set(1); // in the [1,2] pair
      expect(c.currentPageIndicator()).toBe('2-3');
    });

    it('shows single page in spread mode with one wide page', () => {
      const c = create();
      const pages = makePages(5);
      pages[2] = { ...pages[2], width: 2000, height: 1200 }; // wide
      c.pages.set(pages);
      c.view.set('spread');
      c.coverIsStandalone.set(false); // [0,1],[2],[3,4]
      c.currentPage.set(2); // the wide page, alone
      expect(c.currentPageIndicator()).toBe('3');
    });

    it('shows single page in spread mode with standalone cover', () => {
      const c = create();
      c.pages.set(makePages(3));
      c.view.set('spread');
      c.coverIsStandalone.set(true); // [0],[1,2]
      c.currentPage.set(0); // the cover
      expect(c.currentPageIndicator()).toBe('1');
    });

    it('shows single page in paged mode regardless of spread pairing', () => {
      const c = create();
      c.pages.set(makePages(4));
      c.view.set('paged');
      c.coverIsStandalone.set(false); // would be [0,1],[2,3]
      c.currentPage.set(1);
      expect(c.currentPageIndicator()).toBe('2');
    });

    it('shows single page in webtoon mode', () => {
      const c = create();
      c.pages.set(makePages(5));
      c.view.set('webtoon');
      c.currentPage.set(3);
      expect(c.currentPageIndicator()).toBe('4');
    });

    it('shows both page numbers for the last pair in spread mode', () => {
      const c = create();
      c.pages.set(makePages(5));
      c.view.set('spread');
      c.coverIsStandalone.set(true); // [0],[1,2],[3,4]
      c.currentPage.set(3); // final pair [3,4]
      expect(c.currentPageIndicator()).toBe('4-5');
    });

    it('handles odd trailing page in spread mode (shows single number)', () => {
      const c = create();
      c.pages.set(makePages(5));
      c.view.set('spread');
      c.coverIsStandalone.set(false); // [0,1],[2,3],[4]
      c.currentPage.set(4); // odd trailing page
      expect(c.currentPageIndicator()).toBe('5');
    });
  });

  it('renders a wide (stitched-spread) page solo and resumes pairing after it', () => {
    const c = create();
    const pages = makePages(5);
    pages[2] = { ...pages[2], width: 2000, height: 1200 }; // aspect 1.67 → wide
    c.pages.set(pages);
    c.view.set('spread');
    c.coverIsStandalone.set(false);
    expect(c.spreads()).toEqual([[0, 1], [2], [3, 4]]);
  });

  it('treats a wide cover as its own spread, then pairs the rest', () => {
    const c = create();
    const pages = makePages(3);
    pages[0] = { ...pages[0], width: 2000, height: 1000 }; // wide cover
    c.pages.set(pages);
    c.view.set('spread');
    c.coverIsStandalone.set(true);
    expect(c.spreads()).toEqual([[0], [1, 2]]);
  });

  it('toggleHelp / closeHelp control the help overlay', () => {
    const c = create();
    expect(c.helpVisible()).toBe(false);
    c.toggleHelp();
    expect(c.helpVisible()).toBe(true);
    c.closeHelp();
    expect(c.helpVisible()).toBe(false);
  });

  it('help zone labels follow the reading direction', () => {
    const c = create();
    c.direction.set('ltr');
    expect(c.leftZoneLabel()).toBe('Previous page');
    expect(c.rightZoneLabel()).toBe('Next page');
    c.direction.set('rtl');
    expect(c.leftZoneLabel()).toBe('Next page');
    expect(c.rightZoneLabel()).toBe('Previous page');
  });

  it('aspectRatioFor reserves the manifest aspect, or null when unknown', () => {
    const c = create();
    const [p] = makePages(1); // 800 x 1200
    expect(c.aspectRatioFor(p)).toBe('800 / 1200');
    expect(c.aspectRatioFor({ ...p, width: 0, height: 0 })).toBeNull();
  });

  it('opens the next archive when paging past the last page twice (2026-10-02: the first input only arms)', () => {
    const c = create();
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    c.pages.set(makePages(3));
    c.view.set('paged');
    c.phase.set('ready');
    c.nextNeighbor.set({ id: 'next-item', displayName: 'Chapter 2' });
    c.currentPage.set(2); // last page

    c.nextPage();
    expect(nav).not.toHaveBeenCalled();
    c.nextPage();
    expect(nav).toHaveBeenCalledWith(['/reader', 'next-item'], { replaceUrl: true });
  });

  it('does not navigate past the last page when there is no next archive', () => {
    const c = create();
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    c.pages.set(makePages(3));
    c.view.set('paged');
    c.phase.set('ready');
    c.nextNeighbor.set(null);
    c.currentPage.set(2);

    c.nextPage();
    expect(nav).not.toHaveBeenCalled();
    expect(c.currentPage()).toBe(2); // stays put
  });

  /**
   * 1.6.1 owner iPad fix (bug G): in spread view `currentPage` holds the FIRST
   * index of the displayed pair, so on a final pair like [3,4] (5-page chapter,
   * standalone cover) it can sit at 3 while the true last manifest index is 4 —
   * the server's completion check (`pageIndex >= pageCount - 1`) never fires.
   * `effectivePageIndex()` is what `saveProgress()` actually persists.
   */
  describe('effectivePageIndex (spread completion, bug G)', () => {
    function effectiveIndex(c: ReaderComponent): number {
      return (c as unknown as { effectivePageIndex: () => number }).effectivePageIndex();
    }

    it('is the LAST index of the pair on the final (odd-first-index) spread', () => {
      const c = create();
      c.pages.set(makePages(5)); // spreads with a standalone cover: [0],[1,2],[3,4]
      c.view.set('spread');
      c.coverIsStandalone.set(true);
      c.currentPage.set(3); // the group's first index, per nextIndexFrom
      expect(effectiveIndex(c)).toBe(4); // the manifest's true last index
    });

    it('matches currentPage when the pair already starts at the last index', () => {
      const c = create();
      c.pages.set(makePages(5)); // no standalone cover: [0,1],[2,3],[4]
      c.view.set('spread');
      c.coverIsStandalone.set(false);
      c.currentPage.set(2); // group [2,3] — currentPage isn't the group's max here
      expect(effectiveIndex(c)).toBe(3);
    });

    it('is just currentPage outside of spread view (paged/webtoon are unaffected)', () => {
      const c = create();
      c.pages.set(makePages(5));
      c.view.set('paged');
      c.currentPage.set(2);
      expect(effectiveIndex(c)).toBe(2);
    });
  });

  it('persists the true last manifest index when the final spread pair is reached (bug G)', () => {
    const c = create();
    const httpMock = TestBed.inject(HttpTestingController);
    c.itemId.set('item-1');
    c.pages.set(makePages(5)); // standalone cover: [0],[1,2],[3,4]
    c.view.set('spread');
    c.coverIsStandalone.set(true);
    c.phase.set('ready');
    c.nextNeighbor.set(null);
    c.currentPage.set(2); // showing [1,2]

    c.nextPage(); // advances into the final pair [3,4]; currentPage becomes 3 (group's first index)
    expect(c.currentPage()).toBe(3);

    const req = httpMock.expectOne('/api/v1/reading/progress/item-1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.pageIndex).toBe(4); // not 3 — the completion trigger needs the true last index
    req.flush({ revision: 1, alreadyApplied: false });
  });
});

/**
 * Exit navigation (1.6.1 owner iPad fix, bug B): goBack() must return to the
 * browse view the reader was opened from, never unconditionally to Home.
 */
describe('ReaderComponent exit navigation (goBack)', () => {
  function create() {
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { paramMap: of({ get: () => 'item-1' }) } },
      ],
    });
    return TestBed.createComponent(ReaderComponent).componentInstance;
  }

  afterEach(() => vi.restoreAllMocks());

  it('walks back through browser history when the reader was reached via in-app navigation', () => {
    const c = create();
    history.pushState({ navigationId: 2 }, ''); // simulates a 2nd+ Angular Router navigation
    const back = vi.spyOn(TestBed.inject(Location), 'back').mockReturnValue(undefined);
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    c.goBack();

    expect(back).toHaveBeenCalled();
    expect(nav).not.toHaveBeenCalled();
  });

  it('falls back to the resolved parent-folder route when deep-linked (no in-app history)', () => {
    const c = create();
    history.pushState({ navigationId: 1 }, ''); // the session's first navigation
    const back = vi.spyOn(TestBed.inject(Location), 'back').mockReturnValue(undefined);
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    c.fallbackBackRoute.set(['/libraries', 'lib-1', 'browse', 'folder-9']);

    c.goBack();

    expect(back).not.toHaveBeenCalled();
    expect(nav).toHaveBeenCalledWith(['/libraries', 'lib-1', 'browse', 'folder-9']);
  });

  it('falls back to the library root browse route, not Home, when the item has no resolved parent yet', () => {
    const c = create();
    history.pushState(null, ''); // no navigationId at all — no history to walk back to
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    c.fallbackBackRoute.set(['/libraries', 'lib-1', 'browse']);

    c.goBack();

    expect(nav).toHaveBeenCalledWith(['/libraries', 'lib-1', 'browse']);
  });

  it('resolves the parent-folder browse route from the catalog node', () => {
    const c = create();
    const httpMock = TestBed.inject(HttpTestingController);
    (c as unknown as { loadFallbackBackRoute: (id: string) => void }).loadFallbackBackRoute('item-1');
    httpMock.expectOne('/api/v1/nodes/item-1').flush(makeNode({ parentId: 'folder-9', libraryId: 'lib-1' }));

    expect(c.fallbackBackRoute()).toEqual(['/libraries', 'lib-1', 'browse', 'folder-9']);
  });

  it('resolves the library root browse route when the item sits at the library root', () => {
    const c = create();
    const httpMock = TestBed.inject(HttpTestingController);
    (c as unknown as { loadFallbackBackRoute: (id: string) => void }).loadFallbackBackRoute('item-1');
    // CatalogBrowseService encodes a library-root item's parent as "" (empty), not null.
    httpMock.expectOne('/api/v1/nodes/item-1').flush(makeNode({ parentId: '', libraryId: 'lib-1' }));

    expect(c.fallbackBackRoute()).toEqual(['/libraries', 'lib-1', 'browse']);
  });
});

/**
 * Stale read-status after Back (1.7.1 fix). The reader is the notifying half of
 * the fix — on exit it tells `ReadStateService` which item's read/progress state
 * may have changed, so the retained browse view (see the 1.6.2
 * `LibraryBrowseReuseStrategy`) can patch that one card without a full re-fetch.
 * The browse-side patching is covered in `library-browse.component.spec.ts`.
 */
describe('ReaderComponent read-state notification on exit (1.7.1)', () => {
  function create() {
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { paramMap: of({ get: () => 'item-1' }) } },
      ],
    });
    return TestBed.createComponent(ReaderComponent).componentInstance;
  }

  it('notifies ReadStateService with the exiting item id on ngOnDestroy', () => {
    const c = create();
    c.itemId.set('item-1');
    const notify = vi.spyOn(TestBed.inject(ReadStateService), 'notifyChanged');

    c.ngOnDestroy();

    expect(notify).toHaveBeenCalledWith('item-1');
  });
});

/**
 * Render tests for the reader controls. detectChanges() runs ngOnInit (which
 * fires HTTP calls to the testing backend — left pending, never flushed), then we
 * drive phase/fit/fullscreen signals and assert the rendered DOM.
 */
describe('ReaderComponent controls rendering', () => {
  function renderReady() {
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { paramMap: of({ get: () => 'item-1' }) } },
      ],
    });
    const fixture = TestBed.createComponent(ReaderComponent);
    fixture.detectChanges(); // ngOnInit
    const c = fixture.componentInstance;
    c.pages.set(makePages(3));
    c.view.set('paged');
    c.phase.set('ready');
    fixture.detectChanges();
    return { fixture, c };
  }

  it('has no on-screen prev/next chevrons; navigation is via edge zones + keyboard', () => {
    // The FAB chevrons were removed (2026-09-08) as redundant with the edge tap
    // zones (documented in the Help overlay) and keyboard arrows.
    const { fixture } = renderReady();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.reader-controls')).toBeNull();
    expect(el.querySelector('.edge.prev')).toBeTruthy();
    expect(el.querySelector('.edge.next')).toBeTruthy();
  });

  it('labels the back button "Back to folder" (1.7.1: Back always exits to the folder)', () => {
    const { fixture } = renderReady();
    const back = (fixture.nativeElement as HTMLElement).querySelector('.reader-toolbar button') as HTMLElement;
    expect(back.getAttribute('aria-label')).toBe('Back to folder');
  });

  it('applies the selected fit class to the page image', () => {
    const { fixture, c } = renderReady();
    const img = () => fixture.nativeElement.querySelector('.spread-row img') as HTMLElement;

    c.setFitMode('screen');
    fixture.detectChanges();
    expect(img().classList.contains('fit-screen')).toBe(true);

    c.setFitMode('width');
    fixture.detectChanges();
    expect(img().classList.contains('fit-width')).toBe(true);
    expect(img().classList.contains('fit-screen')).toBe(false);

    c.setFitMode('original');
    fixture.detectChanges();
    expect(img().classList.contains('original')).toBe(true);
  });
});

/**
 * 1.24.0 webtoon Enhance wiring, through the real reader template: the webtoon
 * scroller hosts the coordinator (`WebtoonEnhanceHostDirective`) and every strip
 * img registers with it (`WebtoonUpscaleDirective`); the host input is the single
 * Upscaling preference (`upscaleActive()`), and the paged-only `UpscaleDirective`
 * never sits on a webtoon img.
 */
describe('ReaderComponent webtoon Enhance wiring (1.24.0)', () => {
  function renderView(view: 'webtoon' | 'paged') {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    localStorage.clear();
    localStorage.setItem('mangapixer-reader-upscaler', 'smooth'); // pre-1.25.0 flows: a device that chose Smooth (the default is Crisp since 1.25.0)
    const fixture = TestBed.createComponent(ReaderComponent);
    fixture.detectChanges(); // ngOnInit
    const c = fixture.componentInstance;
    c.pages.set(makePages(4));
    c.view.set(view);
    c.phase.set('ready');
    fixture.detectChanges();
    return { fixture, c };
  }

  it('the webtoon scroller hosts the coordinator and every strip page carries the img directive', () => {
    const { fixture } = renderView('webtoon');
    const host = fixture.debugElement.query(By.directive(WebtoonEnhanceHostDirective));
    expect(host).toBeTruthy();
    expect((host.nativeElement as HTMLElement).classList.contains('webtoon')).toBe(true);
    const pages = fixture.debugElement.queryAll(By.css('.webtoon-page'));
    expect(pages.length).toBe(4);
    const shared = host.injector.get(WebtoonEnhanceCoordinator);
    for (const p of pages) {
      expect(p.injector.get(WebtoonUpscaleDirective, null)).toBeTruthy();
      expect(p.injector.get(WebtoonEnhanceCoordinator)).toBe(shared);
      expect(p.injector.get(UpscaleDirective, null)).toBeNull(); // paged directive stays paged-only
    }
  });

  it('animated pages stay out of upscaling in both views: a canvas would freeze them on one frame (1.28.0)', () => {
    const { fixture, c } = renderView('webtoon');
    c.pages.set(makePages(4).map((p, i) => (i === 1 ? { ...p, mediaType: 'image/gif', animationState: 'Animated' } : p)));
    fixture.detectChanges();
    const strip = fixture.debugElement.queryAll(By.css('.webtoon-page')).map((d) => d.injector.get(WebtoonUpscaleDirective));
    expect(strip.map((d) => d.appWebtoonUpscale())).toEqual([true, false, true, true]);

    TestBed.inject(UpscaleSupportService).support.set('ready');
    c.prefs.setUpscaler('enhance');
    c.view.set('paged');
    c.currentPage.set(1); // the animated page
    fixture.detectChanges();
    expect(c.upscaleActive()).toBe(true);
    const paged = fixture.debugElement.query(By.directive(UpscaleDirective)).injector.get(UpscaleDirective);
    expect(paged.appUpscale()).toBe(false);
    c.currentPage.set(2); // a still page upscales as before
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.directive(UpscaleDirective)).injector.get(UpscaleDirective).appUpscale()).toBe(true);
  });

  it('the host input follows the Upscaling preference (the backend it resolved to, 1.25.0)', () => {
    const { fixture, c } = renderView('webtoon');
    const dir = () => fixture.debugElement.query(By.directive(WebtoonEnhanceHostDirective)).injector.get(WebtoonEnhanceHostDirective);
    expect(dir().appWebtoonEnhanceHost()).toBeNull();
    TestBed.inject(UpscaleSupportService).support.set('ready');
    c.prefs.setUpscaler('enhance');
    fixture.detectChanges();
    expect(c.upscaleActive()).toBe(true);
    expect(dir().appWebtoonEnhanceHost()).toEqual({ mode: 'enhance', engine: 'webgpu' });
    // A choice this device cannot run (jsdom has no WebGL2 for Crisp): plain images.
    c.prefs.setUpscaler('sharp');
    fixture.detectChanges();
    expect(c.upscaleActive()).toBe(true);
    expect(dir().appWebtoonEnhanceHost()).toBeNull();
  });

  it('switching to paged tears the webtoon host down (coordinator destroyed) and the paged directive returns', () => {
    const { fixture, c } = renderView('webtoon');
    const coordinator = fixture.debugElement.query(By.directive(WebtoonEnhanceHostDirective)).injector.get(WebtoonEnhanceCoordinator);
    const destroy = vi.spyOn(coordinator, 'destroy');
    c.view.set('paged');
    fixture.detectChanges();
    expect(destroy).toHaveBeenCalledTimes(1);
    expect(fixture.debugElement.query(By.directive(WebtoonEnhanceHostDirective))).toBeNull();
    expect(fixture.debugElement.query(By.directive(UpscaleDirective))).toBeTruthy();
  });
});

/**
 * 1.24.0 follow-up: page loading feedback through the real reader template. Each
 * strip img is wrapped in `app-webtoon-page` (veil + retry, see
 * page-load-state.component.ts) without losing its Enhance registration, and the
 * paged view shows `app-page-load-indicator` while the page is loading, adding
 * "Loading…" after ~3 s.
 */
describe('ReaderComponent page loading feedback (1.24.0)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function renderView(view: 'webtoon' | 'paged') {
    // A full route (snapshot too): the paged test advances fake timers, which
    // would otherwise flush rxjs's deferred rethrow of the missing snapshot.
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [...baseProviders(), {
        provide: ActivatedRoute,
        useValue: { paramMap: of({ get: () => 'item-1' }), snapshot: { queryParamMap: { get: () => null } } },
      }],
    });
    localStorage.clear();
    localStorage.setItem('mangapixer-reader-upscaler', 'smooth'); // pre-1.25.0 flows: a device that chose Smooth (the default is Crisp since 1.25.0)
    const fixture = TestBed.createComponent(ReaderComponent);
    fixture.detectChanges(); // ngOnInit
    const c = fixture.componentInstance;
    c.pages.set(makePages(4));
    c.view.set(view);
    c.phase.set('ready');
    fixture.detectChanges();
    return { fixture, c };
  }

  it('webtoon: every strip img sits in its own app-webtoon-page, veiled until it loads', () => {
    const { fixture } = renderView('webtoon');
    const wrappers = fixture.debugElement.queryAll(By.directive(WebtoonPageComponent));
    expect(wrappers.length).toBe(4);
    wrappers.forEach((w, i) => {
      const img = (w.nativeElement as HTMLElement).querySelector(':scope > img.webtoon-page') as HTMLImageElement;
      expect(img.getAttribute('data-index')).toBe(String(i));
      expect((w.componentInstance as WebtoonPageComponent).pageNumber()).toBe(i + 1);
      expect((w.nativeElement as HTMLElement).querySelector('app-page-load-indicator')).toBeTruthy();
    });
    const img0 = (wrappers[0].nativeElement as HTMLElement).querySelector('img') as HTMLImageElement;
    img0.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    expect((wrappers[0].nativeElement as HTMLElement).querySelector('.veil')).toBeNull();
    // The paged indicator is not used in the strip.
    expect(fixture.nativeElement.querySelector('.page-spinner')).toBeNull();
  });

  it('webtoon: a failed page offers a retry, which is not a tap on the strip', () => {
    const { fixture, c } = renderView('webtoon');
    const toggle = vi.spyOn(c, 'toggleChrome');
    const wrapper = fixture.debugElement.queryAll(By.directive(WebtoonPageComponent))[2].nativeElement as HTMLElement;
    (wrapper.querySelector('img') as HTMLImageElement).dispatchEvent(new Event('error'));
    fixture.detectChanges();
    const retry = wrapper.querySelector('button.retry') as HTMLButtonElement;
    expect(wrapper.querySelector('app-page-image-error')!.textContent).toContain('Page 3 could not be loaded.');
    retry.click();
    fixture.detectChanges();
    expect(toggle).not.toHaveBeenCalled();
    expect(wrapper.querySelector('app-page-load-indicator')).toBeTruthy();
  });

  it('paged: the indicator shows while the page loads, adds "Loading…" after ~3 s, and goes on load', () => {
    const { fixture, c } = renderView('paged');
    const indicator = () => fixture.nativeElement.querySelector('app-page-load-indicator.page-spinner') as HTMLElement | null;
    expect(c.pageLoading()).toBe(true);
    expect(indicator()).toBeTruthy();
    expect(indicator()!.getAttribute('role')).toBe('status');
    expect(indicator()!.textContent?.trim()).toBe('');
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    expect(indicator()!.textContent?.trim()).toBe('Loading…');
    c.onPageLoaded();
    fixture.detectChanges();
    expect(indicator()).toBeNull();
  });

  it('paged: a page image that fails shows the failed-page state in its place; Retry mounts it again and it loads (1.55.0, V15)', () => {
    const { fixture, c } = renderView('paged');
    const root = fixture.nativeElement as HTMLElement;
    const img = () => root.querySelector('.spread-row:not(.outgoing) img') as HTMLImageElement | null;
    const row = () => root.querySelector('.spread-row:not(.outgoing)') as HTMLElement;
    const state = () => root.querySelector('app-page-image-error') as HTMLElement | null;
    expect(state()).toBeNull();
    expect(row().style.zIndex).toBe('');

    img()!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(img(), 'no broken image in the page\'s place').toBeNull();
    expect(state()!.textContent).toContain('Page 1 could not be loaded.');
    expect(state()!.querySelector('[role="status"]')).toBeTruthy();
    expect(c.pageLoading()).toBe(false);
    // The row sits above the page-turn zones and lets every point but the failed state fall through to them.
    expect(row().style.zIndex).toBe('2');
    expect(row().style.pointerEvents).toBe('none');

    const retry = state()!.querySelector('button.retry') as HTMLButtonElement;
    expect(retry.getAttribute('aria-label')).toBe('Retry page 1');
    retry.click();
    fixture.detectChanges();
    expect(state()).toBeNull();
    expect(img()).toBeTruthy();
    expect(c.pageLoading()).toBe(true);
    img()!.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    expect(c.pageLoading()).toBe(false);
    expect(state()).toBeNull();
    expect(row().style.zIndex).toBe('');
    expect(row().style.pointerEvents).toBe('');
  });

  it('paged: fail -> Retry -> fail adds "The file may be damaged." with Retry; fail -> Retry -> load shows no hint (1.55.0 follow-up)', () => {
    const { fixture, c } = renderView('paged');
    const root = fixture.nativeElement as HTMLElement;
    const img = () => root.querySelector('.spread-row:not(.outgoing) img') as HTMLImageElement;
    const state = () => root.querySelector('app-page-image-error') as HTMLElement | null;
    const hint = () => root.querySelector('[data-testid="page-image-error-hint"]');
    img().dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(state()).toBeTruthy();
    expect(hint(), 'no hint on the first failure').toBeNull();
    (state()!.querySelector('button.retry') as HTMLButtonElement).click();
    fixture.detectChanges();
    img().dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(hint()?.textContent?.trim()).toBe('The file may be damaged.');
    expect(state()!.querySelector('button.retry')).toBeTruthy();

    // A page turn starts afresh: the next page's first failure has no hint; Retry then load leaves no state at all.
    c.nextPage();
    fixture.detectChanges();
    expect(c.retriedPages().size).toBe(0);
    img().dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(hint()).toBeNull();
    (state()!.querySelector('button.retry') as HTMLButtonElement).click();
    fixture.detectChanges();
    img().dispatchEvent(new Event('load'));
    fixture.detectChanges();
    expect(state()).toBeNull();
    expect(hint()).toBeNull();
  });

  it('paged: a page turn forgets a failed page, so coming back asks for it again (1.55.0, V15)', () => {
    const { fixture, c } = renderView('paged');
    const root = fixture.nativeElement as HTMLElement;
    (root.querySelector('.spread-row:not(.outgoing) img') as HTMLImageElement).dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(c.failedPages().size).toBe(1);
    c.nextPage();
    fixture.detectChanges();
    expect(c.failedPages().size).toBe(0);
    expect(root.querySelector('app-page-image-error')).toBeNull();
  });
});

/**
 * Per-device default page mode (1.2.x). The preference lives in localStorage and is
 * a device-local override of the layout only. As with the pairing tests we avoid
 * detectChanges() so ngOnInit's HTTP calls never fire — we drive the public methods
 * directly. window dimensions are stubbed to simulate device orientation.
 */
describe('ReaderComponent per-device page mode', () => {
  function create() {
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { paramMap: of({ get: () => 'item-1' }) } },
      ],
    });
    return TestBed.createComponent(ReaderComponent).componentInstance;
  }

  function setOrientation(width: number, height: number): void {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
  }

  beforeEach(() => { localStorage.clear(); localStorage.setItem('mangapixer-reader-upscaler', 'smooth'); });

  it('chooseView("webtoon") switches the view but does NOT persist a device-global preference', () => {
    // Option A fix (reader-mode-sticky bug): webtoon is content orientation, not a
    // device layout choice, so picking it from the menu is per-item/session only.
    const c = create();
    c.chooseView('webtoon');
    expect(c.viewPref()).toBeNull();
    expect(c.view()).toBe('webtoon');
    expect(localStorage.getItem('mangapixer-reader-view')).toBeNull();
  });

  it('a paged-layout preference set on a paged item does not survive a stale localStorage "webtoon" value', () => {
    // Pre-Option-A localStorage could hold 'webtoon' (from the old sticky bug).
    // loadViewPref must not resurrect it as a device pref.
    localStorage.setItem('mangapixer-reader-view', 'webtoon');
    const c = create();
    expect(c.viewPref()).toBeNull();
  });

  it('applyDeviceViewPreference never forces webtoon content back to the stored paged layout', () => {
    // The core regression: a device-global paged/spread/auto preference from a
    // previously read manga item must not stomp the server-resolved webtoon mode
    // when the next item opened is a webtoon.
    const c = create();
    c.chooseView('paged'); // persists a device-global paged preference
    c.view.set('webtoon'); // simulates the server resolving THIS item to webtoon
    (c as unknown as { applyDeviceViewPreference: () => void }).applyDeviceViewPreference();
    expect(c.view()).toBe('webtoon');
  });

  it('an explicit paged/auto pick still applies immediately to a currently-open webtoon item (session-only)', () => {
    // Hard constraint: paged must stay reachable on a webtoon item, per item/session.
    const c = create();
    c.view.set('webtoon');
    c.chooseView('paged');
    expect(c.view()).toBe('paged');
  });

  it('chooseView("auto") resolves paged in portrait and spread in landscape', () => {
    const c = create();

    setOrientation(800, 1200); // portrait
    c.chooseView('auto');
    expect(c.viewPref()).toBe('auto');
    expect(c.view()).toBe('paged');

    setOrientation(1200, 800); // landscape
    c.chooseView('auto');
    expect(c.view()).toBe('spread');
  });

  it('chooseSpread persists the cover offset alongside the spread preference', () => {
    const c = create();

    c.chooseSpread(false);
    expect(c.viewPref()).toBe('spread');
    expect(c.coverIsStandalone()).toBe(false);
    expect(localStorage.getItem('mangapixer-reader-cover-standalone')).toBe('0');

    c.chooseSpread(true);
    expect(c.coverIsStandalone()).toBe(true);
    expect(localStorage.getItem('mangapixer-reader-cover-standalone')).toBe('1');
  });

  it('loads a stored preference on construction (view + cover offset)', () => {
    localStorage.setItem('mangapixer-reader-view', 'spread');
    localStorage.setItem('mangapixer-reader-cover-standalone', '0');
    const c = create();
    expect(c.viewPref()).toBe('spread');
    expect(c.coverIsStandalone()).toBe(false);
  });

  it('defaults to no preference (follow the server) when nothing is stored', () => {
    const c = create();
    expect(c.viewPref()).toBeNull();
    expect(c.coverIsStandalone()).toBe(true); // cover-standalone default
  });

  it('live-switches paged↔spread on rotation only while auto and ready', () => {
    const c = create();
    c.phase.set('ready');
    c.chooseView('auto');

    setOrientation(1200, 800); // landscape
    c.onViewportChange();
    expect(c.view()).toBe('spread');

    setOrientation(800, 1200); // portrait
    c.onViewportChange();
    expect(c.view()).toBe('paged');

    // A non-auto preference is left untouched by rotation.
    c.chooseView('webtoon');
    setOrientation(1200, 800);
    c.onViewportChange();
    expect(c.view()).toBe('webtoon');
  });
});

/**
 * Webtoon scroll-driven prefetch. The paged/spread prefetch
 * is skipped in webtoon; instead onWebtoonScroll warms the next N pages ahead of
 * the scroll position. These tests drive prefetchWebtoonAhead directly (it's
 * private, accessed via bracket notation) and assert on the shared prefetchedUrls
 * dedup set — the same pool the paged prefetch uses.
 */
describe('ReaderComponent webtoon scroll prefetch', () => {
  function create() {
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { paramMap: of({ get: () => 'item-1' }) } },
      ],
    });
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.itemId.set('item-1');
    return c;
  }

  /** Read the private prefetchedUrls dedup set as an array of strings. */
  function warmed(c: ReaderComponent): string[] {
    return Array.from((c as unknown as { prefetchedUrls: Set<string> }).prefetchedUrls);
  }

  it('warms the next N pages ahead of the scroll position', () => {
    const c = create();
    c.pages.set(makePages(10));
    c.view.set('webtoon');
    (c as unknown as { prefetchWebtoonAhead: (i: number) => void }).prefetchWebtoonAhead(2);
    // idx 2 → warm 3, 4, 5, 6 (WebtoonPrefetchAhead = 4)
    expect(warmed(c)).toEqual([
      '/api/v1/items/item-1/pages/p3',
      '/api/v1/items/item-1/pages/p4',
      '/api/v1/items/item-1/pages/p5',
      '/api/v1/items/item-1/pages/p6',
    ]);
  });

  it('does not prefetch across the chapter boundary', () => {
    const c = create();
    c.pages.set(makePages(5)); // indices 0–4
    c.view.set('webtoon');
    (c as unknown as { prefetchWebtoonAhead: (i: number) => void }).prefetchWebtoonAhead(3);
    // idx 3 → only page 4 is ahead (3+2=5 is out of bounds)
    expect(warmed(c)).toEqual(['/api/v1/items/item-1/pages/p4']);
  });

  it('warms nothing ahead of the last page', () => {
    const c = create();
    c.pages.set(makePages(5));
    c.view.set('webtoon');
    (c as unknown as { prefetchWebtoonAhead: (i: number) => void }).prefetchWebtoonAhead(4);
    expect(warmed(c)).toEqual([]);
  });

  it('deduplicates: calling twice does not re-warm the same pages', () => {
    const c = create();
    c.pages.set(makePages(10));
    c.view.set('webtoon');
    const call = () => (c as unknown as { prefetchWebtoonAhead: (i: number) => void }).prefetchWebtoonAhead(2);
    call();
    const first = warmed(c);
    call(); // same position — no new URLs
    expect(warmed(c)).toEqual(first);
    expect(warmed(c).length).toBe(4);
  });

  it('shares the dedup pool with the paged prefetch', () => {
    const c = create();
    c.pages.set(makePages(10));
    c.view.set('webtoon');
    // Warm webtoon ahead from idx 0 → pages 1,2,3,4
    (c as unknown as { prefetchWebtoonAhead: (i: number) => void }).prefetchWebtoonAhead(0);
    expect(warmed(c).length).toBe(4);
    // Switch to paged and prefetch around idx 0 → pages 1–6 ahead, 0 behind.
    // Pages 1–4 are already warmed (dedup); only 5,6 are new.
    c.view.set('paged');
    (c as unknown as { prefetchAround: (i: number) => void }).prefetchAround(0);
    expect(warmed(c).length).toBe(6); // 1,2,3,4 (webtoon) + 5,6 (paged)
  });
});

/**
 * Webtoon scroll-to-bottom completion (1.6.1 owner iPad fix, bug G). The
 * centre-crossing heuristic alone can never resolve the final page when it lays
 * out shorter than half the viewport (a short last page, or one whose aspect
 * ratio isn't reserved yet) — the viewport centre never crosses into it even at
 * maximum scroll, so the chapter's completion trigger (which needs
 * `currentPage === pageCount - 1`) silently never fires. onWebtoonScroll now
 * detects "scrolled to the true bottom" directly and forces the last page.
 */
describe('ReaderComponent webtoon scroll-to-bottom completion', () => {
  function create() {
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { paramMap: of({ get: () => 'item-1' }) } },
      ],
    });
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.itemId.set('item-1');
    return c;
  }

  /** Wires a fake `.webtoon-page` scroller onto the component's private viewChild. */
  function useFakeScroller(
    c: ReaderComponent,
    opts: { scrollTop: number; clientHeight: number; scrollHeight: number; pageHeights: number[] },
  ): void {
    let top = 0;
    const imgs = opts.pageHeights.map((h) => {
      const img = { offsetTop: top, offsetHeight: h } as unknown as HTMLElement;
      top += h;
      return img;
    });
    const el = {
      scrollTop: opts.scrollTop,
      clientHeight: opts.clientHeight,
      scrollHeight: opts.scrollHeight,
      querySelectorAll: () => imgs,
    } as unknown as HTMLElement;
    (c as unknown as { scroller: () => { nativeElement: HTMLElement } }).scroller = () => ({ nativeElement: el });
  }

  it('resolves to the last page at the true scroll bottom even when the final page is too short to cross the viewport centre', () => {
    const c = create();
    c.pages.set(makePages(3));
    c.view.set('webtoon');
    c.currentPage.set(1);
    // Pages 1000/1000/20 tall, 160px viewport: at max scroll the centre-crossing
    // heuristic alone would still resolve to page index 1 (the 20px final page
    // never reaches the centre) — this is exactly the bug.
    useFakeScroller(c, { scrollTop: 1860, clientHeight: 160, scrollHeight: 2020, pageHeights: [1000, 1000, 20] });

    c.onWebtoonScroll();

    expect(c.currentPage()).toBe(2);
  });

  it('still uses the centre-crossing heuristic when not at the bottom', () => {
    const c = create();
    c.pages.set(makePages(3));
    c.view.set('webtoon');
    c.currentPage.set(0);
    useFakeScroller(c, { scrollTop: 1000, clientHeight: 160, scrollHeight: 2020, pageHeights: [1000, 1000, 20] });
    // Not scrolled to bottom (1000+160=1160 << 2020); centre = 1000+80=1080, inside page 1's [1000,2000) span.

    c.onWebtoonScroll();

    expect(c.currentPage()).toBe(1);
  });
});

/**
 * 1.7.0 reader touch-UX lane, all through the component's public surface:
 * direction-aware swipe page-turning, the draggable page scrubber, and
 * reader-bar chapter arrows. (The fourth 1.7.0 feature, webtoon auto
 * next/prev chapter, was reverted in 1.7.1 — see the describe block above.)
 */

/** A minimal PointerEvent stand-in carrying only the fields the handlers read. */
function pointer(overrides: Partial<{
  pointerId: number; clientX: number; clientY: number; timeStamp: number;
  currentTarget: unknown;
}> = {}): PointerEvent {
  return {
    pointerId: 1, clientX: 0, clientY: 0, timeStamp: 0, currentTarget: null,
    preventDefault: () => { /* noop */ },
    ...overrides,
  } as unknown as PointerEvent;
}

function baseProviders() {
  return [
    provideRouter([]),
    provideHttpClient(),
    provideHttpClientTesting(),
    provideNoopAnimations(),
    { provide: ActivatedRoute, useValue: { paramMap: of({ get: () => 'item-1' }) } },
  ];
}

describe('ReaderComponent swipe gestures', () => {
  function create() {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    return TestBed.createComponent(ReaderComponent).componentInstance;
  }

  describe('resolveSwipe direction-aware resolution', () => {
    it('LTR: a leftward swipe is next, a rightward swipe is previous', () => {
      const c = create();
      c.direction.set('ltr');
      expect(c.resolveSwipe(-80, 4, 120)).toBe('next');
      expect(c.resolveSwipe(80, 4, 120)).toBe('prev');
    });

    it('RTL (manga): mirrors — a leftward swipe is previous, rightward is next', () => {
      const c = create();
      c.direction.set('rtl');
      expect(c.resolveSwipe(-80, 4, 120)).toBe('prev');
      expect(c.resolveSwipe(80, 4, 120)).toBe('next');
    });

    it('rejects a predominantly vertical drag (never steals vertical scroll/pinch)', () => {
      const c = create();
      expect(c.resolveSwipe(30, 120, 120)).toBeNull();
    });

    it('rejects a short slow drag but accepts a short fast flick', () => {
      const c = create();
      expect(c.resolveSwipe(-22, 0, 1000)).toBeNull();     // 22px, velocity 0.022 — neither far nor a flick
      expect(c.resolveSwipe(-25, 0, 30)).toBe('next');      // 25px in 30ms → 0.83px/ms flick
    });
  });

  describe('pointer handling', () => {
    function paged(n = 5) {
      const c = create();
      c.pages.set(makePages(n));
      c.view.set('paged');
      c.phase.set('ready');
      c.direction.set('ltr');
      c.currentPage.set(1);
      return c;
    }

    it('a leftward swipe turns to the next page; a rightward swipe turns back', () => {
      const c = paged();
      c.onReaderPointerDown(pointer({ pointerId: 1, clientX: 200, clientY: 300, timeStamp: 0 }));
      c.onReaderPointerUp(pointer({ pointerId: 1, clientX: 90, clientY: 305, timeStamp: 100 }));
      expect(c.currentPage()).toBe(2);

      c.onReaderPointerDown(pointer({ pointerId: 2, clientX: 90, clientY: 300, timeStamp: 200 }));
      c.onReaderPointerUp(pointer({ pointerId: 2, clientX: 200, clientY: 300, timeStamp: 300 }));
      expect(c.currentPage()).toBe(1);
    });

    it('ignores a vertical drag (no page turn)', () => {
      const c = paged();
      c.onReaderPointerDown(pointer({ pointerId: 1, clientX: 150, clientY: 100, timeStamp: 0 }));
      c.onReaderPointerUp(pointer({ pointerId: 1, clientX: 150, clientY: 320, timeStamp: 120 }));
      expect(c.currentPage()).toBe(1);
    });

    it('ignores a two-finger gesture (pinch-zoom is never hijacked)', () => {
      const c = paged();
      c.onReaderPointerDown(pointer({ pointerId: 1, clientX: 200, clientY: 300, timeStamp: 0 }));
      c.onReaderPointerDown(pointer({ pointerId: 2, clientX: 100, clientY: 300, timeStamp: 10 })); // second finger
      c.onReaderPointerUp(pointer({ pointerId: 1, clientX: 60, clientY: 300, timeStamp: 100 }));
      c.onReaderPointerUp(pointer({ pointerId: 2, clientX: 260, clientY: 300, timeStamp: 110 }));
      expect(c.currentPage()).toBe(1);
    });

    it('never turns a PAGE in webtoon; with tap-to-scroll off it claims nothing at all (1.11.0)', () => {
      const c = paged();
      c.view.set('webtoon');
      TestBed.inject(WebtoonNavPreferencesService).setTapStep(0);
      const step = vi.spyOn(c, 'scrollWebtoonBy');
      c.onReaderPointerDown(pointer({ pointerId: 1, clientX: 200, clientY: 300, timeStamp: 0 }));
      c.onReaderPointerUp(pointer({ pointerId: 1, clientX: 60, clientY: 305, timeStamp: 100 }));
      expect(c.currentPage()).toBe(1);
      expect(step).not.toHaveBeenCalled();
    });

    it('suppresses the ghost edge/center tap that follows a completed swipe', () => {
      const c = paged();
      c.onReaderPointerDown(pointer({ pointerId: 1, clientX: 200, clientY: 300, timeStamp: 0 }));
      c.onReaderPointerUp(pointer({ pointerId: 1, clientX: 90, clientY: 300, timeStamp: 100 }));
      expect(c.currentPage()).toBe(2);
      // The synthesized click on the edge zone must NOT turn a second page.
      c.onEdge('next');
      expect(c.currentPage()).toBe(2);
    });
  });

  /**
   * 1.8.0 full-surface swipe refinements: the gesture is followed live (swipeDx),
   * axis-locked, and only claimed when the browser does not own the drag.
   */
  describe('1.8.0 full-surface swipe', () => {
    function paged(n = 5, at = 1) {
      const c = create();
      c.pages.set(makePages(n));
      c.view.set('paged');
      c.phase.set('ready');
      c.direction.set('ltr');
      c.currentPage.set(at);
      return c;
    }

    it('the spread row follows the finger during a horizontal drag and springs back on release', () => {
      const c = paged();
      c.onReaderPointerDown(pointer({ pointerId: 1, clientX: 200, clientY: 300, timeStamp: 0 }));
      c.onReaderPointerMove(pointer({ pointerId: 1, clientX: 196, clientY: 301, timeStamp: 10 })); // inside slop
      expect(c.swipeDx()).toBe(0);
      c.onReaderPointerMove(pointer({ pointerId: 1, clientX: 140, clientY: 304, timeStamp: 60 }));
      expect(c.swipeDx()).toBe(-60);
      c.onReaderPointerUp(pointer({ pointerId: 1, clientX: 90, clientY: 305, timeStamp: 100 }));
      expect(c.swipeDx()).toBe(0);
      expect(c.currentPage()).toBe(2);
    });

    it('a gesture that starts vertical stays vertical: no follow, no page turn even if it drifts sideways', () => {
      const c = paged();
      c.onReaderPointerDown(pointer({ pointerId: 1, clientX: 200, clientY: 300, timeStamp: 0 }));
      c.onReaderPointerMove(pointer({ pointerId: 1, clientX: 202, clientY: 340, timeStamp: 30 })); // locks 'y'
      c.onReaderPointerMove(pointer({ pointerId: 1, clientX: 60, clientY: 345, timeStamp: 80 }));
      expect(c.swipeDx()).toBe(0);
      c.onReaderPointerUp(pointer({ pointerId: 1, clientX: 60, clientY: 345, timeStamp: 100 }));
      expect(c.currentPage()).toBe(1);
    });

    it('a short drag that does not turn the page still swallows the ghost centre tap', () => {
      const c = paged();
      c.isFullscreen.set(true);
      c.chromeVisible.set(true);
      c.onReaderPointerDown(pointer({ pointerId: 1, clientX: 200, clientY: 300, timeStamp: 0 }));
      c.onReaderPointerMove(pointer({ pointerId: 1, clientX: 180, clientY: 300, timeStamp: 500 }));
      c.onReaderPointerUp(pointer({ pointerId: 1, clientX: 180, clientY: 300, timeStamp: 1000 })); // 20px, slow
      expect(c.currentPage()).toBe(1);
      c.onCenterTap(); // the click the browser synthesizes on release
      expect(c.chromeVisible()).toBe(true);
    });

    it('rubber-bands the follow when there is no page or chapter in that direction', () => {
      const c = paged(5, 4); // last page, no next archive
      c.onReaderPointerDown(pointer({ pointerId: 1, clientX: 200, clientY: 300, timeStamp: 0 }));
      c.onReaderPointerMove(pointer({ pointerId: 1, clientX: 100, clientY: 300, timeStamp: 50 }));
      expect(c.swipeDx()).toBeCloseTo(-35, 5);
      // Backwards there IS a page: full follow.
      c.onReaderPointerMove(pointer({ pointerId: 1, clientX: 300, clientY: 300, timeStamp: 90 }));
      expect(c.swipeDx()).toBe(100);
    });

    it('does not claim the drag when the browser owns it (overflowing or pinch-zoomed page)', () => {
      const c = paged();
      c.overflowsX.set(true);
      c.onReaderPointerDown(pointer({ pointerId: 1, clientX: 200, clientY: 300, timeStamp: 0 }));
      c.onReaderPointerMove(pointer({ pointerId: 1, clientX: 100, clientY: 300, timeStamp: 50 }));
      expect(c.swipeDx()).toBe(0);
      c.onReaderPointerUp(pointer({ pointerId: 1, clientX: 60, clientY: 300, timeStamp: 100 }));
      expect(c.currentPage()).toBe(1);
    });

    it('a pointercancel (browser/OS took the gesture) abandons the swipe and resets the follow', () => {
      const c = paged();
      c.onReaderPointerDown(pointer({ pointerId: 1, clientX: 200, clientY: 300, timeStamp: 0 }));
      c.onReaderPointerMove(pointer({ pointerId: 1, clientX: 140, clientY: 300, timeStamp: 50 }));
      expect(c.swipeDx()).toBe(-60);
      c.onReaderPointerCancel(pointer({ pointerId: 1, clientX: 140, clientY: 300, timeStamp: 60 }));
      expect(c.swipeDx()).toBe(0);
      c.onReaderPointerUp(pointer({ pointerId: 1, clientX: 60, clientY: 300, timeStamp: 100 }));
      expect(c.currentPage()).toBe(1);
    });

    it('touch-action: claims horizontal drags unless the page overflows sideways or is zoomed', () => {
      const c = paged();
      expect(c.touchAction()).toBe('pinch-zoom');           // fit-screen: nothing overflows
      c.overflowsY.set(true);
      expect(c.touchAction()).toBe('pan-y pinch-zoom');     // fit-width: keep native vertical scroll
      c.overflowsX.set(true);
      expect(c.touchAction()).toBe('auto');                 // original/zoomed: native panning
      c.overflowsX.set(false); c.overflowsY.set(false);
      c.zoomed.set(true);
      expect(c.touchAction()).toBe('auto');
      c.zoomed.set(false);
      c.view.set('webtoon');
      expect(c.touchAction()).toBeNull();                   // webtoon: untouched native scroll
    });

    it('measureOverflow compares the page LAYOUT boxes (transform-immune) with the viewport', () => {
      const c = paged();
      const pages = [{ offsetWidth: 1200, offsetHeight: 600 }];
      // scrollWidth is deliberately misleading here (as it is mid spring-back): it must be ignored.
      const el = {
        clientWidth: 800, clientHeight: 600, scrollWidth: 800, scrollHeight: 600,
        querySelectorAll: () => pages,
      } as unknown as HTMLElement;
      (c as unknown as { viewport: () => { nativeElement: HTMLElement } }).viewport = () => ({ nativeElement: el });
      c.measureOverflow();
      expect(c.overflowsX()).toBe(true);
      expect(c.overflowsY()).toBe(false);
      pages[0] = { offsetWidth: 800, offsetHeight: 600 };
      (el as unknown as { scrollWidth: number }).scrollWidth = 960; // translated row mid-transition
      c.measureOverflow();
      expect(c.overflowsX()).toBe(false);
    });

    it('help legend swipe labels are by finger direction and mirror in RTL', () => {
      const c = paged();
      expect(c.swipeLeftLabel()).toBe('Next page');
      expect(c.swipeRightLabel()).toBe('Previous page');
      c.direction.set('rtl');
      expect(c.swipeLeftLabel()).toBe('Previous page');
      expect(c.swipeRightLabel()).toBe('Next page');
    });
  });
});

describe('ReaderComponent reader-bar chapter arrows', () => {
  function create() {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    return TestBed.createComponent(ReaderComponent).componentInstance;
  }
  afterEach(() => vi.restoreAllMocks());

  it('chapter availability reflects the fetched neighbors', () => {
    const c = create();
    expect(c.hasPrevChapter()).toBe(false);
    expect(c.hasNextChapter()).toBe(false);
    c.nextNeighbor.set({ id: 'n', displayName: 'Chapter 2' });
    c.prevNeighbor.set({ id: 'p', displayName: 'Chapter 0' });
    expect(c.hasPrevChapter()).toBe(true);
    expect(c.hasNextChapter()).toBe(true);
  });

  it('nextChapter()/prevChapter() reuse the existing chapter-navigation path', () => {
    const c = create();
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    c.pages.set(makePages(3));
    c.phase.set('ready');
    c.nextNeighbor.set({ id: 'next-item', displayName: 'Chapter 2' });
    c.prevNeighbor.set({ id: 'prev-item', displayName: 'Chapter 0' });

    c.nextChapter();
    expect(nav).toHaveBeenCalledWith(['/reader', 'next-item'], { replaceUrl: true });

    c.prevChapter();
    expect(nav).toHaveBeenCalledWith(['/reader', 'prev-item'], { queryParams: { at: 'end' }, replaceUrl: true });
  });

  /**
   * 1.7.3 fix (gap b): chapter-advance reuses this SAME component instance —
   * the route only changes :itemId, so `ngOnDestroy` never runs for the
   * chapter being left. Before this fix, the browse card and Continue row for
   * that just-finished chapter stayed stale until the reader was closed
   * entirely. `notifyChanged` must fire with the LEAVING item's id (not the
   * neighbor being navigated to), and while `itemId()` still holds it — i.e.
   * before the paramMap subscription would flip it to the new item.
   */
  it('notifies ReadStateService with the LEAVING item id when advancing chapters in-reader', () => {
    const c = create();
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const notify = vi.spyOn(TestBed.inject(ReadStateService), 'notifyChanged');
    c.pages.set(makePages(3));
    c.phase.set('ready');
    c.itemId.set('current-item');
    c.nextNeighbor.set({ id: 'next-item', displayName: 'Chapter 2' });
    c.prevNeighbor.set({ id: 'prev-item', displayName: 'Chapter 0' });

    c.nextChapter();
    expect(notify).toHaveBeenCalledWith('current-item');
    expect(notify).not.toHaveBeenCalledWith('next-item');

    notify.mockClear();
    c.prevChapter();
    expect(notify).toHaveBeenCalledWith('current-item');
    expect(notify).not.toHaveBeenCalledWith('prev-item');
  });

  it('renders the arrows disabled when there is no neighbor, enabled when there is', () => {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    const fixture = TestBed.createComponent(ReaderComponent);
    fixture.detectChanges(); // ngOnInit
    const c = fixture.componentInstance;
    c.pages.set(makePages(3));
    c.view.set('paged');
    c.phase.set('ready');
    fixture.detectChanges();

    const arrows = () => Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.reader-toolbar button'),
    ).filter((b) => /skip_previous|skip_next/.test(b.textContent ?? '')) as HTMLButtonElement[];

    // No neighbors yet → both chapter arrows disabled.
    expect(arrows().length).toBe(2);
    expect(arrows().every((b) => b.disabled)).toBe(true);

    c.nextNeighbor.set({ id: 'n', displayName: 'Chapter 2' });
    fixture.detectChanges();
    const [prevBtn, nextBtn] = arrows();
    expect(prevBtn.disabled).toBe(true);  // still no previous
    expect(nextBtn.disabled).toBe(false); // next now available
  });

  /**
   * 1.17.0: the reader-bar chapter arrows mirror their glyph (CSS transform) and
   * pick up the accent tint whenever the reading direction is RTL, so they read
   * with the manga flow and visibly differ from the LTR default.
   */
  it('chapter arrows mirror and tint when the reading direction is RTL', () => {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    const fixture = TestBed.createComponent(ReaderComponent);
    fixture.detectChanges(); // ngOnInit
    const c = fixture.componentInstance;
    c.pages.set(makePages(3));
    c.view.set('paged');
    c.phase.set('ready');
    c.direction.set('ltr');
    fixture.detectChanges();

    const arrows = () => Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.chapter-arrow'),
    ) as HTMLButtonElement[];

    expect(arrows().length).toBe(2);
    expect(arrows().every((b) => !b.classList.contains('direction-mirrored'))).toBe(true);

    c.direction.set('rtl');
    fixture.detectChanges();
    expect(arrows().every((b) => b.classList.contains('direction-mirrored'))).toBe(true);

    c.direction.set('ltr');
    fixture.detectChanges();
    expect(arrows().every((b) => !b.classList.contains('direction-mirrored'))).toBe(true);
  });
});

/**
 * In-reader bookmarks (1.17.0): the per-page bookmark API already existed on
 * the server (GET/POST /reading/:itemId/bookmarks, DELETE
 * /reading/bookmarks/:bookmarkId — note the delete route is NOT nested under
 * itemId) but was unwired in the web reader. These tests exercise the reader's
 * toggle/list/delete against the mocked HTTP layer.
 */
describe('ReaderComponent in-reader bookmarks (1.17.0)', () => {
  function create() {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    return TestBed.createComponent(ReaderComponent).componentInstance;
  }
  afterEach(() => vi.restoreAllMocks());

  it('isCurrentPageBookmarked reflects a bookmark at the current page ordinal', () => {
    const c = create();
    c.currentPage.set(2);
    expect(c.isCurrentPageBookmarked()).toBe(false);

    c.bookmarks.set([
      { id: 'b1', itemId: 'item-1', ordinal: 2, normalizedAnchor: 0, label: null, createdAt: '2026-01-01T00:00:00Z' },
    ]);
    expect(c.isCurrentPageBookmarked()).toBe(true);

    c.currentPage.set(3);
    expect(c.isCurrentPageBookmarked()).toBe(false);
  });

  it('loads the item bookmarks on init (list)', () => {
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [
        ...baseProviders(),
        // baseProviders()'s ActivatedRoute stub has no `snapshot` — fine for the
        // other describes here, which never drive ngOnInit far enough to reach
        // `route.snapshot.queryParamMap` (the "at=end" back-navigation check).
        // This test needs ngOnInit to run to completion so the bookmarks GET
        // actually fires, so it supplies a complete stub.
        { provide: ActivatedRoute, useValue: {
          paramMap: of({ get: () => 'item-1' }),
          snapshot: { queryParamMap: { get: () => null } },
        } },
      ],
    });
    const fixture = TestBed.createComponent(ReaderComponent);
    fixture.detectChanges(); // ngOnInit — fires the bookmarks GET among others
    const httpMock = TestBed.inject(HttpTestingController);

    const req = httpMock.expectOne('/api/v1/reading/item-1/bookmarks');
    expect(req.request.method).toBe('GET');
    req.flush([
      { id: 'b1', itemId: 'item-1', ordinal: 0, normalizedAnchor: 0, label: 'Cliffhanger', createdAt: '2026-01-01T00:00:00Z' },
    ]);

    expect(fixture.componentInstance.bookmarks().length).toBe(1);
    expect(fixture.componentInstance.bookmarks()[0].label).toBe('Cliffhanger');
  });

  it('toggleBookmark() POSTs a new bookmark at the current page when none exists (toggle)', () => {
    const c = create();
    const httpMock = TestBed.inject(HttpTestingController);
    c.itemId.set('item-1');
    c.currentPage.set(4);

    c.toggleBookmark();

    const req = httpMock.expectOne('/api/v1/reading/item-1/bookmarks');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ ordinal: 4 });
    req.flush({ id: 'b9' });

    expect(c.bookmarks()).toEqual([
      expect.objectContaining({ id: 'b9', ordinal: 4, itemId: 'item-1' }),
    ]);
    expect(c.isCurrentPageBookmarked()).toBe(true);
  });

  it('toggleBookmark() DELETEs the existing bookmark when the current page is already bookmarked (toggle)', () => {
    const c = create();
    const httpMock = TestBed.inject(HttpTestingController);
    c.currentPage.set(1);
    c.bookmarks.set([
      { id: 'b1', itemId: 'item-1', ordinal: 1, normalizedAnchor: 0, label: null, createdAt: '2026-01-01T00:00:00Z' },
    ]);

    c.toggleBookmark();

    // Note the delete route: bookmarks/{bookmarkId}, NOT nested under itemId.
    const req = httpMock.expectOne('/api/v1/reading/bookmarks/b1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);

    expect(c.bookmarks()).toEqual([]);
    expect(c.isCurrentPageBookmarked()).toBe(false);
  });

  it('deleteBookmark() (panel action) DELETEs and removes it from the list without touching others (delete)', () => {
    const c = create();
    const httpMock = TestBed.inject(HttpTestingController);
    c.bookmarks.set([
      { id: 'b1', itemId: 'item-1', ordinal: 1, normalizedAnchor: 0, label: null, createdAt: '2026-01-01T00:00:00Z' },
      { id: 'b2', itemId: 'item-1', ordinal: 5, normalizedAnchor: 0, label: 'Nice splash page', createdAt: '2026-01-01T00:00:00Z' },
    ]);

    c.deleteBookmark(c.bookmarks()[0]);

    const req = httpMock.expectOne('/api/v1/reading/bookmarks/b1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);

    expect(c.bookmarks().map((b) => b.id)).toEqual(['b2']);
  });

  it('jumpToBookmark() (panel action) seeks the reader to that bookmark\'s page', () => {
    const c = create();
    c.pages.set(makePages(6));
    c.view.set('paged');
    c.phase.set('ready');
    c.currentPage.set(0);

    c.jumpToBookmark({ id: 'b1', itemId: 'item-1', ordinal: 4, normalizedAnchor: 0, label: null, createdAt: '2026-01-01T00:00:00Z' });

    expect(c.currentPage()).toBe(4);
  });

  it('renders the bar\'s bookmark trigger reflecting the bookmarked state (1.41.0: a menu)', () => {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    const fixture = TestBed.createComponent(ReaderComponent);
    fixture.detectChanges(); // ngOnInit
    const c = fixture.componentInstance;
    c.pages.set(makePages(3));
    c.view.set('paged');
    c.phase.set('ready');
    c.currentPage.set(0);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    let trigger = el.querySelector('[aria-label="Bookmark menu"]') as HTMLButtonElement;
    expect(trigger).toBeTruthy();
    expect(trigger.textContent?.trim()).toBe('bookmark_border');

    c.bookmarks.set([
      { id: 'b1', itemId: 'item-1', ordinal: 0, normalizedAnchor: 0, label: null, createdAt: '2026-01-01T00:00:00Z' },
    ]);
    fixture.detectChanges();

    trigger = el.querySelector('[aria-label="Bookmark menu, this page is bookmarked"]') as HTMLButtonElement;
    expect(trigger).toBeTruthy();
    expect(trigger.textContent?.trim()).toBe('bookmark');
  });
});

describe('ReaderComponent page scrubber', () => {
  function create() {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.itemId.set('item-1');
    return c;
  }

  function railFraction(c: ReaderComponent, frac: number): number {
    return (c as unknown as { pageForRailFraction: (f: number) => number }).pageForRailFraction(frac);
  }

  /** A fake rail element with a 100px-wide box for deterministic fraction math. */
  function fakeRail(): HTMLElement {
    return {
      getBoundingClientRect: () => ({ left: 0, width: 100 }) as DOMRect,
      setPointerCapture: () => { /* noop */ },
      releasePointerCapture: () => { /* noop */ },
    } as unknown as HTMLElement;
  }

  it('maps a rail fraction to a page index (direction-aware)', () => {
    const c = create();
    c.pages.set(makePages(5)); // indices 0..4
    c.direction.set('ltr');
    expect(railFraction(c, 0)).toBe(0);
    expect(railFraction(c, 0.5)).toBe(2);
    expect(railFraction(c, 1)).toBe(4);
    // RTL mirrors: the left end of the rail is the LAST page.
    c.direction.set('rtl');
    expect(railFraction(c, 0)).toBe(4);
    expect(railFraction(c, 1)).toBe(0);
  });

  it('dragging updates the current page live and shows the prominent bubble', () => {
    const c = create();
    c.pages.set(makePages(5));
    c.view.set('paged');
    c.phase.set('ready');
    c.currentPage.set(0);
    const rail = fakeRail();

    c.onScrubStart(pointer({ pointerId: 1, clientX: 50, currentTarget: rail })); // frac .5 → page 2, but only on lift (1.54.0)
    expect(c.scrubbing()).toBe(true);
    expect(c.currentPage()).toBe(0);

    c.onScrubMove(pointer({ pointerId: 1, clientX: 100, currentTarget: rail })); // frac 1 → page 4
    expect(c.currentPage()).toBe(4);
  });

  it('releasing ends the scrub and persists progress once', () => {
    const c = create();
    const httpMock = TestBed.inject(HttpTestingController);
    c.pages.set(makePages(5));
    c.view.set('paged');
    c.phase.set('ready');
    const rail = fakeRail();

    c.onScrubStart(pointer({ pointerId: 1, clientX: 50, currentTarget: rail }));
    c.onScrubEnd(pointer({ pointerId: 1, clientX: 50, currentTarget: rail }));
    expect(c.scrubbing()).toBe(false);

    const req = httpMock.expectOne('/api/v1/reading/progress/item-1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.pageIndex).toBe(2);
    req.flush({ revision: 1, alreadyApplied: false });
  });

  // 1.8.0 slider rework: the thumb travels an inset track (its radius at both
  // ends), the fill tracks the thumb, and both mirror in RTL.
  it('slider pointer math is inset by the thumb radius so finger and thumb align', () => {
    const c = create();
    c.pages.set(makePages(5));
    c.view.set('paged');
    c.phase.set('ready');
    const rail = fakeRail(); // 100px wide → thumb travel is 11..89
    c.onScrubStart(pointer({ pointerId: 1, clientX: 11, currentTarget: rail }));
    expect(c.currentPage()).toBe(0);
    c.onScrubMove(pointer({ pointerId: 1, clientX: 89, currentTarget: rail }));
    expect(c.currentPage()).toBe(4);
    c.onScrubMove(pointer({ pointerId: 1, clientX: 5, currentTarget: rail })); // before the travel: clamps
    expect(c.currentPage()).toBe(0);
  });

  it('fill and thumb positions agree and mirror in RTL', () => {
    const c = create();
    c.pages.set(makePages(5));
    c.currentPage.set(1); // 25% along
    c.direction.set('ltr');
    expect(c.scrubThumbPct()).toBe(25);
    expect(c.scrubFillPct()).toBe(25);
    expect(c.scrubThumbLeft()).toBe('calc(11px + (100% - 22px) * 0.25)');
    c.direction.set('rtl');
    expect(c.scrubThumbPct()).toBe(75);
    expect(c.scrubFillPct()).toBe(25); // fill grows from the right, still 25% of the track
  });
});

describe('ReaderComponent webtoon auto-advance REMOVED (1.7.1 owner revert)', () => {
  // The 1.7.0 webtoon auto-next/auto-previous-on-scroll-up behavior is gone —
  // the scroll-up gesture fought the fullscreen-exit gesture on touch. These
  // are regression tests confirming scrolling to either edge never navigates;
  // the explicit chapter buttons (reader-bar arrows + end-of-chapter footer)
  // remain the only way to move between chapters in webtoon.
  function create() {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.itemId.set('item-1');
    return c;
  }

  function useFakeScroller(
    c: ReaderComponent,
    opts: { scrollTop: number; clientHeight: number; scrollHeight: number; pageHeights: number[] },
  ): void {
    let top = 0;
    const imgs = opts.pageHeights.map((h) => {
      const img = { offsetTop: top, offsetHeight: h } as unknown as HTMLElement;
      top += h;
      return img;
    });
    const el = {
      scrollTop: opts.scrollTop,
      clientHeight: opts.clientHeight,
      scrollHeight: opts.scrollHeight,
      querySelectorAll: () => imgs,
    } as unknown as HTMLElement;
    (c as unknown as { scroller: () => { nativeElement: HTMLElement } }).scroller = () => ({ nativeElement: el });
  }

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.runOnlyPendingTimers(); vi.useRealTimers(); vi.restoreAllMocks(); });

  it('scrolling to the true bottom never navigates, even with a next archive available', () => {
    const c = create();
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    c.pages.set(makePages(3));
    c.view.set('webtoon');
    c.currentPage.set(1);
    c.nextNeighbor.set({ id: 'next-item', displayName: 'Chapter 2' });
    useFakeScroller(c, { scrollTop: 1860, clientHeight: 160, scrollHeight: 2020, pageHeights: [1000, 1000, 20] });

    c.onWebtoonScroll();
    vi.advanceTimersByTime(5000); // well past the old 900ms dwell — still nothing

    expect(nav).not.toHaveBeenCalled();
  });

  it('scrolling up to the very top never navigates, even with a previous archive available', () => {
    const c = create();
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    c.pages.set(makePages(3));
    c.view.set('webtoon');
    c.prevNeighbor.set({ id: 'prev-item', displayName: 'Chapter 0' });

    useFakeScroller(c, { scrollTop: 1000, clientHeight: 160, scrollHeight: 2020, pageHeights: [1000, 1000, 20] });
    c.onWebtoonScroll();
    useFakeScroller(c, { scrollTop: 0, clientHeight: 160, scrollHeight: 2020, pageHeights: [1000, 1000, 20] });
    c.onWebtoonScroll();
    vi.advanceTimersByTime(5000);

    expect(nav).not.toHaveBeenCalled();
  });

  it('the explicit chapter buttons still navigate from webtoon (unaffected by the revert)', () => {
    const c = create();
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    c.view.set('webtoon');
    c.nextNeighbor.set({ id: 'next-item', displayName: 'Chapter 2' });
    c.prevNeighbor.set({ id: 'prev-item', displayName: 'Chapter 0' });

    c.nextChapter();
    expect(nav).toHaveBeenCalledWith(['/reader', 'next-item'], { replaceUrl: true });

    c.prevChapter();
    expect(nav).toHaveBeenCalledWith(['/reader', 'prev-item'], { queryParams: { at: 'end' }, replaceUrl: true });
  });
});

/**
 * 1.9.0 page-navigation transition. The transition is presentation-only (it never
 * changes which page is shown), reading-direction aware, and gated off where it
 * would be wrong (webtoon, scrubbing, zoomed/overflowing pages, the 'none' pref).
 */
describe('ReaderComponent page-navigation transition (1.9.0)', () => {
  function create() {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    localStorage.clear();
    localStorage.setItem('mangapixer-reader-upscaler', 'smooth'); // pre-1.25.0 flows: a device that chose Smooth (the default is Crisp since 1.25.0)
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.pages.set(makePages(6));
    c.view.set('paged');
    return c;
  }

  describe('enterSideForNav (reading-direction aware)', () => {
    it('LTR: forward enters from the right, backward from the left', () => {
      const c = create();
      c.direction.set('ltr');
      expect(c.enterSideForNav(true)).toBe('from-right');
      expect(c.enterSideForNav(false)).toBe('from-left');
    });

    it('RTL (manga): forward enters from the left, backward from the right', () => {
      const c = create();
      c.direction.set('rtl');
      expect(c.enterSideForNav(true)).toBe('from-left');
      expect(c.enterSideForNav(false)).toBe('from-right');
    });
  });

  it('goToPage sets navEnter from the travel direction before the page swaps', () => {
    const c = create();
    c.direction.set('ltr');
    c.currentPage.set(2);
    (c as unknown as { goToPage: (n: number) => void }).goToPage(3); // forward
    expect(c.currentPage()).toBe(3);
    expect(c.navEnter()).toBe('from-right');

    (c as unknown as { goToPage: (n: number) => void }).goToPage(1); // backward
    expect(c.navEnter()).toBe('from-left');
  });

  describe('pageAnimActive gating', () => {
    it('is active for slide on a normal (non-overflowing) paged view', () => {
      const c = create();
      TestBed.inject(ReaderPreferencesService).setPageAnimation('slide');
      c.overflowsX.set(false);
      c.zoomed.set(false);
      c.scrubbing.set(false);
      expect(c.pageAnimActive()).toBe(true);
    });

    it('is off when the preference is none', () => {
      const c = create();
      TestBed.inject(ReaderPreferencesService).setPageAnimation('none');
      expect(c.pageAnimActive()).toBe(false);
    });

    it('is off while scrubbing, when zoomed, when overflowing horizontally, and in webtoon', () => {
      const c = create();
      const prefs = TestBed.inject(ReaderPreferencesService);
      prefs.setPageAnimation('slide');

      c.scrubbing.set(true);
      expect(c.pageAnimActive()).toBe(false);
      c.scrubbing.set(false);

      c.zoomed.set(true);
      expect(c.pageAnimActive()).toBe(false);
      c.zoomed.set(false);

      c.overflowsX.set(true);
      expect(c.pageAnimActive()).toBe(false);
      c.overflowsX.set(false);

      c.view.set('webtoon');
      expect(c.pageAnimActive()).toBe(false);
    });
  });

  describe('swipe commit suppresses the spring-back (committing)', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => { vi.runOnlyPendingTimers(); vi.useRealTimers(); });

    it('beginCommit holds committing true then clears it after the transition window', () => {
      const c = create();
      expect(c.committing()).toBe(false);
      (c as unknown as { beginCommit: () => void }).beginCommit();
      expect(c.committing()).toBe(true);
      vi.advanceTimersByTime(250);
      expect(c.committing()).toBe(false);
    });
  });
});

/**
 * 1.9.0 onboarding: the reader help overlay auto-shows on the FIRST reader open on
 * a device (localStorage-persisted, per-device) and never again, while the manual
 * '?' control still reopens it any time.
 */
describe('ReaderComponent onboarding help auto-show (1.9.0)', () => {
  function create() {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    return TestBed.createComponent(ReaderComponent).componentInstance;
  }

  beforeEach(() => { localStorage.clear(); localStorage.setItem('mangapixer-reader-upscaler', 'smooth'); });

  it('auto-shows help the first time and records it seen (per-device)', () => {
    const c = create();
    const prefs = TestBed.inject(ReaderPreferencesService);
    expect(prefs.hasSeenHelp()).toBe(false);

    (c as unknown as { maybeAutoShowHelp: () => void }).maybeAutoShowHelp();

    expect(c.helpVisible()).toBe(true);
    expect(prefs.hasSeenHelp()).toBe(true);
    expect(localStorage.getItem(ReaderPreferencesService.HelpSeenKey)).toBe('1');
  });

  it('does not auto-show again within the same instance (per-instance guard)', () => {
    const c = create();
    (c as unknown as { maybeAutoShowHelp: () => void }).maybeAutoShowHelp();
    c.closeHelp();
    (c as unknown as { maybeAutoShowHelp: () => void }).maybeAutoShowHelp();
    expect(c.helpVisible()).toBe(false);
  });

  it('does not auto-show for a device that has already seen it', () => {
    // Seed the per-device flag before the component (and its service) exist.
    localStorage.setItem(ReaderPreferencesService.HelpSeenKey, '1');
    const c = create();
    expect(TestBed.inject(ReaderPreferencesService).hasSeenHelp()).toBe(true);
    (c as unknown as { maybeAutoShowHelp: () => void }).maybeAutoShowHelp();
    expect(c.helpVisible()).toBe(false);
  });
});

/**
 * 1.10.0 phone controls (finding F2) + menu highlight (finding F4).
 *
 * At handset width (CDK XSmall) the bar keeps only Next archive + Fullscreen +
 * a "Reader options" trigger that opens the options bottom sheet; everywhere
 * else the full desktop/tablet bar (10 controls as of the 1.17.0 bookmark
 * toggle + panel trigger) is UNCHANGED (guarded here so a later change cannot
 * silently drift the desktop/tablet chrome). The reader menus mark the
 * active option with the `selected-option` highlight, not a checkmark; they
 * render in a CDK overlay so the tests open them and query `document` (same
 * approach as the 1.8.1 browse View-menu tests).
 */
describe('ReaderComponent phone controls + menu highlight (1.10.0)', () => {
  function render(compact: boolean) {
    const breakpoints = {
      observe: () => of({ matches: compact, breakpoints: {} }),
      isMatched: () => compact,
    };
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [
        ...baseProviders(),
        { provide: BreakpointObserver, useValue: breakpoints },
        // A complete route stub: ngOnInit then runs to the end instead of leaving a deferred error behind, which a test
        // that waits a task (a menu leaving the overlay) would otherwise collect.
        { provide: ActivatedRoute, useValue: { paramMap: of({ get: () => 'item-1' }), snapshot: { queryParamMap: { get: () => null } } } },
      ],
    });
    const fixture = TestBed.createComponent(ReaderComponent);
    fixture.detectChanges(); // ngOnInit
    const c = fixture.componentInstance;
    c.pages.set(makePages(3));
    c.view.set('paged');
    c.phase.set('ready');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const labels = () => Array.from(el.querySelectorAll<HTMLElement>('.reader-toolbar button'))
      .map((b) => b.getAttribute('aria-label'));
    return { fixture, c, el, labels };
  }
  afterEach(() => vi.restoreAllMocks());

  it('PHONE: the bar keeps only Back, Next archive, Fullscreen and the Reader options trigger', () => {
    const { c, labels } = render(true);
    expect(c.compact()).toBe(true);
    expect(labels()).toEqual(['Back to folder', 'No next archive', 'Enter fullscreen', 'Reader options']);
  });

  it('PHONE: the options trigger is an accessible menu button (haspopup + expanded state)', () => {
    const { c, el, fixture } = render(true);
    const trigger = el.querySelector('.options-trigger') as HTMLElement;
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    c.optionsOpen.set(true);
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });

  it('DESKTOP / TABLET: the grouped bar (1.41.0) - arrows, bookmark menu, favorite, Display, Quality, help, fullscreen', () => {
    const { c, labels } = render(false);
    expect(c.compact()).toBe(false);
    expect(labels()).toEqual([
      'Back to folder',
      'No previous archive', 'No next archive',
      // (Series info sits here when the archive has series information - reader-top-bar.spec.ts.)
      'Bookmark menu', 'Add to favorites', 'Rate this archive or its folder', 'Display', 'Quality',
      'Reading help', 'Enter fullscreen',
    ]);
  });

  it('DESKTOP webtoon: the same bar - no width slider, transition or tap-to-scroll button of its own (1.41.0)', () => {
    const { c, fixture, el, labels } = render(false);
    const paged = labels();
    c.view.set('webtoon');
    fixture.detectChanges();
    expect(labels()).toEqual(paged);
    expect(el.querySelector('.reader-toolbar mat-slider')).toBeNull();
  });

  it('DESKTOP: the Display trigger shows the reading mode on screen', () => {
    const { c, fixture, el } = render(false);
    const icon = () => (el.querySelector('.reader-toolbar button[aria-label="Display"] mat-icon') as HTMLElement).textContent?.trim();
    expect(icon()).toBe('crop_portrait');
    c.view.set('webtoon');
    fixture.detectChanges();
    expect(icon()).toBe('view_day');
  });

  it('PHONE webtoon: the bar width slider moves into the sheet too', () => {
    const { c, el, fixture } = render(true);
    c.view.set('webtoon');
    fixture.detectChanges();
    expect(el.querySelector('.reader-toolbar .width-slider')).toBeNull();
    expect(el.querySelector('.options-trigger')).toBeTruthy();
  });

  it('openOptions opens the sheet with the reader as host, pins the chrome, and releases it on dismiss', () => {
    const { c } = render(true);
    const dismissed = new Subject<void>();
    const open = vi.spyOn(TestBed.inject(MatBottomSheet), 'open')
      .mockReturnValue({ afterDismissed: () => dismissed.asObservable() } as unknown as MatBottomSheetRef<ReaderOptionsSheetComponent>);

    c.openOptions();
    expect(open).toHaveBeenCalledTimes(1);
    const [component, config] = open.mock.calls[0];
    expect(component).toBe(ReaderOptionsSheetComponent);
    expect(config?.data).toBe(c);
    expect(config?.panelClass).toBe('reader-options-sheet');
    expect(c.optionsOpen()).toBe(true);
    expect(c.menuOpen()).toBe(true);

    c.openOptions(); // a re-entrant tap while open is a no-op
    expect(open).toHaveBeenCalledTimes(1);

    dismissed.next();
    expect(c.optionsOpen()).toBe(false);
    expect(c.menuOpen()).toBe(false);
  });

  it('setDirection sets an explicit direction (the sheet radio pair); toggleDirection still flips', () => {
    const { c } = render(false);
    c.setDirection('rtl');
    expect(c.direction()).toBe('rtl');
    c.setDirection('rtl');
    expect(c.direction()).toBe('rtl');
    c.toggleDirection();
    expect(c.direction()).toBe('ltr');
  });

  /** Open an overlay menu through its bar trigger and return the panel. */
  function openMenu(el: HTMLElement, fixture: ComponentFixture<ReaderComponent>, triggerLabel: string): HTMLElement {
    (el.querySelector(`.reader-toolbar button[aria-label="${triggerLabel}"]`) as HTMLElement).click();
    fixture.detectChanges();
    const panel = document.querySelector('.reader-options-menu') as HTMLElement;
    expect(panel, 'the reader-options-menu overlay panel').not.toBeNull();
    return panel;
  }
  function items(panel: HTMLElement): HTMLElement[] {
    return Array.from(panel.querySelectorAll<HTMLElement>('button[mat-menu-item]'));
  }
  function itemByLabel(panel: HTMLElement, label: string): HTMLElement {
    const match = items(panel).find((i) => (i.textContent ?? '').replace(/\s+/g, ' ').trim().endsWith(label));
    expect(match, `menu item ending with "${label}"`).toBeDefined();
    return match!;
  }

  /** The items of one labelled group of a menu panel. */
  function groupItems(panel: HTMLElement, group: string): HTMLElement[] {
    return Array.from(panel.querySelectorAll<HTMLElement>(`[role="group"][aria-label="${group}"] button[mat-menu-item]`));
  }

  it('F4 Display menu, Layout: menuitemradio items, the active one highlighted with its OWN glyph (no tick)', () => {
    const { c, el, fixture } = render(false);
    c.viewPref.set('spread');
    c.coverIsStandalone.set(true);
    c.view.set('spread');
    fixture.detectChanges();
    const panel = openMenu(el, fixture, 'Display');

    const layout = groupItems(panel, 'Layout');
    expect(layout.length).toBe(5);
    for (const item of items(panel)) expect(item.getAttribute('role')).toBe('menuitemradio');
    const on = itemByLabel(panel, 'Double page (shifted)');
    expect(on.classList.contains('selected-option')).toBe(true);
    expect(on.getAttribute('aria-checked')).toBe('true');
    expect(on.querySelector('mat-icon')?.textContent?.trim()).toBe('auto_stories');
    for (const item of layout) {
      expect(item.querySelector('mat-icon')?.textContent?.trim()).not.toBe('check');
      if (item !== on) {
        expect(item.classList.contains('selected-option')).toBe(false);
        expect(item.getAttribute('aria-checked')).toBe('false');
      }
    }
  });

  it('F4 Display menu: Layout, Image fit, Reading direction and Page transition, each with one highlighted option', () => {
    const { c, el, fixture } = render(false);
    c.setFitMode('width');
    c.direction.set('rtl');
    fixture.detectChanges();
    const panel = openMenu(el, fixture, 'Display');
    const groups = Array.from(panel.querySelectorAll('[role="group"]')).map((g) => g.getAttribute('aria-label'));
    expect(groups).toEqual(['Layout', 'Image fit', 'Reading direction', 'Page transition']);
    for (const g of groups) {
      const on = groupItems(panel, g!).filter((i) => i.getAttribute('aria-checked') === 'true');
      expect(on.length, `${g} has one checked option`).toBe(1);
      expect(on[0].classList.contains('selected-option')).toBe(true);
    }
    expect(itemByLabel(panel, 'Single page').getAttribute('aria-checked')).toBe('true'); // the server's view, no device pick
    expect(itemByLabel(panel, 'Fit width').getAttribute('aria-checked')).toBe('true');
    expect(itemByLabel(panel, 'Fit screen').getAttribute('aria-checked')).toBe('false');
    expect(itemByLabel(panel, 'Right to left').getAttribute('aria-checked')).toBe('true');
    expect(groupItems(panel, 'Image fit').map((i) => i.getAttribute('aria-label'))).toEqual([
      'Image fit: Fit screen', 'Image fit: Fit width', 'Image fit: Fit height', 'Image fit: Original size',
    ]);
    expect(groupItems(panel, 'Image fit').every((i) => !!i.querySelector('mat-icon'))).toBe(true); // every option keeps a glyph
  });

  /** A picked item closes its menu; the panel leaves the overlay on the next task. */
  const menuGone = () => new Promise((r) => setTimeout(r));

  it('Display menu picks apply through the reader (fit, direction, layout)', async () => {
    const { c, el, fixture } = render(false);
    let panel = openMenu(el, fixture, 'Display');
    itemByLabel(panel, 'Original size').click();
    fixture.detectChanges();
    expect(c.fitMode()).toBe('original');
    await menuGone();
    panel = openMenu(el, fixture, 'Display');
    itemByLabel(panel, 'Right to left').click();
    fixture.detectChanges();
    expect(c.direction()).toBe('rtl');
    await menuGone();
    const choose = vi.spyOn(c, 'chooseView');
    panel = openMenu(el, fixture, 'Display');
    itemByLabel(panel, 'Vertical (webtoon)').click();
    expect(choose).toHaveBeenCalledWith('webtoon');
  });

  it('Display menu in webtoon: Page width replaces Image fit, no direction, Tap to scroll replaces the transition', () => {
    const { c, el, fixture } = render(false);
    c.view.set('webtoon');
    fixture.detectChanges();
    const panel = openMenu(el, fixture, 'Display');
    const groups = Array.from(panel.querySelectorAll('[role="group"]')).map((g) => g.getAttribute('aria-label'));
    expect(groups).toEqual(['Layout', 'Page width', 'Tap to scroll', 'Edge taps']); // Edge taps: 1.41.0 vertical edge zones
    expect(panel.querySelector('[role="group"][aria-label="Page width"] input[type="range"]')).toBeTruthy();
    expect(itemByLabel(panel, 'Vertical (webtoon)').getAttribute('aria-checked')).toBe('true');
    expect(groupItems(panel, 'Tap to scroll').map((i) => i.getAttribute('aria-label')))
      .toEqual(['Tap to scroll: Off', 'Tap to scroll: 80%', 'Tap to scroll: 90%', 'Tap to scroll: 100%']);
  });

  it('Display menu: Tab from an item reaches the Page width slider instead of closing the menu', () => {
    const { c, el, fixture } = render(false);
    c.view.set('webtoon');
    fixture.detectChanges();
    const panel = openMenu(el, fixture, 'Display');
    const slider = panel.querySelector('input[type="range"]') as HTMLInputElement;
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    itemByLabel(panel, 'Single page').dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(slider);
    // The slider keeps its own arrow keys: they never reach the menu's item navigation.
    const arrow = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
    const reached = vi.fn();
    document.body.addEventListener('keydown', reached);
    slider.dispatchEvent(arrow);
    document.body.removeEventListener('keydown', reached);
    expect(reached).not.toHaveBeenCalled();
  });

  it('Bookmark menu: the trigger shows the page\'s state; the items bookmark / unbookmark and open the list', async () => {
    const { c, el, fixture } = render(false);
    const trigger = () => el.querySelector('.reader-toolbar button.bookmark-trigger') as HTMLElement;
    expect(trigger().getAttribute('aria-label')).toBe('Bookmark menu');
    expect(trigger().textContent).toContain('bookmark_border');
    const toggle = vi.spyOn(c, 'toggleBookmark').mockImplementation(() => { /* no HTTP */ });
    let panel = openMenu(el, fixture, 'Bookmark menu');
    const add = items(panel).find((i) => i.getAttribute('aria-label') === 'Bookmark this page')!;
    expect(add.textContent).toContain('Bookmark this page');
    add.click();
    fixture.detectChanges();
    expect(toggle).toHaveBeenCalledTimes(1);
    await menuGone();

    c.bookmarks.set([{ id: 'b1', itemId: 'item-1', ordinal: 0, normalizedAnchor: 0, label: null, createdAt: '2026-01-01T00:00:00Z' }]);
    c.currentPage.set(0);
    fixture.detectChanges();
    expect(trigger().getAttribute('aria-label')).toBe('Bookmark menu, this page is bookmarked');
    expect(trigger().textContent).toContain('bookmark');
    expect(trigger().textContent).not.toContain('bookmark_border');
    expect(trigger().classList.contains('marked')).toBe(true);
    panel = openMenu(el, fixture, 'Bookmark menu, this page is bookmarked');
    expect(items(panel).find((i) => i.getAttribute('aria-label') === 'Remove bookmark from this page')!.textContent)
      .toContain('Remove bookmark');
  });

  it('Bookmark menu: "Bookmarks..." opens the list once the menu has closed, and the list keeps the chrome pinned', () => {
    const { c, el, fixture } = render(false);
    const dismissed = new Subject<void>();
    const open = vi.spyOn(TestBed.inject(MatBottomSheet), 'open')
      .mockReturnValue({ afterDismissed: () => dismissed.asObservable() } as never);
    const panel = openMenu(el, fixture, 'Bookmark menu');
    expect(c.menuOpen()).toBe(true);
    items(panel).find((i) => i.getAttribute('aria-label') === 'Bookmarks')!.click();
    fixture.detectChanges();
    expect(open).toHaveBeenCalledTimes(1);
    expect(c.menuOpen(), 'pinned under the list').toBe(true);
    dismissed.next();
    expect(c.menuOpen()).toBe(false);
  });
});

/**
 * Webtoon tap-to-scroll (1.11.0). Free scroll stays the
 * default; on top of it a tap resolves by vertical thirds (top = back a screen,
 * bottom = forward, centre = toggle chrome) and a horizontal swipe steps a screen.
 * The step is a per-device preference (`WebtoonNavPreferencesService`); 0 = off
 * restores the pre-1.11.0 "tap anywhere toggles chrome" reader. Driven through
 * the public handlers with a fake scroller (deterministic geometry).
 */
describe('ReaderComponent webtoon tap-to-scroll (1.11.0)', () => {
  function create() {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    localStorage.clear();
    localStorage.setItem('mangapixer-reader-upscaler', 'smooth'); // pre-1.25.0 flows: a device that chose Smooth (the default is Crisp since 1.25.0)
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.itemId.set('item-1');
    c.pages.set(makePages(10));
    c.view.set('webtoon');
    c.phase.set('ready');
    return c;
  }

  /** A fake scroller: 600px tall viewport over a 5000px strip, positioned at y=100 on screen. */
  function useFakeScroller(c: ReaderComponent, scrollTop = 1000) {
    const calls: ScrollToOptions[] = [];
    const el = {
      scrollTop, clientHeight: 600, scrollHeight: 5000,
      getBoundingClientRect: () => ({ top: 100, height: 600 }) as DOMRect,
      scrollTo: (opts: ScrollToOptions) => calls.push(opts),
      querySelectorAll: () => [],
    } as unknown as HTMLElement;
    (c as unknown as { scroller: () => { nativeElement: HTMLElement } }).scroller = () => ({ nativeElement: el });
    return { el, calls };
  }

  function tap(clientY: number, target: Partial<HTMLElement> = {}): MouseEvent {
    return { clientY, target: { closest: () => null, ...target } } as unknown as MouseEvent;
  }

  it('defaults to a 90% step (on) per device, persisted in localStorage', () => {
    create();
    const nav = TestBed.inject(WebtoonNavPreferencesService);
    expect(nav.tapStep()).toBe(90);
    expect(nav.tapZonesEnabled()).toBe(true);
    nav.setTapStep(80);
    expect(localStorage.getItem(WebtoonNavPreferencesService.TapStepKey)).toBe('80');
    nav.setTapStep(0);
    expect(nav.tapZonesEnabled()).toBe(false);
  });

  it('bottom third scrolls forward ~one screen (90% overlap step), top third scrolls back', () => {
    const c = create();
    const { calls } = useFakeScroller(c, 1000);
    c.onWebtoonTap(tap(100 + 550)); // bottom third of a 600px viewport starting at y=100
    expect(calls.at(-1)).toEqual({ top: 1540, behavior: 'smooth' }); // 1000 + 0.9 * 600
    c.onWebtoonTap(tap(100 + 50)); // top third
    expect(calls.at(-1)).toEqual({ top: 460, behavior: 'smooth' });  // 1000 - 540
  });

  it('centre third toggles the chrome (fullscreen) instead of scrolling, after the double-tap window (1.41.0)', () => {
    vi.useFakeTimers();
    const c = create();
    const { calls } = useFakeScroller(c);
    c.isFullscreen.set(true);
    c.chromeVisible.set(true);
    c.onWebtoonTap(tap(100 + 300));
    vi.advanceTimersByTime(DoubleTapWindowMs);
    expect(calls.length).toBe(0);
    expect(c.chromeVisible()).toBe(false);
    vi.useRealTimers();
  });

  it('honours the chosen step and clamps at both ends of the strip', () => {
    const c = create();
    TestBed.inject(WebtoonNavPreferencesService).setTapStep(100);
    const { el, calls } = useFakeScroller(c, 4200); // 200px from the bottom (max 4400)
    c.onWebtoonTap(tap(100 + 590));
    expect(calls.at(-1)).toEqual({ top: 4400, behavior: 'smooth' }); // clamped, not 4800
    (el as unknown as { scrollTop: number }).scrollTop = 4400;
    c.onWebtoonTap(tap(100 + 590));
    expect(calls.length).toBe(1); // already at the bottom: nothing to do, and NO chapter advance
  });

  it('off: a tap anywhere toggles the chrome (the pre-1.11.0 reader) and the scroller stays native (bar double-tap zoom)', () => {
    vi.useFakeTimers();
    const c = create();
    TestBed.inject(WebtoonNavPreferencesService).setTapStep(0);
    const { calls } = useFakeScroller(c);
    c.isFullscreen.set(true);
    c.chromeVisible.set(true);
    c.onWebtoonTap(tap(100 + 590)); // bottom third would scroll if zones were on
    vi.advanceTimersByTime(DoubleTapWindowMs);
    expect(calls.length).toBe(0);
    expect(c.chromeVisible()).toBe(false);
    // Pans and the pinch stay native; only the browser's double-tap zoom is off (a double tap is fullscreen, 1.41.0).
    expect(c.webtoonTouchAction()).toBe('manipulation');
    vi.useRealTimers();
  });

  it('touch-action claims horizontal drags only while on and not pinch-zoomed', () => {
    const c = create();
    expect(c.webtoonTouchAction()).toBe('pan-y pinch-zoom');
    c.zoomed.set(true);
    expect(c.webtoonTouchAction()).toBe('manipulation');
  });

  it('a tap on the end-of-chapter footer buttons is left to the button', () => {
    const c = create();
    const { calls } = useFakeScroller(c);
    const button = document.createElement('button');
    c.onWebtoonTap(tap(100 + 590, { closest: (sel: string) => (sel === 'button' ? button : null) } as Partial<HTMLElement>));
    expect(calls.length).toBe(0);
  });

  it('a horizontal swipe steps a screen (left = forward, right = back) and swallows its ghost click', () => {
    const c = create();
    const { calls } = useFakeScroller(c, 1000);
    c.onReaderPointerDown(pointer({ pointerId: 1, clientX: 200, clientY: 300, timeStamp: 0 }));
    c.onReaderPointerMove(pointer({ pointerId: 1, clientX: 140, clientY: 302, timeStamp: 60 }));
    expect(c.swipeDx()).toBe(0); // the strip never follows the finger sideways
    c.onReaderPointerUp(pointer({ pointerId: 1, clientX: 90, clientY: 305, timeStamp: 100 }));
    expect(calls.at(-1)).toEqual({ top: 1540, behavior: 'smooth' });
    c.onWebtoonTap(tap(100 + 590)); // the click the browser synthesizes on release
    expect(calls.length).toBe(1);

    c.onReaderPointerDown(pointer({ pointerId: 2, clientX: 90, clientY: 300, timeStamp: 1000 }));
    c.onReaderPointerUp(pointer({ pointerId: 2, clientX: 200, clientY: 300, timeStamp: 1100 }));
    expect(calls.at(-1)).toEqual({ top: 460, behavior: 'smooth' });
  });

  it('a vertical drag in webtoon is never ours (native scroll), and currentPage is untouched by gestures', () => {
    const c = create();
    const { calls } = useFakeScroller(c);
    c.currentPage.set(3);
    c.onReaderPointerDown(pointer({ pointerId: 1, clientX: 200, clientY: 300, timeStamp: 0 }));
    c.onReaderPointerMove(pointer({ pointerId: 1, clientX: 202, clientY: 340, timeStamp: 30 })); // locks 'y'
    c.onReaderPointerUp(pointer({ pointerId: 1, clientX: 60, clientY: 345, timeStamp: 100 }));
    expect(calls.length).toBe(0);
    expect(c.currentPage()).toBe(3);
  });

  it('scrolls instantly under prefers-reduced-motion', () => {
    const c = create();
    const { calls } = useFakeScroller(c, 1000);
    const original = window.matchMedia;
    window.matchMedia = (() => ({ matches: true })) as unknown as typeof window.matchMedia;
    try {
      c.scrollWebtoonBy(1);
    } finally {
      window.matchMedia = original;
    }
    expect(calls.at(-1)).toEqual({ top: 1540, behavior: 'auto' });
  });
});

/**
 * Adaptive double page (1.11.0). A synthetic two-up
 * spread on a narrow PORTRAIT screen (CDK HandsetPortrait) makes each page tiny,
 * so the reader renders single pages there while the CHOSEN mode stays "Double
 * page" (menus keep highlighting it, the preference persists) and the pairing
 * comes back the moment the device is rotated / widened. Only the app's own
 * pairing is gated: a wide source page (a stitched spread) renders exactly as it
 * always did, alone and full width. Breakpoints are stubbed per query.
 */
describe('ReaderComponent adaptive double page on narrow portrait (1.11.0)', () => {
  function create(narrowPortrait: boolean) {
    const matches = (q: string | readonly string[]) => q === Breakpoints.HandsetPortrait && narrowPortrait;
    const breakpoints = {
      observe: (q: string | readonly string[]) => of({ matches: matches(q), breakpoints: {} }),
      isMatched: (q: string | readonly string[]) => matches(q),
    };
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [...baseProviders(), { provide: BreakpointObserver, useValue: breakpoints }],
    });
    localStorage.clear();
    localStorage.setItem('mangapixer-reader-upscaler', 'smooth'); // pre-1.25.0 flows: a device that chose Smooth (the default is Crisp since 1.25.0)
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.itemId.set('item-1');
    c.pages.set(makePages(6)); // standalone cover: [0],[1,2],[3,4],[5]
    c.coverIsStandalone.set(true);
    c.view.set('spread');
    c.phase.set('ready');
    return c;
  }
  const effectiveIndex = (c: ReaderComponent) =>
    (c as unknown as { effectivePageIndex: () => number }).effectivePageIndex();

  it('renders single pages, steps one page at a time and persists a single-page index, while view() stays spread', () => {
    const c = create(true);
    expect(c.narrowPortrait()).toBe(true);
    expect(c.view()).toBe('spread');          // the choice (menus highlight it)
    expect(c.effectiveView()).toBe('paged');  // what is on screen
    c.currentPage.set(1);
    expect(c.currentSpreadEntries().map((e) => e.entryKey)).toEqual(['p1']);
    c.nextPage();
    expect(c.currentPage()).toBe(2);          // not 3 (the next pair)
    expect(effectiveIndex(c)).toBe(2);        // progress is the page shown, not a pair's last index
    c.currentPage.set(5);
    expect((c as unknown as { isAtEnd: () => boolean }).isAtEnd()).toBe(true);
  });

  it('keeps the two-up pairing on a wide / landscape screen', () => {
    const c = create(false);
    expect(c.effectiveView()).toBe('spread');
    c.currentPage.set(1);
    expect(c.currentSpreadEntries().map((e) => e.entryKey)).toEqual(['p1', 'p2']);
    c.nextPage();
    expect(c.currentPage()).toBe(3);
    expect(effectiveIndex(c)).toBe(4);
  });

  it('is live: the pairing comes straight back when the screen stops being narrow portrait', () => {
    const narrow = new Subject<{ matches: boolean; breakpoints: Record<string, boolean> }>();
    const breakpoints = {
      observe: (q: string | readonly string[]) =>
        q === Breakpoints.HandsetPortrait ? narrow : of({ matches: false, breakpoints: {} }),
      isMatched: (q: string | readonly string[]) => q === Breakpoints.HandsetPortrait,
    };
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [...baseProviders(), { provide: BreakpointObserver, useValue: breakpoints }],
    });
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.pages.set(makePages(6));
    c.view.set('spread');
    c.currentPage.set(1);
    expect(c.currentSpreadEntries().length).toBe(1);
    narrow.next({ matches: false, breakpoints: {} }); // rotated to landscape
    expect(c.narrowPortrait()).toBe(false);
    expect(c.currentSpreadEntries().length).toBe(2);
  });

  it('never touches the pairing model itself, nor single-page / webtoon views', () => {
    const c = create(true);
    expect(c.spreads()).toEqual([[0], [1, 2], [3, 4], [5]]); // spreads() is the model; only rendering is gated
    c.view.set('paged');
    expect(c.effectiveView()).toBe('paged');
    c.view.set('webtoon');
    expect(c.effectiveView()).toBe('webtoon');
  });

  it('leaves a natural wide page (stitched spread) exactly as before: alone, in either orientation', () => {
    for (const narrow of [true, false]) {
      const c = create(narrow);
      const pages = makePages(4);
      pages[2] = { ...pages[2], width: 2000, height: 1200 }; // a landscape source page
      c.pages.set(pages);
      c.coverIsStandalone.set(false);
      expect(c.spreads()).toEqual([[0, 1], [2], [3]]);
      c.currentPage.set(2);
      expect(c.currentSpreadEntries().map((e) => e.entryKey)).toEqual(['p2']);
      TestBed.resetTestingModule();
    }
  });

  it('chooseSpread on a narrow portrait screen keeps the choice (persisted) and says why the page did not change', () => {
    const c = create(true);
    // The reader's own instance: MatSnackBarModule provides MatSnackBar in the
    // standalone component's environment injector, not the TestBed root.
    const snack = vi.spyOn((c as unknown as { snackBar: MatSnackBar }).snackBar, 'open')
      .mockImplementation(() => ({}) as never);
    c.view.set('paged');
    c.chooseSpread(true);
    expect(c.view()).toBe('spread');
    expect(c.viewPref()).toBe('spread');
    expect(localStorage.getItem('mangapixer-reader-view')).toBe('spread');
    expect(snack).toHaveBeenCalledTimes(1);
    expect(String(snack.mock.calls[0][0])).toContain('landscape');
    // The phone sheet carries the note inline, so no toast is stacked under it.
    c.optionsOpen.set(true);
    c.chooseSpread(false);
    expect(snack).toHaveBeenCalledTimes(1);
  });

  it('does not toast on a wide screen', () => {
    const c = create(false);
    // The reader's own instance: MatSnackBarModule provides MatSnackBar in the
    // standalone component's environment injector, not the TestBed root.
    const snack = vi.spyOn((c as unknown as { snackBar: MatSnackBar }).snackBar, 'open')
      .mockImplementation(() => ({}) as never);
    c.chooseSpread(true);
    expect(snack).not.toHaveBeenCalled();
  });
});

/**
 * Page-turn ghost (1.11.0). The page(s) just left stay
 * rendered underneath the incoming row for the length of the Slide / Reveal
 * transition, so the wipe / push runs over the OLD page instead of the dark
 * background, then they are dropped. Never held where no transition plays.
 */
describe('ReaderComponent page-turn ghost (1.11.0)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.runOnlyPendingTimers(); vi.useRealTimers(); });

  function create(animation: 'slide' | 'reveal' | 'none') {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    localStorage.clear();
    localStorage.setItem('mangapixer-reader-upscaler', 'smooth'); // pre-1.25.0 flows: a device that chose Smooth (the default is Crisp since 1.25.0)
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    TestBed.inject(ReaderPreferencesService).setPageAnimation(animation);
    c.itemId.set('item-1');
    c.pages.set(makePages(6));
    c.view.set('paged');
    c.phase.set('ready');
    c.currentPage.set(2);
    return c;
  }
  const go = (c: ReaderComponent, n: number) => (c as unknown as { goToPage: (n: number) => void }).goToPage(n);

  it('page-turn keyframes fill backwards only, so no transform is held after the turn (1.22.2)', () => {
    // A held translate3d kept the page on its own compositing layer under the
    // Enhance canvas; on iPad that could leave the canvas black after a tap turn.
    // The compiled component styles (the unit-test build does not attach them to
    // the DOM); emulated encapsulation prefixes keyframe names with a scope id.
    const css = (ReaderComponent as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles.join('\n');
    const rules = css.match(/animation:\s*\S*mp-(?:slide|reveal)-from-[a-z]+[^;}]*/g) ?? [];
    expect(rules.length).toBe(4);
    for (const rule of rules) {
      expect(rule).toMatch(/\bbackwards\b/);
      expect(rule).not.toMatch(/\b(?:both|forwards)\b/);
    }
  });

  it('Slide: holds the outgoing page for the 220ms transition, then drops it', () => {
    const c = create('slide');
    go(c, 3);
    expect(c.currentPage()).toBe(3);
    expect(c.outgoing().map((e) => e.entryKey)).toEqual(['p2']);
    vi.advanceTimersByTime(219);
    expect(c.outgoing().length).toBe(1);
    vi.advanceTimersByTime(1);
    expect(c.outgoing()).toEqual([]);
  });

  it('Reveal: holds for the 300ms wipe (the durations mirror the CSS)', () => {
    const c = create('reveal');
    go(c, 1);
    expect(c.outgoing().map((e) => e.entryKey)).toEqual(['p2']);
    vi.advanceTimersByTime(299);
    expect(c.outgoing().length).toBe(1);
    vi.advanceTimersByTime(1);
    expect(c.outgoing()).toEqual([]);
  });

  it('a second turn inside the window replaces the ghost and restarts the clock', () => {
    const c = create('slide');
    go(c, 3);
    vi.advanceTimersByTime(150);
    go(c, 4);
    expect(c.outgoing().map((e) => e.entryKey)).toEqual(['p3']);
    vi.advanceTimersByTime(150); // 300ms after the first turn: the second is still playing
    expect(c.outgoing().length).toBe(1);
    vi.advanceTimersByTime(70);
    expect(c.outgoing()).toEqual([]);
  });

  it('Double page: the whole outgoing pair is held', () => {
    const c = create('slide');
    c.view.set('spread');
    c.coverIsStandalone.set(true); // [0],[1,2],[3,4],[5]
    c.currentPage.set(1);
    c.nextPage();
    expect(c.currentPage()).toBe(3);
    expect(c.outgoing().map((e) => e.entryKey)).toEqual(['p1', 'p2']);
  });

  it('is never held for None, where the animation is gated off, or under reduced motion', () => {
    const none = create('none');
    go(none, 3);
    expect(none.outgoing()).toEqual([]);
    TestBed.resetTestingModule();

    const zoomed = create('slide');
    zoomed.zoomed.set(true); // pageAnimActive false: no transition, so no ghost either
    go(zoomed, 3);
    expect(zoomed.outgoing()).toEqual([]);
    TestBed.resetTestingModule();

    const reduced = create('reveal');
    const original = window.matchMedia;
    window.matchMedia = (() => ({ matches: true })) as unknown as typeof window.matchMedia;
    try {
      go(reduced, 3);
    } finally {
      window.matchMedia = original;
    }
    expect(reduced.outgoing()).toEqual([]);
  });

  it('ngOnDestroy clears a pending ghost timer', () => {
    const c = create('reveal');
    go(c, 3);
    const before = vi.getTimerCount();
    expect(before).toBeGreaterThan(0);
    c.ngOnDestroy();
    expect(vi.getTimerCount()).toBeLessThan(before);
  });
});

/**
 * Solid .cb7/.7z archives (SharpCompress reports every 7z as solid) analyze fine
 * but can never be read page-by-page; the server persister now records
 * AnalysisState=Unsupported with AnalysisError="unsupported_solid" instead of
 * marking the item ready. These tests cover the reader's half: mapping that error
 * code to a specific message rather than the generic unsupported-format fallback.
 */
describe('ReaderComponent unsupported_solid error mapping', () => {
  function create() {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    return TestBed.createComponent(ReaderComponent).componentInstance;
  }
  const mapErrorCode = (c: ReaderComponent, code: string | null | undefined, fallback?: string | null) =>
    (c as unknown as { mapErrorCode: (code: string | null | undefined, fallback?: string | null) => string })
      .mapErrorCode(code, fallback);
  const terminalMessage = (c: ReaderComponent, r: ItemReadiness) =>
    (c as unknown as { terminalReadinessMessage: (r: ItemReadiness) => string | null })
      .terminalReadinessMessage(r);

  it('mapErrorCode gives a specific message for unsupported_solid', () => {
    const c = create();
    expect(mapErrorCode(c, 'unsupported_solid')).toBe('Solid archives are not yet supported for reading.');
  });

  it('falls back to the generic message for an unmapped code', () => {
    const c = create();
    expect(mapErrorCode(c, 'some_new_code', 'fallback text')).toBe('fallback text');
    expect(mapErrorCode(c, null)).toBe('Something went wrong loading this archive.');
  });

  it('a Failed readiness with unsupported_solid surfaces the specific message', () => {
    const c = create();
    const r: ItemReadiness = {
      itemId: 'item-1', state: 'Failed', contentVersion: 1,
      error: 'unsupported_solid', lastAttempt: null, isAnalyzing: false,
    };
    expect(terminalMessage(c, r)).toBe('Solid archives are not yet supported for reading.');
  });

  it('an Unsupported readiness with unsupported_solid surfaces the specific message too', () => {
    // The persister records solid .cb7/.7z as Unsupported, not Failed, so the
    // Unsupported branch must also consult mapErrorCode rather than always
    // returning the generic "archive format is not supported" text.
    const c = create();
    const r: ItemReadiness = {
      itemId: 'item-1', state: 'Unsupported', contentVersion: 1,
      error: 'unsupported_solid', lastAttempt: null, isAnalyzing: false,
    };
    expect(terminalMessage(c, r)).toBe('Solid archives are not yet supported for reading.');
  });

  it('an Unsupported readiness with no specific error keeps the generic message', () => {
    const c = create();
    const r: ItemReadiness = {
      itemId: 'item-1', state: 'Unsupported', contentVersion: 1,
      error: null, lastAttempt: null, isAnalyzing: false,
    };
    expect(terminalMessage(c, r)).toBe('This archive format is not supported.');
  });
});

/**
 * The help overlay renders uppercase <kbd>M</kbd>/<kbd>F</kbd>, but onKeyDown only
 * matched the lowercase event.key. Under Shift or CapsLock, browsers report
 * event.key as 'M'/'F', so the documented shortcuts silently did nothing.
 */
describe('ReaderComponent onKeyDown case-insensitive single-letter shortcuts', () => {
  function create() {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.pages.set(makePages(3));
    c.view.set('paged');
    c.phase.set('ready');
    return c;
  }
  function press(key: string): KeyboardEvent {
    return { key, target: document.createElement('div') } as unknown as KeyboardEvent;
  }

  it("toggles chrome on 'm' and uppercase 'M' alike", () => {
    const c = create();
    c.isFullscreen.set(true);
    expect(c.chromeVisible()).toBe(true);
    c.onKeyDown(press('M'));
    expect(c.chromeVisible()).toBe(false);
    c.onKeyDown(press('m'));
    expect(c.chromeVisible()).toBe(true);
  });

  it("toggles fullscreen on 'f' and uppercase 'F' alike", () => {
    const c = create();
    const toggle = vi.spyOn(c, 'toggleFullscreen').mockImplementation(() => { /* noop */ });
    c.onKeyDown(press('F'));
    c.onKeyDown(press('f'));
    expect(toggle).toHaveBeenCalledTimes(2);
  });

  it('multi-char key names are unaffected by the case fold', () => {
    const c = create();
    c.currentPage.set(1);
    c.direction.set('ltr');
    c.onKeyDown(press('ArrowRight'));
    expect(c.currentPage()).toBe(2);
    c.onKeyDown(press('Home'));
    expect(c.currentPage()).toBe(0);
  });
});

/**
 * 1.21.0 reader shortcuts: page mode ('d'), Downscale filter ('s'), Upscaling
 * ('e'). Each routes through the exact handler the settings menu itself calls
 * (`chooseView`/`chooseSpread`, `ReaderPreferencesService.setDownscaleFilter`,
 * `ReaderPreferencesService.setUpscaler`) so persistence never diverges from a
 * mouse/touch pick. 's' is the odd one out: it must keep working in webtoon
 * (the Downscale filter sizes every page request, not just paged/spread), so
 * onKeyDown handles it above the webtoon early-return, unlike 'd'. Since 1.24.0
 * 'e' is handled there too (webtoon Enhance).
 */
describe('ReaderComponent onKeyDown reader shortcuts (page mode / downscale filter / rendering)', () => {
  function create(view: 'paged' | 'spread' | 'webtoon' = 'paged') {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.pages.set(makePages(3));
    c.view.set(view);
    c.phase.set('ready');
    return c;
  }
  function press(key: string, target: HTMLElement = document.createElement('div')): KeyboardEvent {
    return { key, target } as unknown as KeyboardEvent;
  }

  beforeEach(() => { localStorage.clear(); localStorage.setItem('mangapixer-reader-upscaler', 'smooth'); });

  it("'d' toggles single <-> double page, case-insensitively", () => {
    const c = create('paged');
    c.onKeyDown(press('d'));
    expect(c.view()).toBe('spread');
    c.onKeyDown(press('D'));
    expect(c.view()).toBe('paged');
  });

  it("'d' does nothing in webtoon (view/paging keys stay below the native-scroll guard)", () => {
    const c = create('webtoon');
    c.onKeyDown(press('d'));
    expect(c.view()).toBe('webtoon');
  });

  it("'s' cycles the Downscale filter sharp -> balanced -> soft -> sharp", () => {
    const c = create('paged');
    expect(c.prefs.downscaleFilter()).toBe('balanced'); // 1.20.0 default
    c.onKeyDown(press('s'));
    expect(c.prefs.downscaleFilter()).toBe('soft');
    c.onKeyDown(press('S'));
    expect(c.prefs.downscaleFilter()).toBe('sharp');
    c.onKeyDown(press('s'));
    expect(c.prefs.downscaleFilter()).toBe('balanced');
  });

  it("'s' still cycles the Downscale filter in webtoon, unlike 'd'/'e'", () => {
    const c = create('webtoon');
    c.onKeyDown(press('s'));
    expect(c.prefs.downscaleFilter()).toBe('soft');
  });

  it("'s' is a no-op under Page quality: Full (the filter has nothing to act on there)", () => {
    const c = create('paged');
    c.prefs.setPageQuality('full');
    c.onKeyDown(press('s'));
    expect(c.prefs.downscaleFilter()).toBe('balanced');
  });

  it("'e' toggles Upscaling Smooth <-> Enhance once WebGPU is ready", () => {
    const c = create('paged');
    TestBed.inject(UpscaleSupportService).support.set('ready');
    expect(c.prefs.upscaler()).toBe('smooth');
    c.onKeyDown(press('e'));
    expect(c.prefs.upscaler()).toBe('enhance');
    c.onKeyDown(press('E'));
    expect(c.prefs.upscaler()).toBe('smooth');
  });

  it("'e' never enables Enhance without WebGPU — a disabled option must not be toggled", () => {
    const c = create('paged');
    TestBed.inject(UpscaleSupportService).support.set('unavailable');
    c.onKeyDown(press('e'));
    expect(c.prefs.upscaler()).toBe('smooth');
  });

  it("'e' toggles Upscaling in webtoon too (1.24.0 webtoon Enhance), above the native-scroll guard", () => {
    const c = create('webtoon');
    TestBed.inject(UpscaleSupportService).support.set('ready');
    c.onKeyDown(press('e'));
    expect(c.prefs.upscaler()).toBe('enhance');
    c.onKeyDown(press('E'));
    expect(c.prefs.upscaler()).toBe('smooth');
  });

  it("'e' in webtoon still never enables Enhance without WebGPU", () => {
    const c = create('webtoon');
    TestBed.inject(UpscaleSupportService).support.set('unavailable');
    c.onKeyDown(press('e'));
    expect(c.prefs.upscaler()).toBe('smooth');
  });

  it("'e' cycles Smooth -> Crisp -> Enhance -> Smooth where all three can run (1.25.0)", () => {
    const c = create('paged');
    const support = TestBed.inject(UpscaleSupportService);
    support.support.set('ready');
    support.webgl.set({ status: 'ready', floatTargets: true, maxTextureSize: 8192 });
    c.onKeyDown(press('e'));
    expect(c.prefs.upscaler()).toBe('sharp');
    c.onKeyDown(press('e'));
    expect(c.prefs.upscaler()).toBe('enhance');
    c.onKeyDown(press('E'));
    expect(c.prefs.upscaler()).toBe('smooth');
  });

  it("'e' over plain HTTP without float targets cycles Smooth <-> Crisp, skipping Enhance (1.25.0)", () => {
    const c = create('webtoon');
    const support = TestBed.inject(UpscaleSupportService);
    support.support.set('unavailable');
    support.secure.set(false);
    support.webgl.set({ status: 'ready', floatTargets: false, maxTextureSize: 4096 });
    c.onKeyDown(press('e'));
    expect(c.prefs.upscaler()).toBe('sharp');
    c.onKeyDown(press('e'));
    expect(c.prefs.upscaler()).toBe('smooth');
  });

  it('none of the new shortcuts fire while focus is in an input/textarea', () => {
    const c = create('paged');
    TestBed.inject(UpscaleSupportService).support.set('ready');
    const input = document.createElement('input');
    c.onKeyDown(press('d', input));
    c.onKeyDown(press('s', input));
    c.onKeyDown(press('e', input));
    expect(c.view()).toBe('paged');
    expect(c.prefs.downscaleFilter()).toBe('balanced');
    expect(c.prefs.upscaler()).toBe('smooth');
  });

  it('none of the new shortcuts fire before the reader phase is ready', () => {
    const c = create('paged');
    TestBed.inject(UpscaleSupportService).support.set('ready');
    c.phase.set('preparing');
    c.onKeyDown(press('d'));
    c.onKeyDown(press('s'));
    c.onKeyDown(press('e'));
    expect(c.view()).toBe('paged');
    expect(c.prefs.downscaleFilter()).toBe('balanced');
    expect(c.prefs.upscaler()).toBe('smooth');
  });
});

/**
 * iOS/iPadOS Safari (IPAD-FULLSCREEN): Safari's Fullscreen API leaves a
 * persistent system close button and the status bar over the page, with no
 * way for the page to hide either. On Apple touch platforms toggleFullscreen()
 * must skip the Fullscreen API and drive the reader's own in-page immersive
 * mode (isFullscreen) directly, and onFullscreenChange must not be able to
 * undo that (document.fullscreenElement stays null there forever, since the
 * API is never invoked).
 *
 * isIOSImmersive is computed once from `navigator` when the component is
 * constructed, so the platform must be stubbed BEFORE createComponent().
 */
describe('ReaderComponent iOS/iPadOS immersive fullscreen (IPAD-FULLSCREEN)', () => {
  const iosNav = {
    platform: 'iPad', maxTouchPoints: 5,
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15',
  };
  const macNav = {
    platform: 'MacIntel', maxTouchPoints: 0,
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_6) AppleWebKit/605.1.15',
  };

  function stubNavigator(nav: { platform: string; maxTouchPoints: number; userAgent: string }) {
    Object.defineProperty(navigator, 'platform', { value: nav.platform, configurable: true });
    Object.defineProperty(navigator, 'maxTouchPoints', { value: nav.maxTouchPoints, configurable: true });
    Object.defineProperty(navigator, 'userAgent', { value: nav.userAgent, configurable: true });
  }

  function create(nav: { platform: string; maxTouchPoints: number; userAgent: string }) {
    stubNavigator(nav);
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.pages.set(makePages(3));
    c.view.set('paged');
    c.phase.set('ready');
    return c;
  }

  afterEach(() => {
    // jsdom's real (desktop, non-touch) navigator values.
    stubNavigator({ platform: '', maxTouchPoints: 0, userAgent: navigator.userAgent });
  });

  it('does not call requestFullscreen on iOS/iPadOS and toggles isFullscreen directly', () => {
    const c = create(iosNav);
    const requestFullscreen = vi.fn();
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      value: requestFullscreen, configurable: true,
    });
    expect(c.isFullscreen()).toBe(false);
    c.toggleFullscreen();
    expect(c.isFullscreen()).toBe(true);
    c.toggleFullscreen();
    expect(c.isFullscreen()).toBe(false);
    expect(requestFullscreen).not.toHaveBeenCalled();
  });

  it('calls requestFullscreen on non-Apple-touch platforms', () => {
    const c = create(macNav);
    const requestFullscreen = vi.fn();
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      value: requestFullscreen, configurable: true,
    });
    c.toggleFullscreen();
    expect(requestFullscreen).toHaveBeenCalledTimes(1);
  });

  it('onFullscreenChange does not reset isFullscreen on iOS when fullscreenElement is null', () => {
    const c = create(iosNav);
    c.isFullscreen.set(true);
    expect(document.fullscreenElement).toBeFalsy(); // jsdom: undefined, not null
    c.onFullscreenChange();
    expect(c.isFullscreen()).toBe(true);
  });
});

/**
 * Standalone/installed-app immersive default (1.20.0, owner request): the
 * installed home-screen app / standalone PWA has no browser chrome to hide
 * either, so the reader should already be immersive (bars auto-hide,
 * tap-centre reveals) the moment it opens, WITHOUT ever calling the
 * Fullscreen API — same in-page immersive mechanism as iOS/iPadOS above, just
 * a different reason to prefer it (see `useInPageImmersive`).
 *
 * isStandalone is computed once from `window` when the component is
 * constructed (like isIOSImmersive is from `navigator`), so matchMedia must be
 * stubbed BEFORE createComponent().
 */
describe('ReaderComponent standalone-display immersive default (1.20.0)', () => {
  function stubStandaloneMatchMedia(standalone: boolean) {
    const original = window.matchMedia;
    // The full MediaQueryList shape (both the legacy addListener/removeListener
    // and the modern EventTarget methods): ReaderComponent also has a live
    // BreakpointObserver (narrow-portrait detection) that calls these on
    // whatever matchMedia returns, so a bare { matches } fake makes it throw.
    window.matchMedia = ((q: string) => ({
      matches: standalone && q === '(display-mode: standalone)',
      media: q,
      onchange: null,
      addListener: () => { /* stub: no change events in tests */ },
      removeListener: () => { /* stub */ },
      addEventListener: () => { /* stub */ },
      removeEventListener: () => { /* stub */ },
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
    return () => { window.matchMedia = original; };
  }

  function create() {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    const fixture = TestBed.createComponent(ReaderComponent);
    fixture.detectChanges(); // ngOnInit
    return { fixture, c: fixture.componentInstance };
  }

  it('starts immersive (isFullscreen true) when launched standalone', () => {
    const restore = stubStandaloneMatchMedia(true);
    try {
      const { c } = create();
      expect(c.isStandalone).toBe(true);
      expect(c.isFullscreen()).toBe(true);
    } finally {
      restore();
    }
  });

  it('starts non-immersive in an ordinary browser tab', () => {
    const restore = stubStandaloneMatchMedia(false);
    try {
      const { c } = create();
      expect(c.isStandalone).toBe(false);
      expect(c.isFullscreen()).toBe(false);
    } finally {
      restore();
    }
  });

  it('the button still toggles it off and back on, without ever calling requestFullscreen', () => {
    const restore = stubStandaloneMatchMedia(true);
    try {
      const { c } = create();
      expect(c.isFullscreen()).toBe(true);
      const requestFullscreen = vi.fn();
      Object.defineProperty(document.documentElement, 'requestFullscreen', {
        value: requestFullscreen, configurable: true,
      });
      c.toggleFullscreen();
      expect(c.isFullscreen()).toBe(false);
      c.toggleFullscreen();
      expect(c.isFullscreen()).toBe(true);
      expect(requestFullscreen).not.toHaveBeenCalled();
    } finally {
      restore();
    }
  });
});

/**
 * Display-sized page requests (1.19.0 "Image Scaling", Lane B).
 *
 * `pageUrlFor` is the single URL builder for both the reader's `<img>` sources
 * and the prefetch warm-up, so these tests pin down exactly when `?maxDim=`
 * appears, that it is PINNED per page for the life of a chapter (so a resize
 * never re-downloads a page already on screen), and that the prefetch produces
 * byte-identical URLs (otherwise the warm-up would be wasted bandwidth).
 *
 * As elsewhere in this file we deliberately skip detectChanges(), so ngOnInit
 * never fires: the URL rule is exercised directly through its public seams.
 */
describe('ReaderComponent page variant requests', () => {
  function create() {
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { paramMap: of({ get: () => 'item-1' }) } },
      ],
    });
    localStorage.clear();
    localStorage.setItem('mangapixer-reader-upscaler', 'smooth'); // pre-1.25.0 flows: a device that chose Smooth (the default is Crisp since 1.25.0)
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.itemId.set('item-1');
    c.pages.set(makePages(6)); // 800x1200 -> aspect 1.5
    return { c, prefs: TestBed.inject(ReaderPreferencesService) };
  }

  /** jsdom reports 1024x768 / dpr 1; pin it so the expected buckets are explicit. */
  function setViewport(width: number, height: number, dpr = 1): void {
    Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: height, configurable: true });
    Object.defineProperty(window, 'devicePixelRatio', { value: dpr, configurable: true });
  }

  afterEach(() => setViewport(1024, 768, 1));

  it('asks for the full-size transcode until a target has been measured', () => {
    const { c } = create();
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0');
  });

  it('appends the display-sized bucket once the target is measured', () => {
    const { c } = create();
    setViewport(1024, 768);
    c.refreshVariantTarget();
    // Alongside maxDim the filter defaults to 'balanced' (the new server
    // default) - see the "downscale filter" describe block below.
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0?maxDim=1080&filter=balanced');
  });

  it('picks a larger bucket on a bigger / denser screen', () => {
    const { c } = create();
    setViewport(1024, 768, 2); // longest edge 1024 * 2 = 2048 -> the 2160 rung
    c.refreshVariantTarget();
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0?maxDim=2160&filter=balanced');
  });

  it('omits maxDim entirely in the original fit mode', () => {
    const { c } = create();
    setViewport(1024, 768);
    c.setFitMode('original');
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0');
  });

  it('omits maxDim when the page-quality preference is Full', () => {
    const { c, prefs } = create();
    setViewport(1024, 768);
    prefs.setPageQuality('full');
    c.refreshVariantTarget();
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0');
  });

  it('comes back to display-sized requests when Full is switched off again', () => {
    const { c, prefs } = create();
    setViewport(1024, 768);
    prefs.setPageQuality('full');
    c.refreshVariantTarget();
    prefs.setPageQuality('auto');
    c.refreshVariantTarget();
    expect(c.pageUrlFor(c.pages()[1])).toBe('/api/v1/items/item-1/pages/p1?maxDim=1080&filter=balanced');
  });

  it('halves the width for a double-page spread, which can lower the bucket', () => {
    const { c } = create();
    setViewport(2400, 900);
    c.setFitMode('screen');
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0'); // 2400 -> above the ladder
    (c as unknown as { pageUrlCache: Map<string, string> }).pageUrlCache.clear();
    c.view.set('spread');
    c.setFitMode('screen');
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0?maxDim=1440&filter=balanced'); // 1200 -> 1440
  });

  it('uses the manifest aspect ratio in the webtoon view', () => {
    const { c } = create();
    setViewport(1000, 800);
    c.view.set('webtoon');
    c.setWebtoonWidth(70); // 700 wide, aspect 1.5 -> 1050 -> 1080
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0?maxDim=1080&filter=balanced');
  });

  /**
   * The anti-thrash rule: a page already resolved keeps its URL, so a rotation
   * mid-chapter never re-downloads what is on screen. Pages not yet seen pick up
   * the new target.
   */
  it('pins a resolved page URL and re-targets only pages not yet seen', () => {
    const { c } = create();
    setViewport(1024, 768);
    c.refreshVariantTarget();
    const pinned = c.pageUrlFor(c.pages()[0]);
    expect(pinned).toBe('/api/v1/items/item-1/pages/p0?maxDim=1080&filter=balanced');

    setViewport(1024, 768, 2); // same box, retina: 2048 -> the 2160 rung
    c.onViewportChange();
    expect(c.pageUrlFor(c.pages()[0])).toBe(pinned); // unchanged: no re-download
    expect(c.pageUrlFor(c.pages()[1])).toBe('/api/v1/items/item-1/pages/p1?maxDim=2160&filter=balanced');
  });

  it('re-targets pinned URLs when switching from paged to Vertical, and keeps them on the way back', () => {
    const { c } = create();
    setViewport(1000, 800);
    c.webtoonWidthPct.set(100); // 1000 wide, aspect 1.5 -> 1500 -> the 2160 rung
    c.refreshVariantTarget();
    const paged = c.pageUrlFor(c.pages()[0]); // fit-screen in 800 tall -> 1080
    expect(paged).toBe('/api/v1/items/item-1/pages/p0?maxDim=1080&filter=balanced');

    c.setView('webtoon');
    const strip = c.pageUrlFor(c.pages()[0]);
    expect(strip).toBe('/api/v1/items/item-1/pages/p0?maxDim=2160&filter=balanced');

    c.setView('paged');
    expect(c.pageUrlFor(c.pages()[0])).toBe(strip);
  });

  /**
   * Prefetch MUST go through the same builder, or the warmed response is a
   * different URL from the one the <img> asks for and the browser fetches twice.
   */
  it('prefetches exactly the URLs the <img> will ask for', () => {
    const { c } = create();
    setViewport(1024, 768);
    c.view.set('webtoon');
    c.refreshVariantTarget();
    (c as unknown as { prefetchWebtoonAhead: (i: number) => void }).prefetchWebtoonAhead(0);
    const warmed = Array.from((c as unknown as { prefetchedUrls: Set<string> }).prefetchedUrls);
    expect(warmed.length).toBeGreaterThan(0);
    for (const url of warmed) expect(url).toContain('?maxDim=');
    // The reader's own <img> src for a warmed page is byte-identical.
    expect(warmed).toContain(c.pageUrlFor(c.pages()[1]));
  });
});

/**
 * Per-page true-aspect variant sizing (1.21.1 PATCH, webtoon downsampling fix).
 *
 * Before this fix, `refreshVariantTarget` picked ONE `maxDim` bucket per
 * chapter from a single "representative" page's aspect ratio. A webtoon strip
 * varies hugely in height page to page, so any page taller than that
 * representative had its TRUE longest edge (its own height) capped to a
 * bucket sized for a shorter page, starving its width — the browser then
 * upscaled the undersized image back out, which is the pixelation the owner
 * reported. `pageUrlFor` now resolves each page's `maxDim` from that page's
 * OWN manifest width/height, so a very tall page correctly falls back to the
 * full-size transcode (`targetMaxDim` already returns 0 past the top rung)
 * instead of being crushed into a bucket meant for its shorter neighbours.
 */
describe('ReaderComponent per-page aspect requests (webtoon downsampling fix, 1.21.1)', () => {
  function create() {
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { paramMap: of({ get: () => 'item-1' }) } },
      ],
    });
    localStorage.clear();
    localStorage.setItem('mangapixer-reader-upscaler', 'smooth'); // pre-1.25.0 flows: a device that chose Smooth (the default is Crisp since 1.25.0)
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.itemId.set('item-1');
    // A webtoon strip's pages vary hugely in height: p0 is a normal-aspect
    // page (800x1200, aspect 1.5); p1 is a very tall page (800x3200, aspect
    // 4) — the shape that used to get its width starved when the whole
    // chapter picked one bucket from p0's aspect alone.
    c.pages.set([
      { entryKey: 'p0', pageIndex: 0, mediaType: 'image/png', width: 800, height: 1200, animationState: 'None', byteSize: 1000 },
      { entryKey: 'p1', pageIndex: 1, mediaType: 'image/png', width: 800, height: 3200, animationState: 'None', byteSize: 1000 },
    ]);
    return { c };
  }

  function setViewport(width: number, height: number, dpr = 1): void {
    Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: height, configurable: true });
    Object.defineProperty(window, 'devicePixelRatio', { value: dpr, configurable: true });
  }

  afterEach(() => setViewport(1024, 768, 1));

  it('picks a bucket per page from its own aspect, not a chapter-wide representative', () => {
    const { c } = create();
    setViewport(1000, 800);
    c.view.set('webtoon');
    c.setWebtoonWidth(70); // 700px-wide box for every page in the chapter
    // Normal page: 700 * 1.5 = 1050 tall -> the 1080 rung. Genuinely
    // downscaled, and its 700px width is preserved rather than starved.
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0?maxDim=1080&filter=balanced');
    // Very tall page: 700 * 4 = 2800 tall -> above the top rung. Falls back to
    // the full-size transcode instead of being capped to a bucket sized for
    // its shorter neighbour, which is exactly the pre-fix pixelation bug.
    expect(c.pageUrlFor(c.pages()[1])).toBe('/api/v1/items/item-1/pages/p1');
  });

  it('leaves paged/spread sizing for a normal-aspect page unaffected', () => {
    const { c } = create();
    setViewport(1024, 768);
    c.setFitMode('screen');
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0?maxDim=1080&filter=balanced');
  });

  it('rotation/resize does not re-fetch an on-screen page, in either aspect', () => {
    const { c } = create();
    setViewport(1000, 800);
    c.view.set('webtoon');
    c.setWebtoonWidth(70);
    const pinnedNormal = c.pageUrlFor(c.pages()[0]);
    const pinnedTall = c.pageUrlFor(c.pages()[1]);
    expect(pinnedNormal).toBe('/api/v1/items/item-1/pages/p0?maxDim=1080&filter=balanced');
    expect(pinnedTall).toBe('/api/v1/items/item-1/pages/p1');

    setViewport(1000, 800, 2); // retina rotation/resize: would re-target NEW pages only
    c.onViewportChange();
    expect(c.pageUrlFor(c.pages()[0])).toBe(pinnedNormal); // unchanged: no re-download
    expect(c.pageUrlFor(c.pages()[1])).toBe(pinnedTall);   // unchanged: no re-download
  });
});

/**
 * Downscale filter (1.20.0, Lane B FILTER-CLIENT). `pageUrlFor` passes the
 * `ReaderPreferencesService.downscaleFilter` preference straight into
 * `withMaxDim`: present alongside a real `maxDim` bucket, never alongside the
 * full-size transcode (Full page quality or the `original` fit), and — like
 * Page quality — an explicit quality decision, so changing it re-targets the
 * chapter (clears the pinned URL cache) exactly like changing Page quality does.
 */
describe('ReaderComponent downscale filter requests (1.20.0)', () => {
  function create() {
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { paramMap: of({ get: () => 'item-1' }) } },
      ],
    });
    localStorage.clear();
    localStorage.setItem('mangapixer-reader-upscaler', 'smooth'); // pre-1.25.0 flows: a device that chose Smooth (the default is Crisp since 1.25.0)
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.itemId.set('item-1');
    c.pages.set(makePages(6));
    Object.defineProperty(window, 'innerWidth', { value: 1024, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 768, configurable: true });
    Object.defineProperty(window, 'devicePixelRatio', { value: 1, configurable: true });
    return { c, prefs: TestBed.inject(ReaderPreferencesService) };
  }

  it('defaults to filter=balanced on a sized (Auto) request', () => {
    const { c } = create();
    c.refreshVariantTarget();
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0?maxDim=1080&filter=balanced');
  });

  it('follows the preference for sharp and soft', () => {
    const { c, prefs } = create();
    prefs.setDownscaleFilter('sharp');
    c.refreshVariantTarget();
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0?maxDim=1080&filter=sharp');

    (c as unknown as { pageUrlCache: Map<string, string> }).pageUrlCache.clear();
    prefs.setDownscaleFilter('soft');
    c.refreshVariantTarget();
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0?maxDim=1080&filter=soft');
  });

  it('omits the filter in the original fit (never downscaled)', () => {
    const { c } = create();
    c.setFitMode('original');
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0');
  });

  it('omits the filter when Page quality is Full (never downscaled)', () => {
    const { c, prefs } = create();
    prefs.setPageQuality('full');
    c.refreshVariantTarget();
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0');
  });

  it('changing the filter is an explicit quality decision, like Page quality: re-targeting picks it up on an already-resolved page', () => {
    // Mirrors the existing "comes back to display-sized requests when Full is
    // switched off again" Page-quality test above: refreshVariantTarget() is
    // called explicitly rather than relying on pageQualityEffect's own timing,
    // which the production reader drives via change detection.
    const { c, prefs } = create();
    c.refreshVariantTarget();
    const pinned = c.pageUrlFor(c.pages()[0]);
    expect(pinned).toBe('/api/v1/items/item-1/pages/p0?maxDim=1080&filter=balanced');

    prefs.setDownscaleFilter('sharp');
    (c as unknown as { pageUrlCache: Map<string, string> }).pageUrlCache.clear();
    c.refreshVariantTarget();
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0?maxDim=1080&filter=sharp');
  });

  /**
   * The effect itself (not just what happens once it has fired): a plain
   * signal write is synchronous, so calling the effect's registered callback
   * is what pageQualityEffect subscribes to change detection to do in the
   * running app - here we drive it directly through TestBed's own change
   * detection to confirm it is actually wired to `downscaleFilter`, not just
   * `pageQuality`.
   */
  it('the pinned-cache-clearing effect is wired to downscaleFilter, not just pageQuality', () => {
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { paramMap: of({ get: () => 'item-1' }) } },
      ],
    });
    localStorage.clear();
    localStorage.setItem('mangapixer-reader-upscaler', 'smooth'); // pre-1.25.0 flows: a device that chose Smooth (the default is Crisp since 1.25.0)
    Object.defineProperty(window, 'innerWidth', { value: 1024, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 768, configurable: true });
    Object.defineProperty(window, 'devicePixelRatio', { value: 1, configurable: true });
    const fixture = TestBed.createComponent(ReaderComponent);
    const c = fixture.componentInstance;
    const prefs = TestBed.inject(ReaderPreferencesService);
    c.itemId.set('item-1');
    c.pages.set(makePages(6));
    fixture.detectChanges(); // ngOnInit + first effect flush
    c.refreshVariantTarget();
    const pinned = c.pageUrlFor(c.pages()[0]);
    expect(pinned).toBe('/api/v1/items/item-1/pages/p0?maxDim=1080&filter=balanced');

    prefs.setDownscaleFilter('sharp');
    fixture.detectChanges(); // flushes pageQualityEffect
    expect(c.pageUrlFor(c.pages()[0])).toBe('/api/v1/items/item-1/pages/p0?maxDim=1080&filter=sharp');
  });
});

/**
 * 1.23.0 shifted pairing, through the reader's public surface: the archive's saved
 * layout from the manifest, the `o` key and the double-page menu entries re-pairing
 * the CURRENT spread, `d` keeping the layout and making the page being read start a
 * spread, and the debounced / coalesced save to PUT /items/{id}/spread-layout.
 * The pairing rules themselves are covered as page sequences in spread-layout.spec.ts.
 */
describe('ReaderComponent shifted double-page pairing (1.23.0)', () => {
  const LayoutUrl = '/api/v1/items/item-1/spread-layout';

  function create(pageCount = 10, wide: number[] = []) {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    const pages = makePages(pageCount);
    for (const w of wide) pages[w] = { ...pages[w], width: 2000, height: 1200 };
    c.itemId.set('item-1');
    c.pages.set(pages);
    c.view.set('spread');
    c.phase.set('ready');
    c.nextNeighbor.set(null);
    (c as unknown as { contentVersion: number }).contentVersion = 7;
    const snack = vi.spyOn((c as unknown as { snackBar: MatSnackBar }).snackBar, 'open')
      .mockImplementation(() => ({}) as never);
    return { c, snack, http: TestBed.inject(HttpTestingController) };
  }
  function press(c: ReaderComponent, key: string): void {
    c.onKeyDown({ key, target: document.createElement('div') } as unknown as KeyboardEvent);
  }
  function screen(c: ReaderComponent): string[] {
    return c.currentSpreadEntries().map((e) => e.entryKey);
  }

  beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
  afterEach(() => vi.useRealTimers());

  it('a saved layout from the manifest overrides the device cover fallback; none keeps the fallback', () => {
    const { c } = create(6);
    c.coverIsStandalone.set(true);
    expect(c.spreads()).toEqual([[0], [1, 2], [3, 4], [5]]); // fallback: offset cover
    c.spreadLayout.set([]); // explicit "no shifts" saved for this archive
    expect(c.spreads()).toEqual([[0, 1], [2, 3], [4, 5]]);
    c.spreadLayout.set([3]);
    expect(c.spreads()).toEqual([[0, 1], [2], [3, 4], [5]]);
  });

  it('loads spreadStarts from the manifest (normalized) and resets it on a chapter without one', () => {
    const { c, http } = create();
    const ready = (c as unknown as { onManifestReady: (m: unknown) => void }).onManifestReady.bind(c);
    ready({ itemId: 'item-1', contentVersion: 7, manifestVersion: 1, archiveFormat: 'Zip', pageCount: 10,
      pages: makePages(10), isSolid: false, hasAnimatedPages: false, spreadStarts: [6, 2, 99] });
    expect(c.spreadLayout()).toEqual([2, 6]);
    ready({ itemId: 'item-1', contentVersion: 7, manifestVersion: 1, archiveFormat: 'Zip', pageCount: 10,
      pages: makePages(10), isSolid: false, hasAnimatedPages: false });
    expect(c.spreadLayout()).toBeNull();
    http.match('/api/v1/reading/progress/item-1').forEach((r) => r.flush({ pageIndex: 0, revision: 0 }));
  });

  it('the highlighted entry follows the current spread, not a global flag', () => {
    const { c } = create(12, [4]);
    c.coverIsStandalone.set(true); // [0],[1,2],[3],[W4],[5,6],[7,8],[9,10],[11]
    c.currentPage.set(0);
    expect(c.spreadShifted()).toBe(true);
    expect(c.viewIcon()).toBe('auto_stories');
    c.currentPage.set(5); // after the wide page the cover offset no longer applies
    expect(c.spreadShifted()).toBe(false);
    expect(c.viewIcon()).toBe('import_contacts');
  });

  it("'o' fixes pairing after a wide page, saves it for the archive, and 'o' again undoes it", () => {
    const { c, http } = create(12, [4]);
    c.coverIsStandalone.set(false); // [0,1],[2,3],[W4],[5,6],[7,8],[9,10],[11]
    c.currentPage.set(7);
    expect(screen(c)).toEqual(['p7', 'p8']);

    press(c, 'o');
    expect(c.spreads()).toEqual([[0, 1], [2, 3], [4], [5, 6], [7], [8, 9], [10, 11]]);
    expect(screen(c)).toEqual(['p7']);
    expect(c.spreadShifted()).toBe(true);
    vi.advanceTimersByTime(400);
    const put = http.expectOne(LayoutUrl);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ expectedContentVersion: 7, spreadStarts: [8] });
    put.flush({ itemId: 'item-1', contentVersion: 7, spreadStarts: [8], updatedAt: '2026-09-24T00:00:00Z' });

    press(c, 'O');
    expect(c.spreads()).toEqual([[0, 1], [2, 3], [4], [5, 6], [7, 8], [9, 10], [11]]);
    expect(c.spreadShifted()).toBe(false);
    vi.advanceTimersByTime(400);
    expect(http.expectOne(LayoutUrl).request.body.spreadStarts).toEqual([]);
  });

  it('rapid toggles coalesce into one save of the final layout', () => {
    const { c, http } = create();
    c.coverIsStandalone.set(false);
    c.currentPage.set(2);
    press(c, 'o');
    press(c, 'o');
    press(c, 'o');
    vi.advanceTimersByTime(400);
    const reqs = http.match(LayoutUrl);
    expect(reqs.length).toBe(1);
    expect(reqs[0].request.body.spreadStarts).toEqual([3]);
  });

  it("'o' is a no-op outside double page, and says so on a wide page", () => {
    const { c, http, snack } = create(6, [2]);
    c.view.set('paged');
    press(c, 'o');
    expect(c.spreadLayout()).toBeNull();

    c.view.set('spread');
    c.currentPage.set(2); // the wide page
    press(c, 'o');
    expect(c.spreadLayout()).toBeNull();
    expect(String(snack.mock.calls.at(-1)?.[0])).toContain('Nothing to re-pair');
    vi.advanceTimersByTime(400);
    http.expectNone(LayoutUrl);
  });

  it("the owner's d-next-d flow: at a mis-paired spread, d, next page, d -> pairing starts there", () => {
    const { c, http } = create(10);
    c.coverIsStandalone.set(false); // [0,1],[2,3],[4,5],... but 5 belongs with 6
    c.currentPage.set(4);
    expect(screen(c)).toEqual(['p4', 'p5']);

    press(c, 'd');
    expect(c.view()).toBe('paged');
    press(c, 'ArrowRight');
    expect(c.currentPage()).toBe(5);
    press(c, 'd');

    expect(c.view()).toBe('spread');
    expect(screen(c)).toEqual(['p5', 'p6']);
    expect(c.spreads()).toEqual([[0, 1], [2, 3], [4], [5, 6], [7, 8], [9]]);
    vi.advanceTimersByTime(400);
    expect(http.expectOne(LayoutUrl).request.body.spreadStarts).toEqual([5]);
  });

  it("'d' keeps the saved layout, and d twice without moving changes nothing (even from a pair's second page)", () => {
    const { c, http } = create(10);
    c.spreadLayout.set([3]); // [0,1],[2],[3,4],[5,6],...
    c.currentPage.set(6); // resumed on the LAST index of [5,6]
    press(c, 'd');
    expect(c.currentPage()).toBe(5); // single page lands on the spread's first page
    press(c, 'd');
    expect(c.spreadLayout()).toEqual([3]);
    expect(screen(c)).toEqual(['p5', 'p6']);
    vi.advanceTimersByTime(400);
    http.expectNone(LayoutUrl);
  });

  it('picking "Double page (shifted)" mid-archive re-pairs from the current spread; the device fallback is untouched', () => {
    const { c, http } = create(10);
    c.coverIsStandalone.set(false);
    c.viewPref.set('spread');
    c.currentPage.set(4);
    c.chooseSpread(true);
    expect(c.spreadShifted()).toBe(true);
    expect(c.spreads()).toEqual([[0, 1], [2, 3], [4], [5, 6], [7, 8], [9]]);
    expect(c.coverIsStandalone()).toBe(false);
    // Picking the already-highlighted entry changes nothing.
    c.chooseSpread(true);
    vi.advanceTimersByTime(400);
    expect(http.match(LayoutUrl).map((r) => r.request.body.spreadStarts)).toEqual([[5]]);
  });

  it('picking an entry on the first spread is the old cover offset and also sets the device fallback', () => {
    const { c, http } = create(6);
    c.coverIsStandalone.set(true);
    c.currentPage.set(0);
    c.chooseSpread(false);
    expect(c.spreads()).toEqual([[0, 1], [2, 3], [4, 5]]);
    expect(c.coverIsStandalone()).toBe(false);
    expect(localStorage.getItem('mangapixer-reader-cover-standalone')).toBe('0');
    vi.advanceTimersByTime(400);
    // Saved per archive as an explicit empty set, overriding any device fallback.
    expect(http.expectOne(LayoutUrl).request.body.spreadStarts).toEqual([]);
  });

  it('picking a double-page entry from single page makes the page being read start a spread (that rule wins)', () => {
    const { c } = create(10);
    c.coverIsStandalone.set(false);
    c.view.set('paged');
    c.currentPage.set(5);
    c.chooseSpread(false);
    expect(c.view()).toBe('spread');
    expect(screen(c)).toEqual(['p5', 'p6']);
    // 5-6 runs on the other parity of this run of pages, and the highlight says so.
    expect(c.spreadShifted()).toBe(true);
  });

  it('from single page on the cover, "Double page (shifted)" is the old offset', () => {
    const { c } = create(6);
    c.coverIsStandalone.set(false);
    c.view.set('paged');
    c.currentPage.set(0);
    c.chooseSpread(true);
    expect(c.spreads()).toEqual([[0], [1, 2], [3, 4], [5]]);
    expect(c.spreadShifted()).toBe(true);
    expect(c.coverIsStandalone()).toBe(true);
  });

  it('a failed save keeps the local layout for the session and shows a non-blocking notice', () => {
    const { c, http, snack } = create();
    c.coverIsStandalone.set(false);
    c.currentPage.set(2);
    press(c, 'o');
    vi.advanceTimersByTime(400);
    http.expectOne(LayoutUrl).flush({ error: 'stale_content' }, { status: 409, statusText: 'Conflict' });
    expect(c.spreadLayout()).toEqual([3]);
    expect(String(snack.mock.calls.at(-1)?.[0])).toContain('Could not save the page pairing');
  });

  it('an unsent change is flushed when the reader closes, for the chapter it was made in', () => {
    const { c, http } = create();
    c.coverIsStandalone.set(false);
    c.currentPage.set(2);
    press(c, 'o');
    c.ngOnDestroy();
    expect(http.expectOne(LayoutUrl).request.body).toEqual({ expectedContentVersion: 7, spreadStarts: [3] });
  });
});

/**
 * 1.25.0 "no silent fallback": a SAVED Upscaling choice this device cannot run
 * is announced once per app session, through the reader's own snackbar; a choice
 * that runs (Enhance on WebGL2 over HTTP) is not a notice.
 */
describe('ReaderComponent Upscaling notice (1.25.0)', () => {
  function create(configure: (support: UpscaleSupportService) => void) {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    configure(TestBed.inject(UpscaleSupportService));
    const fixture = TestBed.createComponent(ReaderComponent);
    const c = fixture.componentInstance;
    const snack = vi.spyOn((c as unknown as { snackBar: MatSnackBar }).snackBar, 'open').mockImplementation(() => ({}) as never);
    return { fixture, c, snack };
  }

  afterEach(() => localStorage.clear());

  it("says once that a saved Enhance cannot run here and Smooth shows instead", () => {
    localStorage.setItem(ReaderPreferencesService.UpscalerKey, 'enhance');
    const { fixture, snack } = create((s) => { s.support.set('unavailable'); s.secure.set(false); });
    fixture.detectChanges();
    expect(snack).toHaveBeenCalledTimes(1);
    expect(snack.mock.calls[0][0]).toBe("Enhance isn't available here - showing Smooth.");
    fixture.detectChanges();
    expect(snack).toHaveBeenCalledTimes(1);
    // The next reader of the same app session does not repeat it.
    // (Both readers share the environment's MatSnackBar, so `snack` sees both.)
    const again = TestBed.createComponent(ReaderComponent);
    expect((again.componentInstance as unknown as { snackBar: MatSnackBar }).snackBar.open).toBe(snack);
    again.detectChanges();
    expect(snack).toHaveBeenCalledTimes(1);
  });

  it('is silent when the saved choice runs (Enhance on WebGL2 over HTTP) and for Smooth', () => {
    localStorage.setItem(ReaderPreferencesService.UpscalerKey, 'enhance');
    const { fixture, snack } = create((s) => {
      s.support.set('unavailable');
      s.secure.set(false);
      s.webgl.set({ status: 'ready', floatTargets: true, maxTextureSize: 8192 });
    });
    fixture.detectChanges();
    expect(snack).not.toHaveBeenCalled();
  });

  it('the help overlay lists the three Upscaling choices for E', () => {
    const { fixture, c } = create(() => undefined);
    c.phase.set('ready');
    c.pages.set(makePages(3));
    c.toggleHelp();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Smooth / Crisp / Enhance');
  });
});

/**
 * 1.27.0 reader fixes: the Vertical view restores the saved page once the strip has
 * rendered and that restore never saves; scrubbing leaves no stray debounced save;
 * leaving the page flushes a pending save; a save that loses a revision race is sent
 * once more; the landed-at-the-end guard covers "near the end"; the phone sheet's
 * favorite toggle.
 */
describe('ReaderComponent 1.27.0 reader fixes', () => {
  const ProgressUrl = '/api/v1/reading/progress/item-1';
  interface Internals {
    restoredScrollTop: number | null;
    webtoonSaveTimer: ReturnType<typeof setTimeout> | null;
    landedOnLastPage: boolean;
    revision: number;
    restoreWebtoonPosition(): void;
    saveProgress(): void;
    scroller: () => { nativeElement: HTMLElement };
  }

  function create() {
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [
        ...baseProviders(),
        // A complete route stub, so ngOnInit (run by the render tests) completes.
        { provide: ActivatedRoute, useValue: {
          paramMap: of({ get: () => 'item-1' }),
          snapshot: { queryParamMap: { get: () => null } },
        } },
      ],
    });
    const fixture = TestBed.createComponent(ReaderComponent);
    const c = fixture.componentInstance;
    c.itemId.set('item-1');
    return { fixture, c, i: c as unknown as Internals, http: TestBed.inject(HttpTestingController) };
  }

  /** A fake strip of equal pages; `scrollTop` is writable like the real one. */
  function fakeStrip(i: Internals, pages: number, pageHeight: number, clientHeight: number) {
    const imgs = Array.from({ length: pages }, (_, n) => ({ offsetTop: n * pageHeight, offsetHeight: pageHeight }) as unknown as HTMLElement);
    const el = { scrollTop: 0, clientHeight, scrollHeight: pages * pageHeight, querySelectorAll: () => imgs } as unknown as HTMLElement;
    i.scroller = () => ({ nativeElement: el });
    return el;
  }

  function vertical(c: ReaderComponent, pages: number, page: number) {
    c.pages.set(makePages(pages));
    c.view.set('webtoon');
    c.phase.set('ready');
    c.currentPage.set(page);
  }

  afterEach(() => vi.useRealTimers());

  it('restores the saved page into the strip after the next render, not before', () => {
    const { fixture, c, i } = create();
    fixture.detectChanges(); // ngOnInit
    vertical(c, 30, 17);
    const strip = fakeStrip(i, 30, 1000, 900);

    i.restoreWebtoonPosition();
    expect(strip.scrollTop).toBe(0); // nothing yet: the strip may not exist before the render
    fixture.detectChanges(); // renders the strip, then runs the after-render hooks

    expect(strip.scrollTop).toBe(17000);
    expect(i.restoredScrollTop).toBe(17000);
  });

  it('the restore scroll keeps the page and saves nothing, even when a later page crosses the middle', () => {
    vi.useFakeTimers();
    const { fixture, c, i, http } = create();
    fixture.detectChanges(); // ngOnInit
    vertical(c, 30, 17);
    // Short pages: at page 17's top the middle of the screen sits on page 21.
    const strip = fakeStrip(i, 30, 100, 900);
    i.restoreWebtoonPosition();
    fixture.detectChanges(); // renders the strip, then runs the after-render hooks

    c.onWebtoonScroll(); // the event caused by the restore
    vi.advanceTimersByTime(2000);
    expect(c.currentPage()).toBe(17);
    expect(i.webtoonSaveTimer).toBeNull();
    http.expectNone(ProgressUrl);

    strip.scrollTop = 1750; // the reader scrolls: normal tracking resumes
    c.onWebtoonScroll();
    expect(c.currentPage()).toBe(22);
    vi.advanceTimersByTime(600);
    const put = http.expectOne(ProgressUrl);
    expect(put.request.body.pageIndex).toBe(22);
    put.flush({ revision: 5, alreadyApplied: false });
  });

  it('does not restore once the reader has left the Vertical view', () => {
    const { fixture, c, i } = create();
    fixture.detectChanges(); // ngOnInit
    vertical(c, 30, 17);
    const strip = fakeStrip(i, 30, 1000, 900);
    i.restoreWebtoonPosition();
    c.view.set('paged');
    fixture.detectChanges(); // renders the strip, then runs the after-render hooks
    expect(strip.scrollTop).toBe(0);
    expect(i.restoredScrollTop).toBeNull();
  });

  it('switching to Vertical and a late Vertical reading mode both restore the current page', () => {
    const { fixture, c, i } = create();
    fixture.detectChanges(); // ngOnInit
    c.pages.set(makePages(30));
    c.view.set('paged');
    c.phase.set('ready');
    c.currentPage.set(12);
    const strip = fakeStrip(i, 30, 1000, 900);
    c.setView('webtoon');
    fixture.detectChanges(); // renders the strip, then runs the after-render hooks
    expect(strip.scrollTop).toBe(12000);

    c.view.set('paged');
    c.currentPage.set(20);
    (c as unknown as { applyDefaultMode(mode: string): void }).applyDefaultMode('VerticalWebtoon');
    fixture.detectChanges(); // renders the strip, then runs the after-render hooks
    expect(strip.scrollTop).toBe(20000);
  });

  it('scrolling while scrubbing schedules no save; the release saves once', () => {
    vi.useFakeTimers();
    const { c, i, http } = create();
    vertical(c, 10, 0);
    const strip = fakeStrip(i, 10, 1000, 900);
    const rail = {
      getBoundingClientRect: () => ({ left: 0, width: 100, top: 0, height: 10 }),
      setPointerCapture: () => undefined, releasePointerCapture: () => undefined,
    } as unknown as HTMLElement;
    const ev = (clientX: number) => ({ pointerId: 1, clientX, currentTarget: rail, preventDefault: () => undefined }) as unknown as PointerEvent;

    c.onScrubStart(ev(50));
    strip.scrollTop = 4000;
    c.onWebtoonScroll();
    expect(i.webtoonSaveTimer).toBeNull();
    c.onScrubEnd(ev(50));
    vi.advanceTimersByTime(2000);
    const puts = http.match(ProgressUrl);
    expect(puts.length).toBe(1);
    puts[0].flush({ revision: 1, alreadyApplied: false });
  });

  it('leaving the page sends a pending Vertical save at once', () => {
    vi.useFakeTimers();
    const { c, i, http } = create();
    vertical(c, 10, 0);
    const strip = fakeStrip(i, 10, 1000, 900);
    strip.scrollTop = 3000;
    c.onWebtoonScroll();
    expect(i.webtoonSaveTimer).not.toBeNull();

    window.dispatchEvent(new Event('pagehide'));
    const put = http.expectOne(ProgressUrl);
    expect(put.request.body.pageIndex).toBe(3);
    put.flush({ revision: 1, alreadyApplied: false });
    expect(i.webtoonSaveTimer).toBeNull();
    vi.advanceTimersByTime(2000);
    http.expectNone(ProgressUrl); // the timer was cleared, not left to save again
  });

  it('a save that loses a revision race is sent once more on the fresh revision', () => {
    const { c, i, http } = create();
    c.pages.set(makePages(10));
    c.phase.set('ready');
    c.currentPage.set(4);
    i.revision = 3;

    i.saveProgress();
    http.expectOne(ProgressUrl).flush({ error: 'precondition_failed', message: 'Revision mismatch' }, { status: 412, statusText: 'Precondition Failed' });
    http.expectOne({ method: 'GET', url: ProgressUrl }).flush({
      itemId: 'item-1', pageIndex: 2, contentVersion: 1, updatedAt: '2026-01-01T00:00:00Z', state: 'InProgress',
      revision: 7, isStale: false, openPageIndex: 2,
    });
    const retry = http.expectOne({ method: 'PUT', url: ProgressUrl });
    expect(retry.request.headers.get('If-Match')).toBe('"7"');
    expect(retry.request.body.pageIndex).toBe(4);

    // Only once: a second conflict just refreshes the revision.
    retry.flush({ error: 'precondition_failed', message: 'Revision mismatch' }, { status: 412, statusText: 'Precondition Failed' });
    http.expectOne({ method: 'GET', url: ProgressUrl }).flush({
      itemId: 'item-1', pageIndex: 2, contentVersion: 1, updatedAt: '2026-01-01T00:00:00Z', state: 'InProgress',
      revision: 8, isStale: false, openPageIndex: 2,
    });
    http.expectNone({ method: 'PUT', url: ProgressUrl });
    expect(i.revision).toBe(8);
  });

  it('landed at the end via back-navigation: no save anywhere near the end, saves resume before it', () => {
    const { c, i, http } = create();
    c.pages.set(makePages(20)); // near the end = index 18 and 19
    c.view.set('paged');
    c.phase.set('ready');
    i.landedOnLastPage = true;

    c.currentPage.set(19);
    i.saveProgress();
    c.currentPage.set(18); // one page back is still "the end": saving it would mark the archive read
    i.saveProgress();
    http.expectNone(ProgressUrl);

    c.currentPage.set(17);
    i.saveProgress();
    const put = http.expectOne(ProgressUrl);
    expect(put.request.body.pageIndex).toBe(17);
    put.flush({ revision: 1, alreadyApplied: false });
    expect(i.landedOnLastPage).toBe(false);
  });

  it('toggleFavorite flips at once, persists, and reverts on failure', () => {
    const { c, http } = create();
    c.toggleFavorite();
    expect(c.currentFavorite()).toBe(true);
    http.expectOne({ method: 'POST', url: '/api/v1/nodes/item-1/favorite' }).flush(null);
    expect(c.currentFavorite()).toBe(true);

    c.toggleFavorite();
    expect(c.currentFavorite()).toBe(false);
    http.expectOne({ method: 'DELETE', url: '/api/v1/nodes/item-1/favorite' })
      .flush({ error: 'http_error', message: 'x' }, { status: 500, statusText: 'Server Error' });
    expect(c.currentFavorite()).toBe(true);
  });

  it('a favorite toggled by the desktop star (or anywhere) updates the reader state', () => {
    const { c, http } = create();
    TestBed.inject(FavoritesStateService).setFavorite('item-1', true).subscribe();
    http.expectOne({ method: 'POST', url: '/api/v1/nodes/item-1/favorite' }).flush(null);
    expect(c.currentFavorite()).toBe(true);
    TestBed.inject(FavoritesStateService).setFavorite('other-item', false).subscribe();
    http.expectOne({ method: 'DELETE', url: '/api/v1/nodes/other-item/favorite' }).flush(null);
    expect(c.currentFavorite()).toBe(true);
  });
});


/**
 * Edge-of-archive confirmation (owner, 2026-10-02): at the first / last page the next / previous input arms the move
 * to the neighbouring archive and the same input again - tap zone, click, swipe, key; in webtoon a tap, swipe or
 * scroll key at the very end - opens it. Native webtoon scrolling still never navigates (1.7.1 revert, tested above).
 */
describe('ReaderComponent edge-of-archive confirmation (2026-10-02)', () => {
  function create(view: 'paged' | 'spread' | 'webtoon' = 'paged') {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.itemId.set('item-1');
    c.pages.set(makePages(3));
    c.view.set(view);
    c.phase.set('ready');
    c.nextNeighbor.set({ id: 'next-item', displayName: 'Chapter 2' });
    c.prevNeighbor.set({ id: 'prev-item', displayName: 'Chapter 0' });
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const dismiss = vi.fn();
    const snack = vi.spyOn((c as unknown as { snackBar: MatSnackBar }).snackBar, 'open')
      .mockImplementation(() => ({ dismiss }) as never);
    return { c, nav, snack, dismiss };
  }
  function key(k: string, extra: Partial<KeyboardEvent> = {}): KeyboardEvent {
    return { key: k, target: document.createElement('div'), repeat: false, shiftKey: false, ...extra } as unknown as KeyboardEvent;
  }
  function fakeScroller(c: ReaderComponent, scrollTop: number, clientHeight = 500, scrollHeight = 3000): HTMLElement {
    const el = { scrollTop, clientHeight, scrollHeight, scrollTo: vi.fn() } as unknown as HTMLElement;
    (c as unknown as { scroller: () => { nativeElement: HTMLElement } }).scroller = () => ({ nativeElement: el });
    return el;
  }

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.runOnlyPendingTimers(); vi.useRealTimers(); vi.restoreAllMocks(); });

  it('the first input at the last page names the next archive and stays; the second opens it', () => {
    const { c, nav, snack } = create();
    c.currentPage.set(2);
    c.nextPage();
    expect(nav).not.toHaveBeenCalled();
    expect(c.currentPage()).toBe(2);
    expect(String(snack.mock.calls[0][0])).toBe('Again to open the next archive: Chapter 2');
    c.nextPage();
    expect(nav).toHaveBeenCalledWith(['/reader', 'next-item'], { replaceUrl: true });
  });

  it('the first page mirrors it: twice back opens the previous archive at its last page', () => {
    const { c, nav, snack } = create();
    c.currentPage.set(0);
    c.prevPage();
    expect(nav).not.toHaveBeenCalled();
    expect(String(snack.mock.calls[0][0])).toBe('Again to open the previous archive: Chapter 0');
    c.prevPage();
    expect(nav).toHaveBeenCalledWith(['/reader', 'prev-item'], { queryParams: { at: 'end' }, replaceUrl: true });
  });

  it('turning back a page closes the "Again to open" hint at once (owner, 2026-10-02)', () => {
    const { c, nav, snack, dismiss } = create();
    c.currentPage.set(2);
    c.nextPage();
    expect(snack).toHaveBeenCalledTimes(1);
    expect(dismiss).not.toHaveBeenCalled();
    c.prevPage(); // back to page 1: the move disarms and its hint closes
    expect(dismiss).toHaveBeenCalledTimes(1);
    expect(c.currentPage()).toBe(1);
    c.nextPage(); // a plain page turn: no hint, nothing to close
    expect(snack).toHaveBeenCalledTimes(1);
    expect(dismiss).toHaveBeenCalledTimes(1);
    expect(nav).not.toHaveBeenCalled();
  });

  it('the second input must come within the window', () => {
    const { c, nav } = create();
    c.currentPage.set(2);
    c.nextPage();
    vi.advanceTimersByTime(3001);
    c.nextPage(); // too late: arms again
    expect(nav).not.toHaveBeenCalled();
    c.nextPage();
    expect(nav).toHaveBeenCalledTimes(1);
  });

  it('a page turn back into the archive, or the other direction, disarms', () => {
    const { c, nav } = create();
    c.currentPage.set(2);
    c.nextPage();
    c.prevPage(); // back to page 1
    c.nextPage(); // to page 2
    c.nextPage(); // arms again (the earlier arm was reset)
    expect(nav).not.toHaveBeenCalled();

    vi.advanceTimersByTime(3001); // let that arm lapse
    c.pages.set(makePages(1)); // a one-page archive is at both edges
    c.currentPage.set(0);
    c.nextPage(); // arms forward
    c.prevPage(); // the other direction: arms backward instead
    expect(nav).not.toHaveBeenCalled();
    c.prevPage();
    expect(nav).toHaveBeenCalledWith(['/reader', 'prev-item'], { queryParams: { at: 'end' }, replaceUrl: true });
  });

  it('without a neighbouring archive it says so at once and never navigates', () => {
    const { c, nav, snack } = create();
    c.nextNeighbor.set(null);
    c.currentPage.set(2);
    c.nextPage();
    expect(nav).not.toHaveBeenCalled();
    expect(String(snack.mock.calls[0][0])).toContain('No next archive');
  });

  it('works by key: two fresh presses open it, a held (repeating) key never does', () => {
    const { c, nav } = create();
    c.currentPage.set(1);
    c.onKeyDown(key('ArrowRight'));
    expect(c.currentPage()).toBe(2);
    c.onKeyDown(key('ArrowRight', { repeat: true })); // the held key reached the end: ignored at the edge
    c.onKeyDown(key('ArrowRight', { repeat: true }));
    expect(nav).not.toHaveBeenCalled();
    c.onKeyDown(key('ArrowRight'));
    c.onKeyDown(key('ArrowRight'));
    expect(nav).toHaveBeenCalledWith(['/reader', 'next-item'], { replaceUrl: true });
  });

  it('follows the reading direction: in right-to-left, Left twice at the last page opens the next archive', () => {
    const { c, nav } = create();
    c.direction.set('rtl');
    c.currentPage.set(2);
    c.onKeyDown(key('ArrowLeft'));
    c.onKeyDown(key('ArrowLeft'));
    expect(nav).toHaveBeenCalledWith(['/reader', 'next-item'], { replaceUrl: true });
  });

  it('spread view: the last spread is the edge', () => {
    const { c, nav } = create('spread');
    c.pages.set(makePages(4));
    c.coverIsStandalone.set(false); // [0,1],[2,3]
    c.currentPage.set(2);
    c.nextPage();
    c.nextPage();
    expect(nav).toHaveBeenCalledWith(['/reader', 'next-item'], { replaceUrl: true });
  });

  it('webtoon: a forward tap step at the very bottom arms, the second opens; above the bottom it scrolls', () => {
    const { c, nav } = create('webtoon');
    const el = fakeScroller(c, 2000); // 2000 + 500 < 3000: not at the bottom
    c.scrollWebtoonBy(1);
    expect(el.scrollTo).toHaveBeenCalled();
    expect(nav).not.toHaveBeenCalled();

    fakeScroller(c, 2500); // at the bottom
    c.scrollWebtoonBy(1);
    expect(nav).not.toHaveBeenCalled();
    c.scrollWebtoonBy(1);
    expect(nav).toHaveBeenCalledWith(['/reader', 'next-item'], { replaceUrl: true });
  });

  it('webtoon: scroll keys at the top / bottom are edge inputs, elsewhere the browser scrolls', () => {
    const { c, nav } = create('webtoon');
    fakeScroller(c, 1000);
    c.onKeyDown(key('PageDown'));
    expect(nav).not.toHaveBeenCalled();

    fakeScroller(c, 0);
    c.onKeyDown(key(' ', { shiftKey: true }));
    c.onKeyDown(key('PageUp'));
    expect(nav).toHaveBeenCalledWith(['/reader', 'prev-item'], { queryParams: { at: 'end' }, replaceUrl: true });
  });

  it('webtoon: Space on a focused button stays that button\'s', () => {
    const { c, nav, snack } = create('webtoon');
    fakeScroller(c, 2500);
    const button = document.createElement('button');
    c.onKeyDown(key(' ', { target: button }));
    c.onKeyDown(key(' ', { target: button }));
    expect(nav).not.toHaveBeenCalled();
    expect(snack).not.toHaveBeenCalled();
  });
});

/**
 * The archive's name in the top chrome (1.32.0): beside the page counter when the bar has room
 * (wide screens), otherwise in a one-line row under the bar. Both ride the same wrapper as the
 * toolbar, so they show / hide together with the controls.
 */
describe('ReaderComponent archive name in the top chrome (1.32.0)', () => {
  function render(wide: boolean) {
    const breakpoints = {
      observe: (query: unknown) => of({ matches: query === ReaderComponent.NameInBarQuery ? wide : false, breakpoints: {} }),
      isMatched: (query: unknown) => query === ReaderComponent.NameInBarQuery ? wide : false,
    };
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [...baseProviders(), { provide: BreakpointObserver, useValue: breakpoints }],
    });
    const fixture = TestBed.createComponent(ReaderComponent);
    fixture.detectChanges();
    const c = fixture.componentInstance;
    // The stubbed route has no snapshot, so ngOnInit stops before loading the node: do that step directly.
    c.itemId.set('item-1');
    (c as unknown as { loadFallbackBackRoute: (id: string) => void }).loadFallbackBackRoute('item-1');
    TestBed.inject(HttpTestingController).expectOne('/api/v1/nodes/item-1')
      .flush(makeNode({ displayName: 'Series Volume 03.cbz' }));
    c.pages.set(makePages(3));
    c.phase.set('ready');
    fixture.detectChanges();
    return { fixture, c, el: fixture.nativeElement as HTMLElement };
  }

  it('wide: the name, without its extension, follows the page counter after a separator, before the spacer and icons', () => {
    const { el, c } = render(true);
    expect(c.itemName()).toBe('Series Volume 03.cbz');
    expect(c.itemTitle()).toBe('Series Volume 03');
    const name = el.querySelector<HTMLElement>('.reader-toolbar [data-testid="reader-archive-name"]')!;
    expect(name.textContent?.trim()).toBe('Series Volume 03');
    expect(name.getAttribute('title')).toBe('Series Volume 03');
    expect(el.querySelector('.reader-name-row')).toBeNull();
    const toolbar = el.querySelector('.reader-toolbar')!;
    const kids = Array.from(toolbar.children);
    const counter = kids.indexOf(el.querySelector('.page-info')!);
    const sep = kids.indexOf(toolbar.querySelector('.name-sep')!);
    expect(sep).toBe(counter + 1);
    expect(kids.indexOf(name)).toBe(sep + 1);
    expect(kids.indexOf(toolbar.querySelector('.spacer')!)).toBe(kids.indexOf(name) + 1);
    expect(kids.indexOf(name)).toBeLessThan(kids.indexOf(toolbar.querySelector('button[aria-label="Enter fullscreen"]')!));
  });

  it('narrow: the name is a row right below the toolbar, inside the same chrome wrapper', () => {
    const { el } = render(false);
    const row = el.querySelector<HTMLElement>('.reader-top > .reader-name-row')!;
    expect(row.textContent?.trim()).toBe('Series Volume 03');
    expect(row.getAttribute('title')).toBe('Series Volume 03');
    expect(row.previousElementSibling).toBe(el.querySelector('.reader-toolbar'));
    expect(el.querySelector('.reader-toolbar [data-testid="reader-archive-name"]')).toBeNull();
  });

  it('shows and hides with the controls: the wrapper carries the immersive overlay and auto-hide', () => {
    const { fixture, c, el } = render(false);
    c.isFullscreen.set(true);
    c.chromeVisible.set(false);
    fixture.detectChanges();
    const top = el.querySelector('.reader-top')!;
    expect(top.classList).toContain('immersive');
    expect(top.classList).toContain('chrome-hidden');
    expect(top.contains(el.querySelector('.reader-name-row'))).toBe(true);
  });

  it('renders no name while the node has not loaded (and none after the item changes)', () => {
    const { fixture, c, el } = render(false);
    c.itemName.set('');
    fixture.detectChanges();
    expect(el.querySelector('.reader-name-row')).toBeNull();
    expect(el.querySelector('.spacer')).not.toBeNull();
  });
});

/**
 * Mouse-wheel page turns (1.36.0, owner decisions 2026-10-07): only in a fixed paged / double-page view, vertical wheel
 * only, down = next / up = previous in reading order, one gesture = one page (inertia swallowed until the wheel is
 * quiet), the archive edge needs a FRESH gesture, Ctrl / Meta + wheel stays browser zoom. The debounce itself is unit
 * tested in wheel-paging.spec.ts; these drive the component's handler and its wiring on #viewport.
 */
describe('ReaderComponent mouse-wheel page turns (1.36.0)', () => {
  function create(view: 'paged' | 'spread' | 'webtoon' = 'paged', pages = 5) {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.itemId.set('item-1');
    c.pages.set(makePages(pages));
    c.view.set(view);
    c.direction.set('ltr');
    c.phase.set('ready');
    c.currentPage.set(1);
    return c;
  }
  function wheel(timeStamp: number, deltaY = 100, extra: Partial<WheelEvent> = {}) {
    const preventDefault = vi.fn();
    const e = {
      deltaX: 0, deltaY, deltaMode: 0, timeStamp, ctrlKey: false, metaKey: false, preventDefault, ...extra,
    } as unknown as WheelEvent;
    return { e, preventDefault };
  }

  afterEach(() => vi.restoreAllMocks());

  it('fit screen: wheel down turns to the next page, wheel up back, and claims the event', () => {
    const c = create();
    const down = wheel(0, 100);
    c.onReaderWheel(down.e);
    expect(c.currentPage()).toBe(2);
    expect(down.preventDefault).toHaveBeenCalled();
    c.onReaderWheel(wheel(1000, -100).e);
    expect(c.currentPage()).toBe(1);
  });

  it('a trackpad flick (a long inertial stream) turns ONE page', () => {
    const c = create();
    for (let i = 0; i < 80; i++) c.onReaderWheel(wheel(i * 16, Math.max(1, 70 - i)).e);
    expect(c.currentPage()).toBe(2);
  });

  it('follows the reading order in right-to-left: wheel down is still the next page (not mirrored)', () => {
    const c = create();
    c.direction.set('rtl');
    const next = vi.spyOn(c, 'nextPage');
    c.onReaderWheel(wheel(0, 100).e);
    expect(next).toHaveBeenCalledTimes(1);
    expect(c.currentPage()).toBe(2);
  });

  it('double page: one wheel step moves a whole spread', () => {
    const c = create('spread', 6);
    c.coverIsStandalone.set(false); // [0,1],[2,3],[4,5]
    c.currentPage.set(0);
    c.onReaderWheel(wheel(0, 100).e);
    expect(c.currentPage()).toBe(2);
  });

  it('a page that scrolls (fit width, tall page) keeps native scrolling: no turn, no preventDefault', () => {
    const c = create();
    c.overflowsY.set(true);
    const w = wheel(0, 100);
    c.onReaderWheel(w.e);
    expect(c.currentPage()).toBe(1);
    expect(w.preventDefault).not.toHaveBeenCalled();
  });

  it('a pinch-zoomed page or a sideways overflow keeps native scrolling', () => {
    const c = create();
    c.zoomed.set(true);
    c.onReaderWheel(wheel(0, 100).e);
    expect(c.currentPage()).toBe(1);
    c.zoomed.set(false);
    c.overflowsX.set(true);
    c.onReaderWheel(wheel(1000, 100).e);
    expect(c.currentPage()).toBe(1);
  });

  it('the vertical (webtoon) view never turns a page with the wheel', () => {
    const c = create('webtoon');
    const w = wheel(0, 100);
    c.onReaderWheel(w.e);
    expect(c.currentPage()).toBe(1);
    expect(w.preventDefault).not.toHaveBeenCalled();
  });

  it('Ctrl / Meta + wheel (and a trackpad pinch) stays browser zoom', () => {
    const c = create();
    const ctrl = wheel(0, 100, { ctrlKey: true });
    c.onReaderWheel(ctrl.e);
    const meta = wheel(1000, -100, { metaKey: true });
    c.onReaderWheel(meta.e);
    expect(c.currentPage()).toBe(1);
    expect(ctrl.preventDefault).not.toHaveBeenCalled();
    expect(meta.preventDefault).not.toHaveBeenCalled();
  });

  it('a horizontal wheel or trackpad swipe is not a page turn', () => {
    const c = create();
    const side = wheel(0, 4, { deltaX: 120 });
    c.onReaderWheel(side.e);
    expect(c.currentPage()).toBe(1);
    expect(side.preventDefault).not.toHaveBeenCalled();
  });

  it('turns nothing while loading, with a menu or the help open, or while scrubbing', () => {
    const c = create();
    c.phase.set('preparing');
    c.onReaderWheel(wheel(0).e);
    c.phase.set('ready');
    c.menuOpen.set(true);
    c.onReaderWheel(wheel(1000).e);
    c.menuOpen.set(false);
    c.helpVisible.set(true);
    c.onReaderWheel(wheel(2000).e);
    c.helpVisible.set(false);
    c.scrubbing.set(true);
    c.onReaderWheel(wheel(3000).e);
    expect(c.currentPage()).toBe(1);
  });

  describe('at the end of the archive (edge rule)', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => { vi.runOnlyPendingTimers(); vi.useRealTimers(); });

    function atEnd() {
      const c = create('paged', 3);
      c.currentPage.set(2);
      c.nextNeighbor.set({ id: 'next-item', displayName: 'Chapter 2' });
      const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      const snack = vi.spyOn((c as unknown as { snackBar: MatSnackBar }).snackBar, 'open')
        .mockImplementation(() => ({ dismiss: vi.fn() }) as never);
      return { c, nav, snack };
    }

    it('the inertia of the gesture that armed it never opens the next archive; a fresh gesture does', () => {
      const { c, nav, snack } = atEnd();
      c.onReaderWheel(wheel(0, 60).e); // arms
      expect(String(snack.mock.calls[0][0])).toBe('Again to open the next archive: Chapter 2');
      for (let t = 16; t <= 1200; t += 16) {
        vi.advanceTimersByTime(16);
        c.onReaderWheel(wheel(t, 20).e); // the same flick's inertia
      }
      expect(nav).not.toHaveBeenCalled();
      vi.advanceTimersByTime(400); // the wheel goes quiet
      c.onReaderWheel(wheel(1600, 60).e); // a new gesture: the second input
      expect(nav).toHaveBeenCalledWith(['/reader', 'next-item'], { replaceUrl: true });
    });

    it('the tail of that gesture is still swallowed while the next archive loads', () => {
      const { c, nav } = atEnd();
      c.onReaderWheel(wheel(0, 60).e);
      vi.advanceTimersByTime(500);
      c.onReaderWheel(wheel(500, 60).e); // opens the next archive
      expect(nav).toHaveBeenCalledTimes(1);
      c.phase.set('preparing');
      const tail = wheel(516, 30);
      c.onReaderWheel(tail.e);
      expect(tail.preventDefault).toHaveBeenCalled();
      c.pages.set(makePages(3));
      c.currentPage.set(0);
      c.phase.set('ready');
      c.onReaderWheel(wheel(532, 20).e); // still the same gesture: no page turn in the new archive
      expect(c.currentPage()).toBe(0);
    });
  });

  it('is wired to #viewport as a non-passive listener (a real WheelEvent turns the page and is cancelled)', () => {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    const fixture = TestBed.createComponent(ReaderComponent);
    const c = fixture.componentInstance;
    fixture.detectChanges();
    c.pages.set(makePages(3));
    c.view.set('paged');
    c.phase.set('ready');
    c.currentPage.set(0);
    fixture.detectChanges();
    fixture.detectChanges(); // the listener effect follows the viewport's creation
    const viewport = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.reader-viewport:not(.webtoon)')!;
    expect(viewport).not.toBeNull();
    const event = new WheelEvent('wheel', { deltaY: 100, cancelable: true, bubbles: true });
    viewport.dispatchEvent(event);
    expect(c.currentPage()).toBe(1);
    expect(event.defaultPrevented).toBe(true);
  });
});

/**
 * Current page before its own prefetch (1.42.0). The reader used to start every prefetch target at once (6 ahead +
 * 2 behind as `new Image()`), so on a busy server the page the reader waits for queued behind its own prefetches.
 * Now at most 2 prefetches run at a time; they are marked for the server and never include the page on screen.
 */
describe('ReaderComponent prefetch concurrency', () => {
  let started: string[];
  let fetchCalls: { url: string; init: RequestInit | undefined }[];

  beforeEach(() => {
    started = [];
    fetchCalls = [];
    // Count every way a prefetch could start: an Image whose src is set, or a fetch.
    class CountingImage {
      decoding = '';
      set src(value: string) { started.push(value); }
    }
    vi.stubGlobal('Image', CountingImage);
    vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
      started.push(url);
      fetchCalls.push({ url, init });
      return new Promise<Response>(() => { /* never settles: the prefetch stays in flight */ });
    }));
  });

  afterEach(() => vi.unstubAllGlobals());

  function create() {
    TestBed.configureTestingModule({
      imports: [ReaderComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { paramMap: of({ get: () => 'item-1' }) } },
      ],
    });
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.itemId.set('item-1');
    c.pages.set(makePages(12));
    c.view.set('paged');
    return c;
  }

  it('starts at most two page prefetches at once, nearest first, never the page on screen', () => {
    const c = create();
    (c as unknown as { prefetchAround: (i: number) => void }).prefetchAround(0);

    expect(started.length).toBeLessThanOrEqual(2);
    expect(started).toEqual(['/api/v1/items/item-1/pages/p1', '/api/v1/items/item-1/pages/p2']);
    expect(started).not.toContain('/api/v1/items/item-1/pages/p0');
  });

  it('marks prefetches for the server with the same URL the <img> uses', () => {
    const c = create();
    (c as unknown as { prefetchAround: (i: number) => void }).prefetchAround(0);

    expect(fetchCalls.length).toBe(2);
    const headers = fetchCalls[0].init?.headers as Record<string, string>;
    expect(headers['X-MangaPixer-Prefetch']).toBe('1');
    expect(fetchCalls[0].url).toBe(c.pageUrlFor(c.pages()[1]));
  });

  it('holds prefetches while the current page loads, then starts them', () => {
    const c = create();
    (c as unknown as { startPageLoad: () => void }).startPageLoad();
    (c as unknown as { prefetchAround: (i: number) => void }).prefetchAround(0);
    expect(started).toEqual([]);

    c.onPageLoaded();
    expect(started.length).toBe(2);
  });
});

// 1.54.0 reader jump back (vault "MangaPixer - Reader Jump Back", owner answers 2026-11-22: build all of 1-9, threshold 3 pages,
// chip ~10 s paused while away, bookmark and Home / End jumps included, Backspace).
describe('ReaderComponent jump back (1.54.0)', () => {
  interface JumpApi {
    jump: () => { origin: number; landing: number; mode: 'back' | 'return' } | null;
    jumpChip: () => 'jumped' | 'returned' | 'left' | null;
    useJumpBack: () => void;
    dismissJumpChip: () => void;
    onScrubCancel: (e: PointerEvent) => void;
    nextPage: () => void;
  }
  const ProgressUrl = '/api/v1/reading/progress/item-1';
  // A 222 px rail: the thumb travels 11..211 (200 px) over 200 pages.
  const rail = {
    getBoundingClientRect: () => ({ left: 0, width: 222, top: 0, height: 44 }),
    setPointerCapture: () => undefined, releasePointerCapture: () => undefined,
  } as unknown as HTMLElement;
  const at = (page: number) => pointer({ pointerId: 1, clientX: 11 + (page / 199) * 200, currentTarget: rail });
  const key = (k: string) => ({
    key: k, target: document.body, defaultPrevented: false, repeat: false,
    preventDefault: () => undefined, stopPropagation: () => undefined,
  }) as unknown as KeyboardEvent;
  let visibility: DocumentVisibilityState = 'visible';

  function create() {
    TestBed.configureTestingModule({ imports: [ReaderComponent], providers: baseProviders() });
    const c = TestBed.createComponent(ReaderComponent).componentInstance;
    c.itemId.set('item-1');
    c.pages.set(makePages(200));
    c.view.set('paged');
    c.phase.set('ready');
    c.currentPage.set(41);
    const http = TestBed.inject(HttpTestingController);
    return { c, j: c as unknown as JumpApi, http };
  }
  function saved(http: HttpTestingController): number[] {
    return http.match(ProgressUrl).map((r) => { r.flush({ revision: 1, alreadyApplied: false }); return r.request.body.pageIndex as number; });
  }
  function tapTo(c: ReaderComponent, page: number): void {
    c.onScrubStart(at(page));
    c.onScrubEnd(at(page));
  }

  beforeEach(() => {
    visibility = 'visible';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
    sessionStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    delete (document as unknown as { visibilityState?: unknown }).visibilityState;
    sessionStorage.clear();
  });

  it('a tap on the slider jumps when the finger lifts, not when it lands', () => {
    const { c, http } = create();
    c.onScrubStart(at(186));
    expect(c.currentPage()).toBe(41);
    c.onScrubEnd(at(186));
    expect(c.currentPage()).toBe(186);
    expect(saved(http)).toEqual([186]);
  });

  it('a cancelled touch (the OS took it) goes back to where it started and saves nothing', () => {
    const { c, j, http } = create();
    c.onScrubStart(at(41));
    c.onScrubMove(at(186)); // a drag scrubs live
    expect(c.currentPage()).toBe(186);
    j.onScrubCancel(at(186));
    expect(c.scrubbing()).toBe(false);
    expect(c.currentPage()).toBe(41);
    // Touch-down then the swipe-up: nothing moved, nothing saved.
    c.onScrubStart(at(150));
    j.onScrubCancel(at(150));
    expect(c.currentPage()).toBe(41);
    expect(saved(http)).toEqual([]);
    expect(j.jump()).toBeNull();
  });

  it('after a jump of 3+ pages Back returns to the page jumped from, and flips to Return', () => {
    const { c, j, http } = create();
    tapTo(c, 186);
    expect(j.jump()).toMatchObject({ origin: 41, landing: 186, mode: 'back' });
    expect(j.jumpChip()).toBe('jumped');
    saved(http);
    j.useJumpBack();
    expect(c.currentPage()).toBe(41);
    expect(saved(http)).toEqual([41]);
    expect(j.jump()).toMatchObject({ origin: 186, landing: 41, mode: 'return' });
    expect(j.jumpChip()).toBe('returned');
    j.useJumpBack();
    expect(c.currentPage()).toBe(186);
    expect(j.jump()).toMatchObject({ origin: 41, landing: 186, mode: 'back' });
  });

  it('a move of fewer than 3 pages offers nothing; reading on 3 pages ends the offer', () => {
    const { c, j } = create();
    tapTo(c, 43);
    expect(j.jump()).toBeNull();
    tapTo(c, 100);
    j.nextPage();
    j.nextPage();
    expect(j.jump()).toMatchObject({ origin: 43, landing: 100 });
    j.nextPage();
    expect(j.jump()).toBeNull();
  });

  it('bookmark jumps, Home / End and Backspace', () => {
    const { c, j } = create();
    c.jumpToBookmark({ id: 'b', itemId: 'item-1', ordinal: 150, normalizedAnchor: 0, label: null, createdAt: '2026-01-01T00:00:00Z' });
    expect(j.jump()).toMatchObject({ origin: 41, landing: 150 });
    c.onKeyDown(key('End'));
    expect(j.jump()).toMatchObject({ origin: 150, landing: 199 });
    c.onKeyDown(key('Backspace'));
    expect(c.currentPage()).toBe(150);
    c.onKeyDown(key('Home'));
    expect(j.jump()).toMatchObject({ origin: 150, landing: 0 });
    j.dismissJumpChip();
    expect(j.jumpChip()).toBeNull();
    expect(j.jump()).not.toBeNull(); // the bar's button stays
  });

  it('leaving the app within 2 s of a jump keeps the saved place on the page jumped from; the chip asks on return', () => {
    vi.useFakeTimers();
    const { c, j, http } = create();
    tapTo(c, 186);
    saved(http);
    vi.advanceTimersByTime(1500);
    visibility = 'hidden';
    c.onVisibilityChange();
    expect(saved(http)).toEqual([41]);
    visibility = 'visible';
    c.onVisibilityChange();
    expect(j.jumpChip()).toBe('left');
    expect(c.currentPage()).toBe(186);
  });

  it('leaving later than 2 s after a jump saves nothing extra', () => {
    vi.useFakeTimers();
    const { c, http } = create();
    tapTo(c, 186);
    saved(http);
    vi.advanceTimersByTime(2500);
    visibility = 'hidden';
    c.onVisibilityChange();
    expect(saved(http)).toEqual([]);
  });

  it('the chip shows about 10 s, counted only while the app is visible', () => {
    vi.useFakeTimers();
    const { c, j } = create();
    tapTo(c, 186);
    vi.advanceTimersByTime(9000);
    visibility = 'hidden';
    c.onVisibilityChange();
    vi.advanceTimersByTime(60_000);
    visibility = 'visible';
    c.onVisibilityChange();
    expect(j.jumpChip()).toBe('jumped');
    vi.advanceTimersByTime(999);
    expect(j.jumpChip()).toBe('jumped');
    vi.advanceTimersByTime(2);
    expect(j.jumpChip()).toBeNull();
    expect(j.jump()).not.toBeNull();
  });

  it('the offer is kept per archive for the session and dropped on leaving the archive', () => {
    const { c } = create();
    tapTo(c, 186);
    expect(JSON.parse(sessionStorage.getItem('mp.reader.jumpBack.item-1')!)).toMatchObject({ origin: 41, landing: 186, mode: 'back' });
    c.ngOnDestroy();
    expect(sessionStorage.getItem('mp.reader.jumpBack.item-1')).toBeNull();
  });
});
