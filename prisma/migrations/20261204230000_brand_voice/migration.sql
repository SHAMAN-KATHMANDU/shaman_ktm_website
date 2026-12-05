-- Brand voice guide: singleton row (id = 1) edited in admin and read by MCP.
-- CreateTable
CREATE TABLE "BrandVoice" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "markdown" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedBy" TEXT,

    CONSTRAINT "BrandVoice_pkey" PRIMARY KEY ("id")
);
