ALTER TABLE `case_studies` MODIFY COLUMN `author_id` varchar(36);--> statement-breakpoint
ALTER TABLE `learning_materials` MODIFY COLUMN `author_id` varchar(36);--> statement-breakpoint
ALTER TABLE `case_studies` ADD `author_name` varchar(191);--> statement-breakpoint
ALTER TABLE `learning_materials` ADD `slug` varchar(191);--> statement-breakpoint
ALTER TABLE `learning_materials` ADD `author_name` varchar(191);--> statement-breakpoint
UPDATE `learning_materials`
SET `slug` = CASE `id`
  WHEN 'f10991f5-fb94-5bcc-bd09-444f854e0883' THEN 'pengantar-stunting'
  WHEN 'e1f7f842-25b5-5f85-877f-8e9022167c21' THEN 'faktor-risiko-stunting'
  WHEN '04c09d03-769c-5bce-8349-00d832e77c32' THEN 'antropometri-anak'
  WHEN '67db189a-a0c6-5117-8798-bcfa718e4602' THEN 'gizi-seimbang-anak'
  WHEN 'f7beea12-28d2-548d-8655-0049e016e0a1' THEN 'pencegahan-stunting'
  WHEN '86175700-8cec-5ad2-a328-0fef03e60807' THEN 'pemantauan-pertumbuhan'
  WHEN '5179a40a-f639-5e36-9a03-d4cde4b77ed0' THEN '1000-hari-pertama'
  WHEN 'cd08f5b2-0ff8-56a4-b340-b47a4cea5a79' THEN 'sanitasi-lingkungan'
  WHEN 'f4108a90-86b9-54af-9a76-0888de471828' THEN 'komunikasi-keluarga'
  WHEN '8baa28af-6458-54f4-8bd7-cc5a472d2b06' THEN 'pemberian-makan-responsif'
  WHEN '9c4c4eb1-d8fa-59cb-802d-de578a2bacac' THEN 'kolaborasi-layanan'
  WHEN '690d5ee2-2404-5ab4-9d8d-7228241d67a3' THEN 'edukasi-komunitas'
  ELSE CONCAT(
    COALESCE(
      NULLIF(
        TRIM(
          BOTH '-' FROM LEFT(
            REGEXP_REPLACE(LOWER(`title`), '[^a-z0-9]+', '-'),
            150
          )
        ),
        ''
      ),
      'material'
    ),
    '-',
    `id`
  )
END
WHERE `slug` IS NULL;--> statement-breakpoint
UPDATE `learning_materials` AS `material`
LEFT JOIN `users` AS `author` ON `author`.`id` = `material`.`author_id`
SET `material`.`author_name` = `author`.`name`
WHERE `material`.`author_name` IS NULL;--> statement-breakpoint
UPDATE `case_studies` AS `study`
LEFT JOIN `users` AS `author` ON `author`.`id` = `study`.`author_id`
SET `study`.`author_name` = `author`.`name`
WHERE `study`.`author_name` IS NULL;--> statement-breakpoint
ALTER TABLE `learning_materials` MODIFY COLUMN `slug` varchar(191) NOT NULL;--> statement-breakpoint
ALTER TABLE `learning_materials` ADD CONSTRAINT `learning_materials_slug_unique` UNIQUE(`slug`);