import "dotenv/config";
import { prisma } from "../lib/prisma";

// Pattern packs: `term` is the sentence frame (___ is the blank),
// `meaningBn` is the Bangla explanation and `example` is a sample sentence.
// No dictionary/AI lookup is ever run on these decks.

type SeedPattern = {
  term: string;
  meaningBn: string;
  example: string;
};

type SeedDeck = {
  slug: string;
  title: string;
  description: string;
  level: string;
  kind: "PATTERNS";
  patterns: SeedPattern[];
};

const decks: SeedDeck[] = [
  {
    slug: "everyday-sentence-patterns",
    title: "Everyday Sentence Patterns",
    description:
      "দৈনন্দিন কথায় সবচেয়ে বেশি লাগা বাক্য-গঠনের ছাঁচ — ___ জায়গায় শব্দ বসিয়ে সহজে নতুন বাক্য বানাও।",
    level: "Beginner",
    kind: "PATTERNS",
    patterns: [
      { term: "I want to ___", meaningBn: "আমি ___ করতে চাই", example: "I want to learn English." },
      { term: "I need to ___", meaningBn: "আমার ___ করা দরকার", example: "I need to buy some milk." },
      { term: "I am going to ___", meaningBn: "আমি ___ করতে যাচ্ছি", example: "I am going to visit my friend." },
      { term: "I would like to ___", meaningBn: "আমি ___ করতে চাই (ভদ্রভাবে)", example: "I would like to order a coffee." },
      { term: "I like to ___", meaningBn: "আমি ___ করতে পছন্দ করি", example: "I like to read books at night." },
      { term: "I am good at ___", meaningBn: "আমি ___ করতে ভালো পারি", example: "I am good at drawing." },
      { term: "I am afraid of ___", meaningBn: "আমার ___ করতে ভয় লাগে", example: "I am afraid of speaking in public." },
      { term: "Can I ___?", meaningBn: "আমি কি ___ করতে পারি?", example: "Can I ask you a question?" },
      { term: "Could you please ___?", meaningBn: "আপনি কি দয়া করে ___ করতে পারবেন?", example: "Could you please open the window?" },
      { term: "Would you like to ___?", meaningBn: "আপনি কি ___ করতে চান?", example: "Would you like to join us?" },
      { term: "Do you know how to ___?", meaningBn: "আপনি কি ___ করতে জানেন?", example: "Do you know how to swim?" },
      { term: "It is easy to ___", meaningBn: "___ করা সহজ", example: "It is easy to learn this word." },
      { term: "It is important to ___", meaningBn: "___ করা গুরুত্বপূর্ণ", example: "It is important to drink enough water." },
      { term: "How about ___?", meaningBn: "___ করলে কেমন হয়?", example: "How about going for a walk?" },
      { term: "Thank you for ___", meaningBn: "___ করার জন্য ধন্যবাদ", example: "Thank you for helping me." },
      { term: "I am sorry for ___", meaningBn: "___ করার জন্য দুঃখিত", example: "I am sorry for being late." },
      { term: "I am looking forward to ___", meaningBn: "আমি ___ করার জন্য অপেক্ষা করছি", example: "I am looking forward to meeting you." },
      { term: "Would you mind ___?", meaningBn: "আপনি কি ___ করতে আপত্তি করবেন?", example: "Would you mind closing the door?" },
      { term: "Let me ___", meaningBn: "আমাকে ___ করতে দাও", example: "Let me help you." },
      { term: "You should ___", meaningBn: "তোমার ___ করা উচিত", example: "You should sleep early." },
    ],
  },
  {
    slug: "polite-request-patterns",
    title: "Polite Requests & Offers",
    description:
      "ভদ্রভাবে অনুরোধ, প্রস্তাব আর সাহায্য চাওয়ার রেডিমেড প্যাটার্ন — অফিস, দোকান আর নতুন কারও সাথে কথা বলার জন্য।",
    level: "Intermediate",
    kind: "PATTERNS",
    patterns: [
      { term: "Could I possibly ___?", meaningBn: "আমি কি একটু ___ করতে পারি?", example: "Could I possibly borrow your pen?" },
      { term: "Would it be possible to ___?", meaningBn: "___ করা কি সম্ভব হবে?", example: "Would it be possible to change the time?" },
      { term: "I was wondering if you could ___", meaningBn: "আপনি কি ___ করতে পারবেন ভাবছিলাম", example: "I was wondering if you could help me." },
      { term: "Please feel free to ___", meaningBn: "নির্দ্বিধায় ___ করুন", example: "Please feel free to ask anything." },
      { term: "Would you like me to ___?", meaningBn: "আমি কি আপনার জন্য ___ করে দেব?", example: "Would you like me to carry that bag?" },
      { term: "Shall I ___?", meaningBn: "আমি কি ___ করে দেব?", example: "Shall I open the door?" },
      { term: "Do you mind if I ___?", meaningBn: "আমি ___ করলে আপত্তি আছে?", example: "Do you mind if I sit here?" },
      { term: "I would appreciate it if you could ___", meaningBn: "আপনি ___ করলে খুব উপকার হতো", example: "I would appreciate it if you could reply soon." },
      { term: "You are welcome to ___", meaningBn: "আপনি স্বাগতম ___ করতে", example: "You are welcome to use my phone." },
      { term: "Let me know if you ___", meaningBn: "আপনি ___ করলে আমাকে জানাবেন", example: "Let me know if you need any help." },
    ],
  },
];

async function main() {
  for (const { patterns, ...deckData } of decks) {
    const deck = await prisma.deck.upsert({
      where: { slug: deckData.slug },
      update: deckData,
      create: deckData,
    });

    for (const pattern of patterns) {
      await prisma.deckWord.upsert({
        where: { deckId_term: { deckId: deck.id, term: pattern.term } },
        update: {
          meaningBn: pattern.meaningBn,
          example: pattern.example,
          meaning: null,
          partOfSpeech: null,
          pronunciation: null,
        },
        create: { ...pattern, deckId: deck.id },
      });
    }

    console.log(`✓ ${deck.title}: ${patterns.length} patterns`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
