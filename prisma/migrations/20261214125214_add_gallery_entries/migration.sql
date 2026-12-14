-- CreateTable
CREATE TABLE `GalleryEntry` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `imageMediaId` INTEGER NOT NULL,
    `caption` VARCHAR(160) NOT NULL DEFAULT '',
    `altText` VARCHAR(160) NOT NULL,
    `isVisible` BOOLEAN NOT NULL DEFAULT true,
    `displayOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `GalleryEntry_isVisible_displayOrder_idx`(`isVisible`, `displayOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `GalleryEntry` ADD CONSTRAINT `GalleryEntry_imageMediaId_fkey` FOREIGN KEY (`imageMediaId`) REFERENCES `Media`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
