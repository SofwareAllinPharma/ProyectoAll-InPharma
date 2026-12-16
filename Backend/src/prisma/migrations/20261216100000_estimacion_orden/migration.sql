ALTER TABLE "PEDIDOS" ADD COLUMN "estimacion" JSONB;

-- Una orden anterior sin estimación tampoco se puede completar con precios de hoy.
CREATE FUNCTION proteger_estimacion_orden() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."estimacion" IS DISTINCT FROM OLD."estimacion" THEN
    RAISE EXCEPTION 'La estimación original de la orden es inmutable';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER estimacion_orden_inmutable
  BEFORE UPDATE OF "estimacion" ON "PEDIDOS"
  FOR EACH ROW EXECUTE FUNCTION proteger_estimacion_orden();
