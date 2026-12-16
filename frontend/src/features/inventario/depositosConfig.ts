// Mismos nombres operativos que admite la API. Una coincidencia parcial
// podría habilitar una venta desde un depósito distinto.
export const DEPOSITO_ROLES = {
  atras: "Fábrica-Atrás",
  intermedio: "Intermedio",
  estanteria: "Estantería",
} as const;

export type DepositoRol = keyof typeof DEPOSITO_ROLES;

export function esEstanteria(nombre?: string) {
  return nombre === DEPOSITO_ROLES.estanteria || nombre === "Estanteria";
}

export function findDepositoByRole<T extends { nombre: string }>(
  depositos: T[],
  rol: DepositoRol
): T | undefined {
  return depositos.find(d => rol === "estanteria" ? esEstanteria(d.nombre) : d.nombre === DEPOSITO_ROLES[rol]);
}
