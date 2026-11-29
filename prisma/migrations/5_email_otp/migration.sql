-- One-time codes (OTP) that confirm a customer's email
ALTER TABLE `User`
    ADD COLUMN `verifyCodeHash` VARCHAR(191) NULL,
    ADD COLUMN `verifyCodeExpiresAt` DATETIME(3) NULL,
    ADD COLUMN `verifyCodeSentAt` DATETIME(3) NULL,
    ADD COLUMN `verifyAttempts` INTEGER NOT NULL DEFAULT 0;
