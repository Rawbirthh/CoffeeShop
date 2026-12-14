-- AlterTable
ALTER TABLE `SiteSettings`
    ADD COLUMN `defaultMetaTitle` VARCHAR(120) NOT NULL DEFAULT '',
    ADD COLUMN `defaultMetaDescription` VARCHAR(320) NOT NULL DEFAULT '',
    ADD COLUMN `defaultShareImageMediaId` INTEGER NULL;

-- CreateTable
CREATE TABLE `PageMetadata` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pageKey` VARCHAR(40) NOT NULL,
    `title` VARCHAR(120) NOT NULL DEFAULT '',
    `description` VARCHAR(320) NOT NULL DEFAULT '',
    `socialImageMediaId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `PageMetadata_pageKey_key`(`pageKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `SiteSettings` ADD CONSTRAINT `SiteSettings_defaultShareImageMediaId_fkey` FOREIGN KEY (`defaultShareImageMediaId`) REFERENCES `Media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PageMetadata` ADD CONSTRAINT `PageMetadata_socialImageMediaId_fkey` FOREIGN KEY (`socialImageMediaId`) REFERENCES `Media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
