-- CreateTable
CREATE TABLE `FaqEntry` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `question` VARCHAR(160) NOT NULL,
    `answer` TEXT NOT NULL,
    `isVisible` BOOLEAN NOT NULL DEFAULT true,
    `displayOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `FaqEntry_isVisible_displayOrder_idx`(`isVisible`, `displayOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
