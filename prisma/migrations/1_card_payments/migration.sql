-- Card payments (Stripe) for orders from outside Pakistan
ALTER TABLE `Order`
    ADD COLUMN `paymentStatus` VARCHAR(191) NOT NULL DEFAULT 'UNPAID',
    ADD COLUMN `stripeSessionId` VARCHAR(191) NULL,
    ADD COLUMN `paidAt` DATETIME(3) NULL;

CREATE UNIQUE INDEX `Order_stripeSessionId_key` ON `Order`(`stripeSessionId`);
