-- CreateTable
CREATE TABLE "tipos_dispositivo_organismo" (
    "id" SERIAL NOT NULL,
    "tipo_dispositivo_id" INTEGER NOT NULL,
    "organismo_id" INTEGER NOT NULL,

    CONSTRAINT "tipos_dispositivo_organismo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tipos_dispositivo_organismo_tipo_dispositivo_id_idx" ON "tipos_dispositivo_organismo"("tipo_dispositivo_id");

-- CreateIndex
CREATE INDEX "tipos_dispositivo_organismo_organismo_id_idx" ON "tipos_dispositivo_organismo"("organismo_id");

-- AddForeignKey
ALTER TABLE "tipos_dispositivo_organismo" ADD CONSTRAINT "tipos_dispositivo_organismo_tipo_dispositivo_id_fkey" FOREIGN KEY ("tipo_dispositivo_id") REFERENCES "tipos_dispositivo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipos_dispositivo_organismo" ADD CONSTRAINT "tipos_dispositivo_organismo_organismo_id_fkey" FOREIGN KEY ("organismo_id") REFERENCES "organismos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
