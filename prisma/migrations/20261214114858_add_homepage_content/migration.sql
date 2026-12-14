-- CreateTable
CREATE TABLE `HomepageContent` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `heroHeadline` VARCHAR(191) NOT NULL DEFAULT '',
    `heroSubheadline` TEXT NOT NULL DEFAULT '',
    `heroImageMediaId` INTEGER NULL,
    `primaryCtaLabel` VARCHAR(191) NOT NULL DEFAULT '',
    `primaryCtaHref` VARCHAR(191) NOT NULL DEFAULT '',
    `secondaryCtaLabel` VARCHAR(191) NOT NULL DEFAULT '',
    `secondaryCtaHref` VARCHAR(191) NOT NULL DEFAULT '',
    `heroVisible` BOOLEAN NOT NULL DEFAULT true,
    `heroDisplayOrder` INTEGER NOT NULL DEFAULT 0,
    `announcementText` VARCHAR(191) NOT NULL DEFAULT '',
    `announcementLinkLabel` VARCHAR(191) NOT NULL DEFAULT '',
    `announcementLinkHref` VARCHAR(191) NOT NULL DEFAULT '',
    `announcementVisible` BOOLEAN NOT NULL DEFAULT false,
    `announcementDisplayOrder` INTEGER NOT NULL DEFAULT 1,
    `featuredHeading` VARCHAR(191) NOT NULL DEFAULT 'Featured drinks',
    `featuredVisible` BOOLEAN NOT NULL DEFAULT true,
    `featuredDisplayOrder` INTEGER NOT NULL DEFAULT 2,
    `introHeading` VARCHAR(191) NOT NULL DEFAULT '',
    `introBody` TEXT NOT NULL DEFAULT '',
    `introImageMediaId` INTEGER NULL,
    `introVisible` BOOLEAN NOT NULL DEFAULT true,
    `introDisplayOrder` INTEGER NOT NULL DEFAULT 3,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `HomepageFeaturedItem` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `homepageId` INTEGER NOT NULL DEFAULT 1,
    `menuItemId` INTEGER NOT NULL,
    `displayOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `HomepageFeaturedItem_homepageId_displayOrder_idx`(`homepageId`, `displayOrder`),
    UNIQUE INDEX `HomepageFeaturedItem_homepageId_menuItemId_key`(`homepageId`, `menuItemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `HomepageContent` ADD CONSTRAINT `HomepageContent_heroImageMediaId_fkey` FOREIGN KEY (`heroImageMediaId`) REFERENCES `Media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `HomepageContent` ADD CONSTRAINT `HomepageContent_introImageMediaId_fkey` FOREIGN KEY (`introImageMediaId`) REFERENCES `Media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `HomepageFeaturedItem` ADD CONSTRAINT `HomepageFeaturedItem_homepageId_fkey` FOREIGN KEY (`homepageId`) REFERENCES `HomepageContent`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `HomepageFeaturedItem` ADD CONSTRAINT `HomepageFeaturedItem_menuItemId_fkey` FOREIGN KEY (`menuItemId`) REFERENCES `MenuItem`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
