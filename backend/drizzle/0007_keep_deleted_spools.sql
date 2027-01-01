CREATE TABLE `history_start` (
	`complete_since` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `spools` ADD `deleted_at` text;--> statement-breakpoint
-- Earlier versions erased the history of deleted spools, so it is only
-- complete from the day this migration runs.
INSERT INTO `history_start` (`complete_since`) VALUES (datetime('now'));
