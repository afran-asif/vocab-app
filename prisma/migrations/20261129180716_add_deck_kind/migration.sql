-- CreateEnum
CREATE TYPE "DeckKind" AS ENUM ('WORDS', 'SENTENCES');

-- AlterTable
ALTER TABLE "Deck" ADD COLUMN     "kind" "DeckKind" NOT NULL DEFAULT 'WORDS';
