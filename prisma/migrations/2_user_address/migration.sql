-- Delivery details saved on the customer's profile, so checkout can fill itself in
ALTER TABLE `User`
    ADD COLUMN `address` TEXT NULL,
    ADD COLUMN `city` VARCHAR(191) NULL,
    ADD COLUMN `country` VARCHAR(191) NULL;

-- Customers who have ordered before start with the details from their latest order
UPDATE `User` AS u
    JOIN `Order` AS o ON o.`id` = (SELECT MAX(`id`) FROM `Order` WHERE `userId` = u.`id`)
SET u.`address` = o.`address`,
    u.`city` = o.`city`,
    u.`country` = o.`country`,
    u.`phone` = COALESCE(NULLIF(u.`phone`, ''), o.`phone`)
WHERE u.`address` IS NULL;
