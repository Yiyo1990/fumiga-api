-- AlterTable
ALTER TABLE "organismos" ADD COLUMN     "organismo_fam_id" INTEGER;

-- CreateTable
CREATE TABLE "organismo_familia" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "organismo_familia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cambios" (
    "id" SERIAL NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "cambios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspeccion_cambios" (
    "id" SERIAL NOT NULL,
    "inspeccion_id" INTEGER NOT NULL,
    "cambio_id" INTEGER NOT NULL,

    CONSTRAINT "inspeccion_cambios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "cambios_codigo_key" ON "cambios"("codigo");

-- CreateIndex
CREATE INDEX "inspeccion_cambios_inspeccion_id_idx" ON "inspeccion_cambios"("inspeccion_id");

-- CreateIndex
CREATE INDEX "inspeccion_cambios_cambio_id_idx" ON "inspeccion_cambios"("cambio_id");

-- CreateIndex
CREATE INDEX "organismos_organismo_fam_id_idx" ON "organismos"("organismo_fam_id");

-- AddForeignKey
ALTER TABLE "organismos" ADD CONSTRAINT "organismos_organismo_fam_id_fkey" FOREIGN KEY ("organismo_fam_id") REFERENCES "organismo_familia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspeccion_cambios" ADD CONSTRAINT "inspeccion_cambios_inspeccion_id_fkey" FOREIGN KEY ("inspeccion_id") REFERENCES "inspecciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspeccion_cambios" ADD CONSTRAINT "inspeccion_cambios_cambio_id_fkey" FOREIGN KEY ("cambio_id") REFERENCES "cambios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
