import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { PrismaClient } from '@prisma/client';
import {
  assertPasswordPolicy,
  hashPassword as hashPasswordArgon,
} from '../src/auth/password.js';

if (existsSync('.env')) {
  loadEnvFile('.env');
}

const prisma = new PrismaClient();

const ROLES = ['ADMIN', 'TECNICO', 'SUPERVISOR'] as const;

const TIPOS_DISPOSITIVO = [
  { codigo: 'INT_VOL', nombre: 'Interior Volador' },
  { codigo: 'INT_ROE', nombre: 'Interior Roedor' },
  { codigo: 'EXT_ROE', nombre: 'Exterior Roedor' },
] as const;

const FAMILIAS_ORGANISMO = [
  'DIPTEROS',
  'COLEOPTEROS',
  'LEPIDOPTEROS',
  'ROEDORES',
  'VARIOS',
] as const;

const ORGANISMOS = [
  { codigo: 'MD', nombre: 'Mosca doméstica', familia: 'DIPTEROS' },
  { codigo: 'MM', nombre: 'Mosca metálica', familia: 'DIPTEROS' },
  { codigo: 'MF', nombre: 'Mosca de la fruta', familia: 'DIPTEROS' },
  { codigo: 'MO', nombre: 'Mosquito', familia: 'DIPTEROS' },
  { codigo: 'OT', nombre: 'Otro', familia: 'DIPTEROS' },
  { codigo: 'LS', nombre: 'Lasioderma serricome', familia: 'COLEOPTEROS' },
  { codigo: 'TR', nombre: 'Tribollum castaneum', familia: 'COLEOPTEROS' },
  { codigo: 'TC', nombre: 'Tribollum confusum', familia: 'COLEOPTEROS' },
  { codigo: 'OS', nombre: 'Oryzaephilus spp', familia: 'COLEOPTEROS' },
  { codigo: 'OC', nombre: 'Otro coleoptero', familia: 'COLEOPTEROS' },
  { codigo: 'ML', nombre: 'Mus musculus Linnaeus', familia: 'ROEDORES' },
  { codigo: 'RN', nombre: 'Rattus norvegicus', familia: 'ROEDORES' },
  { codigo: 'RT', nombre: 'Rattus rattus', familia: 'ROEDORES' },
  { codigo: 'PD', nombre: 'Passer domesticus', familia: 'ROEDORES' },
  { codigo: 'TJ', nombre: 'Tijerilla', familia: 'VARIOS' },
  { codigo: 'HR', nombre: 'Hormiga', familia: 'VARIOS' },
  { codigo: 'GR', nombre: 'Grillo', familia: 'VARIOS' },
  { codigo: 'AR', nombre: 'Araña', familia: 'VARIOS' },
  { codigo: 'BG', nombre: 'Blattellla germanica', familia: 'VARIOS' },
  { codigo: 'PA', nombre: 'Periplaneta americana', familia: 'VARIOS'},
  { codigo: 'LG', nombre: 'Lagartija', familia: 'VARIOS'},
  { codigo: 'AL', nombre: 'Alacran', familia: 'VARIOS' },
  { codigo: 'OT', nombre: 'Otro', familia: 'VARIOS' },
  { codigo: 'PI', nombre: 'Piodia interpunctella', familia: 'LEPIDOPTEROS' },
  { codigo: 'SC', nombre: 'Sitotroga cerealella', familia: 'LEPIDOPTEROS' },
  { codigo: 'PC', nombre: 'Palomilla comun', familia: 'LEPIDOPTEROS' },
  { codigo: 'OL', nombre: 'Otro lepidoptiro', familia: 'LEPIDOPTEROS' },
] as const;

const TIPOS_DISPOSITIVO_ORGANISMOS = [
  {
    tipo: 'INT_VOL',
    organismos: [
      { codigo: 'MD', familia: 'DIPTEROS' },
      { codigo: 'MM', familia: 'DIPTEROS' },
      { codigo: 'MF', familia: 'DIPTEROS' },
      { codigo: 'MO', familia: 'DIPTEROS' },
      { codigo: 'OT', familia: 'DIPTEROS' },
      { codigo: 'LS', familia: 'COLEOPTEROS' },
      { codigo: 'TR', familia: 'COLEOPTEROS' },
      { codigo: 'TC', familia: 'COLEOPTEROS' },
      { codigo: 'OS', familia: 'COLEOPTEROS' },
      { codigo: 'OC', familia: 'COLEOPTEROS' },
      { codigo: 'PI', familia: 'LEPIDOPTEROS' },
      { codigo: 'SC', familia: 'LEPIDOPTEROS' },
      { codigo: 'PC', familia: 'LEPIDOPTEROS' },
      { codigo: 'OL', familia: 'LEPIDOPTEROS' },
    ],
  },
  {
    tipo: 'INT_ROE',
    organismos: [
      { codigo: 'ML', familia: 'ROEDORES' },
      { codigo: 'RN', familia: 'ROEDORES' },
      { codigo: 'RT', familia: 'ROEDORES' },
      { codigo: 'PD', familia: 'ROEDORES' },
      { codigo: 'TJ', familia: 'VARIOS' },
      { codigo: 'HR', familia: 'VARIOS' },
      { codigo: 'GR', familia: 'VARIOS' },
      { codigo: 'AR', familia: 'VARIOS' },
      { codigo: 'BG', familia: 'VARIOS' },
      { codigo: 'PA', familia: 'VARIOS' },
      { codigo: 'LG', familia: 'VARIOS' },
      { codigo: 'AL', familia: 'VARIOS' },
      { codigo: 'OT', familia: 'VARIOS' },
    ],
  },
  {
    tipo: 'EXT_ROE',
    organismos: [
      { codigo: 'ML', familia: 'ROEDORES' },
      { codigo: 'RN', familia: 'ROEDORES' },
      { codigo: 'RT', familia: 'ROEDORES' },
      { codigo: 'PD', familia: 'ROEDORES' },
      { codigo: 'OT', familia: 'VARIOS' },
    ],
  },
] as const;

const ACCIONES = [
  { codigo: 'CG', nombre: 'Cambio de goma' },
  { codigo: 'LD', nombre: 'Limpieza de dispositivo' },
  { codigo: 'DR', nombre: 'Dispositivo reemplazado' },
  { codigo: 'CC', nombre: 'Cambio de cebo' },
  { codigo: 'CA', nombre: 'Cebo adicional' },
  { codigo: 'CD', nombre: 'Cebo deshidratado' },
] as const;

const TIPOS_DISPOSITIVO_ACCIONES = [
  { tipo: 'INT_VOL', acciones: ['CG', 'LD', 'DR', 'CD'] },
  { tipo: 'INT_ROE', acciones: ['CG', 'LD', 'DR'] },
  { tipo: 'EXT_ROE', acciones: ['CC', 'CG', 'LD', 'CA'] },
] as const;

const CONDICIONES = [
  { codigo: 'BU', nombre: 'Buena' },
  { codigo: 'OB', nombre: 'Obstruida' },
  { codigo: 'DA', nombre: 'Dañada o destruida' },
  { codigo: 'GF', nombre: 'Golpeada, funciona' },
  { codigo: 'NE', nombre: 'No encontrado' },
] as const;

const TIPOS_DISPOSITIVO_CONDICIONES = [
  { tipo: 'INT_VOL', condiciones: ['BU', 'OB', 'DA', 'GF', 'NE'] },
  { tipo: 'INT_ROE', condiciones: ['BU', 'OB', 'DA', 'GF', 'NE'] },
  { tipo: 'EXT_ROE', condiciones: ['BU', 'OB', 'DA', 'NE'] },
] as const;

const CAMBIOS = [
  { codigo: 'C/GS', nombre: 'Cebo o goma sucia' },
  { codigo: 'C/GH', nombre: 'Cebo o goma humeda' },
  { codigo: 'C/GA', nombre: 'Cebo o goma con actividad' },
  { codigo: 'CD', nombre: 'Cebo deshidratado' },
  { codigo: 'GS', nombre: 'Goma sucia' },
  { codigo: 'GH', nombre: 'Goma humeda' },
  { codigo: 'GA', nombre: 'Goma con actividad' },
  { codigo: 'PD', nombre: 'Por daño' },
] as const;

const TIPOS_DISPOSITIVO_CAMBIOS = [
  { tipo: 'INT_VOL', cambios: ['GS', 'GH', 'GA', 'PD'] },
  { tipo: 'INT_ROE', cambios: ['GS', 'GH', 'GA', 'PD'] },
  { tipo: 'EXT_ROE', cambios: ['C/GS', 'C/GH', 'C/GA', 'CD'] },
] as const;

const ACCIONES_CORRECTIVAS = [
  { codigo: 'RD', nombre: 'Requiere dispositivo' },
  { codigo: 'DA', nombre: 'Desobstruir área' },
  { codigo: 'LA', nombre: 'Limpieza de área' },
  { codigo: 'CA', nombre: 'Cerrar accesos' },
  { codigo: 'TH', nombre: 'Tapar hueco' },
  { codigo: 'SE', nombre: 'Sellar' },
  { codigo: 'CM', nombre: 'Corte de maleza' },
] as const;

const TIPOS_DISPOSITIVO_ACCIONES_CORRECTIVAS = [
  { tipo: 'INT_VOL', correctivas: ['RD', 'DA', 'LA', 'CA', 'TH'] },
  { tipo: 'INT_ROE', correctivas: ['RD', 'DA', 'LA', 'SE', 'TH'] },
  { tipo: 'EXT_ROE', correctivas: ['RD', 'DA', 'LA', 'CM', 'TH'] },
] as const;

const ORGANISMOS_EVIDENCIA = [
  { codigo: 'CR', nombre: 'Consumo por roedor' },
  { codigo: 'CI', nombre: 'Consumo por insecto' },
] as const;

const TIPOS_DISPOSITIVO_ORGANISMOS_EVIDENCIA = [
  { tipo: 'EXT_ROE', evidencias: ['CR', 'CI'] },
] as const;

type Catalogo = {
  codigo: string;
  nombre: string;
};

type ResultadoCatalogo = {
  creados: number;
  actualizados: number;
};

function hashPassword(plain: string): Promise<string> {
  return hashPasswordArgon(plain);
}

function resumen(resultado: ResultadoCatalogo): string {
  return `${resultado.creados} creados, ${resultado.actualizados} actualizados`;
}

async function seedRoles(): Promise<void> {
  const resultado: ResultadoCatalogo = { creados: 0, actualizados: 0 };

  for (const nombre of ROLES) {
    const existente = await prisma.rol.findUnique({ where: { nombre } });
    if (existente) {
      continue;
    }

    await prisma.rol.create({ data: { nombre } });
    resultado.creados += 1;
  }

  console.log(`✓ Roles procesados (${resumen(resultado)})`);
}

async function seedTiposDispositivo(): Promise<void> {
  const resultado: ResultadoCatalogo = { creados: 0, actualizados: 0 };

  for (const tipo of TIPOS_DISPOSITIVO) {
    const existente = await prisma.tipoDispositivo.findUnique({
      where: { codigo: tipo.codigo },
    });

    if (!existente) {
      await prisma.tipoDispositivo.create({ data: { ...tipo } });
      resultado.creados += 1;
      continue;
    }

    if (existente.nombre !== tipo.nombre) {
      await prisma.tipoDispositivo.update({
        where: { id: existente.id },
        data: { nombre: tipo.nombre },
      });
      resultado.actualizados += 1;
    }
  }

  console.log(`✓ Tipos de dispositivo procesados (${resumen(resultado)})`);
}

async function seedCatalogoPorCodigo(
  etiqueta: string,
  items: readonly Catalogo[],
  buscar: (codigo: string) => Promise<{ id: number; nombre: string } | null>,
  crear: (item: Catalogo) => Promise<void>,
  actualizar: (id: number, nombre: string) => Promise<void>,
): Promise<void> {
  const resultado: ResultadoCatalogo = { creados: 0, actualizados: 0 };

  for (const item of items) {
    const existente = await buscar(item.codigo);

    if (!existente) {
      await crear(item);
      resultado.creados += 1;
      continue;
    }

    if (existente.nombre !== item.nombre) {
      await actualizar(existente.id, item.nombre);
      resultado.actualizados += 1;
    }
  }

  console.log(`✓ ${etiqueta} (${resumen(resultado)})`);
}

async function seedFamiliasOrganismo(): Promise<void> {
  const resultado: ResultadoCatalogo = { creados: 0, actualizados: 0 };

  for (const nombre of FAMILIAS_ORGANISMO) {
    const existente = await prisma.organismoFamilia.findFirst({
      where: { nombre },
      orderBy: { id: 'asc' },
      select: { id: true },
    });

    if (existente) {
      continue;
    }

    await prisma.organismoFamilia.create({ data: { nombre } });
    resultado.creados += 1;
  }

  console.log(`✓ Familias de organismo procesadas (${resumen(resultado)})`);
}

async function seedOrganismos(): Promise<void> {
  const resultado: ResultadoCatalogo = { creados: 0, actualizados: 0 };
  const familias = new Map<string, number>();

  for (const item of ORGANISMOS) {
    const familiaNombre = item.familia;
    let organismoFamId = familias.get(familiaNombre);

    if (organismoFamId === undefined) {
      const familia = await prisma.organismoFamilia.findFirst({
        where: { nombre: familiaNombre },
        orderBy: { id: 'asc' },
        select: { id: true },
      });
      if (!familia) {
        throw new Error(`No existe la familia de organismo ${familiaNombre}`);
      }
      organismoFamId = familia.id;
      familias.set(familiaNombre, organismoFamId);
    }

    const existente = await prisma.organismo.findFirst({
      where: { codigo: item.codigo, organismoFamId },
      orderBy: { id: 'asc' },
      select: { id: true, nombre: true },
    });

    if (!existente) {
      await prisma.organismo.create({
        data: {
          codigo: item.codigo,
          nombre: item.nombre,
          organismoFamId,
        },
      });
      resultado.creados += 1;
      continue;
    }

    if (existente.nombre !== item.nombre) {
      await prisma.organismo.update({
        where: { id: existente.id },
        data: { nombre: item.nombre },
      });
      resultado.actualizados += 1;
    }
  }

  console.log(`✓ Organismos procesados (${resumen(resultado)})`);
}

async function seedTiposDispositivoOrganismo(): Promise<void> {
  const resultado: ResultadoCatalogo = { creados: 0, actualizados: 0 };
  const faltantes: string[] = [];

  for (const grupo of TIPOS_DISPOSITIVO_ORGANISMOS) {
    const tipo = await prisma.tipoDispositivo.findUnique({
      where: { codigo: grupo.tipo },
      select: { id: true },
    });
    if (!tipo) {
      throw new Error(`No existe el tipo de dispositivo ${grupo.tipo}`);
    }

    for (const item of grupo.organismos) {
      const familia = 'familia' in item ? item.familia : undefined;
      const coincidencias = await prisma.organismo.findMany({
        where: {
          codigo: item.codigo,
          ...(familia ? { familia: { nombre: familia } } : {}),
        },
        orderBy: { id: 'asc' },
        select: { id: true },
      });

      if (coincidencias.length === 0) {
        faltantes.push(`${grupo.tipo}/${item.codigo}`);
        continue;
      }

      if (coincidencias.length > 1) {
        throw new Error(
          `El organismo ${item.codigo} está repetido y requiere familia para ${grupo.tipo}`,
        );
      }

      const organismoId = coincidencias[0].id;
      const existente = await prisma.tipoDispositivoOrganismo.findFirst({
        where: { tipoDispositivoId: tipo.id, organismoId },
        select: { id: true },
      });
      if (existente) {
        continue;
      }

      await prisma.tipoDispositivoOrganismo.create({
        data: { tipoDispositivoId: tipo.id, organismoId },
      });
      resultado.creados += 1;
    }
  }

  console.log(
    `✓ Tipos de dispositivo y organismos procesados (${resumen(resultado)})`,
  );

  if (faltantes.length > 0) {
    throw new Error(
      `No existen estos organismos para relacionarlos: ${faltantes.join(', ')}`,
    );
  }
}

async function seedAcciones(): Promise<void> {
  await seedCatalogoPorCodigo(
    'Acciones procesadas',
    ACCIONES,
    (codigo) =>
      prisma.accion.findFirst({
        where: { codigo },
        orderBy: { id: 'asc' },
        select: { id: true, nombre: true },
      }),
    (item) => prisma.accion.create({ data: item }).then(() => undefined),
    (id, nombre) =>
      prisma.accion.update({ where: { id }, data: { nombre } }).then(() => undefined),
  );
}

async function seedTiposDispositivoAccion(): Promise<void> {
  const resultado: ResultadoCatalogo = { creados: 0, actualizados: 0 };
  const faltantes: string[] = [];

  for (const grupo of TIPOS_DISPOSITIVO_ACCIONES) {
    const tipo = await prisma.tipoDispositivo.findUnique({
      where: { codigo: grupo.tipo },
      select: { id: true },
    });
    if (!tipo) {
      throw new Error(`No existe el tipo de dispositivo ${grupo.tipo}`);
    }

    for (const codigo of grupo.acciones) {
      const accion = await prisma.accion.findUnique({
        where: { codigo },
        select: { id: true },
      });
      if (!accion) {
        faltantes.push(`${grupo.tipo}/${codigo}`);
        continue;
      }

      const existente = await prisma.tipoDispositivoAccion.findFirst({
        where: { tipoDispositivoId: tipo.id, accionId: accion.id },
        select: { id: true },
      });
      if (existente) {
        continue;
      }

      await prisma.tipoDispositivoAccion.create({
        data: { tipoDispositivoId: tipo.id, accionId: accion.id },
      });
      resultado.creados += 1;
    }
  }

  console.log(
    `✓ Tipos de dispositivo y acciones procesados (${resumen(resultado)})`,
  );

  if (faltantes.length > 0) {
    throw new Error(
      `No existen estas acciones para relacionarlas: ${faltantes.join(', ')}`,
    );
  }
}

async function seedCondiciones(): Promise<void> {
  await seedCatalogoPorCodigo(
    'Condiciones procesadas',
    CONDICIONES,
    (codigo) =>
      prisma.condicion.findFirst({
        where: { codigo },
        orderBy: { id: 'asc' },
        select: { id: true, nombre: true },
      }),
    (item) => prisma.condicion.create({ data: item }).then(() => undefined),
    (id, nombre) =>
      prisma.condicion
        .update({ where: { id }, data: { nombre } })
        .then(() => undefined),
  );
}

async function seedTiposDispositivoCondicion(): Promise<void> {
  const resultado: ResultadoCatalogo = { creados: 0, actualizados: 0 };
  const faltantes: string[] = [];

  for (const grupo of TIPOS_DISPOSITIVO_CONDICIONES) {
    const tipo = await prisma.tipoDispositivo.findUnique({
      where: { codigo: grupo.tipo },
      select: { id: true },
    });
    if (!tipo) {
      throw new Error(`No existe el tipo de dispositivo ${grupo.tipo}`);
    }

    for (const codigo of grupo.condiciones) {
      const condicion = await prisma.condicion.findUnique({
        where: { codigo },
        select: { id: true },
      });
      if (!condicion) {
        faltantes.push(`${grupo.tipo}/${codigo}`);
        continue;
      }

      const existente = await prisma.tipoDispositivoCondicion.findFirst({
        where: { tipoDispositivoId: tipo.id, condicionId: condicion.id },
        select: { id: true },
      });
      if (existente) {
        continue;
      }

      await prisma.tipoDispositivoCondicion.create({
        data: { tipoDispositivoId: tipo.id, condicionId: condicion.id },
      });
      resultado.creados += 1;
    }
  }

  console.log(
    `✓ Tipos de dispositivo y condiciones procesados (${resumen(resultado)})`,
  );

  if (faltantes.length > 0) {
    throw new Error(
      `No existen estas condiciones para relacionarlas: ${faltantes.join(', ')}`,
    );
  }
}

async function seedCambios(): Promise<void> {
  await seedCatalogoPorCodigo(
    'Cambios procesados',
    CAMBIOS,
    (codigo) =>
      prisma.cambio.findUnique({
        where: { codigo },
        select: { id: true, nombre: true },
      }),
    (item) => prisma.cambio.create({ data: item }).then(() => undefined),
    (id, nombre) =>
      prisma.cambio.update({ where: { id }, data: { nombre } }).then(() => undefined),
  );
}

async function seedTiposDispositivoCambio(): Promise<void> {
  const resultado: ResultadoCatalogo = { creados: 0, actualizados: 0 };
  const faltantes: string[] = [];

  for (const grupo of TIPOS_DISPOSITIVO_CAMBIOS) {
    const tipo = await prisma.tipoDispositivo.findUnique({
      where: { codigo: grupo.tipo },
      select: { id: true },
    });
    if (!tipo) {
      throw new Error(`No existe el tipo de dispositivo ${grupo.tipo}`);
    }

    for (const codigo of grupo.cambios) {
      const cambio = await prisma.cambio.findUnique({
        where: { codigo },
        select: { id: true },
      });
      if (!cambio) {
        faltantes.push(`${grupo.tipo}/${codigo}`);
        continue;
      }

      const existente = await prisma.tipoDispositivoCambio.findFirst({
        where: { tipoDispositivoId: tipo.id, cambioId: cambio.id },
        select: { id: true },
      });
      if (existente) {
        continue;
      }

      await prisma.tipoDispositivoCambio.create({
        data: { tipoDispositivoId: tipo.id, cambioId: cambio.id },
      });
      resultado.creados += 1;
    }
  }

  console.log(
    `✓ Tipos de dispositivo y cambios procesados (${resumen(resultado)})`,
  );

  if (faltantes.length > 0) {
    throw new Error(
      `No existen estos cambios para relacionarlos: ${faltantes.join(', ')}`,
    );
  }
}

async function seedAccionesCorrectivas(): Promise<void> {
  await seedCatalogoPorCodigo(
    'Acciones correctivas procesadas',
    ACCIONES_CORRECTIVAS,
    (codigo) =>
      prisma.accionCorrectiva.findFirst({
        where: { codigo },
        orderBy: { id: 'asc' },
        select: { id: true, nombre: true },
      }),
    (item) =>
      prisma.accionCorrectiva.create({ data: item }).then(() => undefined),
    (id, nombre) =>
      prisma.accionCorrectiva
        .update({ where: { id }, data: { nombre } })
        .then(() => undefined),
  );
}

async function seedTiposDispositivoAccionCorrectiva(): Promise<void> {
  const resultado: ResultadoCatalogo = { creados: 0, actualizados: 0 };
  const faltantes: string[] = [];

  for (const grupo of TIPOS_DISPOSITIVO_ACCIONES_CORRECTIVAS) {
    const tipo = await prisma.tipoDispositivo.findUnique({
      where: { codigo: grupo.tipo },
      select: { id: true },
    });
    if (!tipo) {
      throw new Error(`No existe el tipo de dispositivo ${grupo.tipo}`);
    }

    for (const codigo of grupo.correctivas) {
      const correctiva = await prisma.accionCorrectiva.findUnique({
        where: { codigo },
        select: { id: true },
      });
      if (!correctiva) {
        faltantes.push(`${grupo.tipo}/${codigo}`);
        continue;
      }

      const existente = await prisma.tipoDispositivoAccionCorrectiva.findFirst({
        where: { tipoDispositivoId: tipo.id, correctivaId: correctiva.id },
        select: { id: true },
      });
      if (existente) {
        continue;
      }

      await prisma.tipoDispositivoAccionCorrectiva.create({
        data: { tipoDispositivoId: tipo.id, correctivaId: correctiva.id },
      });
      resultado.creados += 1;
    }
  }

  console.log(
    `✓ Tipos de dispositivo y acciones correctivas procesados (${resumen(resultado)})`,
  );

  if (faltantes.length > 0) {
    throw new Error(
      `No existen estas acciones correctivas para relacionarlas: ${faltantes.join(', ')}`,
    );
  }
}

async function seedOrganismosEvidencia(): Promise<void> {
  const resultado = await prisma.$transaction(async (tx) => {
    const organismos: ResultadoCatalogo = { creados: 0, actualizados: 0 };
    const relaciones: ResultadoCatalogo = { creados: 0, actualizados: 0 };

    for (const item of ORGANISMOS_EVIDENCIA) {
      const existente = await tx.organismoEvidencia.findUnique({
        where: { codigo: item.codigo },
        select: { nombre: true },
      });

      if (existente && existente.nombre !== item.nombre) {
        throw new Error(
          `El organismo de evidencia ${item.codigo} ya existe como "${existente.nombre}" y no coincide con "${item.nombre}"`,
        );
      }

      await tx.organismoEvidencia.upsert({
        where: { codigo: item.codigo },
        create: { codigo: item.codigo, nombre: item.nombre },
        update: {},
      });

      if (!existente) {
        organismos.creados += 1;
      }
    }

    for (const grupo of TIPOS_DISPOSITIVO_ORGANISMOS_EVIDENCIA) {
      const tipo = await tx.tipoDispositivo.findUnique({
        where: { codigo: grupo.tipo },
        select: { id: true },
      });
      if (!tipo) {
        throw new Error(`No existe el tipo de dispositivo ${grupo.tipo}`);
      }

      for (const codigo of grupo.evidencias) {
        const evidencia = await tx.organismoEvidencia.findUnique({
          where: { codigo },
          select: { id: true },
        });
        if (!evidencia) {
          throw new Error(`No existe el organismo de evidencia ${codigo}`);
        }

        const relacion = await tx.tipoDispositivoOrganismoEvidencia.findFirst({
          where: { tipoDispositivoId: tipo.id, evidenciaId: evidencia.id },
          select: { id: true },
        });
        if (relacion) {
          continue;
        }

        await tx.tipoDispositivoOrganismoEvidencia.create({
          data: { tipoDispositivoId: tipo.id, evidenciaId: evidencia.id },
        });
        relaciones.creados += 1;
      }
    }

    return { organismos, relaciones };
  });

  console.log(
    `✓ Organismos de evidencia procesados (${resumen(resultado.organismos)})`,
  );
  console.log(
    `✓ Evidencias por tipo de dispositivo procesadas (${resumen(resultado.relaciones)})`,
  );
}

const PRODUCTOS_PLAGUICIDAS = [
  {
    nombre: 'CONTRAC BLOX',
    registroSanitario: 'RSCO-URB-RODE-511-308-033-0.005',
    unidad: 'mL',
  },
  {
    nombre: 'STORM SECURE',
    registroSanitario: 'RSCO-URB-RODE-506-306-033-0.005',
    unidad: 'mL',
  },
  {
    nombre: 'RODENT CAKE',
    registroSanitario: 'RSCO-DOM-RODE-503-301-033-0.005',
    unidad: 'mL',
  },
] as const;

async function seedProductosPlaguicidas(client: PrismaClient = prisma): Promise<void> {
  console.log('🌱 Productos plaguicidas...');
  let creados = 0;
  let existentes = 0;

  for (const producto of PRODUCTOS_PLAGUICIDAS) {
    const existente = await client.productoPlaguicida.findFirst({
      where: { registroSanitario: producto.registroSanitario },
      select: { nombre: true, unidad: true },
    });

    if (existente) {
      if (existente.nombre !== producto.nombre || existente.unidad !== producto.unidad) {
        throw new Error(
          `El producto ${producto.registroSanitario} ya existe como "${existente.nombre}" (${existente.unidad}) y no coincide con "${producto.nombre}" (${producto.unidad})`,
        );
      }
      existentes += 1;
      console.log(`  · Ya existía: ${producto.nombre}`);
      continue;
    }

    await client.productoPlaguicida.create({
      data: {
        nombre: producto.nombre,
        registroSanitario: producto.registroSanitario,
        unidad: producto.unidad,
      },
    });
    creados += 1;
    console.log(`  · Insertado: ${producto.nombre}`);
  }

  console.log(
    `✓ Productos plaguicidas procesados (${creados} creados, ${existentes} existentes)`,
  );
}

const TIPOS_DISPOSITIVO_PLAGUICIDAS = [
  { tipo: 'EXT_ROE', plaguicida: 'CONTRAC BLOX' },
  { tipo: 'EXT_ROE', plaguicida: 'STORM SECURE' },
  { tipo: 'EXT_ROE', plaguicida: 'RODENT CAKE' },
] as const;

async function seedTiposDispositivoPlaguicida(): Promise<void> {
  const resultado = await prisma.$transaction(async (tx) => {
    const conteo: ResultadoCatalogo = { creados: 0, actualizados: 0 };
    const tipo = await tx.tipoDispositivo.findUnique({
      where: { codigo: 'EXT_ROE' },
      select: { id: true },
    });
    if (!tipo) {
      throw new Error('No existe el tipo de dispositivo EXT_ROE');
    }

    const productos = new Map<string, number>();
    const faltantes: string[] = [];
    for (const nombre of [...new Set(TIPOS_DISPOSITIVO_PLAGUICIDAS.map((item) => item.plaguicida))]) {
      const coincidencias = await tx.productoPlaguicida.findMany({
        where: { nombre },
        orderBy: { id: 'asc' },
        select: { id: true },
      });
      if (coincidencias.length === 0) {
        faltantes.push(nombre);
        continue;
      }
      if (coincidencias.length > 1) {
        throw new Error(`El producto plaguicida "${nombre}" está repetido`);
      }
      productos.set(nombre, coincidencias[0].id);
    }

    if (faltantes.length > 0) {
      throw new Error(
        `No existen estos productos plaguicidas para relacionarlos: ${faltantes.join(', ')}`,
      );
    }

    for (const item of TIPOS_DISPOSITIVO_PLAGUICIDAS) {
      const plaguicidaId = productos.get(item.plaguicida);
      if (plaguicidaId === undefined) {
        throw new Error(`No existe el producto plaguicida ${item.plaguicida}`);
      }

      const where = {
        tipoDispositivoId_plaguicidaId: {
          tipoDispositivoId: tipo.id,
          plaguicidaId,
        },
      };
      const existente = await tx.tipoDispositivoPlaguicida.findUnique({
        where,
        select: { id: true },
      });
      await tx.tipoDispositivoPlaguicida.upsert({
        where,
        create: { tipoDispositivoId: tipo.id, plaguicidaId },
        update: {},
      });
      if (!existente) {
        conteo.creados += 1;
        console.log(`  · Insertado: ${item.tipo} → ${item.plaguicida}`);
      } else {
        console.log(`  · Ya existía: ${item.tipo} → ${item.plaguicida}`);
      }
    }

    return conteo;
  });

  console.log(
    `✓ Tipos de dispositivo y plaguicidas procesados (${resumen(resultado)})`,
  );
}

async function seedSuperAdmin(): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    console.log(
      '✓ Super Admin omitido: faltan SEED_ADMIN_EMAIL o SEED_ADMIN_PASSWORD',
    );
    return;
  }

  assertPasswordPolicy(password);

  const existente = await prisma.usuario.findUnique({ where: { email } });
  if (existente) {
    console.log('✓ Super Admin ya existía; no se modificó la contraseña');
    return;
  }

  const rol = await prisma.rol.findUnique({ where: { nombre: 'ADMIN' } });
  if (!rol) {
    throw new Error('No se encontró el rol ADMIN para crear el Super Admin');
  }

  await prisma.usuario.create({
    data: {
      rolId: rol.id,
      nombre: 'Super Admin',
      email,
      passwordHash: await hashPassword(password),
      activo: true,
    },
  });

  console.log(`✓ Super Admin creado con rol ADMIN: ${email}`);
}

async function main(): Promise<void> {
  console.log('🌱 Iniciando Seed de SiFumiga...\n');

  await seedRoles();
  await seedTiposDispositivo();
  await seedOrganismosEvidencia();
  await seedFamiliasOrganismo();
  await seedOrganismos();
  await seedTiposDispositivoOrganismo();
  await seedAcciones();
  await seedTiposDispositivoAccion();
  await seedCondiciones();
  await seedTiposDispositivoCondicion();
  await seedCambios();
  await seedTiposDispositivoCambio();
  await seedAccionesCorrectivas();
  await seedTiposDispositivoAccionCorrectiva();
  await seedProductosPlaguicidas();
  await seedTiposDispositivoPlaguicida();
  await seedSuperAdmin();

  console.log('\n✅ Seed finalizado correctamente');
}

try {
  await main();
} catch (error: unknown) {
  const mensaje = error instanceof Error ? error.message : 'Error desconocido';
  console.error(`\nSeed falló: ${mensaje}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
