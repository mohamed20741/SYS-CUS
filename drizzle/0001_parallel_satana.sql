CREATE TABLE `status_change_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`taskId` varchar(64) NOT NULL,
	`taskName` varchar(255) NOT NULL,
	`oldStatus` varchar(128) NOT NULL,
	`newStatus` varchar(128) NOT NULL,
	`changedBy` varchar(255) NOT NULL DEFAULT 'System',
	`changedByEmail` varchar(320),
	`ipAddress` varchar(64),
	`changedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `status_change_logs_id` PRIMARY KEY(`id`)
);
