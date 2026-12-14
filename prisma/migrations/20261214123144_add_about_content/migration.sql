-- CreateTable
CREATE TABLE `AboutContent` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `title` VARCHAR(191) NOT NULL DEFAULT '',
    `intro` TEXT NOT NULL DEFAULT '',
    `heroImageMediaId` INTEGER NULL,
    `missionTitle` VARCHAR(191) NOT NULL DEFAULT '',
    `missionBody` TEXT NOT NULL DEFAULT '',
    `valuesTitle` VARCHAR(191) NOT NULL DEFAULT '',
    `valuesBody` TEXT NOT NULL DEFAULT '',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AboutSection` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `aboutContentId` INTEGER NOT NULL DEFAULT 1,
    `heading` VARCHAR(191) NOT NULL,
    `body` TEXT NOT NULL,
    `imageMediaId` INTEGER NULL,
    `displayOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AboutSection_aboutContentId_displayOrder_idx`(`aboutContentId`, `displayOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AboutContent` ADD CONSTRAINT `AboutContent_heroImageMediaId_fkey` FOREIGN KEY (`heroImageMediaId`) REFERENCES `Media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AboutSection` ADD CONSTRAINT `AboutSection_aboutContentId_fkey` FOREIGN KEY (`aboutContentId`) REFERENCES `AboutContent`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AboutSection` ADD CONSTRAINT `AboutSection_imageMediaId_fkey` FOREIGN KEY (`imageMediaId`) REFERENCES `Media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
