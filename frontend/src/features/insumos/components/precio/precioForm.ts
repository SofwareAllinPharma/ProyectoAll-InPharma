import { isAxiosError } from 'axios';
import type { NuevoPrecio } from '../../types/insumo.types';

export function mensajeError(error: unknown, fallback: string) {
  const data = isAxiosError(error) ? error.response?.data : null;
  const message = data?.error ?? data?.message;
  return typeof message === 'string' ? message : fallback;
}

export function leerPrecio(form: HTMLFormElement, inicial = false): NuevoPrecio {
  const datos = new FormData(form);
  return {
    idProveedor: Number(datos.get('idProveedor')),
    precioPorKg: Number(datos.get('precioPorKg')),
    moneda: 'USD',
    esReferencia: inicial || datos.has('esReferencia'),
    observacion: String(datos.get('observacion') || '').trim() || undefined,
  };
}

export const campo = 'block mt-1 w-full border border-gray-300 rounded-lg bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-[#9D977B]';
