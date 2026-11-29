-- CreateTable
CREATE TABLE "tipos_dispositivo_acciones" (
    "id" SERIAL NOT NULL,
    "tipo_dispositivo_id" INTEGER NOT NULL,
    "accion_id" INTEGER NOT NULL,

    CONSTRAINT "tipos_dispositivo_acciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tipos_dispositivo_cambios" (
    "id" SERIAL NOT NULL,
    "tipo_dispositivo_id" INTEGER NOT NULL,
    "cambio_id" INTEGER NOT NULL,

    CONSTRAINT "tipos_dispositivo_cambios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tipos_dispositivo_condiciones" (
    "id" SERIAL NOT NULL,
    "tipo_dispositivo_id" INTEGER NOT NULL,
    "condicion_id" INTEGER NOT NULL,

    CONSTRAINT "tipos_dispositivo_condiciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tipos_dispositivo_acciones_correctivas" (
    "id" SERIAL NOT NULL,
    "tipo_dispositivo_id" INTEGER NOT NULL,
    "correctiva_id" INTEGER NOT NULL,

    CONSTRAINT "tipos_dispositivo_acciones_correctivas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tipos_dispositivo_acciones_tipo_dispositivo_id_idx" ON "tipos_dispositivo_acciones"("tipo_dispositivo_id");

-- CreateIndex
CREATE INDEX "tipos_dispositivo_acciones_accion_id_idx" ON "tipos_dispositivo_acciones"("accion_id");

-- CreateIndex
CREATE INDEX "tipos_dispositivo_cambios_tipo_dispositivo_id_idx" ON "tipos_dispositivo_cambios"("tipo_dispositivo_id");

-- CreateIndex
CREATE INDEX "tipos_dispositivo_cambios_cambio_id_idx" ON "tipos_dispositivo_cambios"("cambio_id");

-- CreateIndex
CREATE INDEX "tipos_dispositivo_condiciones_tipo_dispositivo_id_idx" ON "tipos_dispositivo_condiciones"("tipo_dispositivo_id");

-- CreateIndex
CREATE INDEX "tipos_dispositivo_condiciones_condicion_id_idx" ON "tipos_dispositivo_condiciones"("condicion_id");

-- CreateIndex
CREATE INDEX "tipos_dispositivo_acciones_correctivas_tipo_dispositivo_id_idx" ON "tipos_dispositivo_acciones_correctivas"("tipo_dispositivo_id");

-- CreateIndex
CREATE INDEX "tipos_dispositivo_acciones_correctivas_correctiva_id_idx" ON "tipos_dispositivo_acciones_correctivas"("correctiva_id");

-- AddForeignKey
ALTER TABLE "tipos_dispositivo_acciones" ADD CONSTRAINT "tipos_dispositivo_acciones_tipo_dispositivo_id_fkey" FOREIGN KEY ("tipo_dispositivo_id") REFERENCES "tipos_dispositivo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipos_dispositivo_acciones" ADD CONSTRAINT "tipos_dispositivo_acciones_accion_id_fkey" FOREIGN KEY ("accion_id") REFERENCES "acciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipos_dispositivo_cambios" ADD CONSTRAINT "tipos_dispositivo_cambios_tipo_dispositivo_id_fkey" FOREIGN KEY ("tipo_dispositivo_id") REFERENCES "tipos_dispositivo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipos_dispositivo_cambios" ADD CONSTRAINT "tipos_dispositivo_cambios_cambio_id_fkey" FOREIGN KEY ("cambio_id") REFERENCES "cambios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipos_dispositivo_condiciones" ADD CONSTRAINT "tipos_dispositivo_condiciones_tipo_dispositivo_id_fkey" FOREIGN KEY ("tipo_dispositivo_id") REFERENCES "tipos_dispositivo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipos_dispositivo_condiciones" ADD CONSTRAINT "tipos_dispositivo_condiciones_condicion_id_fkey" FOREIGN KEY ("condicion_id") REFERENCES "condiciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipos_dispositivo_acciones_correctivas" ADD CONSTRAINT "tipos_dispositivo_acciones_correctivas_tipo_dispositivo_id_fkey" FOREIGN KEY ("tipo_dispositivo_id") REFERENCES "tipos_dispositivo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipos_dispositivo_acciones_correctivas" ADD CONSTRAINT "tipos_dispositivo_acciones_correctivas_correctiva_id_fkey" FOREIGN KEY ("correctiva_id") REFERENCES "acciones_correctivas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
