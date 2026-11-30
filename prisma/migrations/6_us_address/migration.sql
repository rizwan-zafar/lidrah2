-- US-style delivery addresses for orders outside Pakistan
ALTER TABLE `Order`
    ADD COLUMN `address2` VARCHAR(191) NULL,
    ADD COLUMN `state` VARCHAR(191) NULL,
    ADD COLUMN `postalCode` VARCHAR(191) NULL;

ALTER TABLE `User`
    ADD COLUMN `address2` VARCHAR(191) NULL,
    ADD COLUMN `state` VARCHAR(191) NULL,
    ADD COLUMN `postalCode` VARCHAR(191) NULL;
