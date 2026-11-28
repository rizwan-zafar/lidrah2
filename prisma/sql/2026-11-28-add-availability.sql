-- Country availability for products and categories (MySQL / MariaDB).
-- Local setup applies this with `npm run db:push`; use this file to update a database by hand.
-- Existing rows get WORLDWIDE, so current visibility is unchanged.

ALTER TABLE `Category`
  ADD COLUMN `availability` ENUM('WORLDWIDE', 'PAKISTAN_ONLY') NOT NULL DEFAULT 'WORLDWIDE';

ALTER TABLE `Product`
  ADD COLUMN `availability` ENUM('WORLDWIDE', 'PAKISTAN_ONLY') NOT NULL DEFAULT 'WORLDWIDE';

CREATE INDEX `Product_availability_idx` ON `Product`(`availability`);

-- Rollback:
-- ALTER TABLE `Product` DROP INDEX `Product_availability_idx`, DROP COLUMN `availability`;
-- ALTER TABLE `Category` DROP COLUMN `availability`;
