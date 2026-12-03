namespace com.lifepixer.mangapixer.Server.Logging;

/// <summary>
/// Structured event IDs for MangaPixer log events (audit gap 8.3.7).
///
/// IDs are grouped into per-category numeric ranges so events can be
/// filtered, grepped, and grouped by kind; <see cref="CategoryRanges"/> is the
/// single source of truth for the category list surfaced by the diagnostics
/// export (gap 8.3.10). Values are plain ints — <see cref="Microsoft.Extensions.Logging.EventId"/>
/// has an implicit conversion from int, so call sites read
/// <c>LogInformation(LogEvents.Auth.LoginSuccess, ...)</c>.
///
/// Ranges:
/// - 1xxx Database — startup configuration, schema/migration, recovery
/// - 2xxx Authentication — logins, lockouts, first-run setup
/// - 3xxx Scanning — scan phases, reconciliation, tombstoning
/// - 4xxx Worker — pool, supervisor, scheduler, scratch, persistence, delivery
/// - 5xxx Cache — hit/miss, publish, eviction, budget
/// - 6xxx Backup — manual/scheduled backups, restore, maintenance
/// - 7xxx Administration — admin actions (password reset, log-level change)
/// - 8xxx Http — request pipeline errors
/// - 9xxx Metadata — series metadata: ComicInfo backfill, links (1.24.0)
///
/// Event payloads follow the privacy invariant: IDs, counts, timings, and
/// sanitized error codes only — never paths, titles, entry names, or bytes.
/// </summary>
public static class LogEvents
{
    /// <summary>Category ranges, ordered. Used to derive the diagnostics export.</summary>
    public static readonly (string Name, int Min, int Max)[] CategoryRanges =
    [
        ("Database", Database.Min, Database.Max),
        ("Authentication", Auth.Min, Auth.Max),
        ("Scanning", Scanning.Min, Scanning.Max),
        ("Worker", Worker.Min, Worker.Max),
        ("Cache", Cache.Min, Cache.Max),
        ("Backup", Backup.Min, Backup.Max),
        ("Administration", Administration.Min, Administration.Max),
        ("Http", Http.Min, Http.Max),
        ("Metadata", Metadata.Min, Metadata.Max),
        ("Trackers", Trackers.Min, Trackers.Max),
    ];

    /// <summary>Category names derived from the real event-ID ranges.</summary>
    public static string[] CategoryNames =>
        CategoryRanges.Select(r => r.Name).ToArray();

    /// <summary>Startup configuration, database schema/migration, and recovery events.</summary>
    public static class Database
    {
        public const int Min = 1000;
        public const int Max = 1999;

        public const int StartupStorageRoots = 1001;
        public const int StartupStorageBudgets = 1002;
        public const int StartupWorkerExecutable = 1003;
        public const int DataProtectionKeys = 1004;
        public const int FirstRunSetupPending = 1005;
        public const int DatabaseInitDegraded = 1006;
        public const int FatalShutdown = 1007;

        public const int MigrationBaselineAdopted = 1008;
        public const int MigrationWithBackup = 1009;
        public const int MigrationFreshDatabase = 1010;

        public const int InterruptedJobsFound = 1015;
        public const int InterruptedJobsRecovered = 1016;
        public const int NoInterruptedJobs = 1017;
        public const int StaleAnalysisCleared = 1018;
        public const int ScratchRecoverySkipped = 1019;
        public const int ScratchRecoveryScanning = 1020;
        public const int ScratchWorkspacesRecovered = 1021;
        public const int ScratchRecoveryNone = 1022;
        public const int DiskFullDerivedWorkStopped = 1023;
        public const int SchemaVersionMissing = 1025;
        public const int SchemaVersionChecked = 1026;
        public const int SchemaVersionNewer = 1027;
        public const int SchemaVersionOlderRecreate = 1028;
        public const int SchemaValidationFailedRecoverySkipped = 1030;
        public const int StartupRecoveryCompleted = 1031;
        public const int StartupRecoveryFailed = 1032;
    }

    /// <summary>Login, lockout, and first-run setup events.</summary>
    public static class Auth
    {
        public const int Min = 2000;
        public const int Max = 2999;

        public const int FirstAdminSignedIn = 2001;
        public const int LoginRejected429 = 2002;
        public const int LoginUnknownUser = 2003;
        public const int LoginDisabledUser = 2004;
        public const int AccountLockedOut = 2005;
        public const int LoginSucceeded = 2006;
        public const int PasswordChanged = 2007;

        public const int SetupAlreadyInitialized = 2010;
        public const int SetupUsernameMissing = 2011;
        public const int SetupPasswordTooShort = 2012;
        public const int SetupCreationRejected = 2013;
        public const int FirstAdminCreated = 2014;

        public const int RateLimitedByIp = 2020;
        public const int RateLimitedByUsername = 2021;

        // Personal access tokens (1.33.0). Messages carry the token's public id only - never the secret or the header.
        public const int ApiTokenRefused = 2030;
        public const int ApiTokenFailuresLimited = 2031;
        public const int ApiTokenRequestsLimited = 2032;
        public const int ApiTokenCreated = 2033;
        public const int ApiTokenRevoked = 2034;

        // 1.36.0: a token's library scan request (ids, status codes and timings only).
        public const int ApiTokenScanStarted = 2035;
        public const int ApiTokenScanRefused = 2036;

        // 1.37.0: "Clear revoked" removed revoked / expired tokens (a count only).
        public const int ApiTokensCleared = 2037;
    }

    /// <summary>Scan phases, reconciliation, tombstoning, and admin-triggered scans.</summary>
    public static class Scanning
    {
        public const int Min = 3000;
        public const int Max = 3999;

        public const int ScanStarted = 3001;
        public const int ScanRootUnavailable = 3002;
        public const int ScanPhaseObservation = 3003;
        public const int ScanObservedCount = 3004;
        public const int ScanPhaseReconciliation = 3005;
        public const int ScanReconciliationComplete = 3006;
        public const int ScanPhaseTombstoning = 3007;
        public const int ScanCompleted = 3008;
        public const int ScanNoMissingNodes = 3009;
        public const int ScanMissingNodes = 3010;
        public const int SuspiciousLossPartial = 3011;
        public const int SuspiciousLossAll = 3012;
        public const int ScanTombstoned = 3013;

        public const int AdminScanCompleted = 3015;
        public const int AdminScanCancelled = 3016;
        public const int AdminScanFailed = 3017;
        public const int AnalysisEnqueueBatch = 3018;
        public const int AnalysisEnqueueItemFailed = 3019;
        public const int AnalysisEnqueueFailed = 3020;

        // 1.5.0 scan speed: move detection + phase timings
        public const int ScanMoveDetected = 3021;
        public const int ScanMoveAmbiguous = 3022;
        public const int ScanMovesApplied = 3023;
        public const int ScanPhaseTimings = 3024;

        // 1.23.0 scheduled scans
        public const int ScheduledScanStarted = 3025;
        public const int ScheduledScanSkippedRootUnavailable = 3026;
        public const int ScheduledScanRootAvailableAgain = 3027;
        public const int ScheduledScanUnrecognisedSchedule = 3028;
        public const int ScheduledScanEvaluationFailed = 3029;
        public const int ScheduledScanDisabled = 3030;
        public const int ScheduledScanFinished = 3031;

        // 1.31.0 cross-library moves (3100-3119 reserved for lane A)
        public const int ScanCrossLibraryMoves = 3101;
        public const int ScanMoveClaimLost = 3102;
        public const int MovePairingPass = 3103;
        public const int MovePairingFailed = 3104;
        public const int MoveConflictsResolved = 3105;
        public const int MovePairingSkipped = 3106;

        // 1.31.1 content-signature backfill (archives analysed before 1.5.0 never got a signature)
        public const int SignatureBackfillPass = 3120;
        public const int SignatureBackfillFailed = 3121;

        // 1.40.0 read state across a chapter-to-volume upgrade (3130-3134 reserved for lane U)
        public const int UpgradeCarryOverPass = 3130;
        public const int UpgradeCarryOverSkipped = 3131;
        public const int UpgradeCarryOverFailed = 3132;
    }

    /// <summary>Worker pool, supervisor, scheduler, scratch, persistence, and page delivery.</summary>
    public static class Worker
    {
        public const int Min = 4000;
        public const int Max = 4999;

        // MediaWorkerPool
        public const int PoolStarting = 4001;
        public const int PoolStarted = 4002;
        public const int PoolScaleUp = 4003;
        public const int PoolScaleUpFailed = 4004;
        public const int PoolSaturatedJobQueued = 4005;
        public const int PoolIdleSlotReleased = 4006;
        public const int JobDispatched = 4007;
        public const int ExtractDispatchFailed = 4008;
        public const int ExtractSlotAcquire = 4009;
        public const int ExtractWorkerStartFailed = 4010;
        public const int ExtractSlotAcquireTimeout = 4011;
        public const int PoolStopping = 4012;
        public const int PoolStopWorkerError = 4013;
        public const int PoolStopped = 4014;
        public const int WorkerProcessStartAttempt = 4015;
        public const int WorkerExited = 4016;
        public const int WorkerRemovedFromPool = 4017;
        public const int WorkerReadyInPool = 4018;
        public const int WorkerStartFailed = 4019;
        public const int WorkerExecutableFallback = 4020;
        public const int JobSourceStampRejected = 4022;
        // 4021/4023/4025 retired: per-job dispatch/completion is logged once by
        // the pool/scheduler respectively; the duplicates were removed.

        public const int JobTimedOut = 4024;
        public const int JobProcessingFailed = 4026;
        public const int PersistAfterJobFailed = 4027;
        public const int WorkerRetiredIdle = 4028;
        public const int WorkerRetireFailed = 4029;

        public const int HostedPoolStarted = 4031;
        public const int PoolStartFailed = 4032;
        public const int PoolStopError = 4033;
        public const int DispatchLoopError = 4034;
        public const int AnalysisThroughputSummary = 4035;

        public const int SupervisorProcessStarting = 4041;
        public const int SupervisorProcessStarted = 4042;
        public const int SupervisorHandshakeReady = 4043;
        public const int SupervisorStartupPaused = 4044;
        public const int SupervisorStartupBackoff = 4045;
        public const int SupervisorMalformedMessage = 4046;
        public const int SupervisorMessageReceived = 4047;
        public const int SupervisorGracefulStop = 4048;
        public const int SupervisorGraceExpiredForceKill = 4049;
        public const int SupervisorProtocolVersionMismatch = 4050;
        public const int SupervisorStderrLine = 4051;
        public const int SupervisorProcessExited = 4052;

        public const int SchedulerJobDedupedInFlight = 4061;
        public const int SchedulerPriorityUpgraded = 4062;
        public const int SchedulerEnqueueRace = 4063;
        public const int SchedulerJobEnqueued = 4064;
        // 4065/4066 retired: dequeue and in-flight marking are covered by the
        // pool's single dispatch log; separate scheduler-side lines were noise.
        public const int SchedulerJobCompleted = 4067;
        public const int SchedulerJobFailed = 4068;
        public const int SchedulerPendingCancelled = 4069;

        public const int ScratchWorkspaceAllocated = 4071;
        public const int ScratchCleanupSkippedUnowned = 4072;
        public const int ScratchCleanupFailed = 4073;
        public const int ScratchRecoveryCleanupFailed = 4074;
        public const int ScratchRecoveryPassComplete = 4075;

        public const int PersistSkippedMissingItem = 4081;
        public const int PersistFailureRecorded = 4082;
        public const int PersistInvalidResult = 4083;
        public const int PersistCompleted = 4084;

        public const int PageCachePublishFailed = 4085;
        public const int PageExtractionFailed = 4086;

        public const int PageDeniedItemMissing = 4091;
        public const int PageDeniedUserInactive = 4092;
        public const int PageDeniedNoGrant = 4093;
        public const int PageDeniedArchiveMissing = 4094;
        public const int PageNotReady = 4095;
        public const int PageServedFromCache = 4096;
        public const int PageCacheMiss = 4097;
        public const int CoverServedFromCache = 4098;
        public const int CoverCacheMiss = 4099;

        // Durable thumbnail store (1.2.0) — generation, persistence, serving
        public const int ThumbnailGenerated = 4101;
        public const int ThumbnailGenerationFailed = 4102;
        public const int ThumbnailGenerationSkipped = 4103;
        public const int ThumbnailServedFromStore = 4104;
        public const int ThumbnailStoreMiss = 4105;
        public const int ThumbnailBackfillEnqueued = 4106;
        public const int ThumbnailBackfillBatch = 4107;
        public const int ThumbnailStaleInvalidated = 4108;

        // 1.50.0 lane X: pending-archive sweep (4110-4119) - ids and counts only.
        public const int PendingSweepRequested = 4110;
        public const int PendingSweepRan = 4111;
        public const int PendingSweepFailed = 4112;
        public const int PendingSweepGaveUp = 4113;

        // 1.42.0 media metrics (4200-4299 reserved for the performance lane)
        public const int MediaMetricsSummary = 4200;
        public const int MediaMetricsSummaryFailed = 4201;
        public const int PerformanceSettingsApplied = 4202;
        public const int PerformanceSettingsLoadFailed = 4203;
        public const int PerformanceConfigInvalid = 4204;

        // 1.44.0 volume contents scan (4300-4399, lane V): ids, counts, timings and codes only.
        public const int VolumeScanFolderScanned = 4300;
        public const int VolumeScanArchiveFailed = 4301;
        public const int VolumeScanStopped = 4302;
        public const int VolumeScanSweep = 4303;
        public const int VolumeScanSweepFailed = 4304;
        public const int VolumeScanSwitchChanged = 4305;
    }

    /// <summary>Derived-cache lifecycle: hits, publishes, eviction, budget pressure.</summary>
    public static class Cache
    {
        public const int Min = 5000;
        public const int Max = 5999;

        public const int CacheHit = 5001;
        public const int CacheEntryFileMissing = 5002;
        public const int CachePublished = 5003;
        public const int CachePublishedFromStream = 5004;
        public const int CacheOverBudget = 5005;
        public const int CacheEvictEntryFailed = 5006;
        public const int CacheEvictedBatch = 5007;
        public const int CacheDiskFull = 5008;
        public const int CacheEvictionFreed = 5009;
        public const int CacheStaleRunsDeleted = 5010;
    }

    /// <summary>Manual and scheduled backups, restore, and maintenance.</summary>
    public static class Backup
    {
        public const int Min = 6000;
        public const int Max = 6999;

        public const int BackupStarting = 6001;
        public const int BackupVerificationFailed = 6002;
        public const int BackupCompleted = 6003;
        public const int BackupFailed = 6004;
        public const int RestoreAbortedVerification = 6005;
        public const int RestoreCompleted = 6006;
        public const int RestoreFailed = 6007;
        public const int SessionsInvalidated = 6008;

        public const int RotatingRunFailed = 6010;
        public const int RotatingRunCompleted = 6011;
        public const int BackupLocationMarkerInitialized = 6012;
        public const int RotatingLocationUnavailable = 6013;
        public const int RotatingLocationRecovered = 6014;
        public const int RotatingDisabled = 6015;
        public const int ScheduledRotatingFailed = 6016;
        public const int ScheduledRotatingError = 6017;
        public const int BackupSettingsChanged = 6018;
        public const int BackupConfigInvalid = 6019;

        public const int MaintenanceFailed = 6020;

        // 1.7.0 DB backup import/restore — staged upload + apply-on-restart
        public const int RestoreUploadRejected = 6030;
        public const int RestorePreSnapshotFailed = 6031;
        public const int RestoreStaged = 6032;
        public const int RestoreApplyPending = 6033;
        public const int RestoreApplied = 6034;
        public const int RestoreApplyFailed = 6035;
        public const int RestoreRolledBack = 6036;
        public const int SafetySnapshotsPruned = 6037;

        // 1.23.0 move existing rotating snapshots on a location change
        public const int SnapshotMoveStarted = 6040;
        public const int SnapshotMoveCompleted = 6041;
        public const int SnapshotMoveFailed = 6042;

        // 1.49.0 compressed rotating backups (6050-6069)
        public const int BackupCompressed = 6050;
        public const int BackupCompressionFailed = 6051;
        public const int StaleBackupTempsRemoved = 6052;
        public const int RestoreDecompressed = 6053;
        public const int RestoreCompressedRejected = 6054;
    }

    /// <summary>Admin actions on users and server configuration.</summary>
    public static class Administration
    {
        public const int Min = 7000;
        public const int Max = 7999;

        public const int AdminPasswordReset = 7010;
        public const int LogLevelChanged = 7011;
        public const int YacReaderImportPreviewed = 7012;
        public const int YacReaderImportApplied = 7013;
        public const int YacReaderImportFailed = 7014;
        public const int LibraryDeleted = 7015;
        public const int LogCategoryLevelChanged = 7016;
        public const int LogCategoryLevelCleared = 7017;
        public const int ActivationTokenCreated = 7020;
        public const int ActivationSucceeded = 7021;
        public const int ActivationFailedInvalidToken = 7022;
        public const int ActivationFailedExpiredToken = 7023;
        public const int ActivationFailedConsumedToken = 7024;
        public const int UserDeleted = 7025;
        public const int ActivationReissued = 7026;

        // 1.31.0 Empty trash + Clean bundles: ids and counts only.
        public const int TrashEmptied = 7030;
        public const int TrashEmptyHeld = 7031;
        public const int BundlesCleaned = 7032;
        public const int TrashSettingsChanged = 7033;
        public const int TrashRunFailed = 7034;
        public const int TrashHoldReleased = 7035;

        // 1.32.0 Scheduled jobs: job keys, hours and counts only.
        public const int JobScheduleChanged = 7040;
        public const int JobRunRecordFailed = 7041;
        public const int CacheEvictionPass = 7042;

        // 1.41.0 Reading-mode suggestions (lane R, 7050-7059): counts and timings only.
        public const int ReadingModeSuggestionsListed = 7050;
        public const int ReadingModeSuggestionsApplied = 7051;
        public const int ReadingModeSuggestionsRefused = 7052;

        // 1.53.0 What's new (lane W, 7060-7069): counts, user ids and versions only - never note content.
        public const int WhatsNewNotesParsed = 7060;
        public const int WhatsNewNotesUnreadable = 7061;
        public const int WhatsNewSeen = 7062;
    }

    /// <summary>App-level request pipeline errors (unhandled 500s).</summary>
    public static class Http
    {
        public const int Min = 8000;
        public const int Max = 8999;

        public const int UnhandledRequestError = 8001;
    }

    /// <summary>
    /// Series metadata (1.24.0). Payloads carry node/library/record ids, counts,
    /// status codes and timings ONLY - never titles, ComicInfo values, search
    /// text, URLs or paths.
    /// </summary>
    public static class Metadata
    {
        public const int Min = 9000;
        public const int Max = 9999;

        // ComicInfo backfill (B1)
        public const int ComicInfoBackfillStarted = 9001;
        public const int ComicInfoBackfillCompleted = 9002;
        public const int ComicInfoBackfillFailed = 9003;
        public const int ComicInfoReadFailed = 9004;
        public const int ComicInfoPersistFailed = 9005;

        // Admin link / settings changes (B1)
        public const int SeriesLinkChanged = 9020;
        public const int PrecedenceChanged = 9021;
        public const int SettingsChanged = 9022;
        public const int Purged = 9023;
        public const int DeclaredFactsChanged = 9024;

        // Network gateway / providers (B2, 9100-9199). Ids, operation, status and
        // elapsed ms only - never query text, titles, URLs or bodies.
        public const int GatewayRefused = 9100;
        public const int ProviderCall = 9101;
        public const int ProviderCallFailed = 9102;
        public const int BackoffStarted = 9103;
        public const int RecordStored = 9104;
        public const int ImageStored = 9105;
        public const int ImageRejected = 9106;
        public const int ImageStoreFailed = 9107;
        public const int ConversionLookups = 9108; // 1.28.0: AniList chapters-per-volume batch (counts only)

        // Automatic matching (stage 2, 9200-9299). Ids, counts, codes and timings
        // only - never search text, folder names, titles or flag notes.
        public const int AutoMatchQueued = 9200;
        public const int AutoMatchDecided = 9201;
        public const int AutoMatchWaiting = 9202;
        public const int AutoMatchFailed = 9203;
        public const int AutoMatchRunCompleted = 9204;
        public const int AutoMatchSkipped = 9205;
        public const int CarryOver = 9210;
        public const int CarryOverFailed = 9211;
        public const int RefreshPass = 9220;
        public const int RefreshFailed = 9221;
        public const int FlagCreated = 9230;
        public const int FlagResolved = 9231;
        public const int ReviewAction = 9240;

        // Companions, volume lists and volume covers (1.29.0, 9300-9349). Ids, counts, codes and timings only - never
        // titles, search text, file names or addresses.
        public const int CompanionChecked = 9300;
        public const int VolumeListStored = 9301;
        public const int VolumeCoverStored = 9302;
        public const int VolumeCoverFailed = 9303;
        public const int VolumeCoverPass = 9304;
        public const int VolumeCoverWaiting = 9305;
        public const int VolumeCoversDeleted = 9306;

        // Reach (1.30.0, 9350-9359). Node / record ids, counts and the conflict kind only - never names or titles.
        public const int ReachConflict = 9350;
        public const int ReachCheckFailed = 9351;

        // Cover check after linking (1.31.0, 9360-9369). Node / record ids, counts, the verdict and distances (numbers) only.
        public const int CoverCheckDecided = 9360;
        public const int CoverCheckFailed = 9361;

        // Cover layer (1.29.0, 9380-9389). Node ids, counts, sources and codes only - never paths or names.
        public const int CoverDecided = 9380;
        public const int CoverDecisionFailed = 9381;
        public const int CoverCropRendered = 9382;
        public const int CoverCropFailed = 9383;
        public const int CoverSweep = 9384;
        public const int CoverChoiceChanged = 9385;

        // Metadata export (1.33.0, 9390-9399). Library ids, counts and timings only - never names, titles or tokens.
        public const int ExportRebuilt = 9390;

        // Artists' other names (1.38.0, 9400-9409): the admin-run MangaUpdates author look-up. Ids, counts, codes and timings only -
        // never a name.
        public const int AuthorLookupStarted = 9400;
        public const int AuthorLookupFinished = 9401;
        public const int AuthorLookupRefused = 9402;
        public const int AuthorLookupFailed = 9403;
        public const int AuthorsPurged = 9404;

        // Match folders by name (1.38.0, 9410-9419). Counts, kinds and timings only - never folder names, artist names or titles.
        public const int FolderMatchPreviewed = 9410;
        public const int FolderMatchApplied = 9411;

        // Edition override and stop tracking (1.39.0, 9420-9429). Ids and flags only - never folder names or titles.
        public const int DeclaredEditionChanged = 9420;

        // Reserved, 1.45.0 (seam I0; each lane adds its own constants inside its range). Ids, counts, codes and timings only - never
        // search text, creator names, titles or tag values:
        //   9430-9439 author search by name (lane A)
        //   9440-9449 tag index: builder, creator resolution, creator merge / split (lane F)
        //   9450-9459 tag query: per-viewer counts, the works page, field search (lane Q)
        //   9460-9479 new-chapter freshness, the MangaDex latest-upload sweep, the MangaUpdates releases feed (lane R)
        // New-chapter freshness (1.45.0, lane R, 9460-9479). Ids, counts, codes and timings only - never titles (the releases feed's
        // titles are never read into a log) or search text.
        public const int LatestUploadSweep = 9460;
        public const int LatestUploadChanged = 9461;
        public const int ReleasesFeedPoll = 9462;
        public const int RefreshNudged = 9463;
        public const int RefreshDuePass = 9464;
        public const int ReadableBackfill = 9465;
        public const int VolumeListKept = 9466;
        public const int FreshnessFailed = 9467;
        public const int CrossTrigger = 9468;
        public const int LatestUploadMissing = 9469; // owner follow-up 2026-10-19: records MangaDex left out of the sweep answer
        public const int TakenDownListed = 9470; // 1.47.0 (lane F, 9469-9479): the admin list of taken-down MangaDex records (counts only)
        public const int CommunityScorePass = 9471; // 1.54.0: the MangaDex statistics pass (counts only)
        public const int CommunityScoreCatchUp = 9472; // 1.54.0: the one-time MangaUpdates score catch-up (counts only)
        public const int MalScoresDeleted = 9473; // 1.54.0: an admin deleted the stored MyAnimeList scores (counts only)

        // Tag query (1.45.0, lane Q, 9450-9459). Counts, ids and timings only - never search text, tag values or names.
        public const int FacetCountsComputed = 9450;
        public const int InfoPanelServed = 9451;
        public const int FacetSearchServed = 9452;

        // Info panel follow-ups (1.47.0, lane P, 9453-9459). Counts, ids and timings only.
        public const int InfoBucketPageServed = 9453;
        public const int FacetWorkReadStateFiltered = 9454;

        // Tags that combine (1.49.0, lane T, 9480-9489). Counts, ids and timings only - never search text, tag values or names.
        public const int FacetRefineComputed = 9480;
        public const int FacetSearchScopeUnmatched = 9481;

        // Tag index (1.45.0 lane F, 9440-9449). Library / creator ids, counts and timings only - never names, titles or tag values.
        public const int FacetIndexRebuilt = 9440;
        public const int FacetIndexSkippedScan = 9441;
        public const int FacetIndexFailed = 9442;
        public const int FacetCreatorsSynced = 9443;
        public const int FacetCreatorMerged = 9444;
        public const int FacetCreatorSplit = 9445;
        public const int FacetCreatorRenamed = 9446;
        public const int FacetIndexSweep = 9447;

        // Author search by name (1.45.0, lane A, 9430-9439). Library id, hit count, elapsed ms - never the search text or a name.
        public const int AuthorSearchServed = 9430;

        // MangaDex as the series record (1.42.0, lane D, 9500-9599). Ids, counts and codes only - never titles or search text.
        public const int MangaDexSelfCompanion = 9500;
        public const int MangaDexStep = 9501;
        public const int MangaDexSwitched = 9502;
    }

    /// <summary>
    /// Tracker sync (1.43.0): a user's reading progress sent to that user's own MyAnimeList / MangaUpdates account. Internal user
    /// ids, tracker slugs, outcome codes, counts, HTTP status codes and timings ONLY - never a token, a password, a tracker or
    /// series id at Information (with a user id they are that user's reading history; Debug may carry the MangaPixer record id),
    /// a title, a URL or a path.
    /// </summary>
    public static class Trackers
    {
        public const int Min = 10000;
        public const int Max = 10999;

        // Seam (integrator, 10000-10009).
        public const int ReadMarkObserverFailed = 10001;

        // Reserved, 1.43.0: 10010-10399 engine + API (lane E); 10400-10599 MyAnimeList adapter, 10600-10799 MangaUpdates adapter
        // (lane A); 10800-10899 tracking redesign (lane G); 10900-10919 tracker scores (1.53.0 lane T); 10920-10999 free.

        // Engine + API (lane E, 1.43.0; 10010-10399). Information carries the internal user id, the tracker slug, outcome codes,
        // counts, HTTP status and timings only - never a tracker or series id (with a user id they are that user's reading history),
        // a title, a token, a password or a URL. Debug may add the MangaPixer record id.
        public const int SettingsChanged = 10010;
        public const int AccountConnected = 10011;
        public const int AccountDisconnected = 10012;
        public const int AccountNeedsReconnect = 10013;
        public const int TokenRefreshed = 10014;
        public const int ConnectRefused = 10015;
        public const int ConnectFailed = 10016;
        public const int RevokeFailed = 10017;
        public const int UserRowsDeleted = 10018;
        public const int SyncOutcome = 10020;
        public const int SyncFailed = 10021;
        public const int SyncRateLimited = 10022;
        public const int DailyCapReached = 10023;
        public const int RelayBatch = 10024;
        public const int RelayFailed = 10025;
        public const int RelayQueueFull = 10026;
        public const int PreviewRead = 10027;
        // 10028 was "Send all" (removed in 1.43.2 - the Select mode's batch replaces it; see BatchApplied).
        public const int SyncDebug = 10029;

        // Lane A (1.43.0): one line per tracker request - tracker, operation, status, elapsed ms; never an id, a URL or a token.
        public const int MyAnimeListCall = 10401;
        public const int MangaUpdatesCall = 10601;

        // Tracking redesign (lane G, 1.43.0; 10800-10899): same rules as lane E's - user id, slug, codes, counts, timings at Information.
        public const int ListRead = 10800;
        public const int PulledFromTracker = 10801;
        public const int DatesChanged = 10802;
        public const int DatesRejected = 10803;
        public const int VolumeListRequeued = 10804;
        public const int MalCatchUp = 10805;
        public const int ListChecked = 10806;

        // 1.43.2 (Select mode, replaces Send all): one line per batch request - user id, slug, action, counts and timing only.
        public const int BatchApplied = 10807;

        // 1.53.0 tracker scores (lane T; 10900-10919): user id, slug, outcome codes, counts, HTTP status and timings at Information - never a
        // series or tracker id and never a score. Debug may add the MangaPixer record id.
        public const int ScoreSent = 10900;
        public const int ScoreFailed = 10901;
        public const int ScoreRateLimited = 10902;
        public const int ScoresImported = 10903;
        public const int ScoreDebug = 10904;
        public const int ScoreSinkSkipped = 10905;
    }

    /// <summary>
    /// 1.44.0 lane C: catalog browse (3200-3249, inside the 3xxx range; reserved for lane C). Counts and timings only.
    /// </summary>
    public static class Catalog
    {
        public const int Min = 3200;
        public const int Max = 3249;

        /// <summary>The completion filter answered a browse level: linked series, kept, milliseconds.</summary>
        public const int CompletionFilterApplied = 3200;
    }

    /// <summary>
    /// 1.46.0 lane D: the start-up warm-up (3290-3299, inside the 3xxx range; reserved for lane D). Step names, counts and timings only.
    /// </summary>
    public static class Startup
    {
        public const int Min = 3290;
        public const int Max = 3299;

        /// <summary>The warm-up ended: outcome, steps, failed steps, libraries, worker outcome, milliseconds, milliseconds waited.</summary>
        public const int WarmupFinished = 3290;

        /// <summary>A warm-up step failed (Debug): step name, exception type.</summary>
        public const int WarmupStepFailed = 3291;

        /// <summary>The warm-up stopped on an unexpected error (Warning): exception type.</summary>
        public const int WarmupFailed = 3292;
    }

    /// <summary>
    /// 1.49.0 lane S: plain search and its FTS indexes (3300-3319, inside the 3xxx range; reserved for lane S). Index names, counts and
    /// timings only - never the search text, a name or a path.
    /// </summary>
    public static class Search
    {
        public const int Min = 3300;
        public const int Max = 3319;

        /// <summary>An FTS index was rebuilt at start-up for a new definition: index name, rows, milliseconds, previous stamp state.</summary>
        public const int FtsRebuilt = 3300;

        /// <summary>A plain search answered (Debug): words, hits, close matches, milliseconds.</summary>
        public const int Answered = 3301;
    }

    /// <summary>
    /// 1.49.0 lane O: quick results while typing (3330-3339, inside the 3xxx range; reserved for lane O). Counts and timings only -
    /// never the typed text, a name or a path.
    /// </summary>
    public static class QuickResults
    {
        public const int Min = 3330;
        public const int Max = 3339;

        /// <summary>The node half (folders, archives, linked series) answered (Debug): words, candidates, hits, listed, milliseconds.</summary>
        public const int NodesAnswered = 3330;

        /// <summary>A quick-results request answered (Debug): typed field or groups, items listed per group, milliseconds.</summary>
        public const int Answered = 3331;
    }

    /// <summary>
    /// 1.52.0 lane R: ratings (3410-3419, inside the 3xxx range; reserved for lane R). User id, node id and score only - never a title or
    /// a path. Debug: a rating is the user's private data, so it is not written at Information level.
    /// </summary>
    public static class Ratings
    {
        public const int Min = 3410;
        public const int Max = 3419;

        /// <summary>A user set or changed a rating (Debug): user id, node id, score.</summary>
        public const int RatingSet = 3410;

        /// <summary>A user cleared a rating (Debug): user id, node id (and whether a rating was there).</summary>
        public const int RatingCleared = 3411;

        /// <summary>
        /// 1.53.0 step 0: an <c>IRatingChangeSink</c> threw after a rating was saved (Warning): user id, node id and the exception type
        /// only. The request still succeeds.
        /// </summary>
        public const int RatingSinkFailed = 3412;
    }

    /// <summary>
    /// 1.53.0 lane S: shared ratings (3420-3429, inside the 3xxx range; reserved for lane S). User ids, node ids, counts and timings only -
    /// never a score of another user, a title or a path.
    /// </summary>
    public static class SharedRatings
    {
        public const int Min = 3420;
        public const int Max = 3429;

        /// <summary>A user turned "Share my ratings" on or off (Debug): user id and the new choice.</summary>
        public const int UserSharingChanged = 3420;

        /// <summary>An admin turned the server-wide "Shared ratings" switch on or off (Information): the new state.</summary>
        public const int ServerSharingChanged = 3421;

        /// <summary>A node's server average was computed (Debug): node id, rating count, milliseconds - never the average itself.</summary>
        public const int AverageComputed = 3422;
    }

    /// <summary>
    /// 1.53.0 lane C: recommendations - the Home "Recommended for you" row and the series page's "More like this" (3430-3439, inside the
    /// 3xxx range; reserved for lane C). User ids, node ids, counts and timings only - never a title, a tag, a seed or a path; Debug, as a
    /// user's recommendations are derived from their private ratings and reading.
    /// </summary>
    public static class Recommendations
    {
        public const int Min = 3430;
        public const int Max = 3439;

        /// <summary>The scope index was built (Debug): works, values, entries, relation records, milliseconds.</summary>
        public const int IndexBuilt = 3430;

        /// <summary>A Home answer (Debug): user id, seeds, candidates scored, picks, cached or not, milliseconds.</summary>
        public const int HomeAnswered = 3431;

        /// <summary>A "More like this" answer (Debug): node id, picks, cached or not, milliseconds.</summary>
        public const int SimilarAnswered = 3432;

        /// <summary>1.55.0: a cached scope index was retired because its scope's content stamp changed (Debug): library count.</summary>
        public const int IndexRetired = 3433;

        /// <summary>1.55.0: "More like this" for a work with no creators, tags or genres - the same folder, then the same library (Debug):
        /// node id, picks per group, milliseconds.</summary>
        public const int SimilarFallback = 3434;
    }
}
