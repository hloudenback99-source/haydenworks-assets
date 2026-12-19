// Asset Foundry funnel: data and copy.
// Sources: ASSETS-FUNNEL-SPEC-v1-2026-12-08.md, BEHAVIOR-INVENTORY.md,
// DEPLOY-PLAN.md. Copy marked VERBATIM is Hayden's ruled wording.
// Copy composed for this port (where the artifact's exact text was not
// recoverable from the port documents) is flagged in DEPLOY-NOTES.md.

export const CALENDLY_ASSET_FOUNDRY =
  "https://calendly.com/haydenloudenback/haydenworks-asset-foundry";
export const TESTIMONIALS_URL = "https://www.haydenworks.us/more/testimonials";
export const TESTIMONIAL_VIDEO_ID = "ujzPZ4pOL70"; // Hayden's pick, 2026-12-11
export const OPPHQ_VIDEO_ID = "a6lgaA4sVUQ"; // OppHQ walkthrough, hero on the welcome screen per Hayden's ruling 2026-12-18; video goes public Jan 6, 2027
// The Dawn-held compilation (1tlllaBu_gw) is never embedded anywhere.

// VERBATIM (Hayden, 2026-12-11)
export const HW_DESCRIPTION =
  "HaydenWorks designs & builds custom business operating systems, Ai automation, CRM workflows, websites, digital assets, and operational infrastructure for founders, operators, investors, established and growing businesses.";
export const HW_CLOSER = "The future of business is happening today.";
export const WHO_WE_HELP = [
  "Founders",
  "Operators",
  "Investors",
  "Established & growing businesses",
];
export const HOW_WE_DO_IT = [
  "Business operating systems",
  "AI automation",
  "CRM workflows",
  "Websites & digital assets",
  "Operational infrastructure",
];

// VERBATIM disclaimer (spec S5a, Hayden's draft)
export const PREBUILT_DISCLAIMER =
  "These are pre-built, seasoned business assets. They are ready for turn-key operation and include full brand, site, and system package- often with automation and AI engines. Revenue is not guaranteed.";

// PMFI screenshot fallback (BEHAVIOR-INVENTORY PreBuilt item 3, same
// fallback as the Muse artifact funnel): the Notion inventory row's
// Screenshots field is empty, so until it is populated the PMFI
// breakdown carousel renders these five verified screenshot highlights
// as captioned frames. Entries carry no URL, so each renders as a
// .shot-frame caption card (frontend/assets/README.md); no image URLs
// are invented. The row's own Screenshots take precedence when present.
export const PMFI_FALLBACK_SCREENSHOTS = [
  { caption: "Live homepage", url: "" },
  { caption: "Product lineup", url: "" },
  { caption: "Borrower intake form", url: "" },
  { caption: "HPMOS dashboard", url: "" },
  { caption: "Deal pipeline", url: "" },
];

// VERBATIM explainer (standing copy, used wherever the circuit is mentioned)
export const WHITE_LABEL_CIRCUIT_EXPLAINER =
  "The white label circuit is a network of lending partners whose capital you can offer under your own brand, so you can fund deals without being the lender yourself.";

export const ROLES = [
  { value: "business_owner", label: "Business owner" },
  { value: "executive_assistant", label: "Executive assistant" },
  { value: "partner", label: "Partner" },
  { value: "startup", label: "Startup" },
  { value: "other", label: "Other" },
];

export const INTENTS = [
  {
    id: "information",
    title: "Information",
    blurb: "Learn what HaydenWorks builds and how it works.",
  },
  {
    id: "build",
    title: "A Build",
    blurb: "A pre-built asset, or a custom build shaped around your business.",
  },
  {
    id: "lead_gen",
    title: "Lead Gen",
    blurb:
      "Build your HQ: coverage areas, lead sources, and automation, tuned to your market.",
  },
  {
    id: "ai_engines",
    title: "AI Engines",
    blurb:
      "A custom AI Engine: legs, channels, and coordination, calibrated to your business.",
  },
];

// ---------------------------------------------------------------------------
// Custom path: the 13 components of the full Asset Foundry build.
// Product mappings pinned by BEHAVIOR-INVENTORY.md section E.3:
//   lead-gen -> OpportunityHQ, customer-list -> OpportunityHQ,
//   os -> AI Engine Build, ai-workforce -> AI Engine Build,
//   hypercare -> Help Desk and Concierge, branding -> GBrands.
// Group sizes match the live funnel's verified counts line (GBrands 4,
// AI Engine Build 2, OpportunityHQ 2, Asset Foundry Custom Build 4,
// Help Desk and Concierge 1): the brand-facing remainder (social,
// content, bonuses) sits under GBrands (the White Label Circuit is a
// GBrands bonus), and the infrastructure remainder (domain, analytics,
// email suites, structured handoff) sits under the Custom Build.
// There is NO GBrands tier picker or tier gate anywhere (Hayden,
// 2026-12-12): GBrands inside a package is scoped and priced on the
// call, and a private money lending industry answer leaves the funnel
// for the GBrands page instead (see PML_PATTERN below).
// ---------------------------------------------------------------------------
export const PRODUCTS = {
  gbrands: "GBrands",
  opphq: "OpportunityHQ",
  aiengine: "AI Engine Build",
  helpdesk: "Help Desk and Concierge",
  custombuild: "Asset Foundry Custom Build",
};

// Short per-dot group tags for the package orb (GUI plan item 2): the
// component ring interleaves products, so group identity rides on a
// text tag under each dot's label instead of an arc label.
export const PRODUCT_TAGS = {
  gbrands: "GBrands",
  opphq: "OpportunityHQ",
  aiengine: "AI Engine",
  helpdesk: "Help Desk",
  custombuild: "Custom Build",
};

export const GBRANDS_PAGE_URL = "https://www.haydenworks.us/asset-foundry/gbrands";

export const COMPONENTS = [
  {
    id: "branding", label: "Branding", short: "BR", product: "gbrands",
    blurb: "Your brand identity: name, logo, and the look every surface carries.",
    priceNote: "Scoped and priced on your call.",
    journey: ["Brand strategy and naming", "Logo and identity kit", "Brand breakdown and usage rules"],
  },
  {
    id: "domain", label: "Domain", short: "DO", product: "custombuild",
    blurb: "The domain your brand lives on, secured and pointed at your build.",
    priceNote: "Part of every Asset Foundry custom build.",
    journey: ["Domain selection", "Registration and DNS setup", "Connected to your site and email"],
  },
  {
    id: "os", label: "OS", short: "OS", product: "aiengine",
    blurb: "The business operating system your build runs on: the screens, records, and workflows your team works from.",
    priceNote: "Priced on the consultation call.",
    journey: ["Operating system design", "Workflows and records set up", "Your team onboarded"],
  },
  {
    id: "ai-workforce", label: "AI Workforce", short: "AI", product: "aiengine",
    blurb: "A custom calibrated AI Engine and its workforce of assistants, built around how your business runs.",
    priceNote: "Priced on the consultation call.",
    journey: ["Engine design and calibration", "Assistants built and tested", "Coordination set up and verified"],
  },
  {
    id: "customer-list", label: "Customer List", short: "CL", product: "opphq",
    blurb: "Your customer and prospect list, built and kept current as part of your lead flow.",
    priceNote: "Priced on the consultation call.",
    journey: ["List built from your market", "Records enriched and deduped", "Kept current by your HQ"],
  },
  {
    id: "social", label: "Social", short: "SO", product: "gbrands",
    blurb: "Your social presence under your brand: profiles set up and ready to publish.",
    priceNote: "Included with your GBrands package.",
    journey: ["Profiles claimed and branded", "Launch content prepared", "Publishing rhythm set"],
  },
  {
    id: "analytics", label: "Analytics", short: "AN", product: "custombuild",
    blurb: "Analytics wired into your build, so you can see what your market and your system are doing.",
    priceNote: "Part of every Asset Foundry custom build.",
    journey: ["Tracking installed", "Dashboards configured", "Reporting rhythm set"],
  },
  {
    id: "content", label: "Content", short: "CO", product: "gbrands",
    blurb: "A content strategy and starter library under your brand, ready to publish from day one.",
    priceNote: "Included with your GBrands package.",
    journey: ["Content strategy", "Starter library produced", "Publishing calendar set"],
  },
  {
    id: "lead-gen", label: "Lead Gen", short: "LG", product: "opphq",
    blurb: "Lead flow into your business: your markets watched and prospects delivered to one HQ view.",
    priceNote: "Priced on the consultation call.",
    journey: ["Markets and sources configured", "Lead flow switched on", "Prospects delivered to your HQ"],
  },
  {
    id: "email-suites", label: "Email Suites", short: "ES", product: "custombuild",
    blurb: "Business email suites set up under your domain, with the sending systems your build needs.",
    priceNote: "Part of every Asset Foundry custom build.",
    journey: ["Mailboxes created under your domain", "Sending systems configured", "Templates prepared"],
  },
  {
    id: "bonuses", label: "Bonuses", short: "BO", product: "gbrands",
    blurb:
      "Extras bundled with a build. One example: the White Label Circuit, a free GBrands bonus. " +
      WHITE_LABEL_CIRCUIT_EXPLAINER,
    priceNote: "Bundled with a build, never priced on its own.",
    journey: ["Bonuses confirmed on your build", "Circuit pathway opened at launch", "Partners introduced through the round-robin"],
  },
  {
    id: "handoff", label: "Structured Handoff", short: "HA", product: "custombuild",
    blurb: "A structured handoff of the complete build: accounts, assets, and documentation, walked through with you.",
    priceNote: "Part of every Asset Foundry custom build.",
    journey: ["Build completed and verified", "Accounts and assets transferred", "Handoff walked through live"],
  },
  {
    id: "hypercare", label: "90 Days Hypercare", short: "HC", product: "helpdesk",
    blurb: "Ninety days of hypercare after launch: walkthroughs, fixes, and minor edits through the Help Desk.",
    priceNote: "Part of every Asset Foundry custom build.",
    journey: ["Launch support from day one", "Help Desk sessions as needed", "Steady-state handover at day 90"],
  },
];

// ---------------------------------------------------------------------------
// Lead Gen path: Build Your HQ orb. Synced to the funnel's exact state
// (Hayden, 2026-12-12): labels, codes, and dot order match the funnel's
// Lead Gen step as screenshotted by Hayden and mirrored in the verified
// standalone Build Your HQ page; ALL 13 dots start OFF (0 of 13,
// OpportunityHQ Strength 0%). 13 dots: 5 territory, 5 sources, 3 upgrades.
// ---------------------------------------------------------------------------
export const HQ_GROUPS = [
  {
    id: "county",
    label: "Territory coverage",
    countsLabel: "Territories",
    sub: "Your territory. Each territory your HQ watches is another market feeding you prospects.",
    items: [
      { id: "county-home", short: "+T1", name: "Territory 1", desc: "Your home territory: the core market your HQ watches first.", on: false },
      { id: "county-2", short: "+T2", name: "Territory 2", desc: "Extend coverage into the next territory over and widen the net.", on: false },
      { id: "county-3", short: "+T3", name: "Territory 3", desc: "A third territory of prospects, watched the same way as home turf.", on: false },
      { id: "county-4", short: "+T4", name: "Territory 4", desc: "Regional reach: four territories reporting into one HQ.", on: false },
      { id: "county-5", short: "+T5", name: "Territory 5", desc: "Full five-territory coverage across your whole service area.", on: false },
    ],
  },
  {
    id: "source",
    label: "Lead gen sources",
    countsLabel: "Lead sources",
    sub: "Where prospects come from. Turn on the source types that fit how your market moves.",
    items: [
      { id: "src-direct", short: "DR", name: "Direct requests", desc: "Open public requests for what you offer, caught by the scanner as source signals and worked first.", on: false },
      { id: "src-signals", short: "MS", name: "Market signals", desc: "Shifts, listings, launches, and moves in your market that signal a prospect is ready to talk.", on: false },
      { id: "src-referral", short: "RP", name: "Referral partners", desc: "Introductions from partners and past clients, routed into the same feed.", on: false },
      { id: "src-community", short: "CS", name: "Community & social", desc: "Conversations in your community and social channels, caught while interest is warm.", on: false },
      { id: "src-intent", short: "WI", name: "Web inquiries", desc: "Inquiries from your website and web presence, delivered ready to work.", on: false },
    ],
  },
  {
    id: "engine",
    label: "AI Engine upgrades",
    countsLabel: "AI Engine upgrades",
    sub: "Automation layered on top of your HQ, so new prospects get worked even when your team is busy.",
    items: [
      { id: "eng-first", short: "FT", name: "First-touch outreach", desc: "Every new prospect gets a fast, on-brand first contact instead of sitting in a list.", on: false },
      { id: "eng-follow", short: "FQ", name: "Follow up & prequalification", desc: "Persistent follow-up that asks the right questions and hands you qualified conversations.", on: false },
      { id: "eng-nurture", short: "NL", name: "Nurturing & loyalty", desc: "Long-game check-ins that keep past prospects and clients warm until they are ready again.", on: false },
    ],
  },
];

// Pitch, journey points, and instruction copy for the Lead Gen step,
// verbatim from Hayden's reference screenshot of the funnel step
// (visual parity pass, 2026-12-12). Territory language and the
// corrected Direct Requests framing per Hayden's later rulings.
export const HQ_PITCH_LEDE =
  "OpportunityHQ is lead flow for founders, operators, investors, and growing businesses: qualified prospects in the markets you serve, worked and delivered to you.";
export const HQ_JOURNEY = [
  "You choose the markets you serve and the lead sources to turn on",
  "Direct requests are worked first, market signals second",
  "Qualified leads land in your feed, ready to work",
];
export const HQ_PITCH_SUB =
  "Toggle the dots to build your HQ: add coverage territories, turn on the lead sources you want working for your business, and add AI Engine upgrades. Seat pricing is set on your call.";

// ---------------------------------------------------------------------------
// AI Engines path orb. Channels pinned by BEHAVIOR-INVENTORY.md section G.2
// (email, phone & SMS, CRM, calendar, social, website & web chat).
// The five leg names are NOT pinned in the port documents; the functional
// names below follow the engine functions Hayden named on 2026-12-11 and
// are flagged in DEPLOY-NOTES.md as a gap to confirm.
// Starter state synced to the funnel (Hayden, 2026-12-12): ALL 11 dots
// start OFF (0 of 11, Engine Power 0%).
// ---------------------------------------------------------------------------
export const ENGINE_GROUPS = [
  {
    id: "legs",
    label: "Engine legs",
    countsLabel: "Engine legs",
    sub: "Each leg owns a job inside your engine and works it continuously.",
    items: [
      { id: "leg-discovery", short: "DI", name: "Discovery", desc: "Watches your market and finds the opportunities worth working.", on: false },
      { id: "leg-first-touch", short: "FT", name: "First-touch outreach", desc: "Makes fast, on-brand first contact with every new opportunity.", on: false },
      { id: "leg-follow-up", short: "FQ", name: "Follow-up & prequalification", desc: "Keeps following up and asks the qualifying questions before your team steps in.", on: false },
      { id: "leg-nurturing", short: "NL", name: "Nurturing & loyalty", desc: "Long-game check-ins that keep prospects and clients warm until they are ready.", on: false },
      { id: "leg-reporting", short: "RI", name: "Reporting & insights", desc: "Reports what the engine found, worked, and produced, on a steady rhythm.", on: false },
    ],
  },
  {
    id: "channels",
    label: "Connected channels & tools",
    countsLabel: "Channels",
    sub: "The accounts and tools your engine can work through, connected at build time.",
    items: [
      { id: "ch-email", short: "EM", name: "Email", desc: "Your business email, connected so the engine can send and read in context.", on: false },
      { id: "ch-phone-sms", short: "PS", name: "Phone & SMS", desc: "Calls and texts through your business line.", on: false },
      { id: "ch-crm", short: "CR", name: "CRM", desc: "Your CRM, kept current by the engine as work happens.", on: false },
      { id: "ch-calendar", short: "CA", name: "Calendar", desc: "Your calendar, so the engine can book and prepare meetings.", on: false },
      { id: "ch-social", short: "SO", name: "Social", desc: "Your social accounts, watched and worked from one place.", on: false },
      { id: "ch-web-chat", short: "WC", name: "Website & web chat", desc: "Your website and its chat, answered and routed by the engine.", on: false },
    ],
  },
];

export const ENGINE_PITCH =
  "An AI Engine is a working system built around your business: legs that each own a job, connected to the channels and tools you already use, all calibrated and coordinated from one center. Toggle the legs and channels your engine should run. Your Engine Power updates as you build.";

// Trucking lane detection (BEHAVIOR-INVENTORY.md section E.2).
export const TRUCKING_PATTERN =
  /\b(truck|trucking|trucker|freight|cdl|hauling|haul)\b/i;

// Private money lending detection at the Custom path industry step
// (Hayden, 2026-12-12). Scoped to the industry being built: on the
// "new industry" path only the new-industry input counts, never the
// current-work answer. When it matches, the industry step shows the
// GBrands notice and continuing leaves the funnel for GBRANDS_PAGE_URL.
// The artifact's exact keyword list is server-side and not in the port
// documents; this phrase set covers the ruled concept and is flagged
// in DEPLOY-NOTES.md.
export const PML_PATTERN =
  /\b(private\s+money|private\s+lending|private\s+lender|hard\s+money|money\s+lending|pml)\b/i;

export function isPmlIndustry(text) {
  return PML_PATTERN.test(text || "");
}

// Config slot: the Trucker's Exit Plan Quiz URL is not recorded in the
// port documents (gap, see DEPLOY-NOTES.md). When set, the trucker
// step's "What's Your Exit" choice links straight to the quiz.
export const TRUCKER_QUIZ_URL = "";
