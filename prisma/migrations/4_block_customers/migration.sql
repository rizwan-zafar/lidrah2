-- Lets the shop block a customer's account
ALTER TABLE `User`
    ADD COLUMN `blockedAt` DATETIME(3) NULL;
