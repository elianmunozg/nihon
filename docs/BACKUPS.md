# Backup and restore

Settings → Backup creates and validates portable gzip protobuf `.tachibk` / `.proto.gz` files through the pinned Suwayomi server. Native dialogs grant access to one selected input/output, not arbitrary renderer filesystem access. Exports include the selected library, categories, chapter progress, history, trackers, client metadata and server settings. Downloaded pages, extensions, Nihon appearance preferences and personal packs are separate local data.

Import first checks gzip/protobuf structure and a bounded metadata summary, then asks Suwayomi to validate compatibility and missing sources/trackers. Review counts and warnings before confirming. Nihon reads the original without modifying it and retains validated bytes for 15 minutes. The inspector never fetches URLs found in backups.

Before dispatching restore, Nihon saves a full safety export under `userData/safety-backups/`. If that export fails, restore is blocked. The newest five safety files are retained; original inputs and user exports are never deleted. Restoring merges server records and can overwrite progress/categories/settings; it is not a transaction or automatic rollback. Missing-source entries can be imported but need trusted extensions before fetching pages.

The backend has no active restore cancellation or per-title restored/skipped/failed totals. Cancel before confirming. After dispatch, the screen reports native state and restore-step counts. Closing Nihon waits for the task before stopping the sidecar. Completion is not claimed to mean every title succeeded; inspect diagnostic logs for title-specific errors. Investigate failed/unknown status before retrying.

Automatic backups use Suwayomi's scheduler while the service is running. Frequency and retention are days, time is HH:MM; zero disables the interval/retention limit. Their options are independent from manual export. Files are capped at 64 MiB compressed / 256 MiB expanded. Legacy JSON is unsupported.

`npm run test:integration` includes an isolated round trip with original generated metadata. Set `NIHON_BACKUP_CHECK_FILE` to optionally restore a personal backup into that isolated profile and verify its original SHA-256 remains unchanged.
