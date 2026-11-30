import { RAKUTEN_REFERRAL } from "@/components/RakutenCashback";

export const EARN_ARTICLE_SLUG =
  "50-ways-to-make-extra-money-in-america-side-hustles-online-jobs";
export const EARN_ARTICLE_TITLE =
  "50+ Ways to Make Extra Money in America: Side Hustles, Online Jobs and Money-Saving Opportunities";

export const AFFILIATE_DISCLOSURE =
  "GoDesi.com may earn a commission when you apply for or purchase products through certain links on this page. This does not increase your cost.";

export type EarnIdea = {
  name: string;
  blurb: string;
  /** A GoDesi page that helps with this idea. */
  href?: string;
  cta?: string;
  /** Remote or flexible-hours work, listed on /earn/online-jobs. */
  remote?: boolean;
};

export type EarnCategory = {
  id: string;
  icon: string;
  title: string;
  ideas: EarnIdea[];
};

export const EARN_CATEGORIES: EarnCategory[] = [
  {
    id: "online",
    icon: "💻",
    title: "Online income & work-from-home",
    ideas: [
      { name: "Freelance writing and editing", blurb: "Blog posts, product descriptions, resumes and proofreading for small businesses.", href: "/gigs", cta: "Sell a gig", remote: true },
      { name: "Virtual assistant", blurb: "Inbox, calendar, bookings and follow-ups for busy owners, a few hours a week.", href: "/gigs", cta: "Sell a gig", remote: true },
      { name: "Online tutoring", blurb: "Math, science, SAT prep, coding or Hindi lessons over video calls.", href: "/gigs", cta: "Sell a gig", remote: true },
      { name: "Data entry and transcription", blurb: "Typing up audio, forms and spreadsheets; accuracy matters more than speed.", href: "/jobs", cta: "Find jobs", remote: true },
      { name: "Remote customer support", blurb: "Chat, email or phone support shifts that you can work from home.", href: "/jobs", cta: "Find jobs", remote: true },
      { name: "Telecalling and appointment setting", blurb: "Call leads for local businesses and book meetings, often paid per hour plus bonus.", href: "/jobs", cta: "Find jobs", remote: true },
      { name: "Social media manager", blurb: "Plan and post content for restaurants, salons and shops in your area.", href: "/gigs", cta: "Sell a gig", remote: true },
      { name: "Bookkeeping from home", blurb: "Monthly books and invoices for small businesses that don't need a full-time accountant.", href: "/gigs", cta: "Sell a gig", remote: true },
      { name: "Translation", blurb: "Hindi, Punjabi, Gujarati, Tamil, Telugu, Urdu or Bengali to English and back.", href: "/gigs", cta: "Sell a gig", remote: true },
      { name: "Graphic design", blurb: "Logos, flyers, wedding cards and social posts priced per job.", href: "/gigs", cta: "Sell a gig", remote: true },
      { name: "Remote tech help", blurb: "Set up phones, printers, Wi-Fi and email for people who find tech confusing.", href: "/gigs", cta: "Sell a gig", remote: true },
      { name: "Website and app testing", blurb: "Try new websites and apps and report what is confusing; short paid sessions.", remote: true },
      { name: "Online surveys and micro-tasks", blurb: "Small amounts for short tasks; good for spare minutes, not a main income.", remote: true },
    ],
  },
  {
    id: "flexible",
    icon: "🚗",
    title: "Flexible side hustles",
    ideas: [
      { name: "Food and grocery delivery", blurb: "Deliver in your own hours with a car, bike or scooter.", remote: true },
      { name: "Rideshare driving", blurb: "Drive evenings or weekends; count fuel and wear before you count profit.", remote: true },
      { name: "Pet sitting and dog walking", blurb: "Neighbours pay well for someone reliable when they travel.", href: "/gigs", cta: "Sell a gig" },
      { name: "Babysitting and nanny work", blurb: "Part-time childcare, school pickups and after-school help.", href: "/jobs", cta: "Find jobs" },
      { name: "Home-cooked tiffin service", blurb: "Weekly meal boxes for students and working families; check your local food rules.", href: "/add-business", cta: "List it free" },
      { name: "Event staff and catering help", blurb: "Weekend shifts serving, setting up and decorating at weddings and parties.", href: "/jobs", cta: "Find jobs" },
      { name: "DJ or emcee for desi parties", blurb: "Sangeets, birthdays and Diwali nights book months ahead.", href: "/add-business", cta: "List it free" },
      { name: "Mehndi artist", blurb: "Bridal, festival and Karva Chauth bookings, often in busy seasons.", href: "/add-business", cta: "List it free" },
      { name: "Handyman and furniture assembly", blurb: "Small repairs, mounting TVs and assembling flat-pack furniture.", href: "/gigs", cta: "Sell a gig" },
      { name: "House cleaning", blurb: "Regular weekly or move-out cleans; repeat clients make it steady.", href: "/gigs", cta: "Sell a gig" },
      { name: "Event photography", blurb: "Birthdays, poojas and small functions that can't afford a studio.", href: "/gigs", cta: "Sell a gig" },
      { name: "Sell things you don't use", blurb: "Furniture, electronics and Indian clothes sitting in the closet.", href: "/marketplace", cta: "Post on marketplace" },
      { name: "Rent out a spare room", blurb: "Students and new arrivals look for rooms in desi homes every month.", href: "/rooms", cta: "Post a room" },
    ],
  },
  {
    id: "digital",
    icon: "🌐",
    title: "Digital business",
    ideas: [
      { name: "Start a blog or niche website", blurb: "Write about one topic you know well; income comes slowly from ads and partners.", href: "/tools", cta: "Free tools" },
      { name: "Short videos and YouTube", blurb: "Recipes, how-tos, money tips or comedy; consistency matters most.", remote: true },
      { name: "Affiliate marketing", blurb: "Recommend products you use and earn a commission on sales.", href: "/earn/affiliate-programs", cta: "How it works" },
      { name: "Sell an online course or ebook", blurb: "Package what you teach once and sell it many times.", href: "/sell-courses", cta: "Sell courses" },
      { name: "Printables and templates", blurb: "Planners, invitation templates and worksheets sold as downloads." },
      { name: "Print-on-demand merch", blurb: "T-shirts and mugs with your designs, printed only when someone orders." },
      { name: "Podcast or community radio", blurb: "Build an audience first, then add sponsors.", href: "/media/join", cta: "Join GoDesi Media" },
      { name: "Email newsletter", blurb: "A weekly deal, tip or local roundup; sponsors pay for engaged lists." },
      { name: "Influencer partnerships", blurb: "Brands send products or pay for posts once you have real followers.", href: "/earn/affiliate-programs", cta: "Partner programs" },
      { name: "Local SEO help for businesses", blurb: "Set up Google profiles, reviews and listings for shops near you.", href: "/marketing", cta: "Free SEO guide" },
      { name: "Online shop for Indian goods", blurb: "Clothes, jewellery, pooja items and snacks sold online.", href: "/marketplace", cta: "Post on marketplace" },
      { name: "Stock photos and video", blurb: "Festival, food and culture shots are in demand on stock sites." },
      { name: "Build websites for small businesses", blurb: "Many family businesses still have no website; simple builders make it quick.", remote: true },
    ],
  },
  {
    id: "saving",
    icon: "💰",
    title: "Money-saving & financial",
    ideas: [
      { name: "Cash-back shopping", blurb: "Get a percentage back on purchases you were going to make anyway.", href: "/earn/affiliate-programs", cta: "Partner offers" },
      { name: "Compare deals and coupons", blurb: "Check today's coupons before you buy online.", href: "/deals", cta: "Compare deals" },
      { name: "Free business tools", blurb: "Invoices, QR codes, calculators and SEO checks without paying for software.", href: "/tools", cta: "Open tools" },
      { name: "Send money to India smartly", blurb: "Compare the dollar-to-rupee rate and fees before every transfer.", href: "/usd-to-inr", cta: "Today's rate" },
      { name: "Cheaper travel to India", blurb: "Compare fares and book early for Diwali and wedding season.", href: "/travel", cta: "Travel deals" },
      { name: "Buy used or refurbished", blurb: "Furniture, phones and kids' gear for a fraction of the price.", href: "/marketplace", cta: "Browse marketplace" },
      { name: "Gas and grocery cash-back apps", blurb: "Small savings on things you buy every week add up over a year." },
      { name: "Cancel unused subscriptions", blurb: "Go through your bank statement once a month and cut what you don't use." },
      { name: "Negotiate phone and internet bills", blurb: "Call once a year and ask for the new-customer price." },
      { name: "High-yield savings account", blurb: "Keep your emergency fund where it earns more interest." },
      { name: "Bank sign-up bonuses", blurb: "Some banks pay a bonus for opening an account; read the conditions first." },
      { name: "Use your employer's 401(k) match", blurb: "If your employer matches contributions, that match is part of your pay." },
      { name: "A simple monthly budget", blurb: "Write down needs, wants and savings; what gets measured gets saved." },
    ],
  },
  {
    id: "community",
    icon: "🇮🇳",
    title: "Desi community opportunities",
    ideas: [
      { name: "Refer & earn points", blurb: "Points for signups, listings and upgrades you bring to GoDesi.", href: "/rewards", cta: "Refer & earn" },
      { name: "Become a city ambassador", blurb: "Promote community events in your city and earn invites and recognition.", href: "/ambassador", cta: "Apply" },
      { name: "Sell a gig", blurb: "Small fixed-price services listed to desi buyers.", href: "/gigs", cta: "Browse gigs" },
      { name: "Post a job or mini-job", blurb: "Hire help, or find paid work in the community.", href: "/jobs/new", cta: "Post a job" },
      { name: "List your business free", blurb: "A free GoDesi business card that customers can find.", href: "/add-business", cta: "Add business" },
      { name: "Organise events and sell tickets", blurb: "Garba nights, comedy shows and meetups with online ticketing.", href: "/events/new", cta: "Post an event" },
      { name: "Wedding services", blurb: "Decor, catering, makeup and planning for desi weddings.", href: "/wedding", cta: "Wedding vendors" },
      { name: "Stalls at bazaars and melas", blurb: "Sell food, clothes and crafts at festival markets.", href: "/bazaar", cta: "GoDesi Bazaar" },
      { name: "Cooking classes", blurb: "Teach regional recipes in person or on video.", href: "/gigs", cta: "Sell a gig" },
      { name: "Dance and music lessons", blurb: "Bharatanatyam, Kathak, Bollywood, tabla or harmonium for kids and adults.", href: "/gigs", cta: "Sell a gig" },
      { name: "Answer buyer requests", blurb: "People post what they need; reply with your offer.", href: "/leads", cta: "See requests" },
      { name: "Pooja and religious services", blurb: "Pandits and priests can list services and take bookings.", href: "/add-business", cta: "List it free" },
      { name: "Join the GoDesi media team", blurb: "Report community news, host shows and build a following.", href: "/media/join", cta: "Join" },
    ],
  },
];

export const EARN_IDEA_COUNT = EARN_CATEGORIES.reduce(
  (sum, category) => sum + category.ideas.length,
  0,
);

export const AFFILIATE_NETWORKS = [
  { name: "Awin", href: "https://www.awin.com/", blurb: "Large global network with many retail and travel brands." },
  { name: "CJ Affiliate", href: "https://www.cj.com/", blurb: "One of the oldest networks; many big US retailers." },
  { name: "Impact", href: "https://impact.com/", blurb: "Partnership platform used by many apps and subscription brands." },
  { name: "FlexOffers", href: "https://www.flexoffers.com/", blurb: "Thousands of programs; friendly to smaller publishers." },
];

/** Named as research leads only: GoDesi has no approved partnership or link with these. */
export const PROGRAMS_TO_INVESTIGATE = [
  "Freecash",
  "DoorDash",
  "Upside",
  "Fundrise",
  "Rocket Money",
  "Swagbucks",
];

export const PARTNER_OFFERS = [
  {
    name: "Temu influencer program",
    icon: "🛍️",
    href: "https://temu.to/k/ue3yf90kwvi",
    code: "ina040777",
    cta: "Join on Temu →",
    brand: "Temu",
    blurb:
      "Sign up through this link and verify your social media account. Temu advertises free products worth up to $500 for new influencers, and you can then earn by sharing your own Temu links.",
  },
  {
    name: "Rakuten cash back",
    icon: "💜",
    href: RAKUTEN_REFERRAL,
    code: null,
    cta: "Join Rakuten free →",
    brand: "Rakuten",
    blurb:
      "Join Rakuten free and get cash back when you shop online at thousands of stores like Walmart, Target and Expedia. New members can get a welcome bonus.",
  },
  {
    name: "Capital One Shopping — Give $80, Get $80",
    icon: "🏷️",
    href: "https://capitaloneshopping.com/r/fcf04305-2c30-4f29-b03a-975d402d4b21",
    code: null,
    cta: "Join Capital One Shopping free →",
    brand: "Capital One Shopping",
    blurb:
      "Free browser extension and app that finds coupons and better prices as you shop. Earn an $80 rewards bonus every time you refer a friend who spends at least $10 (Capital One Shopping terms apply).",
  },
];
