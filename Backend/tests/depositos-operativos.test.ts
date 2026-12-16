import assert from 'node:assert/strict';
import { test } from 'node:test';
import { depositoOperativo, nombresDeposito } from '../src/services/depositosOperativos';
import { findDepositoByRole, esEstanteria } from '../../frontend/src/features/inventario/depositosConfig';

const nombres = {
  atras: ['Depósito Atrás', 'Fábrica-Atrás'],
  intermedio: ['Depósito Intermedio', 'Intermedio'],
  estanteria: ['Estantería', 'Estanteria'],
};

for (const rol of Object.keys(nombres) as Array<keyof typeof nombres>) {
  test(`API e interfaz reconocen los dos nombres de ${rol}, sólo activos y sin ambigüedad`, async () => {
    assert.deepEqual(nombresDeposito[rol], nombres[rol]);
    const registros = nombres[rol].map((nombre, id) => ({ nombre, id, estado: true }));
    const db = { deposito: { findMany: ({ where }: { where: { estado: boolean; nombre: { in: string[] } } }) =>
      registros.filter(d => where.nombre.in.includes(d.nombre) && d.estado === where.estado) } };
    const buscar = () => depositoOperativo(rol, db as never);
    assert.equal(findDepositoByRole(registros, rol), undefined);
    await assert.rejects(buscar(), /más de un depósito activo/);
    for (const actual of registros) {
      for (const d of registros) d.estado = d === actual;
      assert.equal(findDepositoByRole(registros, rol)?.id, actual.id);
      assert.equal((await buscar())?.id, actual.id);
    }
    for (const d of registros) d.estado = false;
    assert.equal(findDepositoByRole(registros, rol), undefined);
    assert.equal(await buscar(), null);
  });
}

test('Farmacia y nombres parecidos no habilitan venta', () => {
  for (const nombre of ['Farmacia', 'Estantería auxiliar', 'Intermedio', 'Depósito Atrás']) {
    assert.equal(esEstanteria(nombre), false);
    assert.equal(findDepositoByRole([{ nombre }], 'estanteria'), undefined);
  }
});
