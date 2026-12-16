-- Ejecutar con psql desde este directorio sobre una base vacía local de pruebas.
\set ON_ERROR_STOP on
INSERT INTO "INSUMOS" (nombre,cal_100g,"grasasTotales_100g","grasasTrans_100g","grasasSaturadas_100g",proteinas_100g,carbohidratos_100g,sodio_100g,fibra_100g,otro_100g)
VALUES ('A',0,0,0,0,0,0,0,0,0), ('B',0,0,0,0,0,0,0,0,0);
INSERT INTO "PROVEEDOR" (nombre) VALUES ('Origen');
INSERT INTO "PRECIO_INSUMO" ("idInsumo","idProveedor",moneda,"precioPorKg",activo,"fechaHasta")
VALUES (1,1,'ARS',980,false,'2026-11-01'),(1,1,'ARS',1200,true,null),(2,1,'USD',2.5,true,null);
CREATE TEMP TABLE anterior AS SELECT * FROM "PRECIO_INSUMO";
\ir ../../src/prisma/migrations/20261216090000_precios_por_proveedor/migration.sql
DO $$ BEGIN
 IF (SELECT count(*) FROM "PRECIO_INSUMO") <> 3 OR EXISTS (
 SELECT FROM anterior a LEFT JOIN "PRECIO_INSUMO" p USING (id)
 WHERE to_jsonb(a) IS DISTINCT FROM (to_jsonb(p) - 'esReferencia') OR p."esReferencia" <> a.activo
 ) THEN RAISE EXCEPTION 'Historial o referencia alterada'; END IF;
END $$;
