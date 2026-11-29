-- DropIndex
DROP INDEX "organismos_codigo_key";

-- AlterTable
ALTER TABLE "organismos" ALTER COLUMN "organismo_fam_id" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "organismos_codigo_organismo_fam_id_key" ON "organismos"("codigo", "organismo_fam_id");
