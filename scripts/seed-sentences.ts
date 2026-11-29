import { prisma } from "../lib/prisma";

// Sentence packs: `term` is the English sentence, `meaningBn` is the Bangla meaning.
// No dictionary/AI lookup is ever run on these decks.

type SeedSentence = {
  term: string;
  meaningBn: string;
};

type SeedDeck = {
  slug: string;
  title: string;
  description: string;
  level: string;
  kind: "WORDS" | "SENTENCES";
  sentences: SeedSentence[];
};

const decks: SeedDeck[] = [
  {
    slug: "daily-use-sentences",
    title: "Daily Use Sentences",
    description:
      "দৈনন্দিন জীবনে সবচেয়ে বেশি দরকারি ইংরেজি বাক্য — কথা বলা, বাজার, ভ্রমণ আর অফিসের জন্য।",
    level: "Beginner",
    kind: "SENTENCES",
    sentences: [
      { term: "How are you doing?", meaningBn: "আপনি কেমন আছেন?" },
      { term: "I'm fine, thank you.", meaningBn: "আমি ভালো আছি, ধন্যবাদ।" },
      { term: "What's your name?", meaningBn: "আপনার নাম কী?" },
      { term: "Nice to meet you.", meaningBn: "আপনার সাথে পরিচিত হয়ে ভালো লাগলো।" },
      { term: "I'm on my way.", meaningBn: "আমি পথে আছি।" },
      { term: "I'll be there in ten minutes.", meaningBn: "আমি দশ মিনিটের মধ্যে সেখানে পৌঁছে যাব।" },
      { term: "Could you please help me?", meaningBn: "আপনি কি একটু সাহায্য করতে পারবেন?" },
      { term: "Could you say that again, please?", meaningBn: "দয়া করে আবার বলবেন কি?" },
      { term: "I'm sorry, I didn't understand.", meaningBn: "দুঃখিত, আমি বুঝতে পারিনি।" },
      { term: "How much does this cost?", meaningBn: "এটার দাম কত?" },
      { term: "Where is the nearest bus stop?", meaningBn: "সবচেয়ে কাছের বাস স্টপ কোথায়?" },
      { term: "What time is it?", meaningBn: "এখন কয়টা বাজে?" },
      { term: "I would like to order this.", meaningBn: "আমি এটা অর্ডার করতে চাই।" },
      { term: "Can I get the bill, please?", meaningBn: "দয়া করে বিলটা দেবেন?" },
      { term: "I have an appointment at three.", meaningBn: "আমার তিনটায় অ্যাপয়েন্টমেন্ট আছে।" },
      { term: "Please call me later.", meaningBn: "দয়া করে পরে আমাকে কল করুন।" },
      { term: "Let me know if you need anything.", meaningBn: "কিছু লাগলে আমাকে জানাবেন।" },
      { term: "I really appreciate your help.", meaningBn: "আপনার সাহায্যের জন্য আমি সত্যিই কৃতজ্ঞ।" },
      { term: "It doesn't matter.", meaningBn: "কিছু যায় আসে না, সমস্যা নেই।" },
      { term: "Take care and stay safe.", meaningBn: "নিজের যত্ন নেবেন, ভালো থাকবেন।" },
    ],
  },
];

async function main() {
  for (const { sentences, ...deckData } of decks) {
    const deck = await prisma.deck.upsert({
      where: { slug: deckData.slug },
      update: deckData,
      create: deckData,
    });

    for (const sentence of sentences) {
      await prisma.deckWord.upsert({
        where: { deckId_term: { deckId: deck.id, term: sentence.term } },
        update: { meaningBn: sentence.meaningBn, meaning: null, example: null, partOfSpeech: null, pronunciation: null },
        create: { ...sentence, deckId: deck.id },
      });
    }

    console.log(`✓ ${deck.title}: ${sentences.length} sentences`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
