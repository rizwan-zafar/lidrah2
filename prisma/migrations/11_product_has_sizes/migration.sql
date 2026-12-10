ALTER TABLE `Product`
    ADD COLUMN `hasSizes` BOOLEAN NOT NULL DEFAULT true;

-- align with existing single-variant "One Size" products (bags, belts, etc.)
UPDATE `Product` AS p
SET p.`hasSizes` = false
WHERE p.`id` IN (
    SELECT `productId` FROM (
        SELECT v.`productId`
        FROM `Variant` v
        GROUP BY v.`productId`
        HAVING COUNT(*) = 1 AND MAX(v.`size`) = 'One Size'
    ) AS oneSizeProducts
);