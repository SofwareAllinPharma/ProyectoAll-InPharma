// Mismos nombres operativos que admite la API. Una coincidencia parcial
// podría habilitar una venta desde un depósito distinto.
export const DEPOSITO_ROLES = {
  atras: "Depósito Atrás",
  intermedio: "Depósito Intermedio",
  estanteria: "Estantería",
} as const;

const anteriores = { atras: "Fábrica-Atrás", intermedio: "Intermedio", estanteria: "Estanteria" };

export type DepositoRol = keyof typeof DEPOSITO_ROLES;

export function esEstanteria(nombre?: string) {
  return nombre === DEPOSITO_ROLES.estanteria || nombre === anteriores.estanteria;
}

export function findDepositoByRole<T extends { nombre: string; estado?: boolean }>(
  depositos: T[],
  rol: DepositoRol
): T | undefined {
  const activos = depositos.filter(d =>
    d.estado !== false && (d.nombre === DEPOSITO_ROLES[rol] || d.nombre === anteriores[rol])
  );
  return activos.length === 1 ? activos[0] : undefined;
}
