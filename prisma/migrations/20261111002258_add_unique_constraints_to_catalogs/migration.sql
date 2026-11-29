/*
  Warnings:

  - A unique constraint covering the columns `[codigo]` on the table `acciones` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[codigo]` on the table `acciones_correctivas` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[codigo]` on the table `condiciones` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[codigo]` on the table `organismos` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "acciones_codigo_key" ON "acciones"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "acciones_correctivas_codigo_key" ON "acciones_correctivas"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "condiciones_codigo_key" ON "condiciones"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "organismos_codigo_key" ON "organismos"("codigo");
