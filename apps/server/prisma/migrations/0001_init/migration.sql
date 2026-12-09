-- CreateTable
CREATE TABLE `slides` (
    `id` CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `description` VARCHAR(4000) NOT NULL,
    `uploaded_by` VARCHAR(64) COLLATE utf8mb4_bin NOT NULL CHECK (`uploaded_by` <> ''),
    `page_count` SMALLINT UNSIGNED NOT NULL,
    `original_file_name` VARCHAR(255) NOT NULL,
    `file_key` VARCHAR(255) NOT NULL,
    `file_size` INTEGER UNSIGNED NOT NULL,
    `thumbnail_key` VARCHAR(255) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `slides_uploaded_by_id_idx`(`uploaded_by`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tags` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(64) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `tags_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `slide_tags` (
    `slide_id` CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    `tag_id` INTEGER UNSIGNED NOT NULL,
    `position` TINYINT UNSIGNED NOT NULL,

    INDEX `slide_tags_tag_id_slide_id_idx`(`tag_id`, `slide_id`),
    PRIMARY KEY (`slide_id`, `tag_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `slide_comments` (
    `id` CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    `slide_id` CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    `body` VARCHAR(2000) NOT NULL,
    `commented_by` VARCHAR(64) COLLATE utf8mb4_bin NOT NULL CHECK (`commented_by` <> ''),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `edited_at` DATETIME(3) NULL,

    INDEX `slide_comments_slide_id_id_idx`(`slide_id`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `slide_likes` (
    `slide_id` CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    `user_name` VARCHAR(64) COLLATE utf8mb4_bin NOT NULL CHECK (`user_name` <> ''),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `slide_likes_user_name_slide_id_idx`(`user_name`, `slide_id`),
    PRIMARY KEY (`slide_id`, `user_name`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bookmarks` (
    `id` CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    `user_name` VARCHAR(64) COLLATE utf8mb4_bin NOT NULL CHECK (`user_name` <> ''),
    `slide_id` CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `bookmarks_user_name_id_idx`(`user_name`, `id`),
    UNIQUE INDEX `bookmarks_user_name_slide_id_key`(`user_name`, `slide_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `slide_tags` ADD CONSTRAINT `slide_tags_slide_id_fkey` FOREIGN KEY (`slide_id`) REFERENCES `slides`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `slide_tags` ADD CONSTRAINT `slide_tags_tag_id_fkey` FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `slide_comments` ADD CONSTRAINT `slide_comments_slide_id_fkey` FOREIGN KEY (`slide_id`) REFERENCES `slides`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `slide_likes` ADD CONSTRAINT `slide_likes_slide_id_fkey` FOREIGN KEY (`slide_id`) REFERENCES `slides`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bookmarks` ADD CONSTRAINT `bookmarks_slide_id_fkey` FOREIGN KEY (`slide_id`) REFERENCES `slides`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
