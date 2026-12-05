import { Component, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';

import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import {
  AdminUserDto,
  DirectoryListingDto,
  LibraryDto,
  ReaderMode,
  RegisterLibraryRequest,
  CreateUserRequest,
  RotatingBackupStatusDto,
  RotatingBackupFileDto,
  SystemPlatform,
  YacReaderDetectDto,
  YacReaderImportPreviewDto,
  ScanStarterDto,
} from '../../core/api/api-types';
import { libraryPathCopy } from './library-path-copy';
import { DebugLogCardComponent } from './debug-log-card.component';
import { AuditTrailCardComponent } from './audit-trail-card.component';
import { UpdateCheckCardComponent } from './update-check-card.component';
import { AdminRatingSharingCardComponent } from '../ratings/admin-rating-sharing-card.component';
import { PerformanceCardComponent } from './performance-card.component';
import { VolumeScanCardComponent } from './volume-scan-card.component';
import { BackupSettingsCardComponent } from './backup-settings-card.component';
import { LibraryIconComponent } from '../../shared/library-icon/library-icon.component';
import { LibraryIconPickerComponent } from './library-icon-picker/library-icon-picker.component';
import { LibraryScanScheduleComponent } from './library-scan-schedule/library-scan-schedule.component';
import { LibraryDeclaredFactsComponent } from '../metadata/declared/library-declared-facts.component';
import { ConsentRenewalBannerComponent } from '../metadata/consent-renewal-banner.component';
import { AnalyticsCardComponent } from './analytics-card/analytics-card.component';
import { MoveConflictsLinkComponent } from './move-conflicts/move-conflicts-link.component';
import { ReadingModeSuggestionsLinkComponent } from './reading-modes/reading-mode-suggestions-link.component';
import { ScheduledJobsComponent } from './scheduled-jobs/scheduled-jobs.component';
import { TrashCardComponent } from './trash-card/trash-card.component';
import { ApiTokensCardComponent } from './api-tokens/api-tokens-card.component';
import { AdminTrackersCardComponent } from '../trackers/admin-trackers-card.component';
import { ScanPhaseDirective } from './scan-phase.directive';

/**
 * Admin component. Shows library and user administration.
 * No file delete/rename controls are provided.
 *
 * Scan controls (audit defect D39; 1.44.0 row state; 1.45.0 several at once): a scanning library shows it on its whole block
 * (title row + Auto-scan / Declared lines); while a scan runs, the page polls library state and each block offers Cancel, and
 * with more than one scanning a summary line over the list offers Cancel all.
 * User rows expose an inline library-access (grants) panel.
 */
@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [
    CommonModule,
    DebugLogCardComponent,
    AuditTrailCardComponent,
    UpdateCheckCardComponent,
    AdminRatingSharingCardComponent,
    PerformanceCardComponent,
    VolumeScanCardComponent,
    MoveConflictsLinkComponent,
    ReadingModeSuggestionsLinkComponent,
    TrashCardComponent, ScheduledJobsComponent,
    AnalyticsCardComponent,
    BackupSettingsCardComponent,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatListModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatCheckboxModule,
    MatTooltipModule,
    MatSelectModule,
    LibraryIconComponent,
    LibraryIconPickerComponent,
    LibraryScanScheduleComponent,
    LibraryDeclaredFactsComponent,
    ConsentRenewalBannerComponent,
    ApiTokensCardComponent,
    AdminTrackersCardComponent,
    ScanPhaseDirective,
  ],
  template: `
    <div class="page" data-testid="admin-page">
    <h2>Administration</h2>
    <app-consent-renewal-banner />

    <!-- Layout (1.32.0): a responsive grid like Metadata Manager - wide cards span the row, the rest sit in two columns that
         become one below 900px. -->
    <div class="grid" data-testid="admin-grid">

    <!-- Libraries -->
    <mat-card class="wide">
      <mat-card-header>
        <mat-card-title>Libraries</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        @if (!loadingLibs() && libraries().length > 0) {
          <div class="lib-actions-bar">
            <button mat-stroked-button type="button" (click)="scanAll()"
                    [disabled]="scanAllBusy()"
                    matTooltip="Scan every registered library now; libraries already scanning are skipped"
                    matTooltipPosition="above"
                    aria-label="Scan all libraries">
              <mat-icon>{{ scanAllBusy() ? 'hourglass_empty' : 'refresh' }}</mat-icon>
              {{ scanAllBusy() ? 'Starting…' : 'Scan all libraries' }}
            </button>
            <app-move-conflicts-link />
            <app-reading-mode-suggestions-link />
          </div>
        }
        @if (loadingLibs()) {
          <p>Loading...</p>
        } @else if (libraries().length === 0) {
          <p>No libraries registered.</p>
        } @else {
          <!-- 1.45.0 (owner, 2026-10-19): with more than one library scanning, one line over the list says how many and cancels them all. -->
          @if (scanningCount() > 1) {
            <p class="scan-summary" data-testid="lib-scan-summary">
              <span class="scan-label" role="status">{{ scanningCount() }} libraries scanning</span><span class="scan-sep" aria-hidden="true">·</span><button
                type="button" class="scan-cancel" data-testid="lib-cancel-all" [disabled]="!canCancelAll()" (click)="cancelAll()">
                {{ cancellingAll() ? 'Cancelling…' : 'Cancel all' }}
              </button>
            </p>
          }
          <mat-list>
            @for (lib of libraries(); track lib.id) {
              <!-- 1.44.0 (owner mockup): a running scan shows on the library itself - a ring around its icon, a bar along its foot,
                   "Scanning…" and Cancel scan in its line - while the icons on the right stay where they are (the scan one greyed).
                   1.45.0 (owner, 2026-10-19): the tint and the bar cover the WHOLE block (title row + its Auto-scan / Declared lines),
                   the bar sits once at the block's foot, and every ring and bar runs in one phase (ScanPhaseDirective). -->
              <div class="lib-block" [class.scanning]="lib.isScanning" data-testid="lib-block">
              <mat-list-item class="lib-item">
                <span matListItemIcon class="lib-icon">
                  <span class="lib-glyph">
                    <app-library-icon [name]="lib.name" [icon]="lib.icon" [size]="24" />
                    @if (lib.isScanning) { <span class="scan-ring" appScanPhase aria-hidden="true" data-testid="lib-scan-ring"></span> }
                  </span>
                </span>
                <div matListItemTitle>{{ lib.name }}</div>
                <div matListItemLine class="lib-line">
                  @if (lib.itemCount !== null) { {{ lib.itemCount }} items }
                  @if (lib.isScanning) {
                    <!-- Separators are spans with their own margins: the template's whitespace is stripped, which glued "Scanning…·". -->
                    @if (lib.itemCount !== null) { <span class="scan-sep" aria-hidden="true">·</span> }<span class="scan-label"
                      role="status">Scanning…</span><span class="scan-cancel-wrap"><span class="scan-sep" aria-hidden="true">·</span><button
                      type="button" class="scan-cancel" data-testid="lib-cancel-scan"
                      [disabled]="!scanRunId(lib.id) || cancelling().has(lib.id)" (click)="cancelScan(lib.id)">
                      {{ cancelling().has(lib.id) ? 'Cancelling…' : 'Cancel scan' }}
                    </button></span>
                  }
                  @if (lib.lastScanCompleted && !lib.isScanning) {
                    · last scan {{ lib.lastScanCompleted | date:'short' }}
                    @if (lib.lastScanStartedBy; as by) {
                      <span data-testid="last-scan-by">{{ scanStarterText(by) }}</span>
                    }
                  }
                </div>
                <span matListItemMeta class="lib-meta">
                  <mat-form-field appearance="fill" class="dir-select"
                                  floatLabel="always" subscriptSizing="dynamic">
                    <mat-label>Direction</mat-label>
                    <!-- mat-select shows nothing for a null value, so "Inherit" is the 'inherit' sentinel here. -->
                    <mat-select [value]="lib.defaultReaderMode ?? 'inherit'"
                                (selectionChange)="setLibraryDirection(lib, $event.value === 'inherit' ? null : $event.value)">
                      @for (opt of directionOptions; track opt.label) {
                        <mat-option [value]="opt.value ?? 'inherit'">{{ opt.label }}</mat-option>
                      }
                    </mat-select>
                  </mat-form-field>
                  <button mat-icon-button type="button" (click)="regenerateThumbnails(lib)"
                          [disabled]="thumbBusy().has(lib.id)"
                          matTooltip="Regenerate thumbnails" aria-label="Regenerate thumbnails">
                    <mat-icon>{{ thumbBusy().has(lib.id) ? 'hourglass_empty' : 'image' }}</mat-icon>
                  </button>
                  @if (yacDetected(lib.id)?.detected) {
                    <button mat-icon-button type="button" (click)="openYacImport(lib)"
                            matTooltip="Import YACReader reading progress"
                            aria-label="Import YACReader reading progress">
                      <mat-icon>sync_alt</mat-icon>
                    </button>
                  }
                  <button mat-icon-button type="button" (click)="!lib.isScanning && triggerScan(lib.id)" [disabled]="lib.isScanning" disabledInteractive data-testid="lib-scan"
                          [matTooltip]="lib.isScanning ? 'Scan in progress' : 'Scan now'"
                          [attr.aria-label]="lib.isScanning ? 'Scan in progress' : 'Scan now'">
                    <mat-icon>refresh</mat-icon>
                  </button>
                  <button mat-icon-button type="button" (click)="openIconPicker(lib)"
                          matTooltip="Change icon" aria-label="Change icon">
                    <mat-icon>palette</mat-icon>
                  </button>
                  <button mat-icon-button type="button" (click)="openRename(lib)"
                          matTooltip="Rename library" aria-label="Rename library">
                    <mat-icon>edit</mat-icon>
                  </button>
                  <button mat-icon-button type="button" (click)="openDelete(lib)"
                          [disabled]="lib.isScanning || anyScanning()"
                          [matTooltip]="anyScanning() ? 'Cannot remove a library while a scan is running' : 'Remove library from MangaPixer'"
                          aria-label="Remove library">
                    <mat-icon>delete_outline</mat-icon>
                  </button>
                </span>
              </mat-list-item>
              <app-library-scan-schedule [library]="lib" [summary]="true" />
              <app-library-declared-facts [library]="lib" />
              @if (lib.isScanning) {
                <span class="scan-bar" aria-hidden="true" data-testid="lib-scan-bar"><span class="scan-bar-fill" appScanPhase></span></span>
              }
              </div>

              @if (iconPickerLibId() === lib.id) {
                <div class="lib-panel">
                  <app-library-icon-picker [name]="lib.name" [current]="lib.icon"
                    (picked)="setLibraryIcon(lib, $event)" (cancelled)="closeLibPanels()" />
                </div>
              }

              @if (renamePanelLibId() === lib.id) {
                <div class="lib-panel">
                  <mat-form-field appearance="fill" class="rename-field" subscriptSizing="dynamic">
                    <mat-label>Library name</mat-label>
                    <input matInput [(ngModel)]="renameDraft" (keyup.enter)="saveRename(lib)"
                           maxlength="200" aria-label="Library name">
                  </mat-form-field>
                  <div class="lib-panel-actions">
                    <button mat-raised-button color="primary" type="button"
                            [disabled]="libActionBusy().has(lib.id) || !renameDraft().trim() || renameDraft().trim() === lib.name"
                            (click)="saveRename(lib)">Save</button>
                    <button mat-button type="button" (click)="closeLibPanels()">Cancel</button>
                  </div>
                </div>
              }

              @if (deletePanelLibId() === lib.id) {
                <div class="lib-panel danger">
                  <div class="lib-panel-msg">
                    <mat-icon>warning</mat-icon>
                    <span>Remove <strong>{{ lib.name }}</strong> from MangaPixer? This deletes
                      MangaPixer's record and reading progress for this library — your files on
                      disk are <strong>not</strong> touched.</span>
                  </div>
                  <div class="lib-panel-actions">
                    <button mat-raised-button color="warn" type="button"
                            [disabled]="libActionBusy().has(lib.id)"
                            (click)="confirmDelete(lib)">Remove library</button>
                    <button mat-button type="button" (click)="closeLibPanels()">Cancel</button>
                  </div>
                </div>
              }

              @if (yacPanelLibId() === lib.id) {
                <div class="yac-panel">
                  <div class="yac-head">
                    <mat-icon>sync_alt</mat-icon>
                    <span>Import YACReader progress into <strong>your</strong> account</span>
                    @if (yacDetected(lib.id)?.dbVersion; as v) { <span class="yac-ver">db v{{ v }}</span> }
                  </div>
                  @if (yacBusy() && !yacPreview()) {
                    <p class="yac-muted">Analyzing YACReader library…</p>
                  } @else if (yacPreview(); as p) {
                    <p class="yac-stats">
                      {{ p.totalComics }} comics · {{ p.mapped }} matched · {{ p.unmapped }} unmatched ·
                      {{ p.conflicts }} already have progress
                    </p>
                    <p class="yac-muted">
                      Only reading progress is imported (covers/metadata are not). Matched by file
                      path. Read state is sticky.
                    </p>
                    <mat-checkbox [checked]="yacOverwrite()"
                                  (change)="toggleYacOverwrite($event.checked)">
                      Overwrite items that already have MangaPixer progress
                    </mat-checkbox>
                    <div class="yac-actions">
                      <button mat-raised-button color="primary" type="button"
                              [disabled]="yacBusy() || p.toImport === 0"
                              (click)="applyYacImport()">
                        {{ p.toImport === 0 ? 'Nothing to import' : 'Import ' + p.toImport + ' item(s)' }}
                      </button>
                      <button mat-button type="button" (click)="closeYacImport()">Cancel</button>
                    </div>
                  }
                </div>
              }
            }
          </mat-list>
        }

        <mat-divider></mat-divider>
        <h4>Register New Library</h4>
        @if (anyScanning()) {
          <p class="scan-notice">
            <mat-icon inline>info</mat-icon>
            A library scan is in progress — registering a new library is paused until it finishes.
          </p>
        }
        <div class="register-form">
          <mat-form-field appearance="outline" floatLabel="always">
            <mat-label>Display Name</mat-label>
            <input matInput [(ngModel)]="newLibName" placeholder="My Manga Collection">
          </mat-form-field>
          <mat-form-field appearance="outline" floatLabel="always">
            <mat-label>{{ pathCopy().label }}</mat-label>
            <input matInput [(ngModel)]="newLibPath" [placeholder]="pathCopy().placeholder">
          </mat-form-field>
          <div class="register-actions">
            <button mat-stroked-button type="button" class="browse-btn" (click)="toggleBrowser()">
              <mat-icon>folder_open</mat-icon> {{ browserOpen() ? 'Hide browser' : 'Browse…' }}
            </button>
            <button mat-raised-button color="primary" (click)="registerLibrary()"
                    [disabled]="!newLibName() || !newLibPath() || anyScanning()">
              Register
            </button>
          </div>
        </div>

        @if (browserOpen()) {
          <div class="browser">
            @if (browseLoading()) {
              <p>Loading…</p>
            } @else if (listing() && !listing()!.available) {
              <p class="browser-hint">{{ pathCopy().noBrowseRootHint }}</p>
            } @else if (listing()) {
              <div class="browser-bar">
                <button mat-icon-button type="button" (click)="browseUp()"
                        [disabled]="listing()!.parent === null" aria-label="Up one folder">
                  <mat-icon>arrow_upward</mat-icon>
                </button>
                <span class="browser-path" [title]="listing()!.current || ''">{{ listing()!.current }}</span>
                <button mat-flat-button color="primary" type="button" (click)="useCurrentFolder()">
                  Use this folder
                </button>
              </div>
              @if (listing()!.entries.length === 0) {
                <p class="browser-hint">No subfolders here.</p>
              } @else {
                <mat-list class="browser-list">
                  @for (entry of listing()!.entries; track entry.path) {
                    <mat-list-item>
                      <mat-icon matListItemIcon>folder</mat-icon>
                      <button type="button" matListItemTitle class="browser-entry"
                              (click)="entry.hasChildren ? browseInto(entry.path) : useFolder(entry.path)">
                        {{ entry.name }}
                      </button>
                      <span matListItemMeta class="browser-actions">
                        <button mat-button type="button" (click)="useFolder(entry.path)">Select</button>
                        @if (entry.hasChildren) {
                          <button mat-icon-button type="button"
                                  (click)="browseInto(entry.path)" aria-label="Open folder">
                            <mat-icon>chevron_right</mat-icon>
                          </button>
                        }
                      </span>
                    </mat-list-item>
                  }
                </mat-list>
              }
            }
          </div>
        }
      </mat-card-content>
    </mat-card>

    <div class="col">

    <!-- Users -->
    <mat-card>
      <mat-card-header>
        <mat-card-title>Users</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        @if (loadingUsers()) {
          <p>Loading...</p>
        } @else {
          <mat-list>
            @for (user of users(); track user.id) {
              <mat-list-item>
                <mat-icon matListItemIcon>{{ user.isAdmin ? 'admin_panel_settings' : 'person' }}</mat-icon>
                <div matListItemTitle>{{ user.username }}</div>
                <div matListItemLine>
                  {{ user.isAdmin ? 'Admin' : 'Reader' }}
                  @if (user.isPendingActivation) { — Pending Activation }
                  @if (!user.isActive) { — Disabled }
                </div>
                <span matListItemMeta class="user-meta">
                  <button mat-icon-button type="button" (click)="toggleGrants(user)"
                          matTooltip="Library access" aria-label="Library access">
                    <mat-icon>{{ grantsOpenUserId() === user.id ? 'expand_less' : 'library_books' }}</mat-icon>
                  </button>
                  <button mat-icon-button type="button" (click)="resetPassword(user.id)"
                          matTooltip="Reset password" aria-label="Reset password">
                    <mat-icon>vpn_key</mat-icon>
                  </button>
                  @if (user.isPendingActivation) {
                    <button mat-icon-button type="button" (click)="reissueActivationLink(user)"
                            [disabled]="userActionBusy().has(user.id)"
                            matTooltip="Reissue activation link" aria-label="Reissue activation link">
                      <mat-icon>mail</mat-icon>
                    </button>
                  }
                  <button mat-icon-button type="button" (click)="openDeleteUser(user)"
                          matTooltip="Delete user" aria-label="Delete user">
                    <mat-icon>delete_outline</mat-icon>
                  </button>
                </span>
              </mat-list-item>

              @if (deleteUserPanelId() === user.id) {
                <div class="lib-panel danger">
                  <div class="lib-panel-msg">
                    <mat-icon>warning</mat-icon>
                    <span>Delete <strong>{{ user.username }}</strong>? This permanently removes
                      their account, active sessions, library access, and reading history. This
                      cannot be undone.</span>
                  </div>
                  <div class="lib-panel-actions">
                    <button mat-raised-button color="warn" type="button"
                            [disabled]="userActionBusy().has(user.id)"
                            (click)="confirmDeleteUser(user)">Delete user</button>
                    <button mat-button type="button" (click)="deleteUserPanelId.set(null)">Cancel</button>
                  </div>
                </div>
              }

              @if (grantsOpenUserId() === user.id) {
                <div class="grants">
                  @if (user.isAdmin) {
                    <p class="grants-hint">
                      <mat-icon inline>info</mat-icon>
                      Admins can access every library. Grants apply to reader accounts only.
                    </p>
                  } @else if (grantsLoading()) {
                    <p class="grants-hint">Loading access…</p>
                  } @else if (libraries().length === 0) {
                    <p class="grants-hint">No libraries to grant.</p>
                  } @else {
                    <p class="grants-hint">Select which libraries {{ user.username }} can read:</p>
                    @for (lib of libraries(); track lib.id) {
                      <mat-checkbox
                        [checked]="grantedLibIds().has(lib.id)"
                        [disabled]="grantBusy().has(lib.id)"
                        (change)="setGrant(user.id, lib.id, $event.checked)">
                        {{ lib.name }}
                      </mat-checkbox>
                    }
                  }
                </div>
              }
            }
          </mat-list>
        }

        <mat-divider></mat-divider>
        <h4>Create New User</h4>
        <mat-form-field appearance="outline">
          <mat-label>Username</mat-label>
          <input matInput [(ngModel)]="newUsername">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Password (optional)</mat-label>
          <input matInput type="password" [(ngModel)]="newUserPassword">
          <mat-hint>Leave blank to generate an activation link instead.</mat-hint>
        </mat-form-field>
        <p>
          <mat-checkbox [(ngModel)]="newUserIsAdmin">Admin role</mat-checkbox>
        </p>
        <button mat-raised-button color="primary" (click)="createUser()" [disabled]="!newUsername()">
          Create User
        </button>
        @if (activationUrl()) {
          <div class="activation-link-box">
            <p>Activation link (share with the user — single-use, expires in 48h):</p>
            <code class="activation-url">{{ activationUrl() }}</code>
            <button mat-stroked-button (click)="copyActivationUrl()">Copy link</button>
          </div>
        }
      </mat-card-content>
    </mat-card>
    <app-api-tokens-card />
    <app-admin-trackers-card />


    </div>

    <div class="col">

    <!-- Backups (was "Diagnostics"; the global log-level control was removed - per-category
         logging lives in the Debug Logging card, avoiding an accidental global-DEBUG log explosion) -->
    <mat-card>
      <mat-card-header>
        <mat-card-title>Backups</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        @if (backupLoading()) {
          <p>Loading…</p>
        } @else if (backupStatus(); as status) {
          <p class="backup-info">
            @if (!status.enabled) {
              Scheduled backups are disabled.
            } @else {
              Every {{ intervalLabel() }} · keeping last {{ status.retentionCount }}
            }
            <br>
            @if (status.lastSuccessUtc) {
              Last backup {{ status.lastSuccessUtc | date:'short' }}
              ({{ status.retainedCount }} on disk).
            } @else if (status.lastFailureUtc) {
              Last attempt failed — check server logs.
            } @else {
              No backup taken yet.
            }
          </p>
        }
        <button mat-raised-button color="primary" type="button"
                (click)="runBackupNow()"
                [disabled]="backupBusy() || backupLoading()">
          {{ backupBusy() ? 'Backing up…' : 'Back up now' }}
        </button>

        <!-- Restore: pick an on-disk snapshot, or upload an external backup.
             Both stage the restore; the swap applies on the next server
             restart (the live DB is never overwritten while in use). -->
        <h4>Restore from a snapshot</h4>
        @if (backupFilesLoading()) {
          <p>Loading snapshots…</p>
        } @else if (backupFiles().length === 0) {
          <p class="backup-info">{{ backupStatus()?.locationStatus === 'unavailable' ? 'Backup location unavailable.' : 'No snapshots on disk yet. Take a backup first.' }}</p>
        } @else {
          <mat-list class="snapshot-list">
            @for (f of backupFiles(); track f.fileName) {
              <mat-list-item>
                <span matListItemTitle>{{ f.fileName }}</span>
                <span matListItemLine>
                  {{ f.timestampUtc | date:'short' }} · {{ formatSize(f.byteSize) }}{{ isCompressedBackup(f.fileName) ? ' (compressed)' : '' }}
                </span>
                <span matListItemMeta class="snapshot-actions">
                  <button mat-stroked-button type="button"
                          (click)="restoreFromSnapshot(f.fileName)"
                          [disabled]="restoreBusy()">
                    Restore
                  </button>
                </span>
              </mat-list-item>
            }
          </mat-list>
        }

        <h4>Restore from an uploaded file</h4>
        <p class="backup-info">
          Upload a MangaPixer SQLite backup (.db) or a compressed one (.db.gz). It is
          validated before anything is replaced; the restore applies on the next restart.
        </p>
        <input #restoreFile type="file" class="restore-file mp-file" data-testid="restore-file" aria-label="Backup file to restore (.db or .db.gz)"
               accept=".db,.gz,.db.gz,application/gzip,application/octet-stream"
               (change)="onRestoreFileSelected(restoreFile)"
               [disabled]="restoreBusy()">

        @if (restoreMessage(); as msg) {
          <p class="restore-message">{{ msg }}</p>
        }
      </mat-card-content>
    </mat-card>
    <app-backup-settings-card [snapshotCount]="backupFiles().length" (changed)="refreshBackups()" />

    </div>

    <!-- Scheduled jobs: wide, its jobs sit in a grid of their own. Owns WHEN every automatic job runs, including automatic trash cleaning. -->
    <app-scheduled-jobs class="wide" (trashChanged)="trash.load()" />

    <div class="col">
      <!-- Performance (1.42.0): media workers, page cache size, background work while someone reads -->
      <app-performance-card />
      <!-- Volume contents (1.44.0): the switch of the volume contents scan, next to Performance -->
      <app-volume-scan-card />
      <app-trash-card #trash />
      <!-- Admin Analytics dashboard v1 (1.22.0 lane E) -->
      <app-analytics-card />
      <app-update-check-card />
      <!-- Shared ratings (1.53.0 lane S): the server-wide switch, next to the other server-wide switch -->
      <app-admin-rating-sharing-card />
    </div>

    <div class="col">
      <!-- Audit trail (1.18.0) next to Debug logging at the end of the page (owner, 2026-10-07): both are looked at when something went wrong -->
      <app-audit-trail-card />
      <!-- Logging (1.17.0 DEBUGUI lane): a debugging tool, so it stays the last card (owner, 2026-09-26) -->
      <app-debug-log-card />
    </div>

    </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    /* 1.32.0 layout: the Metadata Manager's grid. Wide cards (Libraries, Scheduled jobs) span the row; the other cards sit in
       two independent columns (so a tall card never leaves a hole next to a short one) that stack below 900px. No fixed card
       widths: the columns share the page, which is capped so a very wide screen does not stretch lines of text. */
    .page { max-width: 1600px; margin: 0 auto; padding-bottom: 32px; }
    .page h2 { margin: 0 0 12px; }
    .grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: start; }
    .col { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
    .wide { grid-column: 1 / -1; min-width: 0; }
    @media (min-width: 900px) {
      .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    mat-card { margin: 0; min-width: 0; }
    mat-form-field { margin-right: 12px; width: 200px; }
    mat-divider { margin: 16px 0; }
    h4 { margin: 8px 0; }
    /* Register form: let the path/name fields span a sensible width (matching the
       browser panel below) instead of the cramped default 200px shared with the
       compact user-creation inputs. */
    .scan-notice {
      display: flex; align-items: center; gap: 6px;
      font-size: 13px; opacity: 0.85; margin: 0 0 8px;
    }
    /* "Scan all libraries" action bar (1.8.1 spacing fix): more breathing room
       ABOVE so it sits clearly below the "Libraries" card title, and less BELOW so
       it reads as attached to the library list it acts on (was 0 top / 12px bottom). */
    .lib-actions-bar { margin: 16px 0 4px; }
    .register-form { max-width: 640px; }
    .register-form mat-form-field { display: block; width: 100%; margin-right: 0; }
    .register-actions { display: flex; gap: 12px; margin-top: 4px; }
    .browse-btn { margin-right: 12px; }
    .lib-meta, .user-meta { display: inline-flex; align-items: center; gap: 8px; }
    /* The Direction dropdown + action buttons live in the list-item meta slot,
       which is taller than a default list line. Let those rows grow and keep the
       meta vertically centered so the dropdowns line up on first paint (they used
       to stagger before the mat-form-field settled its height). */
    ::ng-deep .mat-mdc-list-item:has(.lib-meta, .snapshot-actions) {
      height: auto !important;
      min-height: 76px;
    }
    .lib-meta, .snapshot-actions { align-self: center; }
    /* 1.37.0: the counts line also says who started the last scan ("by token <name>"); it wraps instead of running past a
       phone's edge (the row grows, see above). */
    .lib-line { white-space: normal !important; overflow-wrap: anywhere; }
    /* Restore buttons (Backups > "Restore from a snapshot"): a fixed trailing
       column, vertically centered against the two-line title/timestamp text,
       so the buttons line up regardless of file name or timestamp length
       (owner-reported misalignment after 1.18.0). */
    .snapshot-actions {
      display: inline-flex;
      align-items: center;
      justify-content: flex-end;
      min-width: 88px;
      flex: 0 0 auto;
    }
    .dir-select { width: 150px; }
    /* Phone: the meta slot (Direction + up to six buttons) is wider than the screen, so it
       squeezed the library name to nothing and clipped rename / icon / remove (owner report,
       1.25.0 RC). Below 600px the row wraps: icon + name + counts, then the controls. */
    @media (max-width: 599.98px) {
      ::ng-deep .mat-mdc-list-item:has(.lib-meta) { flex-wrap: wrap; padding-bottom: 8px; }
      ::ng-deep .mat-mdc-list-item:has(.lib-meta) .mdc-list-item__content { flex: 1 1 0; min-width: 0; }
      .lib-meta { display: flex; width: 100%; flex: 1 0 100%; flex-wrap: wrap; justify-content: flex-start; gap: 4px; margin: 4px 0 0 0 !important; }
      .lib-meta .dir-select { flex: 1 0 100%; width: 100%; }
    }
    .yac-panel {
      margin: 4px 0 12px 56px; padding: 12px 16px;
      border: 1px solid rgb(var(--mp-accent-strong-rgb) / 0.5); border-radius: 8px;
      background: rgb(var(--mp-accent-strong-rgb) / 0.06);
    }
    .yac-head { display: flex; align-items: center; gap: 8px; font-weight: 500; }
    .yac-head mat-icon { color: var(--mp-accent); }
    .yac-ver { font-size: 12px; opacity: 0.7; }
    .yac-stats { margin: 8px 0 4px; font-size: 14px; }
    .yac-muted { margin: 0 0 8px; font-size: 12px; opacity: 0.7; }
    .yac-actions { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
    .lib-panel {
      margin: 4px 0 12px 56px; padding: 12px 16px; border-radius: 8px;
      border: 1px solid rgb(var(--mp-ink-rgb) / 0.14); background: rgb(var(--mp-ink-rgb) / 0.03);
    }
    .lib-panel.danger { border-color: rgb(var(--mp-error-strong-rgb) / 0.5); background: rgb(var(--mp-error-strong-rgb) / 0.06); }
    .lib-panel-msg { display: flex; align-items: flex-start; gap: 8px; font-size: 14px; line-height: 1.4; }
    .lib-panel-msg mat-icon { color: var(--mp-error); flex: 0 0 auto; }
    .lib-panel-actions { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
    .rename-field { width: 320px; max-width: 100%; }
    /* 1.44.0: a running scan on its library (owner mockup). The ring and the bar move slower for a reader who asks for less motion.
       1.45.0: the WHOLE block (title row + Auto-scan / Declared lines) is tinted, the one bar runs along the block's foot, the ring is
       centred on the glyph itself (it was drawn on the list's icon slot), and every ring / bar shares one phase. */
    .lib-block { position: relative; padding-bottom: 4px; border-radius: 8px; transition: background-color .3s; }
    .lib-block.scanning { background: rgb(var(--mp-accent-strong-rgb) / 0.05); }
    .lib-icon { overflow: visible; }
    .lib-glyph { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; }
    .scan-ring {
      position: absolute; inset: -5px; border-radius: 50%; border: 2px solid transparent; pointer-events: none;
      border-top-color: var(--mp-accent); border-right-color: var(--mp-accent); animation: lib-scan-spin .9s linear infinite;
    }
    .scan-label { color: var(--mp-accent); font-weight: 500; }
    .scan-sep { margin: 0 6px; }
    .scan-cancel-wrap { white-space: nowrap; }
    .scan-summary { display: flex; align-items: center; flex-wrap: wrap; margin: 4px 0 0; padding: 6px 16px; font-size: 14px;
                    border-radius: 8px; background: rgb(var(--mp-accent-strong-rgb) / 0.08); }
    .scan-cancel { border: 0; background: none; padding: 4px 6px; margin: -4px 0; border-radius: 6px; font: inherit; font-weight: 500;
                   color: var(--mp-accent); cursor: pointer; }
    .scan-cancel:hover:not(:disabled) { background: rgb(var(--mp-accent-strong-rgb) / 0.1); }
    .scan-cancel:disabled { color: var(--mp-text-faint); cursor: default; }
    .scan-bar { position: absolute; left: 0; right: 0; bottom: 0; height: 2px; overflow: hidden; pointer-events: none;
                border-radius: 0 0 8px 8px; background: rgb(var(--mp-accent-strong-rgb) / 0.12); }
    .scan-bar-fill { position: absolute; top: 0; bottom: 0; background: var(--mp-accent);
                     animation: lib-scan-bar 1.6s ease-in-out infinite; }
    @keyframes lib-scan-spin { to { transform: rotate(360deg); } }
    @keyframes lib-scan-bar { 0% { left: -30%; width: 30%; } 70% { left: 100%; width: 12%; } 100% { left: 100%; width: 12%; } }
    @media (prefers-reduced-motion: reduce) {
      .scan-ring { animation-duration: 2.5s; }
      .scan-bar-fill { animation-duration: 4s; }
    }
    .grants {
      padding: 8px 16px 16px 72px;
      display: flex; flex-direction: column; gap: 4px;
    }
    .grants-hint {
      font-size: 13px; opacity: 0.8; margin: 0 0 4px;
      display: flex; align-items: center; gap: 6px;
    }
    .backup-info { margin: 0 0 12px; font-size: 13px; opacity: 0.9; }
    .snapshot-list { max-height: 320px; overflow-y: auto; }
    .restore-message { margin: 12px 0 0; font-size: 13px; }
    /* Touch screens (1.51.0): the file picker is a 44 px target with a padded "Choose file" button. */
    .restore-file { max-width: 100%; }
    @media (pointer: coarse) {
      .restore-file { min-height: 44px; box-sizing: border-box; }
      .restore-file::file-selector-button { min-height: 40px; padding: 0 16px; margin-right: 12px; }
    }
    .browser {
      margin-top: 12px;
      border: 1px solid rgb(var(--mp-ink-rgb) / 0.12);
      border-radius: 8px;
      padding: 8px 12px;
      max-width: 640px;
    }
    .browser-bar {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .browser-path {
      flex: 1;
      font-family: monospace;
      font-size: 13px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      opacity: 0.85;
    }
    .browser-hint { font-size: 13px; opacity: 0.8; }
    .browser-list { max-height: 260px; overflow-y: auto; }
    /* Was a plain <div> with a (click) handler (a11y warning: not focusable, no
       keyboard equivalent). It is a real primary action - click the folder name to
       browse into it (or select it, if it has no subfolders) - so it is now a real
       <button>, which is natively focusable and keyboard-activatable; this CSS resets
       the native button chrome so it still reads as list-item title text, not a button. */
    .browser-entry {
      cursor: pointer;
      display: block;
      width: 100%;
      background: none;
      border: none;
      padding: 0;
      margin: 0;
      font: inherit;
      color: inherit;
      text-align: left;
    }
    .browser-actions { display: inline-flex; align-items: center; gap: 4px; }
    .activation-link-box {
      margin-top: 16px; padding: 12px 16px; border-radius: 8px;
      border: 1px solid rgb(var(--mp-success-strong-rgb) / 0.5); background: rgb(var(--mp-success-strong-rgb) / 0.06);
    }
    .activation-link-box p { margin: 0 0 8px; font-size: 14px; }
    .activation-url {
      display: block; word-break: break-all; font-size: 13px;
      padding: 8px; background: rgb(var(--mp-shade-rgb) / 0.2); border-radius: 4px; margin-bottom: 8px;
    }
  `],
})
export class AdminComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly snackBar = inject(MatSnackBar);

  // Thumbnail regeneration (1.2.0): per-library in-flight guard.
  readonly thumbBusy = signal<Set<string>>(new Set());

  // Library rename / delete (post-1.2.0): inline panels + per-library busy guard.
  readonly renamePanelLibId = signal<string | null>(null);
  readonly renameDraft = signal('');
  readonly deletePanelLibId = signal<string | null>(null);
  readonly libActionBusy = signal<Set<string>>(new Set());

  // Library icon picker (1.22.0): inline panel, mirrors the rename/delete pattern.
  readonly iconPickerLibId = signal<string | null>(null);

  // YACReader import (1.2.0): per-library detection + a small inline import panel.
  readonly yacDetect = signal<Map<string, YacReaderDetectDto>>(new Map());
  readonly yacPanelLibId = signal<string | null>(null);
  readonly yacPreview = signal<YacReaderImportPreviewDto | null>(null);
  readonly yacOverwrite = signal(false);
  readonly yacBusy = signal(false);

  readonly loadingLibs = signal(true);
  readonly loadingUsers = signal(true);
  readonly libraries = signal<LibraryDto[]>([]);
  readonly users = signal<AdminUserDto[]>([]);

  readonly newLibName = signal('');
  readonly newLibPath = signal('');

  // Platform-aware register-form copy (added in 1.13.0): null until
  // GET /system/info returns (or on an older server that lacks the field),
  // which falls back to the historical container wording — never blocks the
  // form on this best-effort load.
  readonly platform = signal<SystemPlatform | null>(null);
  readonly pathCopy = computed(() => libraryPathCopy(this.platform()));

  // Directory browser state for the library-registration path picker.
  readonly browserOpen = signal(false);
  readonly browseLoading = signal(false);
  readonly listing = signal<DirectoryListingDto | null>(null);

  // Scan control state (D39). Maps libraryId -> running scanRunId so Cancel can
  // target the active run. `cancelling` guards double-cancel clicks.
  private readonly runningScans = signal<Map<string, string>>(new Map());
  readonly cancelling = signal<Set<string>>(new Set());

  // Scan-all (1.8.0): in-flight guard for the "Scan all libraries" action.
  readonly scanAllBusy = signal(false);

  /** 1.45.0: how many libraries scan right now (the summary line shows from two). */
  readonly scanningCount = computed(() => this.libraries().filter((l) => l.isScanning).length);
  /** The scanning libraries Cancel all can still stop (a known run, not already cancelling). */
  private readonly cancellable = computed(() =>
    this.libraries().filter((l) => l.isScanning && this.runningScans().has(l.id) && !this.cancelling().has(l.id)).map((l) => l.id));
  readonly canCancelAll = computed(() => this.cancellable().length > 0);
  /** Every scanning library is being cancelled. */
  readonly cancellingAll = computed(() => {
    const scanning = this.libraries().filter((l) => l.isScanning);
    return scanning.length > 0 && scanning.every((l) => this.cancelling().has(l.id));
  });

  /** True while any library is scanning — register is paused then (SQLite single-writer). */
  readonly anyScanning = computed(() =>
    this.libraries().some((l) => l.isScanning) || this.runningScans().size > 0);
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  // Grants panel state (D39).
  readonly grantsOpenUserId = signal<string | null>(null);
  readonly grantsLoading = signal(false);
  readonly grantedLibIds = signal<Set<string>>(new Set());
  readonly grantBusy = signal<Set<string>>(new Set());

  // User delete / activation-reissue (1.17.0): inline danger-confirm panel for
  // delete, mirroring the library delete pattern; reissue has no confirm step
  // (non-destructive, just replaces an unused link).
  readonly deleteUserPanelId = signal<string | null>(null);
  readonly userActionBusy = signal<Set<string>>(new Set());

  readonly newUsername = signal('');
  readonly newUserPassword = signal('');
  readonly newUserIsAdmin = signal(false);
  readonly activationUrl = signal<string | null>(null);

  // Log-level control (section 9)
  // Global default reading direction per library (1.2.0). null = inherit.
  readonly directionOptions: { value: ReaderMode | null; label: string }[] = [
    { value: null, label: 'Inherit' },
    { value: 'PagedLtr', label: 'Left-to-right' },
    { value: 'PagedRtl', label: 'Right-to-left' },
    { value: 'VerticalWebtoon', label: 'Vertical' },
  ];

  // Rotating database backups status (1.2.0).
  readonly backupLoading = signal(true);
  readonly backupBusy = signal(false);
  readonly backupStatus = signal<RotatingBackupStatusDto | null>(null);

  // Backup restore (1.18.0): on-disk snapshot list + upload restore.
  readonly backupFiles = signal<RotatingBackupFileDto[]>([]);
  readonly backupFilesLoading = signal(true);
  readonly restoreBusy = signal(false);
  readonly restoreMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.loadLibraries();
    this.loadUsers();
    this.loadBackupStatus();
    this.loadBackupFiles();
    this.loadPlatform();
  }

  /** Best-effort; an older server without the field, or a failed request, just keeps the fallback copy. */
  private loadPlatform(): void {
    this.api.getSystemInfo().subscribe({
      next: (info) => this.platform.set(info.platform ?? null),
      error: () => { /* keep the fallback (container) wording */ },
    });
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }

  /** "by schedule", "by admin <name>", "by token <name>" (1.37.0); a removed account or token keeps its kind. */
  scanStarterText(by: ScanStarterDto): string {
    switch (by.kind) {
      case 'schedule':
        return 'by schedule';
      case 'admin':
        return by.name ? `by admin ${by.name}` : 'by a removed admin';
      case 'token':
        return by.name ? `by token ${by.name}` : 'by a removed token';
      default:
        return '';
    }
  }

  scanRunId(libraryId: string): string | undefined {
    return this.runningScans().get(libraryId);
  }

  private loadLibraries(): void {
    this.api.getAllLibraries().subscribe({
      next: (libs) => {
        this.libraries.set(libs);
        this.loadingLibs.set(false);
        // Backfill scanRunIds for any library already scanning (e.g. a scan
        // started before this page loaded, or from another tab), so Cancel works.
        for (const lib of libs) {
          if (lib.isScanning && !this.runningScans().get(lib.id)) {
            this.backfillScanRunId(lib.id);
          }
        }
        this.detectYacForAll(libs);
        this.syncPolling();
      },
      error: () => this.loadingLibs.set(false),
    });
  }

  // --- Thumbnail regeneration (1.2.0) ---

  /**
   * Enqueues durable thumbnail (re)generation for every item in a library that
   * lacks a current thumbnail. Runs in the background on the server; returns the
   * queued count immediately.
   */
  regenerateThumbnails(lib: LibraryDto): void {
    this.thumbBusy.update((s) => new Set(s).add(lib.id));
    this.api.regenerateThumbnails(lib.id).subscribe({
      next: (r) => {
        this.thumbBusy.update((s) => { const n = new Set(s); n.delete(lib.id); return n; });
        this.snackBar.open(
          r.queuedCount > 0
            ? `Generating ${r.queuedCount} thumbnail(s) in the background…`
            : 'All thumbnails are already up to date.',
          'Close', { duration: 4000 });
      },
      error: (err) => {
        this.thumbBusy.update((s) => { const n = new Set(s); n.delete(lib.id); return n; });
        this.snackBar.open(`Thumbnail regenerate failed: ${err.message}`, 'Close', { duration: 5000 });
      },
    });
  }

  // --- Library rename / delete (post-1.2.0, admin-only) ---

  /** Open the inline rename panel for a library (closes the delete panel). */
  openRename(lib: LibraryDto): void {
    this.deletePanelLibId.set(null);
    this.iconPickerLibId.set(null);
    this.renameDraft.set(lib.name);
    this.renamePanelLibId.set(lib.id);
  }

  /** Open the inline delete-confirm panel for a library (closes the other panels). */
  openDelete(lib: LibraryDto): void {
    this.renamePanelLibId.set(null);
    this.iconPickerLibId.set(null);
    this.deletePanelLibId.set(lib.id);
  }

  /** Open the inline icon picker for a library (closes the other panels). */
  openIconPicker(lib: LibraryDto): void {
    this.renamePanelLibId.set(null);
    this.deletePanelLibId.set(null);
    this.iconPickerLibId.set(lib.id);
  }

  /** Close all inline library panels. */
  closeLibPanels(): void {
    this.renamePanelLibId.set(null);
    this.deletePanelLibId.set(null);
    this.iconPickerLibId.set(null);
  }

  /** Set (or clear, when icon is null) the library's admin-picked icon. */
  setLibraryIcon(lib: LibraryDto, icon: string | null): void {
    this.api.setLibraryIcon(lib.id, icon).subscribe({
      next: (updated) => {
        this.libraries.update(libs => libs.map(l => l.id === lib.id ? updated : l));
        this.closeLibPanels();
        this.snackBar.open(`Icon updated for "${lib.name}"`, 'Close', { duration: 2500 });
      },
      error: (err) => this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 4000 }),
    });
  }

  private setLibBusy(id: string, busy: boolean): void {
    this.libActionBusy.update((s) => {
      const n = new Set(s);
      if (busy) n.add(id); else n.delete(id);
      return n;
    });
  }

  /** Persist a new display name for the library, then refresh the list. */
  saveRename(lib: LibraryDto): void {
    const name = this.renameDraft().trim();
    if (!name || name === lib.name) return;
    this.setLibBusy(lib.id, true);
    this.api.updateLibrary(lib.id, { displayName: name }).subscribe({
      next: () => {
        this.setLibBusy(lib.id, false);
        this.closeLibPanels();
        this.loadLibraries();
        this.snackBar.open('Library renamed.', 'Close', { duration: 3000 });
      },
      error: (err) => {
        this.setLibBusy(lib.id, false);
        this.snackBar.open(`Rename failed: ${err.message}`, 'Close', { duration: 5000 });
      },
    });
  }

  /**
   * Delete a library's MangaPixer metadata (never the source files). The server
   * refuses with 409 while a scan is running; surface that clearly if it races.
   */
  confirmDelete(lib: LibraryDto): void {
    this.setLibBusy(lib.id, true);
    this.api.unregisterLibrary(lib.id).subscribe({
      next: () => {
        this.setLibBusy(lib.id, false);
        this.closeLibPanels();
        this.loadLibraries();
        this.snackBar.open(`Removed "${lib.name}" from MangaPixer. Source files are untouched.`,
          'Close', { duration: 4000 });
      },
      error: (err) => {
        this.setLibBusy(lib.id, false);
        const msg = err?.error === 'scan_in_progress'
          ? 'Cannot remove a library while a scan is running. Try again once it finishes.'
          : `Remove failed: ${err.message}`;
        this.snackBar.open(msg, 'Close', { duration: 5000 });
      },
    });
  }

  // --- YACReader import (1.2.0) ---

  /** Detect a YACReader library inside each MangaPixer library's root, in parallel. */
  private detectYacForAll(libs: LibraryDto[]): void {
    for (const lib of libs) {
      this.api.detectYacReader(lib.id).subscribe({
        next: (d) => this.yacDetect.update((m) => new Map(m).set(lib.id, d)),
        error: () => { /* detection best-effort; no button if it fails */ },
      });
    }
  }

  yacDetected(libId: string): YacReaderDetectDto | undefined {
    return this.yacDetect().get(libId);
  }

  /** Open the import panel for a library and run a dry-run preview into the admin's account. */
  openYacImport(lib: LibraryDto): void {
    this.yacPanelLibId.set(lib.id);
    this.yacPreview.set(null);
    this.yacOverwrite.set(false);
    this.refreshYacPreview(lib.id);
  }

  closeYacImport(): void {
    this.yacPanelLibId.set(null);
    this.yacPreview.set(null);
  }

  /** Re-run the preview (e.g. after toggling Overwrite, which changes the counts). */
  refreshYacPreview(libId: string): void {
    const userId = this.auth.currentUser()?.id;
    if (!userId) return;
    this.yacBusy.set(true);
    this.api.previewYacReaderImport({ libraryId: libId, targetUserId: userId, overwrite: this.yacOverwrite() })
      .subscribe({
        next: (p) => { this.yacPreview.set(p); this.yacBusy.set(false); },
        error: (err) => { this.yacBusy.set(false); this.snackBar.open(`Preview failed: ${err.message}`, 'Close', { duration: 5000 }); },
      });
  }

  toggleYacOverwrite(value: boolean): void {
    this.yacOverwrite.set(value);
    const libId = this.yacPanelLibId();
    if (libId) this.refreshYacPreview(libId);
  }

  /** Apply the import into the current admin's account. */
  applyYacImport(): void {
    const libId = this.yacPanelLibId();
    const userId = this.auth.currentUser()?.id;
    if (!libId || !userId) return;
    this.yacBusy.set(true);
    this.api.applyYacReaderImport({ libraryId: libId, targetUserId: userId, overwrite: this.yacOverwrite() })
      .subscribe({
        next: (r) => {
          this.yacBusy.set(false);
          this.snackBar.open(
            `Imported ${r.imported} of ${r.mapped} mapped (${r.readMarks} read, ${r.skipped} skipped).`,
            'Close', { duration: 5000 });
          this.closeYacImport();
        },
        error: (err) => { this.yacBusy.set(false); this.snackBar.open(`Import failed: ${err.message}`, 'Close', { duration: 5000 }); },
      });
  }

  /** Refresh library rows without touching the loading flag (used while polling). */
  private refreshLibraries(): void {
    this.api.getAllLibraries().subscribe({
      next: (libs) => {
        const previouslyScanning = new Set(
          this.libraries().filter(l => l.isScanning).map(l => l.id),
        );
        this.libraries.set(libs);
        // 1.45.0: a library that started scanning since the last poll (a schedule, a token, another tab) gets its run id too, so its
        // Cancel scan and Cancel all work.
        for (const lib of libs) {
          if (lib.isScanning && !previouslyScanning.has(lib.id) && !this.runningScans().get(lib.id)) this.backfillScanRunId(lib.id);
        }
        // Detect scans that just finished to clear their running state + notify.
        for (const id of previouslyScanning) {
          const now = libs.find(l => l.id === id);
          if (!now || !now.isScanning) {
            this.clearRunningScan(id);
            this.snackBar.open('Scan finished', 'Close', { duration: 3000 });
          }
        }
        this.syncPolling();
      },
    });
  }

  private backfillScanRunId(libraryId: string): void {
    this.api.getScanHistory(libraryId).subscribe({
      next: (runs) => {
        const running = runs.find(r => r.status === 'running');
        if (running) {
          this.runningScans.update(m => new Map(m).set(libraryId, running.id));
        }
      },
    });
  }

  /** Starts the poll loop if any library is scanning; stops it once none are. */
  private syncPolling(): void {
    const anyScanning = this.libraries().some(l => l.isScanning);
    if (anyScanning && this.pollTimer === null) {
      this.pollTimer = setInterval(() => this.refreshLibraries(), 2500);
    } else if (!anyScanning) {
      this.stopPolling();
    }
  }

  private stopPolling(): void {
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private clearRunningScan(libraryId: string): void {
    this.runningScans.update(m => {
      const next = new Map(m);
      next.delete(libraryId);
      return next;
    });
    this.cancelling.update(s => {
      const next = new Set(s);
      next.delete(libraryId);
      return next;
    });
  }

  private loadUsers(): void {
    this.api.listUsers().subscribe({
      next: (users) => {
        this.users.set(users);
        this.loadingUsers.set(false);
      },
      error: () => this.loadingUsers.set(false),
    });
  }

  registerLibrary(): void {
    const request: RegisterLibraryRequest = {
      displayName: this.newLibName(),
      rootPath: this.newLibPath(),
    };
    this.api.registerLibrary(request).subscribe({
      next: (lib) => {
        this.libraries.update(libs => [...libs, lib]);
        this.newLibName.set('');
        this.newLibPath.set('');
        this.snackBar.open(`Library "${lib.name}" registered`, 'Close', { duration: 3000 });
      },
      error: (err) => this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 5000 }),
    });
  }

  /** Set (or clear, when mode is null) the library's global default reading direction. */
  setLibraryDirection(lib: LibraryDto, mode: ReaderMode | null): void {
    const call = mode
      ? this.api.setLibraryReaderDefault(lib.id, mode)
      : this.api.clearLibraryReaderDefault(lib.id);
    call.subscribe({
      next: (updated) => {
        this.libraries.update(libs => libs.map(l => l.id === lib.id ? updated : l));
        this.snackBar.open(`Reading direction updated for "${lib.name}"`, 'Close', { duration: 2500 });
      },
      error: (err) => this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 4000 }),
    });
  }

  toggleBrowser(): void {
    const opening = !this.browserOpen();
    this.browserOpen.set(opening);
    if (opening && this.listing() === null) {
      // Start at the current typed path if any, else the browse root.
      this.load(this.newLibPath() || undefined);
    }
  }

  browseInto(path: string): void {
    this.load(path);
  }

  browseUp(): void {
    const parent = this.listing()?.parent;
    if (parent) this.load(parent);
  }

  useFolder(path: string): void {
    this.newLibPath.set(path);
    this.browserOpen.set(false);
  }

  useCurrentFolder(): void {
    const current = this.listing()?.current;
    if (current) this.useFolder(current);
  }

  private load(path?: string): void {
    this.browseLoading.set(true);
    this.api.browseLibraryPaths(path).subscribe({
      next: (listing) => {
        this.listing.set(listing);
        this.browseLoading.set(false);
      },
      error: (err) => {
        this.browseLoading.set(false);
        this.snackBar.open(`Browse failed: ${err.message}`, 'Close', { duration: 5000 });
      },
    });
  }

  triggerScan(libraryId: string): void {
    this.api.triggerScan(libraryId).subscribe({
      next: (res) => {
        this.runningScans.update(m => new Map(m).set(libraryId, res.scanRunId));
        // Optimistically flip the row to scanning so its scan state appears immediately;
        // the poll loop keeps it accurate from here.
        this.libraries.update(libs =>
          libs.map(l => l.id === libraryId ? { ...l, isScanning: true } : l));
        this.snackBar.open('Scan started', 'Close', { duration: 3000 });
        this.syncPolling();
      },
      error: (err) => this.snackBar.open(`Scan failed: ${err.message}`, 'Close', { duration: 5000 }),
    });
  }

  /**
   * Trigger a scan for every registered library at once (1.8.0). Libraries
   * already scanning are skipped server-side; surface the started/skipped
   * counts, then refresh the rows so their scan state reflects the server.
   * Scan-run ids are backfilled per newly-scanning library so Cancel works.
   */
  scanAll(): void {
    if (this.scanAllBusy() || this.libraries().length === 0) return;
    this.scanAllBusy.set(true);
    this.api.scanAllLibraries().subscribe({
      next: (r) => {
        this.scanAllBusy.set(false);
        const skipped = r.skippedCount;
        const started = r.startedCount;
        const msg = started > 0
          ? `Started ${started} scan${started === 1 ? '' : 's'}${skipped > 0 ? `, skipped ${skipped} already running` : ''}.`
          : `All ${skipped} librar${skipped === 1 ? 'y is' : 'ies are'} already scanning.`;
        this.snackBar.open(msg, 'Close', { duration: 4000 });
        // Refresh rows (without re-running YAC detection) and backfill scan-run
        // ids for any library that is now scanning but not yet tracked, so the
        // Cancel control works immediately. The poll loop keeps state accurate.
        this.api.getAllLibraries().subscribe({
          next: (libs) => {
            this.libraries.set(libs);
            for (const lib of libs) {
              if (lib.isScanning && !this.runningScans().get(lib.id)) {
                this.backfillScanRunId(lib.id);
              }
            }
            this.syncPolling();
          },
        });
      },
      error: (err) => {
        this.scanAllBusy.set(false);
        this.snackBar.open(`Scan-all failed: ${err.message}`, 'Close', { duration: 5000 });
      },
    });
  }

  /** 1.45.0: cancels every running scan the page knows the run of (the summary line's Cancel all); one notice for all of them. */
  cancelAll(): void {
    const ids = this.cancellable();
    if (ids.length === 0) return;
    for (const id of ids) this.cancelScan(id, true);
    this.snackBar.open(`Cancelling ${ids.length} scan${ids.length === 1 ? '' : 's'}…`, 'Close', { duration: 3000 });
  }

  cancelScan(libraryId: string, quiet = false): void {
    const runId = this.runningScans().get(libraryId);
    if (!runId) return;
    this.cancelling.update(s => new Set(s).add(libraryId));
    this.api.cancelScan(runId).subscribe({
      next: () => {
        if (!quiet) this.snackBar.open('Cancelling scan…', 'Close', { duration: 3000 });
        // The poll loop will observe isScanning flip to false and clear state.
      },
      error: (err) => {
        this.cancelling.update(s => {
          const next = new Set(s);
          next.delete(libraryId);
          return next;
        });
        this.snackBar.open(`Cancel failed: ${err.message}`, 'Close', { duration: 5000 });
      },
    });
  }

  // --- User grants (D39) ---

  toggleGrants(user: AdminUserDto): void {
    if (this.grantsOpenUserId() === user.id) {
      this.grantsOpenUserId.set(null);
      return;
    }
    this.grantsOpenUserId.set(user.id);
    this.grantedLibIds.set(new Set());
    if (user.isAdmin) return; // Admins access all; no grants to load.

    this.grantsLoading.set(true);
    this.api.getUserGrants(user.id).subscribe({
      next: (grants) => {
        this.grantedLibIds.set(new Set(grants.libraryIds));
        this.grantsLoading.set(false);
      },
      error: (err) => {
        this.grantsLoading.set(false);
        this.snackBar.open(`Failed to load access: ${err.message}`, 'Close', { duration: 5000 });
      },
    });
  }

  setGrant(userId: string, libraryId: string, granted: boolean): void {
    this.grantBusy.update(s => new Set(s).add(libraryId));
    const call = granted
      ? this.api.grantAccess(userId, libraryId)
      : this.api.revokeAccess(userId, libraryId);
    call.subscribe({
      next: () => {
        this.grantedLibIds.update(s => {
          const next = new Set(s);
          if (granted) next.add(libraryId); else next.delete(libraryId);
          return next;
        });
        this.clearGrantBusy(libraryId);
      },
      error: (err) => {
        this.clearGrantBusy(libraryId);
        // Force a checkbox re-render at the previous state by cloning the set.
        this.grantedLibIds.update(s => new Set(s));
        this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 5000 });
      },
    });
  }

  private clearGrantBusy(libraryId: string): void {
    this.grantBusy.update(s => {
      const next = new Set(s);
      next.delete(libraryId);
      return next;
    });
  }

  createUser(): void {
    const password = this.newUserPassword() || undefined;
    const request: CreateUserRequest = {
      username: this.newUsername(),
      password,
      isAdmin: this.newUserIsAdmin(),
    };
    this.activationUrl.set(null);
    this.api.createUser(request).subscribe({
      next: (res) => {
        this.users.update(users => [...users, res.user]);
        this.newUsername.set('');
        this.newUserPassword.set('');
        this.newUserIsAdmin.set(false);
        if (res.activationUrl) {
          this.activationUrl.set(res.activationUrl);
          this.snackBar.open(`User "${res.user.username}" created — copy the activation link below`, 'Close', { duration: 8000 });
        } else {
          this.snackBar.open(`User "${res.user.username}" created with password`, 'Close', { duration: 3000 });
        }
      },
      error: (err) => this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 5000 }),
    });
  }

  copyActivationUrl(): void {
    const url = this.activationUrl();
    if (url) {
      navigator.clipboard.writeText(url).then(
        () => this.snackBar.open('Activation link copied', 'Close', { duration: 2000 }),
        () => this.snackBar.open('Copy failed — select and copy manually', 'Close', { duration: 3000 }),
      );
    }
  }

  resetPassword(userId: string): void {
    this.api.resetUserPassword(userId).subscribe({
      next: (res) => {
        this.snackBar.open(`Temporary password: ${res.temporaryPassword}`, 'Close', { duration: 10000 });
      },
      error: (err) => this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 5000 }),
    });
  }

  openDeleteUser(user: AdminUserDto): void {
    this.deleteUserPanelId.set(user.id);
  }

  confirmDeleteUser(user: AdminUserDto): void {
    this.userActionBusy.update((s) => new Set(s).add(user.id));
    this.api.deleteUser(user.id).subscribe({
      next: () => {
        this.userActionBusy.update((s) => {
          const next = new Set(s);
          next.delete(user.id);
          return next;
        });
        this.deleteUserPanelId.set(null);
        this.users.update((users) => users.filter((u) => u.id !== user.id));
        this.snackBar.open(`Deleted "${user.username}".`, 'Close', { duration: 4000 });
      },
      error: (err) => {
        this.userActionBusy.update((s) => {
          const next = new Set(s);
          next.delete(user.id);
          return next;
        });
        const msg = err?.error === 'last_admin'
          ? 'Cannot delete the last active admin.'
          : `Delete failed: ${err.message}`;
        this.snackBar.open(msg, 'Close', { duration: 5000 });
      },
    });
  }

  reissueActivationLink(user: AdminUserDto): void {
    this.userActionBusy.update((s) => new Set(s).add(user.id));
    this.activationUrl.set(null);
    this.api.reissueActivation(user.id).subscribe({
      next: (res) => {
        this.userActionBusy.update((s) => {
          const next = new Set(s);
          next.delete(user.id);
          return next;
        });
        this.activationUrl.set(res.activationUrl);
        this.snackBar.open(`New activation link for "${user.username}" — the previous link no longer works`, 'Close', { duration: 8000 });
      },
      error: (err) => {
        this.userActionBusy.update((s) => {
          const next = new Set(s);
          next.delete(user.id);
          return next;
        });
        this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 5000 });
      },
    });
  }

  // --- Rotating database backups (1.2.0) ---

  /** Reloads the Backups status + snapshot list (after a backup settings change). */
  refreshBackups(): void { this.loadBackupStatus(); this.loadBackupFiles(); }

  private loadBackupStatus(): void {
    this.api.getRotatingBackupStatus().subscribe({
      next: (status) => {
        this.backupStatus.set(status);
        this.backupLoading.set(false);
      },
      error: () => this.backupLoading.set(false),
    });
  }

  /** Humanized schedule label, e.g. "24h" or "90 min". */
  intervalLabel(): string {
    const hours = this.backupStatus()?.intervalHours ?? 24;
    return hours >= 1
      ? `${Math.round(hours)} h`
      : `${Math.max(1, Math.round(hours * 60))} min`;
  }

  runBackupNow(): void {
    this.backupBusy.set(true);
    this.api.runRotatingBackupNow().subscribe({
      next: (status) => {
        this.backupStatus.set(status);
        this.backupBusy.set(false);
        this.snackBar.open('Database backup created', 'Close', { duration: 3000 });
        // A fresh snapshot is now restorable — refresh the picker.
        this.loadBackupFiles();
      },
      error: (err) => {
        this.backupBusy.set(false);
        this.snackBar.open(`Backup failed: ${err.message}`, 'Close', { duration: 5000 });
      },
    });
  }

  // --- Backup restore (1.18.0) ---

  private loadBackupFiles(): void {
    this.backupFilesLoading.set(true);
    this.api.listRotatingBackups().subscribe({
      next: (list) => {
        this.backupFiles.set(list.files);
        this.backupFilesLoading.set(false);
      },
      error: () => this.backupFilesLoading.set(false),
    });
  }

  /** 1.49.0: new rotating backups are gzip-compressed (.db.gz); older ones are plain .db. */
  isCompressedBackup(fileName: string): boolean {
    return fileName.endsWith('.db.gz');
  }

  /** Human-readable byte size, e.g. "1.4 MB". */
  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    const units = ['KB', 'MB', 'GB'];
    let value = bytes / 1024;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
      value /= 1024;
      unit++;
    }
    return `${value.toFixed(1)} ${units[unit]}`;
  }

  restoreFromSnapshot(fileName: string): void {
    this.restoreBusy.set(true);
    this.restoreMessage.set(null);
    this.api.restoreFromBackup(fileName).subscribe({
      next: (res) => {
        this.restoreBusy.set(false);
        this.restoreMessage.set(res.message ?? 'Restore staged. Restart the server to complete it.');
        this.snackBar.open('Restore staged — restart to apply', 'Close', { duration: 5000 });
      },
      error: (err) => {
        this.restoreBusy.set(false);
        this.snackBar.open(`Restore failed: ${err.message}`, 'Close', { duration: 5000 });
      },
    });
  }

  onRestoreFileSelected(input: HTMLInputElement): void {
    const file = input.files?.[0];
    if (!file) return;
    this.restoreBusy.set(true);
    this.restoreMessage.set(null);
    this.api.restoreFromUpload(file).subscribe({
      next: (res) => {
        this.restoreBusy.set(false);
        input.value = '';
        this.restoreMessage.set(res.message ?? 'Restore staged. Restart the server to complete it.');
        this.snackBar.open('Restore staged — restart to apply', 'Close', { duration: 5000 });
      },
      error: (err) => {
        this.restoreBusy.set(false);
        input.value = '';
        this.snackBar.open(`Restore failed: ${err.message}`, 'Close', { duration: 5000 });
      },
    });
  }
}
