-- Affiliate pages: people list products sold on other websites, at lidrah.com/their-username
CREATE TABLE `AffiliateProfile` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `username` VARCHAR(30) NOT NULL,
    `displayName` VARCHAR(80) NOT NULL,
    `bio` VARCHAR(300) NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `AffiliateProfile_userId_key`(`userId`),
    UNIQUE INDEX `AffiliateProfile_username_key`(`username`),
    PRIMARY KEY (`id`),
    CONSTRAINT `AffiliateProfile_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `AffiliateProduct` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `affiliateId` INTEGER NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `description` VARCHAR(500) NULL,
    `image` TEXT NULL,
    `price` VARCHAR(40) NULL,
    `category` VARCHAR(40) NULL,
    `url` TEXT NOT NULL,
    `isVisible` BOOLEAN NOT NULL DEFAULT true,
    `removedByAdmin` BOOLEAN NOT NULL DEFAULT false,
    `clicks` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `AffiliateProduct_affiliateId_idx`(`affiliateId`),
    PRIMARY KEY (`id`),
    CONSTRAINT `AffiliateProduct_affiliateId_fkey` FOREIGN KEY (`affiliateId`) REFERENCES `AffiliateProfile`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
