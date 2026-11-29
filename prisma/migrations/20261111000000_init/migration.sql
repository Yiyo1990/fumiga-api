-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "roles" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarios" (
    "id" SERIAL NOT NULL,
    "rol_id" INTEGER NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clientes" (
    "id" SERIAL NOT NULL,
    "razon_social" TEXT NOT NULL,
    "nombre_comercial" TEXT NOT NULL,
    "rfc" TEXT NOT NULL,
    "telefono" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "instalaciones" (
    "id" SERIAL NOT NULL,
    "cliente_id" INTEGER NOT NULL,
    "nombre" TEXT NOT NULL,
    "direccion" TEXT NOT NULL,
    "contacto_nombre" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "instalaciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tipos_dispositivo" (
    "id" SERIAL NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "tipos_dispositivo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dispositivos" (
    "id" SERIAL NOT NULL,
    "instalacion_id" INTEGER NOT NULL,
    "tipo_id" INTEGER NOT NULL,
    "codigo" TEXT NOT NULL,
    "qr_token" TEXT NOT NULL,
    "ubicacion" TEXT NOT NULL,
    "estado" TEXT NOT NULL,
    "fecha_instalacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dispositivos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "servicios" (
    "id" SERIAL NOT NULL,
    "instalacion_id" INTEGER NOT NULL,
    "tecnico_id" INTEGER NOT NULL,
    "folio" TEXT NOT NULL,
    "estado" TEXT NOT NULL,
    "inicio" TIMESTAMP(3) NOT NULL,
    "fin" TIMESTAMP(3),
    "observaciones" TEXT,

    CONSTRAINT "servicios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "servicio_dispositivos" (
    "id" SERIAL NOT NULL,
    "servicio_id" INTEGER NOT NULL,
    "dispositivo_id" INTEGER NOT NULL,
    "estado" TEXT NOT NULL,
    "motivo_omision" TEXT,

    CONSTRAINT "servicio_dispositivos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspecciones" (
    "id" SERIAL NOT NULL,
    "servicio_id" INTEGER NOT NULL,
    "dispositivo_id" INTEGER NOT NULL,
    "tecnico_id" INTEGER NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,
    "estado" TEXT NOT NULL,
    "observaciones" TEXT,

    CONSTRAINT "inspecciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspeccion_volador" (
    "inspeccion_id" INTEGER NOT NULL,
    "gomas_cambiadas" INTEGER NOT NULL,
    "motivo_cambio" TEXT,

    CONSTRAINT "inspeccion_volador_pkey" PRIMARY KEY ("inspeccion_id")
);

-- CreateTable
CREATE TABLE "inspeccion_exterior" (
    "inspeccion_id" INTEGER NOT NULL,
    "consumo_porcentaje" DECIMAL(5,2) NOT NULL,
    "tipo_actividad" TEXT NOT NULL,

    CONSTRAINT "inspeccion_exterior_pkey" PRIMARY KEY ("inspeccion_id")
);

-- CreateTable
CREATE TABLE "dispositivo_movimientos" (
    "id" SERIAL NOT NULL,
    "dispositivo_id" INTEGER NOT NULL,
    "instalacion_id" INTEGER NOT NULL,
    "ubicacion" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dispositivo_movimientos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organismos" (
    "id" SERIAL NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "organismos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspeccion_organismos" (
    "id" SERIAL NOT NULL,
    "inspeccion_id" INTEGER NOT NULL,
    "organismo_id" INTEGER NOT NULL,
    "cantidad" INTEGER NOT NULL,

    CONSTRAINT "inspeccion_organismos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "acciones" (
    "id" SERIAL NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "acciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspeccion_acciones" (
    "id" SERIAL NOT NULL,
    "inspeccion_id" INTEGER NOT NULL,
    "accion_id" INTEGER NOT NULL,

    CONSTRAINT "inspeccion_acciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "condiciones" (
    "id" SERIAL NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "condiciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspeccion_condiciones" (
    "id" SERIAL NOT NULL,
    "inspeccion_id" INTEGER NOT NULL,
    "condicion_id" INTEGER NOT NULL,

    CONSTRAINT "inspeccion_condiciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "acciones_correctivas" (
    "id" SERIAL NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "acciones_correctivas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspeccion_correctivas" (
    "id" SERIAL NOT NULL,
    "inspeccion_id" INTEGER NOT NULL,
    "correctiva_id" INTEGER NOT NULL,

    CONSTRAINT "inspeccion_correctivas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "productos_plaguicidas" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "registro_sanitario" TEXT NOT NULL,
    "unidad" TEXT NOT NULL,

    CONSTRAINT "productos_plaguicidas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aplicaciones_producto" (
    "id" SERIAL NOT NULL,
    "inspeccion_id" INTEGER NOT NULL,
    "producto_id" INTEGER NOT NULL,
    "cantidad" DECIMAL(12,3) NOT NULL,
    "metodo" TEXT NOT NULL,
    "dosis" TEXT NOT NULL,
    "ubicacion" TEXT NOT NULL,

    CONSTRAINT "aplicaciones_producto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "firmas" (
    "id" SERIAL NOT NULL,
    "servicio_id" INTEGER NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "tipo_firmante" TEXT NOT NULL,
    "nombre_firmante" TEXT NOT NULL,
    "archivo_url" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "firmas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reportes" (
    "id" SERIAL NOT NULL,
    "servicio_id" INTEGER NOT NULL,
    "tipo_id" INTEGER NOT NULL,
    "folio" TEXT NOT NULL,
    "archivo_url" TEXT NOT NULL,
    "generado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reportes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reporte_versiones" (
    "id" SERIAL NOT NULL,
    "reporte_id" INTEGER NOT NULL,
    "version" INTEGER NOT NULL,
    "archivo_url" TEXT NOT NULL,
    "generado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reporte_versiones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "servicio_tecnicos" (
    "id" SERIAL NOT NULL,
    "servicio_id" INTEGER NOT NULL,
    "usuario_id" INTEGER NOT NULL,

    CONSTRAINT "servicio_tecnicos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auditoria_eventos" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "entidad" TEXT NOT NULL,
    "entidad_id" INTEGER NOT NULL,
    "accion" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "auditoria_eventos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_nombre_key" ON "roles"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE INDEX "usuarios_rol_id_idx" ON "usuarios"("rol_id");

-- CreateIndex
CREATE INDEX "instalaciones_cliente_id_idx" ON "instalaciones"("cliente_id");

-- CreateIndex
CREATE UNIQUE INDEX "tipos_dispositivo_codigo_key" ON "tipos_dispositivo"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "dispositivos_codigo_key" ON "dispositivos"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "dispositivos_qr_token_key" ON "dispositivos"("qr_token");

-- CreateIndex
CREATE INDEX "dispositivos_instalacion_id_idx" ON "dispositivos"("instalacion_id");

-- CreateIndex
CREATE INDEX "dispositivos_tipo_id_idx" ON "dispositivos"("tipo_id");

-- CreateIndex
CREATE UNIQUE INDEX "servicios_folio_key" ON "servicios"("folio");

-- CreateIndex
CREATE INDEX "servicios_instalacion_id_idx" ON "servicios"("instalacion_id");

-- CreateIndex
CREATE INDEX "servicios_tecnico_id_idx" ON "servicios"("tecnico_id");

-- CreateIndex
CREATE INDEX "servicio_dispositivos_servicio_id_idx" ON "servicio_dispositivos"("servicio_id");

-- CreateIndex
CREATE INDEX "servicio_dispositivos_dispositivo_id_idx" ON "servicio_dispositivos"("dispositivo_id");

-- CreateIndex
CREATE INDEX "inspecciones_servicio_id_idx" ON "inspecciones"("servicio_id");

-- CreateIndex
CREATE INDEX "inspecciones_dispositivo_id_idx" ON "inspecciones"("dispositivo_id");

-- CreateIndex
CREATE INDEX "inspecciones_tecnico_id_idx" ON "inspecciones"("tecnico_id");

-- CreateIndex
CREATE INDEX "dispositivo_movimientos_dispositivo_id_idx" ON "dispositivo_movimientos"("dispositivo_id");

-- CreateIndex
CREATE INDEX "dispositivo_movimientos_instalacion_id_idx" ON "dispositivo_movimientos"("instalacion_id");

-- CreateIndex
CREATE INDEX "inspeccion_organismos_inspeccion_id_idx" ON "inspeccion_organismos"("inspeccion_id");

-- CreateIndex
CREATE INDEX "inspeccion_organismos_organismo_id_idx" ON "inspeccion_organismos"("organismo_id");

-- CreateIndex
CREATE INDEX "inspeccion_acciones_inspeccion_id_idx" ON "inspeccion_acciones"("inspeccion_id");

-- CreateIndex
CREATE INDEX "inspeccion_acciones_accion_id_idx" ON "inspeccion_acciones"("accion_id");

-- CreateIndex
CREATE INDEX "inspeccion_condiciones_inspeccion_id_idx" ON "inspeccion_condiciones"("inspeccion_id");

-- CreateIndex
CREATE INDEX "inspeccion_condiciones_condicion_id_idx" ON "inspeccion_condiciones"("condicion_id");

-- CreateIndex
CREATE INDEX "inspeccion_correctivas_inspeccion_id_idx" ON "inspeccion_correctivas"("inspeccion_id");

-- CreateIndex
CREATE INDEX "inspeccion_correctivas_correctiva_id_idx" ON "inspeccion_correctivas"("correctiva_id");

-- CreateIndex
CREATE INDEX "aplicaciones_producto_inspeccion_id_idx" ON "aplicaciones_producto"("inspeccion_id");

-- CreateIndex
CREATE INDEX "aplicaciones_producto_producto_id_idx" ON "aplicaciones_producto"("producto_id");

-- CreateIndex
CREATE INDEX "firmas_servicio_id_idx" ON "firmas"("servicio_id");

-- CreateIndex
CREATE INDEX "firmas_usuario_id_idx" ON "firmas"("usuario_id");

-- CreateIndex
CREATE INDEX "reportes_servicio_id_idx" ON "reportes"("servicio_id");

-- CreateIndex
CREATE INDEX "reporte_versiones_reporte_id_idx" ON "reporte_versiones"("reporte_id");

-- CreateIndex
CREATE INDEX "servicio_tecnicos_servicio_id_idx" ON "servicio_tecnicos"("servicio_id");

-- CreateIndex
CREATE INDEX "servicio_tecnicos_usuario_id_idx" ON "servicio_tecnicos"("usuario_id");

-- CreateIndex
CREATE INDEX "auditoria_eventos_usuario_id_idx" ON "auditoria_eventos"("usuario_id");

-- CreateIndex
CREATE INDEX "auditoria_eventos_entidad_entidad_id_idx" ON "auditoria_eventos"("entidad", "entidad_id");

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_rol_id_fkey" FOREIGN KEY ("rol_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "instalaciones" ADD CONSTRAINT "instalaciones_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispositivos" ADD CONSTRAINT "dispositivos_instalacion_id_fkey" FOREIGN KEY ("instalacion_id") REFERENCES "instalaciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispositivos" ADD CONSTRAINT "dispositivos_tipo_id_fkey" FOREIGN KEY ("tipo_id") REFERENCES "tipos_dispositivo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "servicios" ADD CONSTRAINT "servicios_instalacion_id_fkey" FOREIGN KEY ("instalacion_id") REFERENCES "instalaciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "servicios" ADD CONSTRAINT "servicios_tecnico_id_fkey" FOREIGN KEY ("tecnico_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "servicio_dispositivos" ADD CONSTRAINT "servicio_dispositivos_servicio_id_fkey" FOREIGN KEY ("servicio_id") REFERENCES "servicios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "servicio_dispositivos" ADD CONSTRAINT "servicio_dispositivos_dispositivo_id_fkey" FOREIGN KEY ("dispositivo_id") REFERENCES "dispositivos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspecciones" ADD CONSTRAINT "inspecciones_servicio_id_fkey" FOREIGN KEY ("servicio_id") REFERENCES "servicios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspecciones" ADD CONSTRAINT "inspecciones_dispositivo_id_fkey" FOREIGN KEY ("dispositivo_id") REFERENCES "dispositivos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspecciones" ADD CONSTRAINT "inspecciones_tecnico_id_fkey" FOREIGN KEY ("tecnico_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspeccion_volador" ADD CONSTRAINT "inspeccion_volador_inspeccion_id_fkey" FOREIGN KEY ("inspeccion_id") REFERENCES "inspecciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspeccion_exterior" ADD CONSTRAINT "inspeccion_exterior_inspeccion_id_fkey" FOREIGN KEY ("inspeccion_id") REFERENCES "inspecciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispositivo_movimientos" ADD CONSTRAINT "dispositivo_movimientos_dispositivo_id_fkey" FOREIGN KEY ("dispositivo_id") REFERENCES "dispositivos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispositivo_movimientos" ADD CONSTRAINT "dispositivo_movimientos_instalacion_id_fkey" FOREIGN KEY ("instalacion_id") REFERENCES "instalaciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspeccion_organismos" ADD CONSTRAINT "inspeccion_organismos_inspeccion_id_fkey" FOREIGN KEY ("inspeccion_id") REFERENCES "inspecciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspeccion_organismos" ADD CONSTRAINT "inspeccion_organismos_organismo_id_fkey" FOREIGN KEY ("organismo_id") REFERENCES "organismos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspeccion_acciones" ADD CONSTRAINT "inspeccion_acciones_inspeccion_id_fkey" FOREIGN KEY ("inspeccion_id") REFERENCES "inspecciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspeccion_acciones" ADD CONSTRAINT "inspeccion_acciones_accion_id_fkey" FOREIGN KEY ("accion_id") REFERENCES "acciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspeccion_condiciones" ADD CONSTRAINT "inspeccion_condiciones_inspeccion_id_fkey" FOREIGN KEY ("inspeccion_id") REFERENCES "inspecciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspeccion_condiciones" ADD CONSTRAINT "inspeccion_condiciones_condicion_id_fkey" FOREIGN KEY ("condicion_id") REFERENCES "condiciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspeccion_correctivas" ADD CONSTRAINT "inspeccion_correctivas_inspeccion_id_fkey" FOREIGN KEY ("inspeccion_id") REFERENCES "inspecciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspeccion_correctivas" ADD CONSTRAINT "inspeccion_correctivas_correctiva_id_fkey" FOREIGN KEY ("correctiva_id") REFERENCES "acciones_correctivas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aplicaciones_producto" ADD CONSTRAINT "aplicaciones_producto_inspeccion_id_fkey" FOREIGN KEY ("inspeccion_id") REFERENCES "inspecciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aplicaciones_producto" ADD CONSTRAINT "aplicaciones_producto_producto_id_fkey" FOREIGN KEY ("producto_id") REFERENCES "productos_plaguicidas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "firmas" ADD CONSTRAINT "firmas_servicio_id_fkey" FOREIGN KEY ("servicio_id") REFERENCES "servicios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "firmas" ADD CONSTRAINT "firmas_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reportes" ADD CONSTRAINT "reportes_servicio_id_fkey" FOREIGN KEY ("servicio_id") REFERENCES "servicios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reporte_versiones" ADD CONSTRAINT "reporte_versiones_reporte_id_fkey" FOREIGN KEY ("reporte_id") REFERENCES "reportes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "servicio_tecnicos" ADD CONSTRAINT "servicio_tecnicos_servicio_id_fkey" FOREIGN KEY ("servicio_id") REFERENCES "servicios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "servicio_tecnicos" ADD CONSTRAINT "servicio_tecnicos_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auditoria_eventos" ADD CONSTRAINT "auditoria_eventos_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

