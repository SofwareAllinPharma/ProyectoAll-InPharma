import assert from 'node:assert/strict';
import { test } from 'node:test';
import { estimarOrden } from '../src/services/estimacionOrden';

const lineas = [
  { idInsumo: 1, cantidadInsumo: 0.5, insumo: { nombre: 'A' } },
  { idInsumo: 2, cantidadInsumo: 1.5, insumo: { nombre: 'B' } },
];
const precios = lineas.map(({ idInsumo }) => ({
  id: idInsumo, idInsumo, moneda: idInsumo === 1 ? 'USD' : 'ARS',
  precioPorKg: 2, fechaDesde: new Date(0), proveedor: { id: 1, nombre: 'Sintético' },
}));

test('fracciones, cotización anterior y suma sin redondear por aporte', () => {
  const resultado = estimarOrden(lineas, 1.5, precios, {
    ventaArsPorUsd: 1000, publicadaEn: new Date(0), consultadaEn: new Date(0), fuente: 'fixture', esDeHoy: false,
  });
  assert.equal(resultado.blue?.esDeHoy, false);
  assert.deepEqual(resultado.detalle.map(d => d.gramos), [0.375, 1.125]);
  assert.equal(resultado.totalArs, 0.75225);
});

test('sin blue conserva el precio USD, el aporte ARS y el total incompleto', () => {
  const resultado = estimarOrden(lineas, 1000, precios, null);
  assert.equal(resultado.detalle[0].referencia?.moneda, 'USD');
  assert.deepEqual(resultado.detalle.map(d => d.aporteArs), [null, 1.5]);
  assert.equal(resultado.totalArs, null);
});
