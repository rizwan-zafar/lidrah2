-- "Hand Made" as a tick box, so a product keeps its normal category too
ALTER TABLE `Product`
    ADD COLUMN `isHandmade` BOOLEAN NOT NULL DEFAULT false;

-- products already filed under the Hand Made category start with the box ticked
UPDATE `Product` AS p
    JOIN `Category` AS c ON c.`id` = p.`categoryId`
SET p.`isHandmade` = true
WHERE c.`slug` = 'hand-made';
