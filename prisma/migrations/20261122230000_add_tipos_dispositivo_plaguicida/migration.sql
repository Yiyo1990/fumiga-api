-- CreateTable
CREATE TABLE "tipos_dispositivo_plaguicida" (
    "id" SERIAL NOT NULL,
    "tipo_dispositivo_id" INTEGER NOT NULL,
    "plaguicida_id" INTEGER NOT NULL,

    CONSTRAINT "tipos_dispositivo_plaguicida_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tipos_dispositivo_plaguicida_plaguicida_id_idx" ON "tipos_dispositivo_plaguicida"("plaguicida_id");

-- CreateIndex
CREATE UNIQUE INDEX "tipos_dispositivo_plaguicida_tipo_dispositivo_id_plaguicida_key" ON "tipos_dispositivo_plaguicida"("tipo_dispositivo_id", "plaguicida_id");

-- AddForeignKey
ALTER TABLE "tipos_dispositivo_plaguicida" ADD CONSTRAINT "tipos_dispositivo_plaguicida_tipo_dispositivo_id_fkey" FOREIGN KEY ("tipo_dispositivo_id") REFERENCES "tipos_dispositivo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipos_dispositivo_plaguicida" ADD CONSTRAINT "tipos_dispositivo_plaguicida_plaguicida_id_fkey" FOREIGN KEY ("plaguicida_id") REFERENCES "productos_plaguicidas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
