-- OPTIONAL, run once: renames the Euro sizes of existing men's and women's shoes to US sizes.
-- Stock numbers do not change. Past orders keep the size they were sold with.
-- Kids and unisex products are left as they are. BACK UP FIRST.

-- men: US = Euro - 33  (39..46 become 6..13)
UPDATE `Variant` AS v
    JOIN `Product` AS p ON p.`id` = v.`productId`
SET v.`size` = CAST(CAST(v.`size` AS UNSIGNED) - 33 AS CHAR)
WHERE p.`gender` = 'MEN' AND v.`size` IN ('39', '40', '41', '42', '43', '44', '45', '46');

-- women: US = Euro - 30  (35..42 become 5..12)
UPDATE `Variant` AS v
    JOIN `Product` AS p ON p.`id` = v.`productId`
SET v.`size` = CAST(CAST(v.`size` AS UNSIGNED) - 30 AS CHAR)
WHERE p.`gender` = 'WOMEN' AND v.`size` IN ('35', '36', '37', '38', '39', '40', '41', '42');
