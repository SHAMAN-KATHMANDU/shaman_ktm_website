-- SEO audit 2026-12: add-only columns, all nullable.
-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "description" TEXT,
ADD COLUMN     "descriptionNe" TEXT,
ADD COLUMN     "seoDescription" TEXT,
ADD COLUMN     "seoDescriptionNe" TEXT;

-- AlterTable
ALTER TABLE "Collection" ADD COLUMN     "description" TEXT,
ADD COLUMN     "descriptionNe" TEXT;

-- AlterTable
ALTER TABLE "Showroom" ADD COLUMN     "directions" TEXT,
ADD COLUMN     "directionsNe" TEXT,
ADD COLUMN     "hours" TEXT,
ADD COLUMN     "hoursNe" TEXT,
ADD COLUMN     "imageUrl" TEXT,
ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "longitude" DOUBLE PRECISION,
ADD COLUMN     "mapUrl" TEXT,
ADD COLUMN     "openingHours" TEXT;
