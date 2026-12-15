-- AlterTable
ALTER TABLE MenuItem
    ADD COLUMN isSeasonalSpecial BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN highlightLabel VARCHAR(40) NOT NULL DEFAULT '';

-- CreateIndex
CREATE INDEX MenuItem_isSeasonalSpecial_isVisible_isArchived_displayOrder_idx ON MenuItem(isSeasonalSpecial, isVisible, isArchived, displayOrder);