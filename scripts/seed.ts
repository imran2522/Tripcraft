import { loadEnvConfig } from "@next/env";
import { ObjectId } from "mongodb";
import { embedDocuments, getEmbeddingConfig } from "@/lib/ai/embed";
import type {
  Destination,
  GuideChunk,
  ItineraryDay,
  ItineraryDayItem,
  Trip,
} from "@/lib/db/types";
import { SITE_NAME } from "@/lib/site";

interface DestinationSeed {
  slug: string;
  name: string;
  country: string;
  region: string;
  summary: string;
  tags: string[];
  bestMonths: number[];
  avgDailyBudget: {
    low: number;
    mid: number;
    high: number;
    currency: string;
  };
  chunks: Array<{ id: string; topic: string; text: string; title?: string }>;
}

const destinations: DestinationSeed[] = [
  {
    slug: "istanbul",
    name: "Istanbul",
    country: "Turkey",
    region: "Marmara",
    summary:
      "A layered city where ferries, markets, neighbourhood cafes, and monumental architecture connect two continents.",
    tags: ["food", "history", "architecture", "markets", "coast"],
    bestMonths: [4, 5, 9, 10],
    avgDailyBudget: { low: 45, mid: 100, high: 220, currency: "TRY" },
    chunks: [
      {
        id: "istanbul-food",
        topic: "food",
        text: "For a simple Istanbul breakfast, look for a small lokanta or bakery serving simit, olives, cheese, tomatoes, and strong tea rather than relying only on hotel buffets. At lunch, a tray-service esnaf lokantası is a practical way to sample soups and vegetable dishes; point to what looks fresh if menus are unfamiliar. Fish sandwiches near the Galata Bridge are convenient, while quieter side streets often offer better value. Ask whether a listed price is per portion, and carry cash for modest bakeries and tea gardens.",
      },
      {
        id: "istanbul-sights",
        topic: "sights",
        text: "The historic peninsula rewards an early start: walk between Sultanahmet's major monuments before tour groups arrive, then pause in a shaded courtyard instead of trying to see every interior in one sweep. Modest clothing is appropriate at active religious sites, and visitors should check local opening arrangements before planning around Friday prayer. Across the water, the Galata Tower area gives a useful orientation point, but the surrounding steep lanes are more enjoyable when explored slowly. Leave time for ferry views; the crossing itself is part of the experience.",
      },
      {
        id: "istanbul-neighborhoods",
        topic: "neighborhoods",
        text: "Karakoy mixes working port streets with cafes and galleries, making it a useful base for walking uphill toward Galata. Kadikoy on the Asian side feels more residential and is especially lively around its market streets, where produce shops sit beside casual restaurants. Balat and Fener have colorful historic streets, but they are real neighborhoods rather than theme parks; keep voices low and avoid photographing residents without permission. Pick one district at a time, because steep hills and ferry crossings make a map's short distances misleading.",
      },
      {
        id: "istanbul-transport",
        topic: "transport",
        text: "Istanbul's transit card works across much of the metro, tram, bus, and ferry network, but confirm current fares and card rules at official machines when you arrive. Trams are handy for the historic center; ferries are often the calmer way to cross between European and Asian neighborhoods. Traffic can make road journeys unpredictable, so allow generous time for airport transfers and avoid scheduling a tight connection after a taxi ride. Use licensed taxis, confirm the meter is running, and keep your destination written down for busy periods.",
      },
      {
        id: "istanbul-etiquette",
        topic: "etiquette",
        text: "A warm greeting and a little patience go a long way in Istanbul's busy shops and cafes. Ask before taking close-up photographs of people, remove shoes when a host or sign indicates, and dress respectfully when entering a mosque. At meals, wait for everyone to be served when dining as a group and accept tea as a friendly offer without assuming it is a purchase obligation. Bargaining may be appropriate in some market stalls but not in ordinary grocery stores or restaurants; keep the exchange good-natured and stop if a seller declines.",
      },
      {
        id: "istanbul-planning",
        topic: "planning",
        text: "Plan Istanbul days around a few connected stops rather than crossing the city repeatedly. Morning light works well for outdoor monuments, while a covered market or museum can fill the hottest part of an afternoon. Keep a flexible buffer for ferry waits, queues, and hills, and check weekly closures before choosing a museum day. Comfortable shoes with grip are useful on polished stone and steep lanes. In spring and autumn, evenings near the water can feel cooler than expected, so bring a light layer even after a warm afternoon.",
      },
      {
        id: "istanbul-sights-sultanahmet-morning-walk",
        topic: "sights",
        title: "Sultanahmet's morning walk",
        text: "Sultanahmet is easier to appreciate on foot when the day begins with its outdoor monuments and open courtyards rather than a rush between interiors. Choose a short route that links the main squares, and pause to notice how Byzantine and Ottoman landmarks share the same urban landscape. Leave time for respectful visits to active religious sites, where clothing and photography rules may differ. The district has uneven paving and busy crossings, so plan a slow walk with breaks instead of treating each stop as a quick photograph.",
      },
      {
        id: "istanbul-food-esnaf-lokantasi-lunch-counter",
        topic: "food",
        title: "Lunch at an esnaf lokantası",
        text: "An esnaf lokantası is a practical setting for a relaxed midday meal, with home-style dishes displayed for diners to choose from. Look for soups, beans, vegetables, rice, and stews, then ask which options are freshly prepared if the selection is unfamiliar. Pointing politely can help when names are difficult to pronounce. These casual dining rooms are usually busiest around lunch, so be ready to decide without blocking the counter. A simple plate offers a useful contrast to restaurant meals focused on a single regional specialty.",
      },
      {
        id: "istanbul-food-simit-and-tea-breakfast",
        topic: "food",
        title: "Simit and tea for breakfast",
        text: "Simit with tea makes a quick Istanbul breakfast that fits naturally before a walk or ferry crossing. The sesame-crusted ring is often eaten plain or alongside cheese, olives, and sliced vegetables, while strong black tea is served in small tulip-shaped glasses. Take time to sit if you find a quiet tea garden, or keep breakfast simple while heading toward the waterfront. This is a light start rather than a full meal, so travelers planning a long morning walk may want to add fruit or another filling dish.",
      },
      {
        id: "istanbul-food-seafood-away-from-galata-bridge",
        topic: "food",
        title: "Seafood away from Galata Bridge",
        text: "For a seafood meal near the Golden Horn, compare the busy waterfront stalls with quieter streets a short walk away. Grilled fish, seasonal greens, and simple salads are common choices, but menus and preparations differ from one kitchen to another. Ask what fish is available and how it is served before ordering, especially if you prefer a lighter meal. The bridge area is a lively place to watch ferries and anglers, yet a nearby side street can make it easier to sit and eat without the constant movement of the waterfront.",
      },
      {
        id: "istanbul-neighborhoods-karakoy-to-galata-on-foot",
        topic: "neighborhoods",
        title: "Walking from Karakoy to Galata",
        text: "Karakoy's waterfront and workshop streets lead into the steep lanes climbing toward Galata. The walk is short on a map but demanding in places, with stairs, cobbles, and vehicle traffic shaping the route. Pause at a cafe or small square rather than trying to climb continuously, and look back toward the water as the view opens. The district shifts from working port activity to galleries and older residential streets, making it a rewarding route for noticing city layers. Supportive shoes help on the sloped and sometimes slick pavement.",
      },
      {
        id: "istanbul-neighborhoods-kadikoy-market-streets",
        topic: "neighborhoods",
        title: "Kadikoy's market streets",
        text: "Kadikoy's market quarter on the Asian side is a lively place to see everyday shopping alongside casual restaurants. Produce sellers, fish counters, bakeries, and small food shops cluster along walkable streets, while nearby lanes become calmer as you move away from the busiest stretch. Arrive with time to browse rather than treating the market as a single stop, and keep doorways clear as residents move through the area. A ferry crossing makes the neighborhood feel like a distinct outing, so avoid packing it between several distant European-side visits.",
      },
      {
        id: "istanbul-neighborhoods-balat-and-fener-residential-lanes",
        topic: "neighborhoods",
        title: "Balat and Fener's residential lanes",
        text: "Balat and Fener reward a slow walk through sloping streets, old apartment fronts, neighborhood shops, and quiet courtyards. Their colorful buildings are part of lived-in residential areas, not staged scenery, so keep voices low and avoid blocking entrances for photographs. Take the uphill sections gradually and leave room for local errands on narrow sidewalks. The district's layered religious and architectural history becomes clearer when you notice small details rather than searching for a single landmark. Ask before photographing residents, and do not enter private courtyards or doorways.",
      },
      {
        id: "istanbul-transport-ferries-between-europe-and-asia",
        topic: "transport",
        title: "Ferries between Europe and Asia",
        text: "Public ferries make the Bosphorus crossing part of the journey rather than simply a way to reach another district. A ride between European and Asian neighborhoods offers open-water views, changing city silhouettes, and a calmer break from road traffic. Check the destination carefully before boarding because different services connect different piers, and leave flexibility around the crossing rather than scheduling an immediate appointment on arrival. Ferries work especially well when a day pairs a waterfront neighborhood with another area on the opposite shore. Keep wind protection handy on open decks.",
      },
      {
        id: "istanbul-etiquette-mosque-visit-customs",
        topic: "etiquette",
        title: "Customs at an active mosque",
        text: "Visitors at an active mosque should follow posted guidance and the example of local worshippers. Dress modestly, cover shoulders and knees, and remove shoes where requested; some sites provide coverings, but bringing a light layer is useful. Keep voices low, avoid walking in front of people praying, and do not photograph worshippers without permission. Visiting areas may be separated from prayer spaces, and access can change around religious observances. A patient attitude helps when a space is busy or temporarily unavailable, and respectful conduct matters more than trying to see every interior.",
      },
      {
        id: "istanbul-planning-hills-and-evening-layers",
        topic: "planning",
        title: "Hills and cool evening layers",
        text: "Istanbul's hills can turn a short connection into a tiring walk, particularly between the waterfront and higher neighborhoods. Group stops by district and use transit for steep crossings when energy is low. Spring and autumn afternoons may feel mild while breezes near the Bosphorus make evenings noticeably cooler, so a light layer is useful even after a sunny day. Comfortable shoes with traction help on polished paving and steps. Leave open time for rests at a waterfront bench or tea garden instead of filling the day with back-to-back uphill routes.",
      },
    ],
  },
  {
    slug: "cappadocia",
    name: "Cappadocia",
    country: "Turkey",
    region: "Central Anatolia",
    summary:
      "A high, dry plateau of volcanic valleys, cave architecture, small towns, and dawn balloon flights that depend on weather.",
    tags: ["landscapes", "history", "hiking", "villages", "food"],
    bestMonths: [4, 5, 9, 10],
    avgDailyBudget: { low: 55, mid: 125, high: 280, currency: "TRY" },
    chunks: [
      {
        id: "cappadocia-food",
        topic: "food",
        text: "Cappadocian meals often feature slow-cooked beans, grilled vegetables, soups, and breads that suit the region's cool evenings. Testi kebab is presented in a sealed clay pot at some restaurants; ask how long it takes and whether it is prepared to order rather than expecting a quick meal. Small village bakeries make a good stop before a walk, while town cafes are useful for tea between excursions. Menus can be geared to tour schedules, so confirm serving hours early if staying outside a larger town.",
      },
      {
        id: "cappadocia-sights",
        topic: "sights",
        text: "The open-air museum near Goreme is best visited early, when paths are cooler and the decorated rock-cut churches are less crowded. A guided visit can explain how these spaces were used without treating every carved room as interchangeable. Valley trails reveal changing layers of volcanic rock, but routes are not always clearly marked, so download an offline map and ask locally about current conditions. Balloon flights are weather-dependent and may be cancelled for safety; keep a flexible backup plan rather than making the flight the only purpose of the trip.",
      },
      {
        id: "cappadocia-neighborhoods",
        topic: "neighborhoods",
        text: "Goreme is convenient for trail access and early tour pickups, with plenty of modest restaurants clustered near the center. Uchisar rises above the plateau and has broad views, though its slopes are tiring without a vehicle. Avanos feels more connected to everyday river-town life and local pottery workshops, while Urgup offers a wider range of stays and evening dining. Choose lodging based on transport needs rather than the word cave alone; rooms vary in temperature, stairs, and accessibility, so ask specific questions before booking.",
      },
      {
        id: "cappadocia-transport",
        topic: "transport",
        text: "The region's towns and valleys are spread out, and public buses do not serve every trailhead at convenient times. Shared tours, a prearranged driver, or a rental car can make a multi-valley day easier, but avoid driving unfamiliar rural roads after dark. Confirm exactly where a tour pickup will occur and how early it begins. For independent hikes, carry water and let your accommodation know your route. Airport transfers from Kayseri or Nevsehir require planning; compare the actual arrival time with transfer schedules before choosing a flight.",
      },
      {
        id: "cappadocia-etiquette",
        topic: "etiquette",
        text: "Cappadocia's valleys and cave dwellings are both a landscape and a lived-in region. Stay on signed paths where possible, do not climb fragile formations, and never enter an apparently empty cave or courtyard without permission. In villages, ask before photographing residents, workshops, or private property. Small purchases from makers are more respectful than treating a studio as a free display, and it is fine to decline a sales offer politely. At religious or historic interiors, follow posted rules and keep voices low when other visitors are observing.",
      },
      {
        id: "cappadocia-planning",
        topic: "planning",
        text: "The plateau can be sunny in the daytime and surprisingly cold before dawn, so layers matter even in warmer months. Bring sturdy shoes, water, and sun protection for exposed trails; after rain, soft tuff paths may become slippery or muddy. Schedule a balloon flight on the first available morning of a longer stay so a weather cancellation leaves another chance. Allow time to rest between hikes because the altitude and dry air can feel tiring. Spring and autumn are comfortable seasons, but weather varies from day to day.",
      },
      {
        id: "cappadocia-food-testi-kebab-as-a-slow-meal",
        topic: "food",
        title: "Testi kebab as a slow meal",
        text: "Testi kebab is a regional stew cooked in a sealed clay pot and opened at the table in some local restaurants. Because the preparation takes time, it suits an unhurried evening meal better than a quick stop between excursions. Ask how it is made and whether it is prepared individually, since serving styles vary. The dish is often accompanied by bread, rice, or vegetables, and its presentation is part of the experience. Share it as a chance to slow down after a day outdoors rather than expecting every meal to be a theatrical specialty.",
      },
      {
        id: "cappadocia-food-village-breads-and-breakfast",
        topic: "food",
        title: "Village breads and breakfast",
        text: "A simple breakfast in Cappadocia often combines bread, cheese, olives, eggs, tomatoes, and tea, with regional variation from one household or cafe to another. In smaller villages, bakeries can be useful places to pick up bread before a walk, while a longer breakfast gives time to prepare for an early excursion. Ask about ingredients if you have dietary needs, since local breads and spreads may contain items that are not obvious. Carry a snack and water for trails, where food options can be far apart.",
      },
      {
        id: "cappadocia-sights-reading-rock-cut-churches",
        topic: "sights",
        title: "Reading the rock-cut churches",
        text: "The rock-cut churches around Goreme are more meaningful when viewed as carefully shaped community spaces rather than interchangeable caves. Notice the carved columns, painted surfaces, and small architectural details that reveal how people adapted volcanic stone for worship and shelter. A guide or a short orientation can help explain the imagery without rushing through the rooms. Follow barriers and photography rules, since decorated interiors are fragile and visitor movement can cause wear. Pair the visit with time outdoors to understand how the churches sit within the surrounding tuff landscape.",
      },
      {
        id: "cappadocia-neighborhoods-avanos-river-town",
        topic: "neighborhoods",
        title: "Avanos as a river town",
        text: "Avanos offers a different pace from the valley-oriented stays around Goreme, with daily life shaped by the Kizilirmak River and a long pottery tradition. Walk through the central streets, notice workshops, and allow time to see how local craft is practiced rather than treating studios as display rooms. The flatter town center can be a welcome change after steep valley paths. River crossings and views provide orientation, while cafes and ordinary shops make it easy to pause. Choose this area for a cultural outing, not as a substitute for trail access elsewhere.",
      },
      {
        id: "cappadocia-transport-connecting-valleys-without-a-car",
        topic: "transport",
        title: "Connecting valleys without a car",
        text: "Cappadocia's valleys are spread across a broad plateau, and trailheads do not always connect conveniently by public transport. A day can be easier when planned around one valley and a nearby town, with a prearranged ride or shared excursion for longer gaps. Confirm the pickup location with a local host and keep a map available offline in case mobile coverage is uneven. Avoid assuming that a trail exit will have a ride waiting. Carry water and tell someone your walking plan when exploring independently.",
      },
      {
        id: "cappadocia-etiquette-protecting-fragile-tuff",
        topic: "etiquette",
        title: "Protecting fragile tuff formations",
        text: "The soft volcanic tuff that shapes Cappadocia's valleys can be damaged by climbing, carving, or leaving marked trails. Stay on established paths where possible and do not enter a cave, courtyard, or rock-cut space that appears private or closed. Keep litter with you until you find a suitable bin, and avoid touching painted surfaces in historic interiors. Local residents still use many buildings and paths, so ask before taking photographs near homes or workshops. Treating the landscape gently helps preserve the formations for both visitors and the people who live nearby.",
      },
      {
        id: "cappadocia-planning-cold-before-sunrise",
        topic: "planning",
        title: "Cold before sunrise",
        text: "Dawn outings on the Anatolian plateau can feel cold even when afternoons are warm, because the air is dry and temperatures shift quickly. Wear layers that can be removed later, and keep hands and ears covered if you expect to spend time outside before sunrise. Balloon launches depend on wind and other safety conditions, so a planned flight may not go ahead. Build flexibility into a multi-day stay and choose a walk, museum, or relaxed breakfast as a backup. This approach makes an early start worthwhile without relying on one weather-dependent activity.",
      },
      {
        id: "cappadocia-planning-valley-walks-after-rain",
        topic: "planning",
        title: "Valley walks after rain",
        text: "Rain changes the feel of Cappadocia's valley trails, where soft tuff, fine dust, and narrow gullies can become slippery or muddy. Check conditions locally before setting out, choose shoes with grip, and avoid steep sections if the surface feels unstable. A shorter loop near a town can be a better choice than committing to a long route with limited exits. Carry water and sun cover on clear days, since exposed paths offer little shade. Leave time to clean footwear and rest after a walk rather than planning another distant excursion immediately.",
      },
    ],
  },
  {
    slug: "lisbon",
    name: "Lisbon",
    country: "Portugal",
    region: "Lisbon Metropolitan Area",
    summary:
      "A hilly Atlantic capital with tiled streets, neighborhood markets, seafood, and transit shaped by steep terrain.",
    tags: ["food", "history", "architecture", "coast", "nightlife"],
    bestMonths: [3, 4, 5, 9, 10],
    avgDailyBudget: { low: 55, mid: 125, high: 275, currency: "EUR" },
    chunks: [
      {
        id: "lisbon-food",
        topic: "food",
        text: "Lisbon's everyday food is easy to explore at lunch, when many neighborhood restaurants offer a short menu of grilled fish, soups, and daily specials. Ask what is fresh and check whether a side dish is included before ordering, since habits differ by restaurant. Pastel de nata is best enjoyed warm with coffee, but popular bakeries can have queues at peak times. For a less rushed meal, move one or two streets away from the busiest viewpoint or tram stop. Dinner often starts later than visitors from northern Europe may expect.",
      },
      {
        id: "lisbon-sights",
        topic: "sights",
        text: "Lisbon's viewpoints are rewarding, but the climb between them is part of the visit and can be steep on cobbles. Pair a hilltop stop with a nearby district instead of chasing every lookout on one afternoon. Belém's riverside monuments sit farther from the center; check local opening hours and allow time for transit and queues. Tile facades are beautiful, yet many decorate private homes, so avoid leaning on walls or entering building entrances for photographs. The riverfront is pleasant around sunset, when the light softens and the paths are cooler.",
      },
      {
        id: "lisbon-neighborhoods",
        topic: "neighborhoods",
        text: "Baixa is convenient for first-time navigation and central transit, while Chiado brings theaters, bookshops, and busy cafe streets. Alfama's lanes reward an unhurried wander but are steep and residential, so keep noise down at night. Graça has expansive views and a more local feel away from the main squares. Across the city, Campo de Ourique is a comfortable choice for food markets and ordinary daily life. There is no need to cover every district: select one hill area and one flatter riverside or central route each day.",
      },
      {
        id: "lisbon-transport",
        topic: "transport",
        text: "Lisbon's metro, buses, trams, and elevators use different routes, and the best option depends on hills and current service. Check official fare information before loading a transit card, and validate tickets as required. Historic trams can be crowded and slow, so use them for the ride itself rather than a tightly timed connection. A short map distance may involve a steep climb; elevators and funiculars can reduce effort when operating. For the airport, metro is straightforward for many stays, while a taxi or app car may be easier with heavy luggage.",
      },
      {
        id: "lisbon-etiquette",
        topic: "etiquette",
        text: "A quiet hello when entering a small shop or cafe is appreciated, and a polite obrigado or obrigada is an easy courtesy. Keep voices low in narrow residential lanes, particularly late in the evening when sound carries between buildings. Do not block doorways or tram tracks while taking photos, and ask before photographing people at work. Restaurant cover items may appear on the table without being complimentary; politely ask or leave them untouched if you do not want them. Tipping is not compulsory, though rounding up for good service is common.",
      },
      {
        id: "lisbon-planning",
        topic: "planning",
        text: "Lisbon's hills and hard pavement make supportive shoes more useful than a packed sightseeing checklist. Coastal breezes can cool evenings, while summer sun is strong on exposed viewpoints, so bring water and a light layer. Start uphill walks earlier in the day and use the flatter riverfront for an easier afternoon. If you plan a day trip, check train departure stations and return times carefully; different routes can leave from different parts of the city. Reserve popular restaurants when needed, but leave room for spontaneous neighborhood stops.",
      },
      {
        id: "lisbon-food-pastel-de-nata-with-coffee",
        topic: "food",
        title: "Pastel de nata with coffee",
        text: "Pastel de nata, a small custard tart with a crisp pastry shell, is commonly enjoyed with coffee as a pause between walks. It can be a snack rather than a full breakfast, so pair it with something more substantial before a long day on Lisbon's hills. Bakeries across the city make their own versions, and the texture is best appreciated while the pastry is fresh. A light dusting of cinnamon is a familiar accompaniment. Choose a quieter moment away from the busiest viewpoint queues if you want to sit and enjoy it slowly.",
      },
      {
        id: "lisbon-food-grilled-fish-lunch-habit",
        topic: "food",
        title: "Grilled fish at a neighborhood lunch",
        text: "Grilled fish is a familiar choice at many Lisbon neighborhood restaurants, often served simply with potatoes, vegetables, or salad. At lunchtime, a short daily menu can make ordering straightforward, though side dishes and preparations vary. Ask what fish is available and whether it is served whole before choosing, especially if you prefer a smaller portion. A relaxed lunch away from the busiest tourist route offers a useful break from steep streets. Meals are often leisurely, so leave a buffer before any planned transit or timed visit.",
      },
      {
        id: "lisbon-neighborhoods-alfama-at-a-walking-pace",
        topic: "neighborhoods",
        title: "Alfama at a walking pace",
        text: "Alfama's narrow lanes, stairways, tiled facades, and small squares are best explored without a rigid route. The neighborhood rises above the river, so short distances can include steep climbs and uneven cobblestones. Walk quietly past homes, leave doorways open for residents, and pause at a viewpoint only when there is room to stop safely. The district's older street pattern rewards attention to details such as laundry, fountains, and corner shops. Wear shoes with grip and allow enough time to wander back down without rushing toward a tram.",
      },
      {
        id: "lisbon-transport-hills-and-historic-trams",
        topic: "transport",
        title: "Hills and historic trams",
        text: "Lisbon's historic trams climb steep streets that are difficult to cover on foot, but their small vehicles can become crowded and slow. Treat a tram ride as part of the city experience rather than a dependable connection to a fixed appointment. When a line is busy, walking downhill or using a nearby metro or elevator may be more comfortable. Keep bags close and let passengers exit before boarding. The route itself passes residential streets, so avoid leaning into windows or blocking the doorway while trying to take photographs.",
      },
      {
        id: "lisbon-transport-metro-for-longer-crossings",
        topic: "transport",
        title: "Using the metro for longer crossings",
        text: "The metro is useful for longer journeys across Lisbon, while buses, trams, and elevators handle different surface routes and hills. Check the route map against your actual starting point and destination, since the nearest station may still leave a steep walk. Leave extra time for transfers and choose a surface ride when the journey itself is part of the visit. With luggage, a direct car ride can be less tiring than changing lines, but traffic makes travel time variable. Keep your transit card or ticket accessible before entering a station.",
      },
      {
        id: "lisbon-etiquette-quiet-in-narrow-residential-streets",
        topic: "etiquette",
        title: "Quiet in narrow residential streets",
        text: "Lisbon's old residential lanes carry sound between closely spaced buildings, especially in the evening. Keep conversations and music quiet, do not linger in front of apartment entrances, and leave space for residents carrying groceries or moving through narrow passages. Avoid stopping in tram tracks or at the top of a stairway to take photographs. Many tiled facades belong to private homes, so admire them from the street without touching or entering a doorway. A considerate pace makes steep neighborhoods more pleasant for visitors and the people who live there.",
      },
      {
        id: "lisbon-planning-sun-and-atlantic-breezes",
        topic: "planning",
        title: "Sun and Atlantic breezes",
        text: "Lisbon's bright, exposed viewpoints can feel hot in summer, while an Atlantic breeze may make the riverfront noticeably cooler later in the day. Carry water and sun protection for uphill walks, and plan a shaded indoor break when the streets are hottest. A light layer is useful if you stay by the water into evening. In rainy periods, smooth stone paving can become slick, so shorten steep walks and choose shoes with reliable grip. These small adjustments let you enjoy outdoor stops without needing a tightly packed schedule.",
      },
      {
        id: "lisbon-sights-viewpoints-by-neighborhood",
        topic: "sights",
        title: "Viewpoints by neighborhood",
        text: "Lisbon's miradouros are scattered across hills, and each viewpoint feels different depending on its surrounding neighborhood and angle over the river or rooftops. Choose one or two that fit a walking route instead of climbing across town to collect them all. Early or late daylight softens the view, while midday sun can be intense on exposed terraces. Check that you are not blocking a narrow path when stopping for photographs, and take a moment to identify the streets below. Pair a lookout with nearby cafes or gardens for a less hurried visit.",
      },
    ],
  },
  {
    slug: "kyoto",
    name: "Kyoto",
    country: "Japan",
    region: "Kansai",
    summary:
      "A historic city of temple districts, craft streets, gardens, and seasonal food, best explored with thoughtful pacing.",
    tags: ["history", "food", "gardens", "culture", "crafts"],
    bestMonths: [3, 4, 5, 10, 11],
    avgDailyBudget: { low: 7000, mid: 16000, high: 35000, currency: "JPY" },
    chunks: [
      {
        id: "kyoto-food",
        topic: "food",
        text: "Kyoto meals range from simple noodle shops to seasonal multi-course cooking, so decide whether lunch or dinner is the occasion for a longer meal. Tofu, pickles, river fish, and vegetables appear in many local menus, but individual dishes vary with the season. At small counters, follow the ordering system shown at the entrance or ask staff for help rather than blocking the doorway. Convenience stores are useful for breakfast before an early temple visit. Reserve a special restaurant ahead and tell it about dietary restrictions clearly, since substitutions may not be easy.",
      },
      {
        id: "kyoto-sights",
        topic: "sights",
        text: "Kyoto's well-known temples and shrines are more rewarding when visited at opening time or near the end of the day, with one or two sites chosen carefully. A quiet garden is not a shortcut between attractions; pause, observe the design, and follow any photography rules. Seasonal foliage and blossoms draw large crowds, and exact peak dates change each year with weather. Do not assume a shrine and temple share the same customs; signs explain where to bow, wash hands, or avoid entry. Give yourself time to travel between districts.",
      },
      {
        id: "kyoto-neighborhoods",
        topic: "neighborhoods",
        text: "Central Kyoto around the covered shopping streets is practical for food and transit, while Higashiyama's preserved lanes are beautiful but busiest during daytime. Arashiyama sits west of the center and deserves its own half-day rather than a quick detour between eastern sites. Nishijin offers a slower look at textile history, and the area around Demachiyanagi feels more residential near the river. Choose an accommodation close to the transit mode you will use most. Late-night options can be limited in quieter districts, so check nearby dinner choices.",
      },
      {
        id: "kyoto-transport",
        topic: "transport",
        text: "Kyoto's buses reach many sightseeing areas but can be slow in traffic, especially during busy seasons. Trains and subway lines are more predictable for longer crossings; use a current route planner and check whether your destination is close to a station. Consider a transit pass only after comparing its coverage with your actual plans. Cycling is pleasant on suitable routes, but obey signals, park only in permitted places, and avoid riding through crowded temple lanes. Keep an IC card topped up and allow extra time when transferring between distant neighborhoods.",
      },
      {
        id: "kyoto-etiquette",
        topic: "etiquette",
        text: "Kyoto residents share narrow streets and bus stops with visitors, so keep sidewalks clear and avoid stopping in the middle of a lane for photos. Some private alleys and homes are not public attractions; respect signs and barriers. In temples, remove shoes where instructed, keep voices low, and do not touch objects or garden features. Ask before photographing people, especially anyone in traditional clothing who may simply be commuting. Queue neatly for buses and food counters, and carry a small bag for rubbish because public bins are not always easy to find.",
      },
      {
        id: "kyoto-planning",
        topic: "planning",
        text: "Kyoto is easiest when grouped by area: spend one day east of the river, another near central markets, and a separate outing in the west if time allows. Summer humidity and winter cold can make outdoor walks tiring, so plan indoor breaks and check seasonal hours. A compact umbrella helps during rainy spells, and comfortable shoes are essential for temple grounds. Popular sites may require timed entry or have special schedules, especially around festivals. Keep some flexibility for a garden or cafe that catches your attention rather than filling every hour.",
      },
      {
        id: "kyoto-food-tofu-and-seasonal-vegetables",
        topic: "food",
        title: "Tofu and seasonal vegetables",
        text: "Kyoto cooking often highlights tofu, vegetables, pickles, and gentle broths, with ingredients changing as the seasons turn. A tofu-focused meal can range from a simple bowl to a more elaborate set of small dishes, so check the menu style before settling in. Vegetarian travelers should ask clearly about soup stock, since broth may contain fish even when a dish appears plant-based. Eating slowly suits the careful presentation of many local meals. This is a useful way to explore regional food without expecting every restaurant to serve the same specialty.",
      },
      {
        id: "kyoto-food-noodle-shop-ordering",
        topic: "food",
        title: "Ordering at a noodle shop",
        text: "Noodle shops make a convenient stop between Kyoto visits, with soba and udon appearing in many casual menus. Some small places use a ticket machine or a compact counter, while others take orders at the table; watch the entrance and follow the local routine. Decide before reaching the counter when the room is busy, and keep bags tucked away so others can pass. Hot broth is comforting after a cool or rainy walk, while chilled noodles can suit warmer weather. Ask about ingredients if you need to avoid particular foods.",
      },
      {
        id: "kyoto-neighborhoods-higashiyama-side-streets",
        topic: "neighborhoods",
        title: "Higashiyama's side streets",
        text: "Higashiyama's historic lanes are most enjoyable when visitors step away from the main flow and explore slowly without treating every doorway as a photo stop. The hillside district contains temples, small shops, and homes, with stone paths and stairs that can become crowded during popular seasons. Begin with a clear destination, then allow time for a quiet garden or craft shop encountered along the way. Keep voices low near residences and avoid entering private alleys. A morning or later-day stroll often feels calmer than the middle of a busy sightseeing period.",
      },
      {
        id: "kyoto-transport-trains-before-buses",
        topic: "transport",
        title: "Trains before buses for long trips",
        text: "Kyoto's buses reach many temples and neighborhoods, but traffic can make cross-city bus journeys slow during busy periods. For longer distances, compare train and subway routes first, then use a bus or walk for the final stretch. A station may not be close to the entrance you have in mind, so check the last part of the route before leaving. Keep a transit card ready and allow extra time when changing systems. Avoid boarding a full bus with large luggage, since many routes are designed for local daily travel.",
      },
      {
        id: "kyoto-etiquette-shrine-and-temple-customs",
        topic: "etiquette",
        title: "Shrine and temple customs",
        text: "Shrines and temples have different customs, and signs at each entrance explain what visitors should do. Follow instructions about purification, bowing, footwear, photography, and areas that are closed to the public. Keep voices low in halls and gardens, and never touch statues, offerings, or delicate landscape features. At a shrine, observe how others approach the worship area rather than assuming it works like a temple. If a ceremony is underway, stand back and avoid interrupting. Taking time to read signs is a simple way to show respect and understand the place.",
      },
      {
        id: "kyoto-planning-rainy-season-walking",
        topic: "planning",
        title: "Planning walks in rainy weather",
        text: "Rain can make Kyoto's stone paths, temple steps, and narrow lanes slippery, so adjust walking plans rather than trying to keep every stop. Carry a compact umbrella or light rain layer, and choose shoes with grip that are easy to remove when entering buildings. A covered market, museum, or cafe can provide a useful pause between outdoor visits. Wet weather also changes how gardens and moss-covered paths look, but visitors should stay on marked routes to avoid damaging them. Keep extra time for drying off and traveling between districts.",
      },
      {
        id: "kyoto-sights-fushimi-inari-at-a-slower-pace",
        topic: "sights",
        title: "Fushimi Inari at a slower pace",
        text: "Fushimi Inari's torii-lined paths climb into wooded hills, and the full route is longer and steeper than the entrance sequence suggests. Walk only as far as feels comfortable, pausing at quieter points rather than hurrying to a particular summit. Early starts can make the lower paths feel less crowded, while farther sections offer more space and a more forested atmosphere. Wear shoes suitable for uneven steps and bring water. Keep to the side when stopping for photos, and remember that the shrine remains an active place of worship.",
      },
      {
        id: "kyoto-planning-early-start-temple-walks",
        topic: "planning",
        title: "Starting early for temple walks",
        text: "Beginning a temple-area walk early can make narrow paths and outdoor grounds feel calmer before the busiest visitor period. Choose a compact group of nearby places and leave room for a garden pause instead of trying to cross Kyoto repeatedly. Morning air is often more comfortable for longer walks, while later hours can be reserved for indoor breaks or a meal. Check each site's current visitor guidance before planning around an interior visit. Comfortable shoes are important on stone steps, and a quiet pace helps you notice details without obstructing other visitors.",
      },
    ],
  },
  {
    slug: "cairo",
    name: "Cairo",
    country: "Egypt",
    region: "Cairo Governorate",
    summary:
      "A dense, energetic metropolis with ancient sites nearby, layered neighborhoods, river crossings, and memorable street food.",
    tags: ["history", "food", "markets", "architecture", "river"],
    bestMonths: [10, 11, 12, 1, 2, 3],
    avgDailyBudget: { low: 35, mid: 85, high: 190, currency: "EGP" },
    chunks: [
      {
        id: "cairo-food",
        topic: "food",
        text: "Cairo's casual meals are filling and inexpensive, with koshari shops, fuul and taameya breakfast counters, and grilled dishes found across many districts. Choose busy places with a steady flow of customers and ask what is included before adding sides. Fresh juice stands are common, but use judgment about ice and water if you have a sensitive stomach. A sit-down restaurant can be a welcome pause from traffic and heat. Carry small notes for modest purchases, and remember that prices may change, so confirm the total before paying.",
      },
      {
        id: "cairo-sights",
        topic: "sights",
        text: "The Giza plateau is a substantial outing rather than a quick city-center stop; arrange transport, sun protection, and enough time for entry lines. At the Egyptian Museum or other collections, check current locations and opening details before setting out because exhibits and venues can change. Historic Islamic Cairo is best explored with a guide or clear walking route, taking time to notice courtyards and carved stonework. Ask before entering religious spaces, dress modestly, and follow photography notices. Heat and crowds reward an early start and a restful midday break.",
      },
      {
        id: "cairo-neighborhoods",
        topic: "neighborhoods",
        text: "Downtown Cairo has older commercial streets, cinemas, and cafes, while Zamalek's leafy avenues offer a slower riverside base and several cultural stops. Garden City is quieter in places, though some buildings and streets have access restrictions. Coptic Cairo is compact enough for a focused visit, but it is not representative of the whole city. Khan el-Khalili is lively and historic, yet its busiest lanes can feel intense; step aside before checking a map. Pick lodging based on likely daily journeys, because crossing Cairo can take longer than expected.",
      },
      {
        id: "cairo-transport",
        topic: "transport",
        text: "Cairo traffic is highly variable, so avoid building tight schedules around road travel and leave generous time for airport journeys. The metro is useful on certain corridors; check current routes, station exits, and car arrangements before boarding. Ride-hailing apps can simplify pickup locations, but verify the vehicle and destination in the app. For older neighborhoods, walking short sections may be more practical than asking a car to cross a congested area. Agree on a fare before an informal ride and keep your hotel address available offline.",
      },
      {
        id: "cairo-etiquette",
        topic: "etiquette",
        text: "Cairo is busy and welcoming, but visitors should be courteous about personal space and photography. Ask permission before taking portraits, especially in markets, workshops, or religious settings. Modest clothing is useful for mosques and conservative neighborhoods, and shoes may need to be removed at a prayer area. A calm, direct refusal is enough when declining a sales approach; avoid escalating a disagreement in a crowded street. Tipping is common in some service settings, so keep small change, but clarify prices in advance when a service is not clearly listed.",
      },
      {
        id: "cairo-planning",
        topic: "planning",
        text: "Cairo's distances, traffic, and heat make a realistic itinerary more useful than a long checklist. Group nearby sites, begin outdoor visits early, and leave the hottest hours for lunch or an indoor museum. Carry water, sun cover, and a small amount of local cash, and use offline maps in case mobile data fails. Friday schedules and public holidays can affect opening times and traffic, so verify them shortly before travel. If visiting the pyramids, arrange a reputable guide or clear transport plan in advance and set expectations about the length of the visit.",
      },
      {
        id: "cairo-food-koshari-as-an-everyday-meal",
        topic: "food",
        title: "Koshari as an everyday meal",
        text: "Koshari combines rice, lentils, pasta, chickpeas, tomato sauce, and crisp onions in a filling meal found throughout Cairo. Diners can usually adjust the amount of vinegar or hot sauce, so add condiments gradually if you are unsure of their strength. It is often served quickly and makes a practical lunch between visits, though portions can be substantial. Choose a busy counter with a steady flow of customers and ask how the toppings are arranged. The dish is a good introduction to everyday Egyptian comfort food rather than a formal restaurant experience.",
      },
      {
        id: "cairo-food-ful-and-taameya-for-breakfast",
        topic: "food",
        title: "Ful and taameya for breakfast",
        text: "Ful medames and taameya are familiar breakfast foods in Cairo, often served with bread, vegetables, and simple accompaniments. Ful is made from slow-cooked fava beans, while taameya is Egypt's herb-rich version of falafel, commonly prepared with fava beans rather than chickpeas. A small counter can be a lively place to start the day, so decide what you want before reaching the front if others are waiting. Ask about sauces and fillings if you have dietary needs, and drink bottled or treated water when uncertain about local water.",
      },
      {
        id: "cairo-neighborhoods-zamalek-for-a-slower-pause",
        topic: "neighborhoods",
        title: "Zamalek for a slower pause",
        text: "Zamalek sits on an island in the Nile and offers leafy streets, cultural venues, cafes, and a quieter pace than many central districts. It can be a comfortable place to pause between more intense sightseeing areas, but traffic at the bridges affects how long a crossing takes. Walk along accessible public streets and check whether a venue is open to visitors before planning around it. The neighborhood's cafes make a useful place to rest during the day, while its riverside position offers a different perspective on Cairo's scale and movement.",
      },
      {
        id: "cairo-neighborhoods-coptic-cairo-focused-visit",
        topic: "neighborhoods",
        title: "A focused visit to Coptic Cairo",
        text: "Coptic Cairo is a compact historic area where churches, museum spaces, and older lanes sit close together. It works best as a focused visit that leaves time to notice architectural details and understand the district's religious history, rather than as a quick stop between distant attractions. Dress respectfully, follow signs about photography, and remember that many places remain active sites of worship. Travel connections and access can vary, so check your route before setting out and leave room for security procedures or a quiet pause inside the area.",
      },
      {
        id: "cairo-transport-using-the-metro-for-cross-city-trips",
        topic: "transport",
        title: "Using the metro for longer trips",
        text: "Cairo's metro can be a useful option for longer journeys along its served corridors, especially when roads are congested. It does not reach every destination, so compare stations with your final stop and plan the last section by walking or another ride. Crowded trains require attention to belongings and space, and some cars may have designated sections for women. Check the route before boarding and allow time to navigate large stations. A car can be more direct for places away from the network, but road travel times vary widely.",
      },
      {
        id: "cairo-etiquette-visiting-mosques-and-shrines",
        topic: "etiquette",
        title: "Visiting mosques and shrines",
        text: "When visiting a mosque or shrine in Cairo, dress modestly and follow instructions about shoes, prayer areas, and photography. Some spaces are active religious settings rather than visitor attractions, so pause at the entrance and wait for guidance if access is unclear. Keep voices low, avoid photographing worshippers without permission, and do not interrupt prayer or religious study. A scarf or light layer can help meet clothing expectations. If a site is busy, step aside rather than pressing through, and accept that some areas may not be appropriate for visitors.",
      },
      {
        id: "cairo-planning-outdoor-sights-before-the-heat",
        topic: "planning",
        title: "Outdoor sights before the heat",
        text: "Cairo's outdoor archaeological sites offer little shade, so plan walking and open-air visits for the cooler part of the day when possible. Carry water, a hat, and sun protection, and schedule an indoor museum or a long meal during the hottest hours. Traffic can lengthen the journey to a site, so avoid connecting two distant outdoor visits too tightly. Comfortable shoes matter on sand, stone, and uneven ground. If the day feels especially hot or dusty, shorten the route and take a break rather than pushing through a packed schedule.",
      },
      {
        id: "cairo-sights-giza-as-a-full-day-outing",
        topic: "sights",
        title: "Treating Giza as a full outing",
        text: "The Giza pyramids and surrounding plateau deserve a dedicated outing, with time for the wide distances between viewpoints and the site's exposed terrain. Arrange a clear route and transport plan before leaving central Cairo, and bring water and sun cover. Sand and uneven ground can make walking slower than expected, so wear stable shoes and set a realistic pace. A guide can add historical context, but agree on the scope of the visit before starting. Keep the rest of the day flexible for travel back and a quiet meal afterward.",
      },
    ],
  },
];

function validateChunkLengths(destination: DestinationSeed): void {
  const chunkIds = new Set<string>();
  for (const chunk of destination.chunks) {
    if (chunkIds.has(chunk.id)) {
      throw new Error(
        `${chunk.id} is duplicated in ${destination.slug}'s guide chunks.`,
      );
    }
    chunkIds.add(chunk.id);

    if (chunk.title && chunk.title.length > 80) {
      throw new Error(`${chunk.id} has a title longer than 80 characters.`);
    }

    const wordCount = chunk.text.trim().split(/\s+/).length;
    if (wordCount < 50 || wordCount > 120) {
      throw new Error(
        `${chunk.id} has ${wordCount} words; guide chunks must contain 50 to 120 words.`,
      );
    }
  }
}

async function seedDestinations(
  db: import("mongodb").Db,
  shouldEmbed: boolean,
): Promise<Map<string, ObjectId>> {
  for (const destination of destinations) {
    validateChunkLengths(destination);
  }

  const embeddings = shouldEmbed
    ? await embedDocuments(
        destinations.flatMap((destination) =>
          destination.chunks.map(({ topic, text, title }) => ({
            topic,
            text,
            ...(title === undefined ? {} : { title }),
          })),
        ),
      )
    : undefined;
  const idsBySlug = new Map<string, ObjectId>();
  let embeddingIndex = 0;

  for (const destination of destinations) {
    const { chunks, ...destinationFields } = destination;
    const now = new Date();
    const guideChunks: GuideChunk[] = chunks.map((chunk) => {
      if (!embeddings) {
        return chunk;
      }

      return { ...chunk, embedding: embeddings[embeddingIndex++] };
    });
    const collection = db.collection<Destination>("destinations");

    await collection.updateOne(
      { slug: destination.slug },
      {
        $set: {
          ...destinationFields,
          origin: "curated",
          guideChunks,
          updatedAt: now,
        },
        $setOnInsert: { _id: new ObjectId(), createdAt: now },
      },
      { upsert: true },
    );

    const saved = await collection.findOne(
      { slug: destination.slug },
      { projection: { _id: 1 } },
    );
    if (!saved) {
      throw new Error(`Failed to find seeded destination ${destination.slug}.`);
    }
    idsBySlug.set(destination.slug, saved._id);
  }

  return idsBySlug;
}

async function seedExampleTrip(
  db: import("mongodb").Db,
  destinationIds: Map<string, ObjectId>,
): Promise<number> {
  const istanbulId = destinationIds.get("istanbul");
  if (!istanbulId) {
    throw new Error("The Istanbul destination was not seeded.");
  }

  const ownerId = "seed-demo-user";
  const startDate = new Date("2027-05-10T00:00:00.000Z");
  const tripId = new ObjectId();
  const now = new Date();
  const trip = db.collection<Trip>("trips");

  await trip.updateOne(
    { ownerId, "share.slug": "example-istanbul-3-days" },
    {
      $set: {
        ownerId,
        title: "Three Days in Istanbul",
        brief: {
          cities: ["Istanbul"],
          startDate,
          endDate: new Date("2027-05-12T00:00:00.000Z"),
          interests: ["history", "food", "neighborhoods"],
          budget: "mid",
          notes: "A relaxed first visit with time for ferries and local meals.",
        },
        destinationIds: [istanbulId],
        status: "generated",
        share: { enabled: true, slug: "example-istanbul-3-days" },
        chatHistory: [],
        updatedAt: now,
      },
      $setOnInsert: { _id: tripId, createdAt: now },
    },
    { upsert: true },
  );

  const savedTrip = await trip.findOne({
    ownerId,
    "share.slug": "example-istanbul-3-days",
  });
  if (!savedTrip) {
    throw new Error("Failed to find the seeded example trip.");
  }

  const days: Array<{
    dayNumber: number;
    date: Date;
    title: string;
    items: ItineraryDayItem[];
  }> = [
    {
      dayNumber: 1,
      date: startDate,
      title: "Historic Peninsula and an Evening Ferry",
      items: [
        {
          time: "09:00",
          name: "Walk Sultanahmet's historic core",
          description:
            "Start early, visit the major outdoor landmarks, and pause for a shaded courtyard break.",
          category: "sight",
          durationMinutes: 180,
          sourceChunkIds: ["istanbul-sights-sultanahmet-morning-walk"],
        },
        {
          time: "13:00",
          name: "Lunch at a neighborhood lokanta",
          description:
            "Choose a fresh soup or vegetable dish from the daily counter and ask about portion prices.",
          category: "food",
          durationMinutes: 75,
          sourceChunkIds: ["istanbul-food-esnaf-lokantasi-lunch-counter"],
        },
        {
          time: "17:30",
          name: "Take a public ferry across the Bosphorus",
          description:
            "Allow extra time for the crossing and enjoy the changing waterfront views.",
          category: "activity",
          durationMinutes: 90,
          sourceChunkIds: ["istanbul-transport-ferries-between-europe-and-asia"],
        },
      ],
    },
    {
      dayNumber: 2,
      date: new Date("2027-05-11T00:00:00.000Z"),
      title: "Karakoy, Galata, and Kadikoy",
      items: [
        {
          time: "10:00",
          name: "Explore Karakoy and Galata",
          description:
            "Follow the uphill lanes at a relaxed pace, stopping for views and small local shops.",
          category: "sight",
          durationMinutes: 150,
          sourceChunkIds: ["istanbul-neighborhoods-karakoy-to-galata-on-foot"],
        },
        {
          time: "13:00",
          name: "Try a simple seafood lunch",
          description:
            "Look beyond the busiest bridge-side stalls and check the menu price before ordering.",
          category: "food",
          durationMinutes: 75,
          sourceChunkIds: ["istanbul-food-seafood-away-from-galata-bridge"],
        },
        {
          time: "16:30",
          name: "Browse Kadikoy market streets",
          description:
            "Use the ferry for the crossing and explore the Asian-side market at an easy pace.",
          category: "activity",
          durationMinutes: 150,
          sourceChunkIds: [
            "istanbul-neighborhoods-kadikoy-market-streets",
            "istanbul-transport-ferries-between-europe-and-asia",
          ],
        },
      ],
    },
    {
      dayNumber: 3,
      date: new Date("2027-05-12T00:00:00.000Z"),
      title: "Balat Lanes and a Slow Neighborhood Morning",
      items: [
        {
          time: "09:30",
          name: "Walk through Balat and Fener",
          description:
            "Enjoy the historic streets respectfully, keeping residential doorways clear and asking before portraits.",
          category: "sight",
          durationMinutes: 150,
          sourceChunkIds: [
            "istanbul-neighborhoods-balat-and-fener-residential-lanes",
          ],
        },
        {
          time: "12:30",
          name: "Take a relaxed neighborhood lunch",
          description:
            "Choose a fresh dish from a local counter and pause between the area's hills.",
          category: "food",
          durationMinutes: 90,
          sourceChunkIds: ["istanbul-food-esnaf-lokantasi-lunch-counter"],
        },
        {
          time: "16:00",
          name: "Leave time for a final ferry ride",
          description:
            "Keep the last afternoon flexible for transit, waterfront views, and packing before departure.",
          category: "transport",
          durationMinutes: 90,
          sourceChunkIds: ["istanbul-transport-ferries-between-europe-and-asia"],
        },
      ],
    },
  ];

  const collection = db.collection<ItineraryDay>("itineraryDays");
  for (const day of days) {
    await collection.updateOne(
      { tripId: savedTrip._id, ownerId, dayNumber: day.dayNumber },
      {
        $set: {
          tripId: savedTrip._id,
          ownerId,
          dayNumber: day.dayNumber,
          date: day.date,
          destinationId: istanbulId,
          title: day.title,
          items: day.items,
          updatedAt: now,
        },
        $setOnInsert: { _id: new ObjectId(), createdAt: now },
      },
      { upsert: true },
    );
  }

  return days.length;
}

async function main(): Promise<void> {
  loadEnvConfig(process.cwd());

  if (!process.env.MONGODB_URI) {
    console.info("Seed skipped: MONGODB_URI is not set.");
    return;
  }

  const shouldEmbed = Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
  if (shouldEmbed) {
    getEmbeddingConfig();
  } else {
    console.info(
      "GOOGLE_GENERATIVE_AI_API_KEY is not set; seeding guide chunks without embeddings. Set it and rerun seed to enable vector search.",
    );
  }

  const { clientPromise, getDb } = await import("@/lib/mongodb");
  const db = await getDb();
  try {
    const collectionNames = ["destinations", "trips", "itineraryDays"];

    if (process.argv.includes("--reset")) {
      const existingNames = new Set(
        (await db.listCollections({}, { nameOnly: true }).toArray()).map(
          (collection) => collection.name,
        ),
      );
      for (const name of collectionNames) {
        if (existingNames.has(name)) {
          await db.dropCollection(name);
        }
      }
    }

    const { ensureCollections } = await import("@/lib/db/setup");
    const setupSummary = await ensureCollections(db);
    const destinationIds = await seedDestinations(db, shouldEmbed);
    const itineraryDaysSeeded = await seedExampleTrip(db, destinationIds);

    console.info(`${SITE_NAME} seed complete.`);
    console.info(
      `Collections created: ${setupSummary.collectionsCreated.join(", ") || "none (already existed)"}`,
    );
    console.info(
      `Indexes created: ${setupSummary.indexesCreated.join(", ") || "none (already existed)"}`,
    );
    console.info(
      `Documents seeded: ${destinations.length} destinations, 1 trip, ${itineraryDaysSeeded} itinerary days.`,
    );
    console.info(
      `Embeddings: ${shouldEmbed ? "generated" : "skipped; vector search is unavailable until embeddings are added"}.`,
    );
    console.info(
      "Manual step: create the Atlas Vector Search index using docs/atlas-vector-index.json.",
    );
  } finally {
    await (await clientPromise).close();
  }
}

main().catch((error: unknown) => {
  console.error(
    "Seed failed:",
    error instanceof Error ? error.message : "Unknown error.",
  );
  process.exitCode = 1;
});
