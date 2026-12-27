/**
 * Curated cultural, geographic, and heritage facts for members' current
 * city/state and birthplace ("where I was born"), so every profile has
 * rich local context instead of looking plain.
 */

export type PlaceFact = {
  label: string;
  emoji: string;
  tagline: string;
  facts: string[];
};

const PLACE_CATALOG: { patterns: RegExp[]; fact: PlaceFact }[] = [
  // --- US States & Major Desi Hubs ---
  {
    patterns: [/\bedison\b/i, /\biselin\b/i, /\boak tree\b/i, /\bjersey city\b/i, /\bnew jersey\b/i, /\b,\s*nj\b/i, /^nj$/i],
    fact: {
      label: "New Jersey",
      emoji: "🗽",
      tagline: "The Garden State — Heart of the East Coast Desi Community",
      facts: [
        "Home to Oak Tree Road (Edison & Iselin) and Journal Square (Jersey City), two of the largest South Asian food, jewelry, and cultural corridors in North America.",
        "Known as the Garden State with 130+ miles of Atlantic coastline, thriving pharmaceutical & tech corridors, and the iconic boardwalks of the Jersey Shore.",
      ],
    },
  },
  {
    patterns: [/\bnew york\b/i, /\bnyc\b/i, /\bmanhattan\b/i, /\bqueens\b/i, /\bbrooklyn\b/i, /\blong island\b/i, /\b,\s*ny\b/i, /^ny$/i],
    fact: {
      label: "New York",
      emoji: "🌆",
      tagline: "The Empire State — Global Hub of Finance, Media & Culture",
      facts: [
        "Jackson Heights in Queens is famous worldwide as 'Little India' and one of the most linguistically diverse neighborhoods on Earth.",
        "Home to Wall Street, Broadway, Niagara Falls, and one of the largest South Asian diaspora communities in the United States.",
      ],
    },
  },
  {
    patterns: [/\btexas\b/i, /\bdallas\b/i, /\bfrisco\b/i, /\bplano\b/i, /\bmckinney\b/i, /\bhouston\b/i, /\bsugar land\b/i, /\baustin\b/i, /\b,\s*tx\b/i, /^tx$/i],
    fact: {
      label: "Texas",
      emoji: "🤠",
      tagline: "The Lone Star State — Fast-Growing Tech, Energy & Desi Hub",
      facts: [
        "Dallas–Fort Worth (Frisco, Plano, Irving) and Houston (Sugar Land) host two of the fastest-growing South Asian entrepreneur and family communities in America.",
        "America's energy and spaceflight powerhouse — home to NASA's Johnson Space Center, Austin's 'Silicon Hills,' and legendary hospitality.",
      ],
    },
  },
  {
    patterns: [/\bcalifornia\b/i, /\bfremont\b/i, /\bsan jose\b/i, /\bsunnyvale\b/i, /\bsilicon valley\b/i, /\bbay area\b/i, /\blos angeles\b/i, /\bartesia\b/i, /\bsan francisco\b/i, /\b,\s*ca\b/i, /^ca$/i],
    fact: {
      label: "California",
      emoji: "☀️",
      tagline: "The Golden State — Innovation, Cinema & Pacific Coast Beauty",
      facts: [
        "Silicon Valley and Artesia's Pioneer Boulevard are landmark hubs for Indian-American founders, engineers, and restaurants.",
        "The world's fifth-largest economy on its own, spanning Yosemite's granite peaks, Napa Valley, Hollywood, and 840 miles of Pacific coastline.",
      ],
    },
  },
  {
    patterns: [/\billinois\b/i, /\bchicago\b/i, /\bnaperville\b/i, /\bschaumburg\b/i, /\bdevon\b/i, /\b,\s*il\b/i, /^il$/i],
    fact: {
      label: "Illinois",
      emoji: "🏙️",
      tagline: "The Prairie State — Architecture, Lakeshore & Devon Avenue",
      facts: [
        "Chicago's Devon Avenue is one of America's oldest and most celebrated South Asian shopping and dining streets.",
        "Birthplace of the modern skyscraper, famous for Lake Michigan's skyline, deep-dish pizza, and thriving suburbs like Naperville and Schaumburg.",
      ],
    },
  },
  {
    patterns: [/\bgeorgia\b/i, /\batlanta\b/i, /\balpharetta\b/i, /\bcumming\b/i, /\b,\s*ga\b/i, /^ga$/i],
    fact: {
      label: "Georgia",
      emoji: "🍑",
      tagline: "The Peach State — Southern Hospitality & Booming Tech Corridor",
      facts: [
        "Metro Atlanta (Alpharetta, Johns Creek, Decatur) is one of the fastest-growing South Asian hubs in the Southeast, home to the BAPS Shri Swaminarayan Mandir.",
        "Home to the world's busiest airport (Hartsfield-Jackson) and a major film, fintech, and Fortune 500 headquarters hub.",
      ],
    },
  },
  {
    patterns: [/\bvirginia\b/i, /\bashburn\b/i, /\bfairfax\b/i, /\bherndon\b/i, /\b,\s*va\b/i, /^va$/i],
    fact: {
      label: "Virginia",
      emoji: "🏛️",
      tagline: "The Old Dominion — Data Center Capital & Historic Heartland",
      facts: [
        "Northern Virginia (Ashburn, Herndon, Fairfax) carries a huge share of the world's internet traffic and is home to a vibrant Desi tech and policy community.",
        "Known as the 'Mother of Presidents,' stretching from the Blue Ridge Mountains to the Chesapeake Bay.",
      ],
    },
  },
  {
    patterns: [/\bpennsylvania\b/i, /\bphiladelphia\b/i, /\bpittsburgh\b/i, /\bking of prussia\b/i, /\b,\s*pa\b/i, /^pa$/i],
    fact: {
      label: "Pennsylvania",
      emoji: "🔔",
      tagline: "The Keystone State — American History, Medicine & Universities",
      facts: [
        "Philadelphia is where both the Declaration of Independence and the U.S. Constitution were signed.",
        "Home to world-renowned universities, healthcare systems, and growing South Asian communities across Greater Philly, Bensalem, and Pittsburgh.",
      ],
    },
  },
  {
    patterns: [/\bflorida\b/i, /\bmiami\b/i, /\borlando\b/i, /\btampa\b/i, /\bjacksonville\b/i, /\b,\s*fl\b/i, /^fl$/i],
    fact: {
      label: "Florida",
      emoji: "🌴",
      tagline: "The Sunshine State — Coastlines, Tourism & Year-Round Warmth",
      facts: [
        "Boasts over 1,350 miles of coastline, the Everglades, and NASA's Kennedy Space Center.",
        "Tampa, Orlando, and South Florida host thriving South Asian business, hospitality, and healthcare communities.",
      ],
    },
  },
  {
    patterns: [/\bmassachusetts\b/i, /\bboston\b/i, /\bcambridge\b/i, /\b,\s*ma\b/i, /^ma$/i],
    fact: {
      label: "Massachusetts",
      emoji: "🎓",
      tagline: "The Bay State — Higher Education, Biotech & New England Charm",
      facts: [
        "Greater Boston is home to Harvard, MIT, and one of the world's premier biotech and medical research ecosystems.",
        "Rich in Revolutionary War history and scenic New England autumn foliage.",
      ],
    },
  },
  {
    patterns: [/\bwashington\b/i, /\bseattle\b/i, /\bbellevue\b/i, /\bredmond\b/i, /\b,\s*wa\b/i, /^wa$/i],
    fact: {
      label: "Washington",
      emoji: "🌲",
      tagline: "The Evergreen State — Cloud Tech, Coffee & Cascade Peaks",
      facts: [
        "Seattle, Bellevue, and Redmond form one of the world's biggest software and cloud-computing hubs with a large South Asian tech community.",
        "Surrounded by Mount Rainier, Puget Sound, and lush Pacific Northwest evergreens.",
      ],
    },
  },
  {
    patterns: [/\bmichigan\b/i, /\bdetroit\b/i, /\bfarmington hills\b/i, /\btroy\b/i, /\bnovi\b/i, /\b,\s*mi\b/i, /^mi$/i],
    fact: {
      label: "Michigan",
      emoji: "🚗",
      tagline: "The Great Lakes State — Automotive Engineering & Freshwater Coasts",
      facts: [
        "Borders four of the five Great Lakes — you are never more than 85 miles from a Great Lake shoreline anywhere in Michigan.",
        "Farmington Hills, Novi, and Troy form one of the Midwest's strongest South Asian engineering and family communities.",
      ],
    },
  },
  {
    patterns: [/\bnorth carolina\b/i, /\bcharlotte\b/i, /\braleigh\b/i, /\bcary\b/i, /\bmorrisville\b/i, /\b,\s*nc\b/i, /^nc$/i],
    fact: {
      label: "North Carolina",
      emoji: "⛰️",
      tagline: "The Tar Heel State — Research Triangle & Blue Ridge Beauty",
      facts: [
        "Cary and Morrisville in the Research Triangle are among the fastest-growing South Asian tech hubs in the United States.",
        "Birthplace of powered flight at Kitty Hawk, stretching from the Outer Banks to the Great Smoky Mountains.",
      ],
    },
  },
  {
    patterns: [/\bmaryland\b/i, /\bbaltimore\b/i, /\brockville\b/i, /\bcolumbia\b/i, /\b,\s*md\b/i, /^md$/i],
    fact: {
      label: "Maryland",
      emoji: "🦀",
      tagline: "The Old Line State — Chesapeake Bay, Biotech & Capitol Corridor",
      facts: [
        "Home to the NIH, Johns Hopkins, and the Chesapeake Bay — the largest estuary in the United States.",
        "Montgomery and Howard Counties host vibrant South Asian professional and cultural communities.",
      ],
    },
  },
  {
    patterns: [/\bohio\b/i, /\bcolumbus\b/i, /\bcleveland\b/i, /\bcincinnati\b/i, /\b,\s*oh\b/i, /^oh$/i],
    fact: {
      label: "Ohio",
      emoji: "✈️",
      tagline: "The Buckeye State — Birthplace of Aviation & Midwest Innovation",
      facts: [
        "Home of the Wright brothers, Neil Armstrong, and 25 NASA astronauts.",
        "Columbus, Cleveland, and Cincinnati anchor major healthcare, finance, and university communities.",
      ],
    },
  },

  // --- Indian States & Major Cities ---
  {
    patterns: [/\bpunjab\b/i, /\bamritsar\b/i, /\bludhiana\b/i, /\bjalandhar\b/i, /\bpatiala\b/i, /\bchandigarh\b/i],
    fact: {
      label: "Punjab",
      emoji: "🌾",
      tagline: "Land of Five Rivers — Warmth, Bhangra & India's Breadbasket",
      facts: [
        "Home to the Golden Temple (Sri Harmandir Sahib) in Amritsar, whose community langar feeds over 100,000 people free every single day.",
        "Celebrated worldwide for Bhangra, soulful Sufi music, entrepreneurial drive, and legendary Punjabi hospitality.",
      ],
    },
  },
  {
    patterns: [/\bgujarat\b/i, /\bahmedabad\b/i, /\bsurat\b/i, /\bvadodara\b/i, /\bbaroda\b/i, /\brajkot\b/i, /\banand\b/i],
    fact: {
      label: "Gujarat",
      emoji: "🦁",
      tagline: "Jewel of Western India — Enterprise, Garba & Gir Lions",
      facts: [
        "Home to the world's only wild Asiatic lions (Gir Forest), the white salt desert of Rann of Kutch, and the 182-meter Statue of Unity.",
        "Famous for vibrant Navratri Garba, vegetarian culinary traditions, diamond cutting in Surat, and a global spirit of entrepreneurship.",
      ],
    },
  },
  {
    patterns: [/\bmaharashtra\b/i, /\bmumbai\b/i, /\bbombay\b/i, /\bpune\b/i, /\bnagpur\b/i, /\bnashik\b/i],
    fact: {
      label: "Maharashtra",
      emoji: "🎬",
      tagline: "Land of Mumbai, Pune & the Sahyadri Forts",
      facts: [
        "Mumbai is India's financial capital and the heart of Bollywood, while Pune is revered as the 'Oxford of the East' and an IT powerhouse.",
        "Home to UNESCO World Heritage treasures like the Ajanta and Ellora Caves, majestic Maratha forts, and grand Ganesh Chaturthi celebrations.",
      ],
    },
  },
  {
    patterns: [/\bdelhi\b/i, /\bnew delhi\b/i, /\bgurgaon\b/i, /\bgurugram\b/i, /\bnoida\b/i],
    fact: {
      label: "Delhi & NCR",
      emoji: "🕌",
      tagline: "India's Capital — Centuries of History & Street Food Heaven",
      facts: [
        "Blends seven historic cities with modern India — from the Red Fort, Qutub Minar, and Humayun's Tomb to India Gate and Chandni Chowk.",
        "Renowned across the world for its chaat, kebabs, parathas, and dynamic startup ecosystem across Delhi, Gurugram, and Noida.",
      ],
    },
  },
  {
    patterns: [/\btelangana\b/i, /\bhyderabad\b/i, /\bsecunderabad\b/i, /\bwarangal\b/i],
    fact: {
      label: "Telangana & Hyderabad",
      emoji: "💎",
      tagline: "City of Pearls, Biryani & HITEC Innovation",
      facts: [
        "Hyderabad's historic Golconda region once produced the legendary Koh-i-Noor diamond, and the Charminar has stood since 1591.",
        "Famous worldwide for Hyderabadi Dum Biryani, Irani chai, Tollywood cinema, and its booming global tech & pharma hub.",
      ],
    },
  },
  {
    patterns: [/\bandhra\b/i, /\bvijayawada\b/i, /\bvisakhapatnam\b/i, /\bvizag\b/i, /\btirupati\b/i, /\bguntur\b/i],
    fact: {
      label: "Andhra Pradesh",
      emoji: "🌶️",
      tagline: "Rice Bowl of India — Sacred Temples & Coastal Heritage",
      facts: [
        "Home to Sri Venkateswara Temple in Tirupati — one of the most visited sacred pilgrimage sites in the world — and the scenic Bay of Bengal coast at Visakhapatnam.",
        "Celebrated for classical Kuchipudi dance, spicy Andhra cuisine, and a powerhouse community of global technologists and physicians.",
      ],
    },
  },
  {
    patterns: [/\bkarnataka\b/i, /\bbengaluru\b/i, /\bbangalore\b/i, /\bmysuru\b/i, /\bmysore\b/i, /\bmangalore\b/i],
    fact: {
      label: "Karnataka",
      emoji: "💻",
      tagline: "Silicon Valley of India, Royal Palaces & Coffee Hills",
      facts: [
        "Bengaluru is India's tech and startup capital, while Coorg and Chikmagalur grow the majority of India's aromatic coffee.",
        "Home to UNESCO heritage ruins at Hampi, the illuminated Mysore Palace, and lush Western Ghats waterfalls.",
      ],
    },
  },
  {
    patterns: [/\btamil nadu\b/i, /\bchennai\b/i, /\bmadras\b/i, /\bcoimbatore\b/i, /\bmadurai\b/i],
    fact: {
      label: "Tamil Nadu",
      emoji: "🛕",
      tagline: "Land of Living Chola Temples, Classical Arts & Filter Coffee",
      facts: [
        "Tamil is one of the oldest living classical languages in the world, celebrated through Bharatanatyam dance, Carnatic music, and towering temple gopurams.",
        "Chennai is both a cultural capital along Marina Beach and India's premier hub for automotive engineering, SaaS, and healthcare.",
      ],
    },
  },
  {
    patterns: [/\bkerala\b/i, /\bkochi\b/i, /\bcochin\b/i, /\btrivandrum\b/i, /\bthiruvananthapuram\b/i, /\bkozhikode\b/i],
    fact: {
      label: "Kerala",
      emoji: "🛶",
      tagline: "God's Own Country — Backwaters, Spices & Highest Literacy",
      facts: [
        "Famous for serene houseboat backwaters in Alleppey, misty tea gardens in Munnar, Ayurveda, and historic Malabar spice trade routes.",
        "Leads India in literacy and healthcare indicators, with rich traditions like Kathakali dance and festive Onam Sadya feasts.",
      ],
    },
  },
  {
    patterns: [/\brajasthan\b/i, /\bjaipur\b/i, /\budaipur\b/i, /\bjodhpur\b/i, /\bjaisalmer\b/i, /\bbikaner\b/i],
    fact: {
      label: "Rajasthan",
      emoji: "🏰",
      tagline: "Land of Kings — Palaces, Desert Forts & Royal Hospitality",
      facts: [
        "Home to the Pink City (Jaipur), the City of Lakes (Udaipur), the Blue City (Jodhpur), and the golden dunes of Jaisalmer.",
        "Celebrated for vibrant folk music, gemstone craftsmanship, hand-block textiles, and the warm greeting 'Padharo Mhare Des.'",
      ],
    },
  },
  {
    patterns: [/\buttar pradesh\b/i, /\blucknow\b/i, /\bvaranasi\b/i, /\bagra\b/i, /\bkanpur\b/i, /\ballahabad\b/i, /\bprayagraj\b/i, /\bmathura\b/i, /\bayodhya\b/i],
    fact: {
      label: "Uttar Pradesh",
      emoji: "🕌",
      tagline: "Heartland of the Ganges — The Taj Mahal, Varanasi & Awadhi Culture",
      facts: [
        "Home to the Taj Mahal in Agra, Varanasi (one of the world's oldest continuously inhabited cities), and the timeless refinement of Lucknow's Awadhi cuisine and tehzeeb.",
        "Cradle of classical Kathak dance, Hindi & Urdu literature, and grand festivals along the sacred Ganga and Yamuna rivers.",
      ],
    },
  },
  {
    patterns: [/\bwest bengal\b/i, /\bkolkata\b/i, /\bcalcutta\b/i, /\bdarjeeling\b/i, /\bsiliguri\b/i],
    fact: {
      label: "West Bengal",
      emoji: "📚",
      tagline: "Cultural Capital of India — Literature, Cinema, Tea & Durga Puja",
      facts: [
        "Home to Nobel laureate Rabindranath Tagore, master filmmaker Satyajit Ray, Darjeeling's Himalayan tea gardens, and the Sundarbans mangrove forest.",
        "Kolkata's UNESCO-recognized Durga Puja transforms the entire city into an open-air art and music festival every autumn.",
      ],
    },
  },
  {
    patterns: [/\bharyana\b/i, /\bfaridabad\b/i, /\bpanipat\b/i, /\bambala\b/i, /\bkarnal\b/i, /\brohtak\b/i, /\bhisar\b/i],
    fact: {
      label: "Haryana",
      emoji: "🏅",
      tagline: "Land of Champions, Ancient Kurukshetra & Modern Enterprise",
      facts: [
        "Produces a remarkable share of India's Olympic and Commonwealth medalists in wrestling, boxing, and athletics.",
        "Home to historic Kurukshetra and Gurugram's booming Fortune 500 corporate skyline.",
      ],
    },
  },
  {
    patterns: [/\bbihar\b/i, /\bpatna\b/i, /\bgaya\b/i, /\bbodh gaya\b/i, /\bnalanda\b/i],
    fact: {
      label: "Bihar",
      emoji: "🪷",
      tagline: "Cradle of Ancient Learning — Bodh Gaya, Nalanda & Mithila Art",
      facts: [
        "Home to Bodh Gaya (where Siddhartha Gautama attained enlightenment) and ancient Nalanda University, one of the world's earliest residential universities.",
        "Famous for intricate Madhubani (Mithila) paintings, Chhath Puja devotion, and fiery intellectual tradition.",
      ],
    },
  },
  {
    patterns: [/\bmadhya pradesh\b/i, /\bindore\b/i, /\bbhopal\b/i, /\bgwalior\b/i, /\bjabalpur\b/i, /\bujjain\b/i],
    fact: {
      label: "Madhya Pradesh",
      emoji: "🐅",
      tagline: "The Heart of India — Tiger Reserves, Heritage & Cleanest Cities",
      facts: [
        "Known as the Tiger State of India (Kanha, Bandhavgarh, Pench) and home to UNESCO heritage sites at Khajuraho, Sanchi, and Bhimbetka.",
        "Indore has repeatedly been named India's cleanest city and is legendary for its late-night Sarafa Bazaar street food.",
      ],
    },
  },
  {
    patterns: [/\bgoa\b/i, /\bpanaji\b/i, /\bmargao\b/i],
    fact: {
      label: "Goa",
      emoji: "🏖️",
      tagline: "Pearl of the Orient — Golden Beaches, Music & Susegad Spirit",
      facts: [
        "Blends Konkani warmth, golden Arabian Sea beaches, spice plantations, and UNESCO-listed Baroque architecture.",
        "Celebrated for its laid-back 'susegad' lifestyle, seafood curries, and vibrant music festivals.",
      ],
    },
  },
  {
    patterns: [/\bhimachal\b/i, /\bshimla\b/i, /\bmanali\b/i, /\bdharamshala\b/i, /\bkullu\b/i],
    fact: {
      label: "Himachal Pradesh",
      emoji: "🏔️",
      tagline: "Dev Bhoomi — Himalayan Valleys, Apple Orchards & Mountain Air",
      facts: [
        "Nestled in the western Himalayas, famed for Shimla's heritage railway, Dharamshala's serene monasteries, and lush Kullu–Manali valleys.",
        "Known as 'Apple State of India' with snow-fed rivers and warm mountain hospitality.",
      ],
    },
  },
  {
    patterns: [/\buttarakhand\b/i, /\bdehradun\b/i, /\brishikesh\b/i, /\bharidwar\b/i, /\bnainital\b/i],
    fact: {
      label: "Uttarakhand",
      emoji: "🧘",
      tagline: "Land of the Gods — Rishikesh, Sacred Rivers & Himalayan Peaks",
      facts: [
        "Rishikesh is celebrated worldwide as the Yoga Capital of the World, where the emerald Ganga descends from the Himalayas.",
        "Home to Jim Corbett National Park (India's first national park), Nainital's lakes, and the Char Dham pilgrimage trails.",
      ],
    },
  },
  {
    patterns: [/\bodisha\b/i, /\borissa\b/i, /\bbhubaneswar\b/i, /\bpuri\b/i, /\bcuttack\b/i],
    fact: {
      label: "Odisha",
      emoji: "🌊",
      tagline: "Soul of Incredible India — Konark, Puri & Classical Odissi",
      facts: [
        "Home to the 13th-century Konark Sun Temple, the grand Puri Rath Yatra, and Chilika Lake — Asia's largest brackish-water lagoon.",
        "Renowned for graceful Odissi classical dance, silver filigree craftsmanship, and Pattachitra art.",
      ],
    },
  },
  {
    patterns: [/\bassam\b/i, /\bguwahati\b/i, /\bdibrugarh\b/i],
    fact: {
      label: "Assam",
      emoji: "🍵",
      tagline: "Gateway to Northeast India — Brahmaputra, Tea & Kaziranga",
      facts: [
        "Produces over half of India's iconic bold Assam tea and hosts the majestic Brahmaputra River.",
        "Kaziranga National Park shelters the world's largest population of the one-horned Indian rhinoceros.",
      ],
    },
  },
  {
    patterns: [/\bjammu\b/i, /\bkashmir\b/i, /\bsrinagar\b/i],
    fact: {
      label: "Jammu & Kashmir",
      emoji: "❄️",
      tagline: "Paradise on Earth — Saffron Valleys, Dal Lake & Pashmina Craft",
      facts: [
        "Famous for Srinagar's Dal Lake shikaras, Pampore's fragrant saffron fields, hand-woven Pashmina shawls, and alpine meadows in Gulmarg.",
        "Warm Kashmiri Kahwa tea and centuries-old walnut-wood artistry are treasured around the world.",
      ],
    },
  },

  // --- International Hubs & South Asian Neighbors ---
  {
    patterns: [/\bcanada\b/i, /\btoronto\b/i, /\bbrampton\b/i, /\bmississauga\b/i, /\bvancouver\b/i, /\bsurrey\b/i, /\bontario\b/i],
    fact: {
      label: "Canada",
      emoji: "🍁",
      tagline: "Great White North — Multicultural Cities & Natural Wonder",
      facts: [
        "Greater Toronto (Brampton, Mississauga) and Metro Vancouver (Surrey) host some of the largest and most vibrant South Asian communities outside South Asia.",
        "Home to more lakes than the rest of the world combined, breathtaking Rocky Mountain peaks, and famously welcoming neighborhoods.",
      ],
    },
  },
  {
    patterns: [/\bunited kingdom\b/i, /\blondon\b/i, /\bleicester\b/i, /\bbirmingham\b/i, /\bmanchester\b/i, /\b,\s*uk\b/i, /^uk$/i],
    fact: {
      label: "United Kingdom",
      emoji: "🇬🇧",
      tagline: "Historic Cities & Generations of British South Asian Heritage",
      facts: [
        "London (Southall, Wembley), Leicester's Golden Mile, and Birmingham are celebrated centers of British South Asian culture, cuisine, and enterprise.",
        "Blends centuries of royal heritage, world-class universities, and global finance.",
      ],
    },
  },
  {
    patterns: [/\bpakistan\b/i, /\blahore\b/i, /\bkarachi\b/i, /\bislamabad\b/i],
    fact: {
      label: "Pakistan",
      emoji: "🏔️",
      tagline: "Land of Indus Heritage, Karakoram Peaks & Qawwali",
      facts: [
        "Home to K2 (the world's second-highest peak), ancient Mohenjo-daro, and Lahore's historic Mughal gardens and vibrant food streets.",
        "Renowned globally for soulful Qawwali music, cricket passion, and warm hospitality.",
      ],
    },
  },
  {
    patterns: [/\bbangladesh\b/i, /\bdhaka\b/i, /\bchittagong\b/i, /\bsylhet\b/i],
    fact: {
      label: "Bangladesh",
      emoji: "🌿",
      tagline: "Land of Rivers — Sundarbans, Poetry & Textile Craftsmanship",
      facts: [
        "Crisscrossed by hundreds of lush rivers and home to Cox's Bazar, one of the longest natural sea beaches in the world.",
        "Celebrated for rich Bengali literature, Jamdani weaving, and vibrant culinary traditions.",
      ],
    },
  },
  {
    patterns: [/\bnepal\b/i, /\bkathmandu\b/i, /\bpokhara\b/i],
    fact: {
      label: "Nepal",
      emoji: "🏔️",
      tagline: "Roof of the World — Mount Everest & Himalayan Warmth",
      facts: [
        "Home to eight of the world's ten tallest mountains, including Mount Everest (Sagarmatha), plus Lumbini — birthplace of the Buddha.",
        "Celebrated for Kathmandu Valley's ancient temples, Sherpa resilience, and heartfelt hospitality.",
      ],
    },
  },
  {
    patterns: [/\bindia\b/i],
    fact: {
      label: "India",
      emoji: "🇮🇳",
      tagline: "Incredible India — 28 States, 22 Official Languages & Timeless Heritage",
      facts: [
        "Birthplace of yoga, Ayurveda, chess, and the decimal system — blending 5,000+ years of civilization with one of the world's fastest-growing digital economies.",
        "Celebrated globally for its regional cuisines, classical arts, festivals of light and color, and tight-knit family traditions.",
      ],
    },
  },
];

/** Extracts the member's birthplace / hometown from User.profileFacts JSON. */
export function extractBornIn(profileFacts: unknown): string | null {
  if (!profileFacts || typeof profileFacts !== "object") return null;
  const raw = (profileFacts as Record<string, unknown>).bornIn;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().slice(0, 120);
  return trimmed || null;
}

/** Extracts the member's optional RSS / vlog / blog feed URL from User.profileFacts JSON. */
export function extractRssFeedUrl(profileFacts: unknown): string | null {
  if (!profileFacts || typeof profileFacts !== "object") return null;
  const raw = (profileFacts as Record<string, unknown>).rssFeedUrl;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().slice(0, 300);
  return trimmed || null;
}

/** Matches a member's free-text city, state, or birthplace to curated local facts. */
export function placeFactFor(raw: string | null | undefined): PlaceFact | null {
  if (!raw?.trim()) return null;
  const input = raw.trim();
  for (const entry of PLACE_CATALOG) {
    if (entry.patterns.some((re) => re.test(input))) {
      return entry.fact;
    }
  }
  return null;
}
