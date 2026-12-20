-- AlterTable: 既存のスライドはすべて public のまま
ALTER TABLE `slides` ADD COLUMN `visibility` ENUM('public', 'private') NOT NULL DEFAULT 'public';

-- CreateIndex
CREATE INDEX `slides_visibility_id_idx` ON `slides`(`visibility`, `id`);
