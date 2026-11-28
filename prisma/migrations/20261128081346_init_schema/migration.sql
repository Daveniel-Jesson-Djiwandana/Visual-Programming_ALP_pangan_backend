-- CreateTable
CREATE TABLE "kabkota" (
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "urutan" INTEGER NOT NULL,

    CONSTRAINT "kabkota_pkey" PRIMARY KEY ("kode")
);

-- CreateTable
CREATE TABLE "user" (
    "id" UUID NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "kabkota_default" TEXT,

    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bahan" (
    "id" UUID NOT NULL,
    "nama" TEXT NOT NULL,
    "satuan" TEXT NOT NULL,
    "kategori" TEXT,
    "kode_komoditas" INTEGER NOT NULL,

    CONSTRAINT "bahan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "harga_bahan" (
    "id" UUID NOT NULL,
    "bahan_id" UUID NOT NULL,
    "kabkota" TEXT NOT NULL,
    "tanggal" DATE NOT NULL,
    "harga" INTEGER NOT NULL,

    CONSTRAINT "harga_bahan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "harga_jatim_harian" (
    "id" UUID NOT NULL,
    "bahan_id" UUID NOT NULL,
    "tanggal" DATE NOT NULL,
    "avg" DOUBLE PRECISION NOT NULL,
    "min" DOUBLE PRECISION NOT NULL,
    "max" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "harga_jatim_harian_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "riwayat" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "tanggal_selesai" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kabkota" TEXT NOT NULL,
    "total_estimasi" INTEGER NOT NULL,
    "total_sebenarnya" INTEGER NOT NULL,

    CONSTRAINT "riwayat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "item_riwayat" (
    "id" UUID NOT NULL,
    "riwayat_id" UUID NOT NULL,
    "bahan_id" UUID NOT NULL,
    "nama_bahan" TEXT NOT NULL,
    "satuan" TEXT NOT NULL,
    "jumlah" DOUBLE PRECISION NOT NULL,
    "harga_estimasi" INTEGER NOT NULL,
    "harga_sebenarnya" INTEGER NOT NULL,

    CONSTRAINT "item_riwayat_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_email_key" ON "user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "bahan_kode_komoditas_key" ON "bahan"("kode_komoditas");

-- CreateIndex
CREATE INDEX "harga_bahan_kabkota_tanggal_idx" ON "harga_bahan"("kabkota", "tanggal");

-- CreateIndex
CREATE UNIQUE INDEX "harga_bahan_bahan_id_kabkota_tanggal_key" ON "harga_bahan"("bahan_id", "kabkota", "tanggal");

-- CreateIndex
CREATE UNIQUE INDEX "harga_jatim_harian_bahan_id_tanggal_key" ON "harga_jatim_harian"("bahan_id", "tanggal");

-- CreateIndex
CREATE INDEX "riwayat_user_id_tanggal_selesai_idx" ON "riwayat"("user_id", "tanggal_selesai");

-- AddForeignKey
ALTER TABLE "user" ADD CONSTRAINT "user_kabkota_default_fkey" FOREIGN KEY ("kabkota_default") REFERENCES "kabkota"("kode") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "harga_bahan" ADD CONSTRAINT "harga_bahan_bahan_id_fkey" FOREIGN KEY ("bahan_id") REFERENCES "bahan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "harga_bahan" ADD CONSTRAINT "harga_bahan_kabkota_fkey" FOREIGN KEY ("kabkota") REFERENCES "kabkota"("kode") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "harga_jatim_harian" ADD CONSTRAINT "harga_jatim_harian_bahan_id_fkey" FOREIGN KEY ("bahan_id") REFERENCES "bahan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "riwayat" ADD CONSTRAINT "riwayat_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "riwayat" ADD CONSTRAINT "riwayat_kabkota_fkey" FOREIGN KEY ("kabkota") REFERENCES "kabkota"("kode") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_riwayat" ADD CONSTRAINT "item_riwayat_riwayat_id_fkey" FOREIGN KEY ("riwayat_id") REFERENCES "riwayat"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_riwayat" ADD CONSTRAINT "item_riwayat_bahan_id_fkey" FOREIGN KEY ("bahan_id") REFERENCES "bahan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
