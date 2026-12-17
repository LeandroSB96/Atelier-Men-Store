-- Columnas para ofertas y precio anterior (idempotente: seguro si ya existen)
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "isOnSale" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "originalPrice" DECIMAL(10,2);