/*
  Warnings:

  - You are about to drop the `inspeccion_exterior` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `inspeccion_volador` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "inspeccion_exterior" DROP CONSTRAINT "inspeccion_exterior_inspeccion_id_fkey";

-- DropForeignKey
ALTER TABLE "inspeccion_volador" DROP CONSTRAINT "inspeccion_volador_inspeccion_id_fkey";

-- DropTable
DROP TABLE "inspeccion_exterior";

-- DropTable
DROP TABLE "inspeccion_volador";

-- CreateTable
CREATE TABLE "tipos_dispositivo_organismo_evidencia" (
    "id" SERIAL NOT NULL,
    "tipo_dispositivo_id" INTEGER NOT NULL,
    "evidencia_id" INTEGER NOT NULL,

    CONSTRAINT "tipos_dispositivo_organismo_evidencia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organismos_evidencia" (
    "id" SERIAL NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "organismos_evidencia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspeccion_evidencia" (
    "id" SERIAL NOT NULL,
    "inspeccion_id" INTEGER NOT NULL,
    "organismo_evidencia_id" INTEGER NOT NULL,
    "cantidad" INTEGER NOT NULL,

    CONSTRAINT "inspeccion_evidencia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tipos_dispositivo_organismo_evidencia_tipo_dispositivo_id_idx" ON "tipos_dispositivo_organismo_evidencia"("tipo_dispositivo_id");

-- CreateIndex
CREATE INDEX "tipos_dispositivo_organismo_evidencia_evidencia_id_idx" ON "tipos_dispositivo_organismo_evidencia"("evidencia_id");

-- CreateIndex
CREATE UNIQUE INDEX "organismos_evidencia_codigo_key" ON "organismos_evidencia"("codigo");

-- CreateIndex
CREATE INDEX "inspeccion_evidencia_inspeccion_id_idx" ON "inspeccion_evidencia"("inspeccion_id");

-- CreateIndex
CREATE INDEX "inspeccion_evidencia_organismo_evidencia_id_idx" ON "inspeccion_evidencia"("organismo_evidencia_id");

-- AddForeignKey
ALTER TABLE "tipos_dispositivo_organismo_evidencia" ADD CONSTRAINT "tipos_dispositivo_organismo_evidencia_tipo_dispositivo_id_fkey" FOREIGN KEY ("tipo_dispositivo_id") REFERENCES "tipos_dispositivo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipos_dispositivo_organismo_evidencia" ADD CONSTRAINT "tipos_dispositivo_organismo_evidencia_evidencia_id_fkey" FOREIGN KEY ("evidencia_id") REFERENCES "organismos_evidencia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspeccion_evidencia" ADD CONSTRAINT "inspeccion_evidencia_inspeccion_id_fkey" FOREIGN KEY ("inspeccion_id") REFERENCES "inspecciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspeccion_evidencia" ADD CONSTRAINT "inspeccion_evidencia_organismo_evidencia_id_fkey" FOREIGN KEY ("organismo_evidencia_id") REFERENCES "organismos_evidencia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
