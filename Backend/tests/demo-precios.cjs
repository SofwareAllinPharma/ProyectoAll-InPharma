// Sólo para una base local nueva, migrada y exclusiva del ensayo.
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { writeFileSync } = require('node:fs');
const url = new URL(process.env.DATABASE_URL);
assert.equal(url.host, '127.0.0.1:55447');
assert.equal(url.pathname, '/aip_video');
assert.equal(url.search, '');
const db = new (require('@prisma/client').PrismaClient)();
async function setup() {
  const mail = 'fabrica@example.invalid';
  const password = randomBytes(24).toString('hex');
  const contrasena = await require('bcrypt').hash(password, 4);
  await db.$transaction(async tx => {
    assert.equal(await tx.usuario.count(), 0);
    const perfil = await tx.perfil.create({data:{nombre:'ADMINFAB'}});
    await tx.usuario.create({data:{mail,contrasena,perfiles:{create:{idPerfil:perfil.id}}}});
    for (const nombre of ['Creado','EnElaboración','ElaboradoYDepositadoEnFábrica'])
      await tx.estadoPedido.create({data:{nombre}});
    for (const nombre of ['Fábrica-Atrás','Intermedio','Estanteria'])
      await tx.deposito.create({data:{nombre,direccion:'Prueba',responsable:'Demo',capacidadTotal:10000}});
    await tx.cotizacionBlue.create({data:{publicadaEn:new Date(Date.now()-86400000),ventaArsPorUsd:1000}});
    writeFileSync(process.env.AIP_DEMO_LOGIN_FILE,JSON.stringify({mail,password}),{mode:0o600,flag:'wx'});
  });
}
setup().finally(()=>db.$disconnect());
