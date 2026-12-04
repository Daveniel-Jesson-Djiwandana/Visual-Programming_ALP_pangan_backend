/*
  Warnings:

  - Added the required column `password_hash` to the `user` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "user" ADD COLUMN     "password_hash" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "keranjang" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "tanggal_rencana" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kabkota" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "total_estimasi" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "keranjang_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "item_keranjang" (
    "id" UUID NOT NULL,
    "keranjang_id" UUID NOT NULL,
    "bahan_id" UUID NOT NULL,
    "jumlah" DOUBLE PRECISION NOT NULL,
    "harga_estimasi" INTEGER NOT NULL,

    CONSTRAINT "item_keranjang_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "keranjang_user_id_status_idx" ON "keranjang"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "item_keranjang_keranjang_id_bahan_id_key" ON "item_keranjang"("keranjang_id", "bahan_id");

-- AddForeignKey
ALTER TABLE "keranjang" ADD CONSTRAINT "keranjang_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "keranjang" ADD CONSTRAINT "keranjang_kabkota_fkey" FOREIGN KEY ("kabkota") REFERENCES "kabkota"("kode") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_keranjang" ADD CONSTRAINT "item_keranjang_keranjang_id_fkey" FOREIGN KEY ("keranjang_id") REFERENCES "keranjang"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_keranjang" ADD CONSTRAINT "item_keranjang_bahan_id_fkey" FOREIGN KEY ("bahan_id") REFERENCES "bahan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
