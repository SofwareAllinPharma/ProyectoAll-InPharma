-- Operación manual posterior al backup y despliegue de la API compatible.
-- Ejecutar con psql. No crea depósitos ni modifica su estado o sus saldos.
\set ON_ERROR_STOP on
BEGIN;
SET LOCAL lock_timeout = '4s';
LOCK TABLE "DEPOSITOS" IN SHARE ROW EXCLUSIVE MODE;
DO $$
DECLARE
  origen text;
  destino text;
  elegido integer;
BEGIN
  FOR origen, destino IN VALUES
    ('Fábrica-Atrás', 'Depósito Atrás'),
    ('Intermedio', 'Depósito Intermedio'),
    ('Estanteria', 'Estantería')
  LOOP
    SELECT id INTO STRICT elegido FROM "DEPOSITOS" WHERE nombre IN (origen, destino);
    UPDATE "DEPOSITOS" SET nombre = destino WHERE id = elegido AND nombre = origen;
  END LOOP;
END $$;
SELECT id, nombre, estado FROM "DEPOSITOS"
WHERE nombre IN ('Depósito Atrás', 'Depósito Intermedio', 'Estantería') ORDER BY id;
COMMIT;
