-- Email verification for customer accounts
ALTER TABLE `User`
    ADD COLUMN `emailVerifiedAt` DATETIME(3) NULL;

-- Accounts that already exist are treated as verified, so no current customer is blocked.
-- Run this together with the line above, once only.
UPDATE `User` SET `emailVerifiedAt` = `createdAt`;
