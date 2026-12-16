# Refinamiento de precios y proveedores — 16/12/2026

Estado: implementación local aprobada por Juani el 16/12/2026. Producción queda fuera de esta autorización.

## Solicitudes de Juani
- Gestión accesible de asociación insumo/proveedor/precio, fuera de Editar insumo. Propuesta: sección Precios de insumos con filtros por insumo y proveedor, moneda, equivalencia ARS, fecha e historial.
- Permitir cargar proveedor y precio al crear un insumo; facilitar registrar un proveedor cuando no existe. Evitar altas parciales silenciosas si falla el precio.
- Mostrar costos claramente en tablas de fórmulas y productos. Correcciones publicadas en 857b2c0; comprobar despliegue vigente antes de duplicar trabajo.
- Orden de producción: desglose de gramos/kg por insumo y costo de aporte, total por orden. Aprobado: conservar precios y cotización usados en una captura al generar la orden, con fecha y moneda; distinguir costo estimado de materias primas de costo real.
- Revisar nombres y referencias del recorrido Atrás → Intermedio → Estantería. Mantener regla de venta desde Estantería y lotes vencidos visibles pero bloqueados para venta/traslado a ella. No alterar saldos ni depósitos sin conciliación.
- Demostración final: proveedor → alta de insumo con precio → fórmula → producto → orden con cantidades/costos → recorrido de depósitos con ejemplo.

## Punto de partida anterior a esta entrega
PrecioInsumo ya relaciona insumo y proveedor, con importe, moneda y vigencia. No hace falta inventar una tercera entidad Precio para representar el importe. Hoy cargar precio desactiva todos los precios activos del mismo insumo, independientemente del proveedor. El bloque de precio de InsumoFormModal sólo aparece en edición.

## Decisión aprobada

> Sí, guardemos el precio de cada proveedor y marquemos uno como referencia para calcular los costos. Dale mecha con esos cambios.

Aceptación: un vigente por par, exactamente una referencia mientras haya vigentes, elección explícita sin mínimo automático. Reemplazar un importe conserva el historial del par. El alta con precio es atómica. Una orden guarda cantidades, referencias, fecha y conversión originales. Sin captura anterior no se reconstruyen costos. Validar en PostgreSQL aislado y navegador, sin alterar inventario real.
