-- CreateTable
CREATE TABLE `ShopContact` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `phone` VARCHAR(30) NOT NULL DEFAULT '',
    `email` VARCHAR(254) NOT NULL DEFAULT '',
    `address` VARCHAR(300) NOT NULL DEFAULT '',
    `mapUrl` VARCHAR(500) NOT NULL DEFAULT '',
    `facebookUrl` VARCHAR(500) NOT NULL DEFAULT '',
    `instagramUrl` VARCHAR(500) NOT NULL DEFAULT '',
    `tiktokUrl` VARCHAR(500) NOT NULL DEFAULT '',
    `xUrl` VARCHAR(500) NOT NULL DEFAULT '',
    `timezone` VARCHAR(64) NOT NULL DEFAULT 'UTC',
    `temporaryNoticeEnabled` BOOLEAN NOT NULL DEFAULT false,
    `temporaryNotice` VARCHAR(240) NOT NULL DEFAULT '',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OpeningHour` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `shopContactId` INTEGER NOT NULL,
    `dayOfWeek` INTEGER NOT NULL,
    `isClosed` BOOLEAN NOT NULL DEFAULT true,
    `openTime` VARCHAR(5) NULL,
    `closeTime` VARCHAR(5) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `OpeningHour_shopContactId_idx`(`shopContactId`),
    UNIQUE INDEX `OpeningHour_shopContactId_dayOfWeek_key`(`shopContactId`, `dayOfWeek`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `OpeningHour` ADD CONSTRAINT `OpeningHour_shopContactId_fkey` FOREIGN KEY (`shopContactId`) REFERENCES `ShopContact`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
