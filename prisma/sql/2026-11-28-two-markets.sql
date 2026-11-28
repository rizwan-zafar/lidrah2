-- Replaces the single "availability" choice with two market tick boxes, adds US dollar prices
-- and records each order's currency and country. Run once, after 2026-11-28-add-availability.sql.

ALTER TABLE `Category`
  ADD COLUMN `inPakistan` BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN `isWorldwide` BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE `Product`
  ADD COLUMN `inPakistan` BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN `isWorldwide` BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN `priceUsdCents` INTEGER NULL,
  ADD COLUMN `comparePriceUsdCents` INTEGER NULL;

-- old "Worldwide" meant everywhere (both boxes); old "Pakistan Only" keeps just Pakistan
UPDATE `Category` SET `isWorldwide` = (`availability` = 'WORLDWIDE');
UPDATE `Product` SET `isWorldwide` = (`availability` = 'WORLDWIDE');

DROP INDEX `Product_availability_idx` ON `Product`;
ALTER TABLE `Category` DROP COLUMN `availability`;
ALTER TABLE `Product` DROP COLUMN `availability`;

CREATE INDEX `Product_inPakistan_idx` ON `Product`(`inPakistan`);
CREATE INDEX `Product_isWorldwide_idx` ON `Product`(`isWorldwide`);

-- order amounts are whole rupees for PKR and cents for USD
ALTER TABLE `Order`
  ADD COLUMN `currency` VARCHAR(191) NOT NULL DEFAULT 'PKR',
  ADD COLUMN `country` VARCHAR(191) NOT NULL DEFAULT 'Pakistan';
