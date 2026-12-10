-- Workspace Service Database Schema Migration
-- Initial schema for multi-tenant workspace management

-- Workspaces table
CREATE TABLE IF NOT EXISTS `wrk_workspaces` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `description` TEXT,
  `ownerId` INT NOT NULL,
  `settings` JSON DEFAULT '{}',
  `archived` BOOLEAN DEFAULT FALSE NOT NULL,
  `createdAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updatedAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL,
  KEY `wrk_workspaces_slug_idx` (`slug`),
  KEY `wrk_workspaces_owner_idx` (`ownerId`),
  KEY `wrk_workspaces_archived_idx` (`archived`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Workspace Members table
CREATE TABLE IF NOT EXISTS `wrk_workspace_members` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `workspaceId` INT NOT NULL,
  `userId` INT NOT NULL,
  `role` ENUM('owner', 'admin', 'member') DEFAULT 'member' NOT NULL,
  `permissions` JSON DEFAULT '[]',
  `joinedAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `invitedBy` INT,
  `invitedAt` TIMESTAMP,
  `createdAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updatedAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL,
  KEY `wrk_workspace_members_workspace_user_idx` (`workspaceId`, `userId`),
  KEY `wrk_workspace_members_user_idx` (`userId`),
  FOREIGN KEY (`workspaceId`) REFERENCES `wrk_workspaces`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Projects table
CREATE TABLE IF NOT EXISTS `wrk_projects` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `workspaceId` INT NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `description` TEXT,
  `status` ENUM('active', 'on-hold', 'completed', 'archived') DEFAULT 'active' NOT NULL,
  `archived` BOOLEAN DEFAULT FALSE NOT NULL,
  `createdBy` INT NOT NULL,
  `createdAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updatedAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL,
  KEY `wrk_projects_workspace_idx` (`workspaceId`),
  KEY `wrk_projects_status_idx` (`status`),
  FOREIGN KEY (`workspaceId`) REFERENCES `wrk_workspaces`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Teams table
CREATE TABLE IF NOT EXISTS `wrk_teams` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `workspaceId` INT NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `description` TEXT,
  `membersCount` INT DEFAULT 0 NOT NULL,
  `createdBy` INT NOT NULL,
  `createdAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updatedAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL,
  KEY `wrk_teams_workspace_idx` (`workspaceId`),
  FOREIGN KEY (`workspaceId`) REFERENCES `wrk_workspaces`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Team Members table
CREATE TABLE IF NOT EXISTS `wrk_team_members` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `teamId` INT NOT NULL,
  `userId` INT NOT NULL,
  `role` ENUM('lead', 'member') DEFAULT 'member' NOT NULL,
  `joinedAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `createdAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  KEY `wrk_team_members_team_user_idx` (`teamId`, `userId`),
  KEY `wrk_team_members_user_idx` (`userId`),
  FOREIGN KEY (`teamId`) REFERENCES `wrk_teams`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Resource Allocations table
CREATE TABLE IF NOT EXISTS `wrk_resource_allocations` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `workspaceId` INT NOT NULL,
  `resourceType` VARCHAR(100) NOT NULL,
  `quantityAllocated` DECIMAL(15, 2) NOT NULL,
  `quantityUsed` DECIMAL(15, 2) DEFAULT 0 NOT NULL,
  `unit` VARCHAR(50) NOT NULL,
  `renewalDate` TIMESTAMP,
  `createdAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updatedAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL,
  KEY `wrk_resource_allocations_workspace_resource_idx` (`workspaceId`, `resourceType`),
  FOREIGN KEY (`workspaceId`) REFERENCES `wrk_workspaces`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Workspace Audit Log table
CREATE TABLE IF NOT EXISTS `wrk_workspace_audit_log` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `workspaceId` INT NOT NULL,
  `actorId` INT,
  `action` VARCHAR(100) NOT NULL,
  `resourceType` VARCHAR(100) NOT NULL,
  `resourceId` VARCHAR(255),
  `changes` JSON,
  `metadata` JSON,
  `ipAddress` VARCHAR(45),
  `userAgent` TEXT,
  `timestamp` TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  KEY `wrk_workspace_audit_log_workspace_idx` (`workspaceId`),
  KEY `wrk_workspace_audit_log_actor_idx` (`actorId`),
  KEY `wrk_workspace_audit_log_action_idx` (`action`),
  KEY `wrk_workspace_audit_log_timestamp_idx` (`timestamp`),
  FOREIGN KEY (`workspaceId`) REFERENCES `wrk_workspaces`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Workspace Settings table
CREATE TABLE IF NOT EXISTS `wrk_workspace_settings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `workspaceId` INT NOT NULL UNIQUE,
  `allowPublicAccess` BOOLEAN DEFAULT FALSE NOT NULL,
  `requireTwoFactor` BOOLEAN DEFAULT FALSE NOT NULL,
  `defaultRole` ENUM('member', 'viewer') DEFAULT 'member' NOT NULL,
  `invitationExpiry` INT DEFAULT 30 NOT NULL,
  `maxMembers` INT DEFAULT -1 NOT NULL,
  `branding` JSON,
  `createdAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updatedAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL,
  KEY `wrk_workspace_settings_workspace_idx` (`workspaceId`),
  FOREIGN KEY (`workspaceId`) REFERENCES `wrk_workspaces`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Workspace Invitations table
CREATE TABLE IF NOT EXISTS `wrk_workspace_invitations` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `workspaceId` INT NOT NULL,
  `email` VARCHAR(320) NOT NULL,
  `role` ENUM('member', 'admin') DEFAULT 'member' NOT NULL,
  `token` VARCHAR(255) NOT NULL UNIQUE,
  `invitedBy` INT NOT NULL,
  `expiresAt` TIMESTAMP NOT NULL,
  `acceptedAt` TIMESTAMP,
  `acceptedBy` INT,
  `createdAt` TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  KEY `wrk_workspace_invitations_workspace_idx` (`workspaceId`),
  KEY `wrk_workspace_invitations_email_idx` (`email`),
  KEY `wrk_workspace_invitations_token_idx` (`token`),
  FOREIGN KEY (`workspaceId`) REFERENCES `wrk_workspaces`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create indexes for performance on common queries
CREATE INDEX idx_workspace_archived_created ON `wrk_workspaces`(`archived`, `createdAt`);
CREATE INDEX idx_audit_workspace_timestamp ON `wrk_workspace_audit_log`(`workspaceId`, `timestamp`);
CREATE INDEX idx_members_workspace_role ON `wrk_workspace_members`(`workspaceId`, `role`);
