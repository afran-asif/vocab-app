-- AlterTable
ALTER TABLE "Word" ADD COLUMN "kind" "DeckKind" NOT NULL DEFAULT 'WORDS';

-- Backfill: entries already copied from sentence/pattern packs keep their type.
UPDATE "Word" AS w
SET "kind" = 'SENTENCES'
WHERE EXISTS (
  SELECT 1
  FROM "DeckWord" dw
  JOIN "Deck" d ON d.id = dw."deckId"
  WHERE d.kind = 'SENTENCES' AND lower(dw.term) = lower(w.term)
);

UPDATE "Word" AS w
SET "kind" = 'PATTERNS'
WHERE EXISTS (
  SELECT 1
  FROM "DeckWord" dw
  JOIN "Deck" d ON d.id = dw."deckId"
  WHERE d.kind = 'PATTERNS' AND lower(dw.term) = lower(w.term)
);
