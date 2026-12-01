/**
 * GoDesi.com News (Events & festivals): Anil Aggarwal's "Make time to live"
 * feature promoting the 4th annual GoDesi New Year's Eve party at Royal Albert
 * Palace, with the flyer and his YouTube Short. Re-runnable: updates in place.
 *
 *   DATABASE_URL=... npx tsx scripts/post-nye-2027-live-laugh-celebrate.ts
 */
import { PrismaClient } from "@prisma/client";
import { newsPath } from "../src/lib/newsLinks";

const db = new PrismaClient();
const AUTHOR_ID = "cms24edsq0000t9gk48f24h5h";
const GUID = "godesi-news-nye-2027-make-time-to-live-2026-12-01";
const FLYER = "https://godesi.com/flyers/nye-2027-grand-party.jpg?v=dec15";
const VIDEO = "https://youtube.com/shorts/ZDxGjGxiHJA";

const SUMMARY = `GoDesi News | Special Feature

As another year comes to an end, a simple life lesson reminds us that the greatest wealth is not money, but the memories we create with the people we love.

There is a story about a man who spent his entire life working.

He woke up early, rushed to work, traveled through crowded trains and buses, worked overtime and sacrificed weekends. His only dream was to give his family a comfortable life.

He wanted his children to have the best education, his family to live in a beautiful home and everyone to enjoy financial security.

Whenever his wife suggested a vacation, he said, “Next year.”

Whenever his friends invited him to a party, he said, “I’m too busy.”

Whenever there was an opportunity to celebrate, he postponed it.

His favorite words were: “Once I have enough money, we will enjoy life.”

Years passed.

His children grew up, established their careers and built their own families. He had achieved everything he had worked for.

But one evening, sitting alone in his beautiful home, he looked at his old photographs and realized something painful.

He had earned money, but missed moments.

He had built a career, but postponed celebrations.

He had spent years preparing for a better tomorrow, forgetting that life was happening today.

His realization was simple:

You can earn money again. You can restart a career. But you cannot buy back yesterday.

Time moves in only one direction. Like entropy, life keeps moving forward. Every passing moment becomes history.

So why do we keep postponing happiness?

Why do we wait for retirement to travel, for wealth to celebrate, or for tomorrow to spend time with friends?

Work hard. Build your dreams. Take care of your responsibilities. But don’t forget to enjoy the journey.

Celebrate birthdays. Meet your friends. Take your family out. Dance, laugh, travel and create memories.

Because one day, the photographs will become more valuable than the things you purchased.

This New Year’s Eve, Don’t Just Watch the Clock. Celebrate Life!

This philosophy is also the inspiration behind the upcoming fourth annual GoDesi.com New Year’s Eve Celebration, bringing the community together for an unforgettable night of entertainment, food, music and memories.

Organized at the magnificent Royal Albert Palace Big Ballroom in Fords, New Jersey, the celebration is designed for adults, couples, families and friends who want to welcome the New Year in style.

[Watch Anil’s video invitation on YouTube](${VIDEO})

What makes this celebration special?

- Grand ballroom experience: Elegant table seating in the Royal Albert Palace Big Ballroom.
- Live entertainment: Bollywood performances, belly dancing and exciting stage entertainment.
- DJ Sandy – M&D Events: Dance the night away with energetic music.
- Food extravaganza: Approximately 35 food items and live food stations, featuring favorites such as dosa, jalebi and golgappa.
- Premium celebration: Premium beverages and a champagne toast to welcome the New Year.
- Live midnight countdown: Celebrate the arrival of the New Year with a spectacular ball drop.
- Raffle and gifts: Exciting prizes, including watches and other gifts.
- Photo opportunities: Capture memories with friends and family at our photo booths.
- Comfort and convenience: Security arrangements, valet service, free parking and nearby hotel accommodation options.

Whether you are celebrating with your spouse, friends, business associates or family, the idea is simple: take a break from your busy routine and create memories worth remembering.

Ticket Information – Book Before Prices Increase

The discounted ticket offer is available through December 15, 2026. Early booking prices:

- Adults (18+): $95
- Couples: $180
- Children (0–8): $65
- Ages 9–17: $80
- Singles balcony admission (chair seating, without table): $75, limited availability

From December 16, prices increase:

- Adults: $150
- Couples: $250
- Children (0–8): $75
- Ages 9–17: $90
- Singles balcony: $100

Book your tickets:

- [Family and table seating tickets](https://godesi.com/9227)
- [Singles admission tickets](https://godesi.com/927)
- [Event details and reviews on NewYearEvesParty.com](https://www.newyearevesparty.com)

Event Details

- Date: Thursday, December 31, 2026
- Time: 8:00 PM onwards
- Venue: Royal Albert Palace – Big Ballroom
- Address: 1050 King Georges Post Road, Fords, New Jersey

A Final Thought from GoDesi News

We spend 365 days chasing deadlines, making money, attending meetings and fulfilling responsibilities.

But how many days do we actually dedicate to enjoying life?

Don’t wait until you have everything figured out. Don’t wait for the perfect time. The perfect time is the time you have today.

Invite your friends. Bring your family. Meet new people. Dance, laugh and celebrate.

Don’t just make a living. Make memories.

This New Year’s Eve, give yourself permission to enjoy life.

An inspirational thought by Anil Aggarwal.

GoDesi News | Connecting the Desi Community. Celebrating Life.

#NewYearsEve2027 #NYE2027 #NewJersey #DesiParty #BollywoodNight #GoDesiNews`;

async function main() {
  const data = {
    title:
      "Don’t Spend Your Whole Life Making a Living. Make Time to Live, Laugh and Celebrate!",
    summary: SUMMARY,
    source: "GoDesi.com News",
    topic: "events",
    category: "Events",
    city: "Fords",
    state: "NJ",
    country: "USA",
    happenedAt: new Date("2026-12-31T20:00:00-05:00"),
    sourceType: "Self",
    imageUrl: FLYER,
    photoUrls: [] as string[],
    videoUrl: VIDEO,
    featured: true,
    status: "PUBLISHED" as const,
    submittedById: AUTHOR_ID,
  };
  const story = await db.newsItem.upsert({
    where: { guid: GUID },
    create: { guid: GUID, ...data, link: "", declaredAt: new Date() },
    update: data,
  });
  await db.newsItem.update({ where: { id: story.id }, data: { link: newsPath(story) } });
  console.log(story.id, `https://godesi.com${newsPath(story)}`);
}

main().finally(() => db.$disconnect());
