/**
 * Every studio detail, service, project and line of process copy lives here.
 * All of it is placeholder content. Replace it, then set `config.isLive` to true.
 */

export const config = {
  /**
   * Leave false until every placeholder below is real.
   * True allows search indexing and publishes local business structured data.
   */
  isLive: false,
  /** Your own domain if set, otherwise the address Vercel gives the project. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
};

export const studio = {
  name: "Enfilade",
  tagline: "One room leads to another.",
  intro: "A New Delhi interior design studio for warm, practical homes.",
  about: "A small New Delhi studio designing warm, practical homes using natural materials and local craft.",
  areas: ["New Delhi", "Gurugram", "Noida"],
  phone: "+91 00000 00000",
  /** Country code and number, digits only. */
  whatsapp: "910000000000",
  email: "hello@enfiladeinteriors.example",
  address: { line: "Studio 00, Sample Lane", city: "New Delhi", region: "Delhi", postalCode: "", country: "IN" },
  /** Set `url` to turn the handle into a link. */
  instagram: { handle: "@enfiladeinteriors", url: "" },
  hours: { label: "Mon-Sat, 10:00-19:00", days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "10:00", closes: "19:00" },
};

export type Picture = { src: string; alt: string; width: number; height: number };

export type Service = {
  slug: string;
  title: string;
  summary: string;
  description: string;
  covers: string[];
  image: Picture;
};

export type Material = { name: string; use: string; colour: string; image?: string };

export const PROJECT_TYPES = ["Home", "Villa", "Kitchen", "Bedroom", "Workspace", "Renovation"] as const;
export const PROJECT_STYLES = ["Earthy", "Light and airy", "Colour-led", "Quiet neutral"] as const;

export type Project = {
  slug: string;
  title: string;
  type: (typeof PROJECT_TYPES)[number];
  style: (typeof PROJECT_STYLES)[number];
  descriptor: string;
  location: string;
  areaSqFt: number;
  palette: string;
  summary: string;
  brief: string[];
  materials: Material[];
  images: { main: Picture; before: Picture; detail: Picture; wide: Picture };
};

const pictures = (slug: string, alt: { main: string; before: string; detail: string; wide: string }): Project["images"] => ({
  main: { src: `/projects/${slug}-main.webp`, alt: alt.main, width: 2400, height: 1600 },
  before: { src: `/projects/${slug}-before.webp`, alt: alt.before, width: 2400, height: 1600 },
  detail: { src: `/projects/${slug}-detail.webp`, alt: alt.detail, width: 1200, height: 1500 },
  wide: { src: `/projects/${slug}-wide.webp`, alt: alt.wide, width: 1800, height: 1200 },
});

const TEAK = "/textures/teak_veneer_diff.webp", OAK = "/textures/oak_veneer_01_diff.webp", CLAY = "/textures/terracotta_diff.webp";
const KOTA = "/textures/kota_diff.webp", TERRAZZO = "/textures/terrazzo_diff.webp", CORK = "/textures/cork_diff.webp";

/** All six are concept projects, and the site labels them that way. */
export const projects: Project[] = [
  {
    slug: "the-courtyard-flat", title: "The Courtyard Flat", type: "Home", style: "Earthy",
    descriptor: "3BHK flat", location: "Vasant Kunj, New Delhi", areaSqFt: 1650, palette: "Lime plaster, teak, terracotta",
    summary: "A ground-floor flat turned to face its own courtyard, with a swing where the television used to go.",
    brief: [
      "The living room had its back to the best thing about the flat: a small paved court that got sun until four. We moved the seating around to face it and widened the opening into a single arch.",
      "The same terracotta tile runs from the room into the court, so the two read as one floor. A teak jhoola hangs on brass rods in the line of the breeze, and there is nothing on the walls that would mind a little dust.",
    ],
    materials: [
      { name: "Lime plaster", use: "Walls and arch, burnished by hand", colour: "#e4dccb" },
      { name: "Terracotta tile", use: "Floor, inside and out", colour: "#b5694a", image: CLAY },
      { name: "Teak", use: "Swing, window and chair frame", colour: "#8a5a35", image: TEAK },
      { name: "Brass", use: "Swing rods and vessels", colour: "#b08d45" },
    ],
    images: pictures("the-courtyard-flat", {
      main: "Living room with a teak swing on brass rods, terracotta floor and a wide arch opening to a planted courtyard",
      before: "The same room as a bare concrete shell with the arch cut into the back wall",
      detail: "Close view of the teak swing with linen, rust and ochre cushions over a striped dhurrie",
      wide: "View from the swing towards a cane chair and a clay side table in the corner",
    }),
  },
  {
    slug: "monsoon-kitchen", title: "Monsoon Kitchen", type: "Kitchen", style: "Colour-led",
    descriptor: "Kitchen", location: "Noida", areaSqFt: 180, palette: "Deep green cabinetry, brass, kota stone",
    summary: "An L-shaped kitchen in the green of wet leaves, planned around two people cooking at once.",
    brief: [
      "Two cooks, one counter, and a pressure cooker that needed a permanent home. The plan puts the sink under the window and leaves the long run clear, so one person can chop while the other works the hob.",
      "Everyday vessels sit on open teak shelves at arm height. Everything else goes behind full-height doors. The kota stone counter is honed, not polished, so it hides water marks and can be re-dressed in place.",
    ],
    materials: [
      { name: "Painted shutters", use: "Deep green, framed fronts", colour: "#2f4b3e" },
      { name: "Kota stone", use: "Counter, upstand and floor", colour: "#7a877b", image: KOTA },
      { name: "Brass", use: "Knobs, pulls and tap", colour: "#b08d45" },
      { name: "Teak", use: "Open shelves and window", colour: "#8a5a35", image: TEAK },
    ],
    images: pictures("monsoon-kitchen", {
      main: "L-shaped kitchen with deep green cabinets, kota stone counters, open teak shelves and a brass pendant",
      before: "The empty kitchen in bare concrete with a single window opening",
      detail: "Green framed cabinet fronts with brass knobs below a kota stone counter and a shelf of brass pots",
      wide: "Sink run beneath a three-part teak window, with full-height green storage on the right",
    }),
  },
  {
    slug: "house-of-cane", title: "House of Cane", type: "Villa", style: "Light and airy",
    descriptor: "Villa", location: "Gurugram", areaSqFt: 3200, palette: "Cane panels, linen, pale oak",
    summary: "A tall living room softened by a wall of folding cane screens that filter light into the study behind.",
    brief: [
      "The double-height living room echoed, and it was too bright to sit in before six. A run of folding cane screens now stands across the back. Closed, they quieten the room; open, they join it to the study.",
      "Everything else stays pale and low so the height can be felt. The sofas are oak frames with loose linen covers that come off for washing.",
    ],
    materials: [
      { name: "Woven cane", use: "Folding screens and chair", colour: "#cba46a" },
      { name: "Pale oak", use: "Screen frames, floor and sofas", colour: "#c6a372", image: OAK },
      { name: "Linen", use: "Curtains and loose covers", colour: "#e6dcc8" },
      { name: "Handmade paper", use: "Hanging lantern", colour: "#f1e9d6" },
    ],
    images: pictures("house-of-cane", {
      main: "Tall living room with a wall of cane screens, two linen sofas and a large paper lantern",
      before: "The double-height room before work, bare concrete with a tall window opening",
      detail: "Folding cane screens in pale oak frames behind the arm of a linen sofa",
      wide: "Seating around a round oak table, with sunlight falling across a pale rug",
    }),
  },
  {
    slug: "the-quiet-office", title: "The Quiet Office", type: "Workspace", style: "Quiet neutral",
    descriptor: "Workspace", location: "Okhla, New Delhi", areaSqFt: 1100, palette: "Cork, felt, ash wood",
    summary: "An open studio where the materials do the work of walls, so four people can take four calls.",
    brief: [
      "The unit had a hard floor, a hard ceiling and one long room. Rather than build cabins, we lined the back wall in cork and hung felt baffles across the ceiling to absorb sound where it bounces most.",
      "The shared ash table has a low felt screen down the middle. It is high enough to hide a laptop and low enough to talk over.",
    ],
    materials: [
      { name: "Cork", use: "Back wall, pinnable end to end", colour: "#b98a58", image: CORK },
      { name: "Wool felt", use: "Ceiling baffles and desk screen", colour: "#5b6660" },
      { name: "Ash", use: "Table, shelving and floor", colour: "#cfae80", image: OAK },
      { name: "White plaster", use: "Side walls", colour: "#efece4" },
    ],
    images: pictures("the-quiet-office", {
      main: "Studio office with a cork wall, felt ceiling baffles and a shared ash desk near a large window",
      before: "The office unit before work, a plain concrete room with a large window opening",
      detail: "Ash desk with a black task lamp, stacked books and a felt screen against the cork wall",
      wide: "The shared table seen from the window, with shelving at the far end",
    }),
  },
  {
    slug: "terracotta-room", title: "Terracotta Room", type: "Bedroom", style: "Earthy",
    descriptor: "Bedroom", location: "Hauz Khas, New Delhi", areaSqFt: 220, palette: "Clay paint, handloom cotton, walnut",
    summary: "A small bedroom painted in one earth colour, with a darker arch standing in for a headboard wall.",
    brief: [
      "At this size, a feature wall would have cut the room in half. So the clay paint covers every wall, and a deeper shade draws an arch behind the bed. It gives the room a centre and takes up no space at all.",
      "The bed is walnut with a cane back, raised enough to sweep beneath. Two small lamps replace the ceiling light, which is only there for finding socks.",
    ],
    materials: [
      { name: "Clay paint", use: "Walls, in two depths of one colour", colour: "#bd7a60" },
      { name: "Walnut", use: "Bed, side tables and floor", colour: "#5e4030" },
      { name: "Handloom cotton", use: "Bedding and curtains", colour: "#ece6d8" },
      { name: "Fired clay", use: "Lamp bases", colour: "#b4664a" },
    ],
    images: pictures("terracotta-room", {
      main: "Clay-coloured bedroom with a painted arch behind a walnut bed and two lit bedside lamps",
      before: "The bedroom before work, in bare concrete with one window opening",
      detail: "Bedside table with a clay lamp and books beside white cotton bedding",
      wide: "Walnut bed with a rust throw, cane headboard and cotton curtains at the window",
    }),
  },
  {
    slug: "builder-floor-no-2", title: "Builder Floor No. 2", type: "Renovation", style: "Light and airy",
    descriptor: "Renovation", location: "Lajpat Nagar, New Delhi", areaSqFt: 1400, palette: "Restored terrazzo, teak, white plaster",
    summary: "An older builder floor where the best material was already there, under two layers of vinyl.",
    brief: [
      "Under the vinyl was the original mosaic-chip terrazzo, dull but whole. Grinding and resealing it set the direction for everything else: plain white walls, teak, and as little new flooring as possible.",
      "The louvred doors were kept, stripped and rehung to open both ways. Between the dining room and the passage, they let air through when the lights are off and the fan is not.",
    ],
    materials: [
      { name: "Terrazzo", use: "Original floor, ground and resealed", colour: "#d8d3c6", image: TERRAZZO },
      { name: "Teak", use: "Louvred doors, table and chairs", colour: "#8a5a35", image: TEAK },
      { name: "White plaster", use: "Walls and ceiling", colour: "#efece4" },
      { name: "Cane", use: "Chair seats and sideboard", colour: "#cba46a" },
    ],
    images: pictures("builder-floor-no-2", {
      main: "Dining room with a terrazzo floor, teak table, cane chairs and louvred teak double doors",
      before: "The dining room stripped back to concrete, with the door opening to the passage",
      detail: "Teak dining table and cane chair in front of the open louvred doors",
      wide: "Dining table beside the window, with a cane-fronted sideboard and round brass mirror",
    }),
  },
];

export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug);

export const services: Service[] = [
  {
    slug: "full-home-interiors", title: "Full home interiors", summary: "Layout to final styling.",
    description: "One team from the first floor plan to the last curtain hook. We plan how the whole home works, then design every room to belong to it.",
    covers: ["Measured drawings and furniture layout", "Lighting, electrical and plumbing plans", "Finishes, joinery and furniture", "Site supervision, snagging and styling"],
    image: projects[0].images.wide,
  },
  {
    slug: "modular-kitchens", title: "Modular kitchens", summary: "Storage planned around how the family cooks.",
    description: "We start with what is in your cupboards now: the tiffins, the tawa, the ten-kilo atta tin. The cabinets are sized to fit them.",
    covers: ["Workflow and appliance planning", "Counter, sink and backsplash selection", "Shutters, fittings and internal storage", "Installation and alignment on site"],
    image: projects[1].images.detail,
  },
  {
    slug: "renovation", title: "Renovation", summary: "Reworking older flats and builder floors.",
    description: "Older homes usually have something worth keeping. We find out what that is before anything is broken, and plan the rest around it.",
    covers: ["Survey of walls, wiring and plumbing", "Drawings for the changes, room by room", "Restoring floors, doors and metalwork", "Work planned in stages if you are living in"],
    image: projects[5].images.main,
  },
  {
    slug: "workspaces", title: "Workspaces", summary: "Small offices, studios and clinics.",
    description: "For teams that share one room and need it to do several jobs. Sound, light and cable routes come first; the look follows from them.",
    covers: ["Seating plans and storage", "Acoustic treatment", "Task and ambient lighting", "Reception, waiting and meeting areas"],
    image: projects[3].images.main,
  },
  {
    slug: "custom-furniture", title: "Custom furniture", summary: "Teak, cane and upholstered pieces.",
    description: "Pieces drawn for a particular wall, a particular height, or a grandmother who needs a firmer seat. Made by local carpenters, weavers and upholsterers.",
    covers: ["Drawings and full-size mock-ups", "Teak, oak, walnut and ash joinery", "Cane weaving and upholstery", "Delivery and fitting"],
    image: projects[2].images.detail,
  },
];

export const processSteps = [
  { title: "Visit", image: { src: "/process/process-visit.webp", alt: "Cutaway model of an empty concrete room with an arched doorway and a window opening", width: 1800, height: 1272 }, body: "We come to the site, measure it, and ask how you use each room now. Bring the list of things that annoy you." },
  { title: "Layout", image: { src: "/process/process-layout.webp", alt: "The same room with plain white models of a sofa, table, rug and chair set in place", width: 1800, height: 1272 }, body: "You get a furniture plan to scale. We move things on paper until the routes, doors and sightlines work." },
  { title: "Materials", image: { src: "/process/process-materials.webp", alt: "The furniture now in teak, linen and cane, on a patterned dhurrie", width: 1800, height: 1272 }, body: "Samples arrive on a board, to be seen in your own light, morning and evening, before anything is ordered." },
  { title: "Build", image: { src: "/process/process-build.webp", alt: "The room with lime-plastered walls, a teak floor and a teak window", width: 1800, height: 1272 }, body: "Carpenters, plasterers and electricians work from one set of drawings. We visit, check and send you photographs." },
  { title: "Handover", image: { src: "/process/process-handover.webp", alt: "The finished room with a lit lamp, cushions, plants and pictures", width: 1800, height: 1272 }, body: "We hang, place and test everything, fix the snags together, and leave you with a guide to looking after it." },
];

export const principles = [
  { title: "Start with the day", body: "Where the chai is made, where the school bags land, who wakes first. A plan that ignores these will look good for a week." },
  { title: "Use what grows and what is dug here", body: "Teak, cane, kota, lime and clay suit this climate. They age in ways that can be oiled, limewashed or rewoven." },
  { title: "Leave the maker's hand in", body: "A trowel mark in plaster or a slight change in the weave is not a fault. It is how you can tell a person was there." },
];

/** Captions for the scroll story on the home page. */
export const story = [
  { id: "shell", title: "", body: "" },
  { id: "surfaces", title: "First, the surfaces.", body: "Teak goes down plank by plank. Lime plaster is trowelled on by hand." },
  { id: "furniture", title: "Then, what you live with.", body: "A low sofa, a handwoven rug, a cane chair where the light falls." },
  { id: "evening", title: "Then, evening.", body: "Brass lamps, placed for how the room is used after seven." },
  { id: "enfilade", title: "Then, the next room.", body: "Doorways in a line, so you see through from the first room to the last." },
];

export const form = {
  propertyTypes: ["Flat", "Builder floor", "Villa or independent house", "Kitchen only", "Office, studio or clinic", "Other"],
  budgets: ["Under ₹5 lakh", "₹5 to 15 lakh", "₹15 to 30 lakh", "₹30 to 60 lakh", "Over ₹60 lakh", "Not sure yet"],
  /** the project pictured beside the form for each property type, by slug */
  pictures: {
    "Flat": "the-courtyard-flat", "Builder floor": "builder-floor-no-2", "Villa or independent house": "house-of-cane",
    "Kitchen only": "monsoon-kitchen", "Office, studio or clinic": "the-quiet-office", "Other": "terracotta-room",
  } as Record<string, string>,
  /** optional questions */
  rooms: ["Living room", "Kitchen", "Bedroom", "Bathroom", "Study or office", "Whole home"],
  callTimes: ["Morning", "Afternoon", "Evening", "Any time"],
  /** shown below the form */
  nextSteps: [
    { title: "We call you", body: "A short call at the time you choose, to hear about the rooms and fix a day." },
    { title: "We visit", body: "We measure, look at the light and ask how you use each room now." },
    { title: "You decide", body: "We tell you what we would do first. Then you choose whether to go ahead." },
  ],
};

const stillPlaceholder = /00000|\.example|Sample Lane|localhost/;
if (config.isLive && stillPlaceholder.test(JSON.stringify([studio, config.url]))) {
  throw new Error("config.isLive is true, but src/content/site.ts still has placeholder details or NEXT_PUBLIC_SITE_URL is not set.");
}
