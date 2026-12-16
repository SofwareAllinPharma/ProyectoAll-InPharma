BEGIN;
ALTER TABLE "PRECIO_INSUMO" ADD COLUMN "esReferencia" BOOLEAN NOT NULL DEFAULT false;
-- El índice anterior garantiza que cada vigente ya era la única referencia.
UPDATE "PRECIO_INSUMO" SET "esReferencia" = true WHERE "activo";
CREATE UNIQUE INDEX "PRECIO_INSUMO_vigente_proveedor"
  ON "PRECIO_INSUMO" ("idInsumo", "idProveedor") WHERE "activo";
CREATE UNIQUE INDEX "PRECIO_INSUMO_referencia"
  ON "PRECIO_INSUMO" ("idInsumo") WHERE "esReferencia";
ALTER TABLE "PRECIO_INSUMO" ADD CONSTRAINT "referencia_vigente" CHECK (NOT "esReferencia" OR "activo");
DROP INDEX "PRECIO_INSUMO_unico_vigente";

-- El cambio de referencia pasa transitoriamente por cero dentro de la transacción.
CREATE FUNCTION verificar_referencia_insumo() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  insumo_id integer;
BEGIN
  FOR insumo_id IN SELECT DISTINCT unnest(ARRAY[OLD."idInsumo", NEW."idInsumo"]) LOOP
    IF EXISTS (SELECT 1 FROM "PRECIO_INSUMO" WHERE "idInsumo" = insumo_id AND "activo")
       AND NOT EXISTS (SELECT 1 FROM "PRECIO_INSUMO" WHERE "idInsumo" = insumo_id AND "esReferencia") THEN
      RAISE EXCEPTION 'Falta un precio de referencia para el insumo %', insumo_id;
    END IF;
  END LOOP;
  RETURN NULL;
END;
$$;
CREATE CONSTRAINT TRIGGER "precio_requiere_referencia"
  AFTER INSERT OR UPDATE OR DELETE ON "PRECIO_INSUMO"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION verificar_referencia_insumo();
COMMIT;
