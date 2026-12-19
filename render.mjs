// Pure render functions: state -> HTML string per step. No DOM access,
// so the local verification pass can assert every step's markup in Node.
// app.mjs injects the HTML and wires events.

import {
  CALENDLY_ASSET_FOUNDRY,
  TESTIMONIALS_URL,
  TESTIMONIAL_VIDEO_ID,
  OPPHQ_VIDEO_ID,
  HW_DESCRIPTION,
  HW_CLOSER,
  WHO_WE_HELP,
  HOW_WE_DO_IT,
  PREBUILT_DISCLAIMER,
  PMFI_FALLBACK_SCREENSHOTS,
  ROLES,
  INTENTS,
  COMPONENTS,
  PRODUCTS,
  PRODUCT_TAGS,
  HQ_GROUPS,
  HQ_PITCH_LEDE,
  HQ_PITCH_SUB,
  HQ_JOURNEY,
  ENGINE_GROUPS,
  ENGINE_PITCH,
  TRUCKER_QUIZ_URL,
} from "./data.mjs";
import { componentById, customPackage } from "./payload.mjs";
import { dotPositions, arcLabelPositions } from "./orb.mjs";

export function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function money(n) {
  return "$" + Number(n || 0).toLocaleString("en-US");
}

// The PMFI screenshot fallback is PMFI-only: its captions name PMFI
// surfaces (HPMOS dashboard, borrower intake form), so another asset
// with an empty Screenshots field must not inherit them.
function isPmfiAsset(a) {
  return (
    String(a.name || "").startsWith("Private Money For Investors") ||
    String(a.domain || "").includes("privatemoneyforinvestors.com")
  );
}

export function calendlyEmbedUrl(base) {
  const sep = base.includes("?") ? "&" : "?";
  return (
    base + sep + "embed_domain=assets.haydenworks.us&embed_type=Inline"
  );
}

function testimonialsLink() {
  return `<p class="testimonials-link"><a href="${TESTIMONIALS_URL}" target="_blank" rel="noopener">See client testimonials</a></p>`;
}

function contactFields(state, { notes = false } = {}) {
  const errs = state.fieldErrors || [];
  // Direct-entry visitors (the ?view=prebuilt deep link) skipped the
  // name step; the funnel collects the name on the submit step itself
  // in exactly that case, and only then.
  const needsName = !state.name || state.name.trim().length < 2;
  return `
  <div class="fields">
    ${
      needsName
        ? `<label class="field">
      <span>Your name</span>
      <input type="text" id="f-name" autocomplete="name" value="${esc(state.name)}" placeholder="Your name" />
      ${errs.includes("name") ? '<em class="ferr">Tell us your name to continue.</em>' : ""}
    </label>`
        : ""
    }
    <label class="field">
      <span>Email</span>
      <input type="email" id="f-email" autocomplete="email" value="${esc(state.contact.email)}" placeholder="you@yourbusiness.com" />
      ${errs.includes("email") ? '<em class="ferr">Enter a valid email.</em>' : ""}
    </label>
    <label class="field">
      <span>Phone</span>
      <input type="tel" id="f-phone" autocomplete="tel" value="${esc(state.contact.phone)}" placeholder="(555) 555-5555" />
      ${errs.includes("phone") ? '<em class="ferr">Enter a phone number.</em>' : ""}
    </label>
    ${
      notes
        ? `<label class="field">
      <span>Anything we should know? (optional)</span>
      <textarea id="f-notes" rows="3" placeholder="Your market, your timeline, what you are trying to build">${esc(state.contact.notes)}</textarea>
    </label>`
        : ""
    }
  </div>`;
}

// Contiguous group arcs over a group's item list, for the on-ring
// group labels (GUI plan item 2).
export function groupArcs(groups) {
  let start = 0;
  return groups.map((g) => {
    const arc = { label: g.countsLabel || g.label, start, count: g.items.length };
    start += g.items.length;
    return arc;
  });
}

function orbField({ items, selected, centerTitle, centerSub, centerKicker, arcs, productTags }) {
  const warm = items.length ? selected.length / items.length : 0;
  const pts = dotPositions(items.length, warm);
  const dots = items
    .map((it, i) => {
      const on = selected.includes(it.id);
      const label = it.name || it.label;
      const tag =
        productTags && it.product
          ? `<span class="odot-group">${esc(PRODUCT_TAGS[it.product] || "")}</span>`
          : "";
      return `<button type="button" class="odot ${on ? "on" : ""}" data-dot="${esc(it.id)}"
        style="left:${(pts[i].x * 100).toFixed(2)}%;top:${(pts[i].y * 100).toFixed(2)}%"
        aria-pressed="${on}" aria-label="${esc(label)}">
        <span class="odot-code">${esc(it.short)}</span>
      </button>
      <span class="odot-label" style="left:${(pts[i].x * 100).toFixed(2)}%;top:${(pts[i].y * 100).toFixed(2)}%">${esc(label)}${tag}</span>`;
    })
    .join("");
  // Group identity on the ring itself, in text (item 2): one label at
  // each contiguous group's arc midpoint. The package orb's products
  // interleave around the ring, so it carries per-dot product tags
  // (above) instead of arc labels.
  const arcLabels = arcs
    ? arcLabelPositions(arcs, items.length, warm)
        .map(
          (p, gi) =>
            `<span class="orb-arc-label" data-arc-start="${arcs[gi].start}" data-arc-count="${arcs[gi].count}" style="left:${(p.x * 100).toFixed(2)}%;top:${(p.y * 100).toFixed(2)}%">${esc(p.label)}</span>`
        )
        .join("")
    : "";
  return `
  <div class="orb-field">
    <canvas class="orb-canvas" aria-hidden="true"></canvas>
    <div class="orb-center" aria-hidden="true">
      <span class="orb-center-k">${esc(centerKicker || "Center")}</span>
      <span class="orb-center-t">${esc(centerTitle)}</span>
      <span class="orb-center-s">${esc(centerSub)}</span>
    </div>
    ${arcLabels}
    ${dots}
  </div>`;
}

function strengthBlock(label, selected, total, tierText, opts = {}) {
  const pct = total ? Math.round((selected / total) * 100) : 0;
  const meta = opts.meta || `${selected} of ${total}`;
  return `
  <div class="strength">
    <div class="strength-top">
      <span class="strength-label">${esc(label)}</span>
      <span class="strength-pct"><strong>${pct}%</strong> <span class="muted">${esc(meta)}</span></span>
    </div>
    <input type="range" min="0" max="${total}" step="1" value="${selected}" disabled
      aria-label="${esc(label)}, set by the dots you turn on"
      style="background:linear-gradient(90deg, var(--accent) ${pct}%, var(--track) ${pct}%)" />
    ${opts.ends ? `<div class="strength-ends"><span>Off</span><span>Full strength</span></div>` : ""}
    ${tierText ? `<p class="tier">${tierText}</p>` : ""}
    <p class="tier muted">The slider moves as you toggle dots. It shows the shape you picked, not a promise of volume or results.</p>
  </div>`;
}

function hqTier(n) {
  if (n === 0) return "<strong>Not started.</strong> Turn on your first dot to start building.";
  if (n <= 4) return "<strong>Taking shape.</strong> Your HQ has its core territory and first flow of prospects.";
  if (n <= 8) return "<strong>Building momentum.</strong> Wider coverage and more sources feeding one pipeline.";
  if (n <= 11) return "<strong>Strong coverage.</strong> Most of your market is watched and your prospects get worked automatically.";
  return "<strong>Full-strength HQ.</strong> Every territory, source, and upgrade running from one coordinated center.";
}

// Short tier name for the Lead Gen strength top line, in the funnel's
// reference form ("0 of 13 dots · Not started").
function hqTierShort(n) {
  if (n === 0) return "Not started";
  if (n <= 4) return "Taking shape";
  if (n <= 8) return "Building momentum";
  if (n <= 11) return "Strong coverage";
  return "Full strength";
}

// Counts line under the HQ orb, in the funnel's reference format:
// "TERRITORIES: 5 DOTS · LEAD SOURCES: 5 DOTS · AI ENGINE UPGRADES: 3 DOTS"
// (the .counts-line class uppercases). Group labels come from each
// group's countsLabel.
function hqCountsLine() {
  return HQ_GROUPS.map(
    (g) => `${g.countsLabel}: ${g.items.length} dot${g.items.length === 1 ? "" : "s"}`
  ).join(" &middot; ");
}

// Counts line for the AI Engines step, in the Lead Gen format (GUI
// plan item 2: this step previously rendered no counts line at all).
function engineCountsLine() {
  return ENGINE_GROUPS.map(
    (g) => `${g.countsLabel}: ${g.items.length} dot${g.items.length === 1 ? "" : "s"}`
  ).join(" &middot; ");
}

function engineTier(n) {
  if (n === 0) return "<strong>Not started.</strong> Turn on your first dot to start building.";
  if (n <= 3) return "<strong>Taking shape.</strong> Your engine has its first leg and channel connected.";
  if (n <= 6) return "<strong>Building momentum.</strong> More of the work runs itself, coordinated from the center.";
  if (n <= 9) return "<strong>Strong coverage.</strong> Most legs and channels are live and working together.";
  return "<strong>Full power.</strong> Every leg and channel running under one calibration.";
}

function packageTier(n) {
  if (n === 0) return "<strong>Not started.</strong> Turn on your first dot to start building.";
  if (n <= 4) return "<strong>Getting started.</strong> Your package has its first components in place.";
  if (n <= 8) return "<strong>Taking shape.</strong> The core of your build is assembled.";
  if (n <= 12) return "<strong>Strong package.</strong> Most of the full build is in your package.";
  return "<strong>The full build.</strong> Every component of the Asset Foundry build, in one package.";
}

// Counts line for the package orb, grouped by the product that
// delivers each component, in the shared counts-line format.
const PRODUCT_ORDER = ["gbrands", "aiengine", "opphq", "custombuild", "helpdesk"];
function packageCountsLine() {
  const counts = new Map();
  for (const c of COMPONENTS) counts.set(c.product, (counts.get(c.product) || 0) + 1);
  return PRODUCT_ORDER.filter((p) => counts.has(p))
    .map((p) => {
      const n = counts.get(p);
      return `${PRODUCTS[p]}: ${n} dot${n === 1 ? "" : "s"}`;
    })
    .join(" &middot; ");
}

// Live description under the package orb: the last tapped component's
// blurb with the product that delivers it (the shared orb view's
// detail area, same as the Lead Gen and AI Engine steps).
function componentDetail(comp, on) {
  if (!comp)
    return `<div class="detail" aria-live="polite">
      <p class="d-k">Start here</p>
      <h3>Tap a dot to see what it adds</h3>
      <p>Every dot is a component of the build. Tap one to read what it does and which product delivers it, and tap again to turn it off.</p>
    </div>`;
  return `<div class="detail" aria-live="polite">
    <p class="d-k">Delivered by ${esc(PRODUCTS[comp.product])}</p>
    <h3>${esc(comp.label)}</h3>
    <p>${esc(comp.blurb)} <strong>${on ? "In your package." : "Off. Tap to add it."}</strong></p>
  </div>`;
}

function detailCard(groupLabel, item, on) {
  if (!item)
    return `<div class="detail" aria-live="polite">
      <p class="d-k">Start here</p>
      <h3>Tap a dot to see what it adds</h3>
      <p>Every dot is a piece of the build. Tap one to read what it does, and tap again to turn it off.</p>
    </div>`;
  return `<div class="detail" aria-live="polite">
    <p class="d-k">${esc(groupLabel)}</p>
    <h3>${esc(item.name)}</h3>
    <p>${esc(item.desc)} <strong>${on ? "On in your build." : "Off. Tap to add it."}</strong></p>
  </div>`;
}

// The shots an asset's carousel shows: the inventory row's own
// Screenshots when present; the PMFI captioned-frame fallback when
// the PMFI row's field is empty; nothing otherwise.
function assetShots(a) {
  const rowShots = (a && a.screenshots) || [];
  if (rowShots.length > 0) return rowShots;
  return a && isPmfiAsset(a) ? PMFI_FALLBACK_SCREENSHOTS : rowShots;
}

function shotFigure(s, i, attr) {
  // HWAF Step 2 (RES-0001): a frame with no real screenshot is a
  // surface caption, and it says so in text, in the frame and in its
  // caption line. It is never presented as a screenshot.
  return `
      <figure class="shot ${i === 0 ? "active" : ""}" ${attr}="${i}">
        ${s.url ? `<img src="${esc(s.url)}" alt="${esc(s.caption || "")}" loading="lazy" />` : `<div class="shot-frame"><span class="shot-kind">Surface caption</span>${esc(s.caption || "")}</div>`}
        <figcaption>${s.url ? esc(s.caption || "") : `Surface caption: ${esc(s.caption || "")}`}</figcaption>
      </figure>`;
}

// Shared orb detail area (Lead Gen and AI Engines): before any dot is
// tapped it is the funnel's single instruction line; once a dot is
// tapped the tapped dot's detail card takes its place (same slot,
// above the strength block).
function tapLineDetail(found, selected) {
  if (!found)
    return `<p class="tap-line">Tap a dot to toggle it on or off and read what it adds.</p>`;
  return detailCard(found.group.label, found.item, selected.includes(found.item.id));
}

function packageChipsHTML(selected) {
  if (!selected.length) return "";
  return `<div class="chips">${selected
    .map((id) => {
      const c = componentById(id);
      return c
        ? `<span class="chip">${esc(c.label)}<button type="button" data-remove="${esc(id)}" aria-label="Remove ${esc(c.label)}">&times;</button></span>`
        : "";
    })
    .join("")}</div>`;
}

// ------------------------------------------------------------ in-place orb updates
// GUI plan item 3: a dot toggle updates the step's fragments in place
// (app.mjs patches these zones) instead of rebuilding the whole step,
// so the response stays light and the tapped dot keeps keyboard
// focus. These helpers render exactly what the step renders.

export function orbCenterTitle(state) {
  if (state.step === "leadgen") {
    const total = HQ_GROUPS.flatMap((g) => g.items).length;
    return state.hq.selected.length + " / " + total;
  }
  if (state.step === "orb") {
    return state.custom.components.length + " / " + COMPONENTS.length;
  }
  return null; // engines center title is static
}

export function orbCountsHTML(state) {
  if (state.step === "leadgen") return hqCountsLine();
  if (state.step === "engines") return engineCountsLine();
  if (state.step === "orb") return packageCountsLine();
  return "";
}

export function orbDetailZoneHTML(state) {
  if (state.step === "orb") {
    const selected = state.custom.components;
    const found = state.custom.detailId ? componentById(state.custom.detailId) : null;
    return (
      componentDetail(found, found ? selected.includes(found.id) : false) +
      packageChipsHTML(selected)
    );
  }
  if (state.step === "leadgen") {
    const found = state.hq.detailId ? findInGroups(HQ_GROUPS, state.hq.detailId) : null;
    return tapLineDetail(found, state.hq.selected);
  }
  if (state.step === "engines") {
    const found = state.engine.detailId ? findInGroups(ENGINE_GROUPS, state.engine.detailId) : null;
    return tapLineDetail(found, state.engine.selected);
  }
  return "";
}

export function orbStrengthHTML(state) {
  if (state.step === "orb") {
    const n = state.custom.components.length;
    return strengthBlock("Package Strength", n, COMPONENTS.length, packageTier(n));
  }
  if (state.step === "leadgen") {
    const total = HQ_GROUPS.flatMap((g) => g.items).length;
    const n = state.hq.selected.length;
    return strengthBlock("OpportunityHQ Strength", n, total, "", {
      meta: `${n} of ${total} dots · ${hqTierShort(n)}`,
      ends: true,
    });
  }
  if (state.step === "engines") {
    const total = ENGINE_GROUPS.flatMap((g) => g.items).length;
    const n = state.engine.selected.length;
    return strengthBlock("Engine Power", n, total, engineTier(n));
  }
  return "";
}

// ------------------------------------------------------------ proof line
// HWAF Step 1 (RES-0001 mechanics 9 and 12): freshness and uncertainty
// rendered from the inventory row's own fields only, never hard-coded
// copy. A row may carry seasoning_start (date string), proof_figures
// (array of {label, value, window_start, window_end, kind}) and
// last_verified (date string). Rows without them render no proof at
// all: graceful absence, no placeholders. Figures are labeled in text
// ("Measured" / "Projection"), never by color alone.

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// "2026-05-01" -> "May 1, 2026", parsed by hand so no timezone shift
// can move the day.
function fmtDateLong(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  if (!m) return String(iso || "");
  return `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

function proofFigures(a) {
  return a && Array.isArray(a.proof_figures) ? a.proof_figures : [];
}

function hasProof(a) {
  return !!(
    a &&
    (a.seasoning_start || a.last_verified || proofFigures(a).length)
  );
}

function figureLine(f) {
  const kind = f && f.kind === "projection" ? "Projection" : "Measured";
  const win =
    f && f.window_start && f.window_end
      ? ` (${esc(f.window_start)} to ${esc(f.window_end)})`
      : "";
  return `${esc(f && f.label)}: ${esc(f && f.value)}${win} · ${kind}`;
}

// Detail view (work level): the full proof block.
function proofBlock(a) {
  if (!hasProof(a)) return "";
  const figs = proofFigures(a);
  return `
        <div class="proof-block">
          <h3 class="bd-h">Proof</h3>
          ${a.stage ? `<p class="proof-line">Stage: ${esc(a.stage)}</p>` : ""}
          ${a.seasoning_start ? `<p class="proof-line">Seasoning measured from ${esc(fmtDateLong(a.seasoning_start))}</p>` : ""}
          ${figs.length ? `<ul class="proof-list">${figs.map((f) => `<li>${figureLine(f)}</li>`).join("")}</ul>` : ""}
          ${a.last_verified ? `<p class="proof-line">Last verified ${esc(a.last_verified)}</p>` : ""}
        </div>`;
}

// Browse card (glance level): stage + first measured figure + the
// last-verified stamp, on one line.
function proofLineCompact(a) {
  if (!hasProof(a)) return "";
  const figs = proofFigures(a);
  const firstMeasured =
    figs.find((f) => f && f.kind !== "projection") || figs[0] || null;
  const parts = [];
  if (a.stage) parts.push(esc(a.stage));
  if (firstMeasured) parts.push(figureLine(firstMeasured));
  if (a.last_verified) parts.push(`Last verified ${esc(a.last_verified)}`);
  return parts.length
    ? `<p class="asset-proof">${parts.join(" &middot; ")}</p>`
    : "";
}

// The browse step's disclaimer line (GUI plan item 10): a visitor
// who accepted the disclaimer at the gate in this session gets a
// one-line reference with the full text one tap away, instead of the
// same paragraph a second time. Deep-link arrivals, who never passed
// the gate, keep the full verbatim text.
function browseDisclaimer(state) {
  if (state.prebuilt && state.prebuilt.viaGate) {
    return `<p class="s-sub disclaimer-ref">Revenue is not guaranteed. <button type="button" class="text-link" data-act="show-disclaimer">Read the full note</button></p>`;
  }
  return `<p class="s-sub">${esc(PREBUILT_DISCLAIMER)}</p>`;
}

// The industry step's footer. When the scoped industry answer is
// private money lending (Hayden, 2026-12-12), the step ends the
// funnel: the GBrands notice shows and the button reads "Continue to
// GBrands", which leaves for the GBrands page on haydenworks.us.
function pmlStepFooter(state) {
  if (state.custom.pmlRedirect)
    return `
        <p class="pml-note">Private money lending goes through GBrands</p>
        <button type="button" class="btn-primary" data-act="to-gbrands">Continue to GBrands</button>`;
  return `
        <button type="button" class="btn-primary" data-act="next">Next</button>`;
}

function findInGroups(groups, id) {
  for (const g of groups)
    for (const it of g.items) if (it.id === id) return { group: g, item: it };
  return null;
}

// ------------------------------------------------------------------ steps

const STEPS = {
  welcome() {
    return {
      boxed: false,
      html: `
      <section class="step float-step">
        <h1 class="forge-title">Preparing the Forge</h1>
        <p class="lede">Welcome to the Asset Foundry. A few quick questions, and we shape the right next step for your business.</p>
        <div class="video-frame">
          <iframe src="https://www.youtube.com/embed/${OPPHQ_VIDEO_ID}"
            title="OpportunityHQ walkthrough" loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen></iframe>
        </div>
        <button type="button" class="btn-primary" data-act="next">Begin</button>
      </section>`,
    };
  },

  name(state) {
    return {
      boxed: false,
      swipe: true,
      html: `
      <section class="step float-step">
        <h2 class="q-title">My name is...</h2>
        <input type="text" id="f-name" class="big-input" autocomplete="name"
          placeholder="Your name" value="${esc(state.name)}" />
        ${(state.fieldErrors || []).includes("name") ? '<p class="ferr center">Tell us your name to continue.</p>' : ""}
        <button type="button" class="btn-primary" data-act="next">Next</button>
      </section>`,
    };
  },

  role(state) {
    const opts = ROLES.map(
      (r) =>
        `<option value="${r.value}" ${state.role === r.value ? "selected" : ""}>${r.label}</option>`
    ).join("");
    return {
      boxed: false,
      swipe: true,
      html: `
      <section class="step float-step">
        <h2 class="q-title">I am...</h2>
        <select id="f-role" class="big-select">
          <option value="" ${!state.role ? "selected" : ""}>Choose one</option>
          ${opts}
        </select>
        <button type="button" class="btn-primary" data-act="next">Next</button>
      </section>`,
    };
  },

  team(state) {
    const v = state.teamSize || 1;
    return {
      boxed: false,
      html: `
      <section class="step float-step">
        <h2 class="q-title">My team is...</h2>
        <div class="team-read"><strong id="team-read">${v === 1 ? "Just me" : v >= 25 ? "25+" : v + " people"}</strong></div>
        <input type="range" id="f-team" min="1" max="25" step="1" value="${v}" aria-label="Team size" />
        <button type="button" class="btn-primary" data-act="next">Next</button>
      </section>`,
    };
  },

  intent(state) {
    const cards = INTENTS.map(
      (i) => `
      <button type="button" class="choice-card" data-intent="${i.id}">
        <span class="choice-title">${esc(i.title)}</span>
        <span class="choice-blurb">${esc(i.blurb)}</span>
      </button>`
    ).join("");
    return {
      boxed: false,
      swipe: true,
      html: `
      <section class="step float-step">
        <h2 class="q-title">I'm Looking For</h2>
        <div class="choice-grid">${cards}</div>
      </section>`,
    };
  },

  info() {
    const who = WHO_WE_HELP.map((w) => `<li>${esc(w)}</li>`).join("");
    const how = HOW_WE_DO_IT.map((w) => `<li>${esc(w)}</li>`).join("");
    // The breakdown screen floats unboxed like the other opening
    // screens (Hayden, 2026-12-08), and the testimonial sits at the
    // top of the breakdown directly under the intro statement,
    // ahead of Who we help / How we do it (Hayden, 2026-12-11).
    return {
      boxed: false,
      swipe: true,
      html: `
      <section class="step float-step">
        <p class="hw-statement reveal" style="--d:0s">${esc(HW_DESCRIPTION)}</p>
        <p class="hw-closer reveal" style="--d:.02s">${esc(HW_CLOSER)}</p>
        <div class="video-frame reveal" style="--d:.04s">
          <iframe src="https://www.youtube.com/embed/${TESTIMONIAL_VIDEO_ID}"
            title="Client testimonial" loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen></iframe>
        </div>
        <p class="watch-link reveal" style="--d:.05s"><a href="https://www.youtube.com/watch?v=${TESTIMONIAL_VIDEO_ID}" target="_blank" rel="noopener">Watch on YouTube</a></p>
        <h3 class="bd-h reveal" style="--d:.06s">Who we help</h3>
        <ul class="bd-list reveal" style="--d:.07s">${who}</ul>
        <h3 class="bd-h reveal" style="--d:.08s">How we do it</h3>
        <ul class="bd-list reveal" style="--d:.09s">${how}</ul>
        <div class="btn-row reveal" style="--d:.1s">
          <button type="button" class="btn-ghost" data-act="back">Go back</button>
          <button type="button" class="btn-primary" data-act="to-talk">Schedule a call</button>
        </div>
      </section>`,
    };
  },

  talk(state) {
    return {
      boxed: true,
      html: `
      <section class="step">
        <h2 class="s-title">Let's talk it through</h2>
        <p class="s-sub">Tell us where to send the meeting details, then pick your time. The consultation is a working conversation about your situation and the build that fits it.</p>
        ${contactFields(state)}
        ${testimonialsLink()}
        <p class="seq-label">Step 1: open the calendar and pick your time</p>
        <div class="btn-row">
          <button type="button" class="btn-ghost" data-act="back">Back</button>
          <button type="button" class="btn-primary" data-act="open-calendly">Open the calendar</button>
        </div>
        <p class="seq-label">Step 2: once you have booked, confirm so your details are saved</p>
        <div class="btn-row">
          <button type="button" class="btn-ghost wide" data-act="booked">I've booked my time</button>
        </div>
        ${state.submitError ? '<p class="ferr center">Something went wrong saving your details. Check your connection and try again.</p>' : ""}
      </section>`,
    };
  },

  fork() {
    return {
      boxed: false,
      swipe: true,
      html: `
      <section class="step float-step">
        <h2 class="q-title">How would you like to start?</h2>
        <div class="choice-grid">
          <button type="button" class="choice-card" data-fork="prebuilt">
            <span class="choice-title">PreBuilt</span>
            <span class="choice-blurb">Seasoned, turn-key business assets, ready for operation.</span>
          </button>
          <button type="button" class="choice-card" data-fork="custom">
            <span class="choice-title">Custom</span>
            <span class="choice-blurb">Build your own package, shaped around your business.</span>
          </button>
        </div>
      </section>`,
    };
  },

  disclaimer() {
    return {
      boxed: true,
      html: `
      <section class="step">
        <h2 class="s-title">Before you browse</h2>
        <p class="disclaimer">${esc(PREBUILT_DISCLAIMER)}</p>
        <div class="btn-row">
          <button type="button" class="btn-ghost" data-act="back">Go back</button>
          <button type="button" class="btn-primary" data-act="accept-disclaimer">I understand</button>
        </div>
      </section>`,
    };
  },

  browse(state) {
    const pb = state.prebuilt || {};
    // While the inventory read is in flight the step shows a loading
    // indicator only: no empty-state text, no asset cards (the false
    // empty state defect, HWAF Step 1 / RES-0001 mechanic 9).
    if (pb.loading || (!pb.loaded && !pb.loadError)) {
      return {
        boxed: true,
        html: `
        <section class="step">
          <h2 class="s-title">Assets ready for turnover</h2>
          ${browseDisclaimer(state)}
          <p class="inv-loading" role="status"><span class="inv-spinner" aria-hidden="true"></span>Loading the cleared assets&hellip;</p>
        </section>`,
      };
    }
    // A failed read is its own state, with a retry; it never renders
    // as the empty state.
    if (pb.loadError) {
      return {
        boxed: true,
        html: `
        <section class="step">
          <h2 class="s-title">Assets ready for turnover</h2>
          ${browseDisclaimer(state)}
          <p class="s-sub">The inventory could not be loaded. Check your connection and try again.</p>
          <div class="btn-row">
            <button type="button" class="btn-ghost" data-act="back">Back</button>
            <button type="button" class="btn-primary" data-act="retry-inventory">Retry</button>
          </div>
        </section>`,
      };
    }
    const assets = pb.assets || [];
    if (!assets.length) {
      return {
        boxed: true,
        html: `
        <section class="step">
          <h2 class="s-title">Assets ready for turnover</h2>
          <p class="s-sub">No pre-built assets are cleared for display right now. A custom build is always an option.</p>
          ${browseDisclaimer(state)}
          <div class="btn-row">
            <button type="button" class="btn-ghost" data-act="back">Back</button>
            <button type="button" class="btn-primary" data-act="to-custom">Build your own package</button>
          </div>
        </section>`,
      };
    }
    const cards = assets
      .map((a) => {
        // HWAF Step 2 (RES-0001, two disclosure levels): the browse
        // card is glance level only: name, niche, stage, price
        // structure, one-line summary, and the compact proof line.
        // Nothing deeper lives on the card; the carousel, highlights,
        // terms, and full proof block are detail-view (work level)
        // content. This supersedes the Dec 12, 2026 card carousel.
        return `
      <article class="asset-card">
        <h3>${esc(a.name)}</h3>
        <p class="asset-niche">${esc(a.niche || "")}</p>
        ${a.stage ? `<p class="asset-stage">Stage: ${esc(a.stage)}</p>` : ""}
        <p class="asset-price">${money(a.ask_price)} <span>Advanced</span></p>
        <p class="asset-down">${money(a.standard_down_payment)} down</p>
        <p class="asset-summary">${esc(a.summary || "")}</p>
        ${proofLineCompact(a)}
        <button type="button" class="btn-primary" data-asset="${esc(a.id)}">View this asset</button>
      </article>`;
      })
      .join("");
    return {
      boxed: true,
      html: `
      <section class="step">
        <h2 class="s-title">Assets ready for turnover</h2>
        <p class="s-sub">Cleared for display and ready for turn-key operation.</p>
        ${browseDisclaimer(state)}
        <div class="asset-grid">${cards}</div>
      </section>`,
    };
  },

  asset(state) {
    const a = state.prebuilt.asset;
    if (!a) return STEPS.browse(state);
    // PMFI fallback: an empty Screenshots field on the PMFI row renders
    // the five verified captioned frames instead of an empty carousel;
    // screenshots on the row itself always take precedence.
    const shotList = assetShots(a);
    const shots = shotList
      .map((s, i) => shotFigure(s, i, "data-shot"))
      .join("");
    const highlights = (a.highlights || [])
      .map((h) => `<li>${esc(h)}</li>`)
      .join("");
    return {
      boxed: true,
      html: `
      <section class="step">
        <div class="asset-id-block">
          <h2 class="s-title">${esc(a.name)}</h2>
          <p class="asset-niche">${esc(a.niche || "")}${a.domain ? ` &middot; <span class="asset-domain">${esc(a.domain)}</span>` : ""}</p>
          <p class="asset-id-meta">${a.stage ? `Stage: ${esc(a.stage)} &middot; ` : ""}<span class="asset-price-inline">${money(a.ask_price)} <span>Advanced</span></span> &middot; ${money(a.standard_down_payment)} down</p>
        </div>
        <div class="carousel">${shots}
          <div class="carousel-nav">
            <button type="button" class="btn-ghost" data-act="shot-prev">Prev</button>
            <span class="carousel-count" aria-live="polite">${shotList.length ? `${(state.prebuilt.shot || 0) + 1} of ${shotList.length}` : ""}</span>
            <button type="button" class="btn-ghost" data-act="shot-next">Next</button>
          </div>
        </div>
        <p class="asset-terms">${esc(a.payment_terms || "")}</p>
        <p class="asset-summary">${esc(a.summary || "")}</p>
        ${highlights ? `<h3 class="bd-h">Highlights</h3><ul class="bd-list">${highlights}</ul>` : ""}
        ${proofBlock(a)}
        ${a.live_site ? `<p class="watch-link"><a href="${esc(a.live_site)}" target="_blank" rel="noopener">Visit the live site</a></p>` : ""}
        <div class="btn-row">
          <button type="button" class="btn-ghost" data-act="back">Back</button>
          <button type="button" class="btn-ghost" data-act="book-demo">Book a private demo</button>
          <button type="button" class="btn-primary" data-act="to-prebuilt-confirm">Start with this asset</button>
        </div>
      </section>`,
    };
  },

  "prebuilt-confirm"(state) {
    const a = state.prebuilt.asset;
    if (!a) return STEPS.browse(state);
    return {
      boxed: true,
      html: `
      <section class="step">
        <h2 class="s-title">Your outline</h2>
        <div class="review-group">
          <h3>${esc(a.name)}</h3>
          <p class="review-line">${money(a.ask_price)} Advanced &middot; ${money(a.standard_down_payment)} down</p>
          <p class="review-note">${esc(a.payment_terms || "")}</p>
        </div>
        ${contactFields(state, { notes: true })}
        ${testimonialsLink()}
        <div class="btn-row">
          <button type="button" class="btn-ghost" data-act="back">Back</button>
          <button type="button" class="btn-primary" data-act="submit">Confirm my outline</button>
        </div>
        ${state.submitError ? '<p class="ferr center">Something went wrong saving your outline. Check your connection and try again.</p>' : ""}
      </section>`,
    };
  },

  "industry-mode"() {
    return {
      boxed: false,
      swipe: true,
      html: `
      <section class="step float-step">
        <h2 class="q-title">Are you building in your current industry, or moving to a new one?</h2>
        <div class="choice-grid">
          <button type="button" class="choice-card" data-mode="current">
            <span class="choice-title">My current industry</span>
            <span class="choice-blurb">Build on the work you already do.</span>
          </button>
          <button type="button" class="choice-card" data-mode="new">
            <span class="choice-title">A new industry</span>
            <span class="choice-blurb">Take your experience somewhere new.</span>
          </button>
        </div>
      </section>`,
    };
  },

  "industry-now"(state) {
    return {
      boxed: false,
      swipe: true,
      html: `
      <section class="step float-step">
        <h2 class="q-title">What do you do now?</h2>
        <input type="text" id="f-industry-now" class="big-input" placeholder="Your industry or trade"
          value="${esc(state.custom.industryNow)}" />
        ${pmlStepFooter(state)}
      </section>`,
    };
  },

  "industry-new"(state) {
    return {
      boxed: false,
      swipe: true,
      html: `
      <section class="step float-step">
        <h2 class="q-title">Which one?</h2>
        <input type="text" id="f-industry-new" class="big-input" placeholder="The industry you are moving into"
          value="${esc(state.custom.industryNew)}" />
        ${pmlStepFooter(state)}
      </section>`,
    };
  },

  trucker(state) {
    // The trucker screen floats unboxed like the other opening
    // screens (Hayden, 2026-12-08).
    return {
      boxed: false,
      html: `
      <section class="step float-step">
        <h2 class="s-title">You are in the trucker lane</h2>
        <p class="s-sub">Trucking runs through our partner lane at Come Get Funded, with Regene. Leave your details and we will record your lead there, then choose your next step.</p>
        <p class="seq-label">Step 1: your details</p>
        ${contactFields(state)}
        ${(state.fieldErrors || []).includes("email") || (state.fieldErrors || []).includes("phone") ? '<p class="ferr center">Add a valid email and phone so the partner lane can reach you.</p>' : ""}
        <p class="seq-label">Step 2: choose your next step</p>
        <div class="choice-grid">
          ${
            TRUCKER_QUIZ_URL
              ? `<a class="choice-card" href="${esc(TRUCKER_QUIZ_URL)}" data-exit-choice="quiz">
            <span class="choice-title">What's Your Exit</span>
            <span class="choice-blurb">Take the Trucker's Exit Plan Quiz.</span>
          </a>`
              : `<button type="button" class="choice-card" data-exit-choice="quiz">
            <span class="choice-title">What's Your Exit</span>
            <span class="choice-blurb">Take the Trucker's Exit Plan Quiz.</span>
          </button>`
          }
          <button type="button" class="choice-card" data-exit-choice="package">
            <span class="choice-title">Build Your Own Package</span>
            <span class="choice-blurb">Head into Stage Your Build and shape a package.</span>
          </button>
        </div>
      </section>`,
    };
  },

  orb(state) {
    const selected = state.custom.components;
    const items = COMPONENTS;
    const field = orbField({
      items,
      selected,
      centerKicker: "Your Package",
      centerTitle: selected.length + " / " + items.length,
      centerSub: "Stage your build",
      productTags: true,
    });
    return {
      boxed: false,
      html: `
      <section class="step float-step wide">
        <p class="brandline">HaydenWorks &middot; Asset Foundry</p>
        <h2 class="q-title">Build Your Package</h2>
        <p class="q-sub">Tap a dot to toggle it on or off and read what it adds.</p>
        ${field}
        <p class="counts-line">${packageCountsLine()}</p>
        <div class="orb-detail-zone">${orbDetailZoneHTML(state)}</div>
        ${strengthBlock("Package Strength", selected.length, items.length, packageTier(selected.length))}
        <button type="button" class="btn-primary" data-act="to-review" ${selected.length ? "" : "disabled"}>Review my package</button>
      </section>`,
    };
  },

  leadgen(state) {
    const items = HQ_GROUPS.flatMap((g) => g.items);
    const selected = state.hq.selected;
    const field = orbField({
      items,
      selected,
      centerKicker: "Your HQ",
      centerTitle: selected.length + " / " + items.length,
      centerSub: "OpportunityHQ",
      arcs: groupArcs(HQ_GROUPS),
    });
    const journey = HQ_JOURNEY.map(
      (j, i) => `<p class="journey-item"><span class="journey-num">${i + 1}</span><span>${esc(j)}</span></p>`
    ).join("");
    return {
      boxed: false,
      html: `
      <section class="step float-step wide">
        <p class="brandline">Lead Gen &middot; OpportunityHQ</p>
        <h2 class="q-title">Build Your HQ</h2>
        <p class="q-sub">${esc(HQ_PITCH_LEDE)}</p>
        <div class="journey-row">${journey}</div>
        <p class="q-sub muted">${esc(HQ_PITCH_SUB)}</p>
        ${field}
        <p class="counts-line">${hqCountsLine()}</p>
        <div class="orb-detail-zone">${orbDetailZoneHTML(state)}</div>
        ${strengthBlock("OpportunityHQ Strength", selected.length, items.length, "", {
          meta: `${selected.length} of ${items.length} dots · ${hqTierShort(selected.length)}`,
          ends: true,
        })}
        <button type="button" class="btn-primary" data-act="to-review">Review my HQ &rarr;</button>
        <br>
        <a class="btn-demo" href="https://hq.haydenworks.us" target="_blank" rel="noopener">Try the Demo &rarr;</a>
      </section>`,
    };
  },

  engines(state) {
    const items = ENGINE_GROUPS.flatMap((g) => g.items);
    const selected = state.engine.selected;
    const field = orbField({
      items,
      selected,
      centerTitle: "Calibration & Coordination",
      centerSub: "The center of your engine",
      arcs: groupArcs(ENGINE_GROUPS),
    });
    return {
      boxed: false,
      html: `
      <section class="step float-step wide">
        <p class="brandline">HaydenWorks &middot; AI Engines</p>
        <h2 class="q-title">Build Your Engine</h2>
        <p class="q-sub">${esc(ENGINE_PITCH)}</p>
        ${field}
        <p class="counts-line">${engineCountsLine()}</p>
        <div class="orb-detail-zone">${orbDetailZoneHTML(state)}</div>
        ${strengthBlock("Engine Power", selected.length, items.length, engineTier(selected.length))}
        <button type="button" class="btn-primary" data-act="to-review">Review my engine</button>
      </section>`,
    };
  },

  review(state) {
    let groupsHtml = "";
    let paymentHtml = "";
    if (state.path === "custom") {
      const products = customPackage(state);
      groupsHtml = products
        .map(
          (p) => `
        <div class="review-group">
          <h3>${esc(p.product)}${p.price ? ` <span class="review-price">${money(p.price)}</span>` : ""}</h3>
          <p class="review-line">${p.components.map((c) => esc(c.label)).join(" &middot; ")}</p>
          <p class="review-note">${esc(p.priceNote)}</p>
        </div>`
        )
        .join("");
      const selCount = (state.custom.components || []).length;
      const selPct = Math.round((selCount / COMPONENTS.length) * 100);
      groupsHtml += `
        <div class="review-group">
          <h3>Package Strength</h3>
          <p class="review-line">${selCount} of ${COMPONENTS.length} dots &middot; ${selPct}%</p>
        </div>`;
      // No priced portion and no down payment slider on the custom
      // review (Hayden, 2026-12-12): every product in the package is
      // priced on the consultation call.
      paymentHtml = `<p class="review-note">Your selections are priced on the consultation call.</p>`;
    } else {
      const groups = state.path === "lead_gen" ? HQ_GROUPS : ENGINE_GROUPS;
      const sel = state.path === "lead_gen" ? state.hq.selected : state.engine.selected;
      groupsHtml = groups
        .map((g) => {
          const names = g.items.filter((it) => sel.includes(it.id)).map((it) => it.name);
          if (!names.length) return "";
          return `
        <div class="review-group">
          <h3>${esc(g.label)}</h3>
          <p class="review-line">${names.map(esc).join(" &middot; ")}</p>
        </div>`;
        })
        .join("");
      paymentHtml = `<p class="review-note">Your selections are priced on the consultation call.</p>`;
    }
    const defl = state.payment.deflection;
    return {
      boxed: true,
      html: `
      <section class="step">
        <h2 class="s-title">Your package outline</h2>
        <p class="s-sub">This outline is the final confirmation of your build. Confirming it creates the initial version of your digital contract, which we review together on your consultation.</p>
        ${groupsHtml}
        ${paymentHtml}
        <div class="review-group">
          <h3>Your confirmation</h3>
          <p class="review-note">If one of these fits, mark it before you confirm. Your outline still saves either way.</p>
          <div class="deflections">
            <button type="button" class="btn-ghost ${defl === "not_decision_maker" ? "on" : ""}" data-deflection="not_decision_maker">I'm not the decision maker</button>
            <button type="button" class="btn-ghost ${defl === "dont_know" ? "on" : ""}" data-deflection="dont_know">I Don't Know</button>
          </div>
        </div>
        ${contactFields(state, { notes: true })}
        ${testimonialsLink()}
        <div class="btn-row">
          <button type="button" class="btn-ghost" data-act="back">Back</button>
          <button type="button" class="btn-primary" data-act="submit">Confirm my outline</button>
        </div>
        ${state.submitError ? '<p class="ferr center">Something went wrong saving your outline. Check your connection and try again.</p>' : ""}
      </section>`,
    };
  },

  schedule() {
    return {
      boxed: true,
      html: `
      <section class="step">
        <h2 class="s-title">Schedule your free consultation</h2>
        <p class="s-sub">Pick a time for your free consultation and package review. Your outline is saved and will be in front of us on the call.</p>
        <div class="cal-frame">
          <iframe src="${calendlyEmbedUrl(CALENDLY_ASSET_FOUNDRY)}" title="Schedule your consultation" loading="lazy"></iframe>
        </div>
        <p class="watch-link"><a href="${CALENDLY_ASSET_FOUNDRY}" target="_blank" rel="noopener">Open the calendar in a new tab</a></p>
        <div class="btn-row">
          <button type="button" class="btn-primary" data-act="booked-done">I've booked my time</button>
        </div>
      </section>`,
    };
  },

  done(state) {
    return {
      boxed: true,
      html: `
      <section class="step center-step">
        <div class="done-mark" aria-hidden="true">&#10003;</div>
        <h2 class="s-title">You're set</h2>
        <p class="s-sub">${state.path === "trucker"
          ? "Your lead is recorded with our partner lane at Come Get Funded. Watch for a follow-up from Regene's team."
          : "Your outline is saved, and your consultation is where we review it together and map the next step."}</p>
      </section>`,
    };
  },
};

export function renderStep(state) {
  const fn = STEPS[state.step] || STEPS.welcome;
  return fn(state);
}

// ------------------------------------------------------------- popups
// (No service-card modal: the package orb uses the shared orb view's
// inline detail area since Hayden's 2026-12-12 orb update.)

export function calendlyPopupHTML(url, title) {
  return `
  <div class="popup-card cal" role="dialog" aria-modal="true" aria-label="${esc(title || "Schedule a call")}">
    <div class="popup-head">
      <h3>${esc(title || "Schedule a call")}</h3>
      <button type="button" class="popup-close" data-close aria-label="Close">&times;</button>
    </div>
    <div class="popup-body cal-body">
      <iframe src="${calendlyEmbedUrl(url)}" title="Schedule a call" loading="lazy"></iframe>
      <p class="watch-link"><a href="${esc(url)}" target="_blank" rel="noopener">Open the calendar in a new tab</a></p>
    </div>
  </div>`;
}

export function statusPopupHTML(status, fetchedAt) {
  const fmt = (t) => {
    if (!t) return "";
    const d = new Date(t);
    return isNaN(d) ? "" : d.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
  };
  // Freshness of the read itself, not just of the record (GUI plan
  // item 8, RES-0001 mechanic 9): when this copy of the status was
  // fetched is shown alongside the record's own change times.
  const readLine = fetchedAt
    ? `<p class="status-read">Status read ${esc(fmt(fetchedAt))}</p>`
    : "";
  if (!status) {
    return `
  <div class="popup-card" role="dialog" aria-modal="true" aria-label="App status">
    <div class="popup-head"><h3>App Status</h3>
      <button type="button" class="popup-close" data-close aria-label="Close">&times;</button></div>
    <div class="popup-body"><p>Status is unavailable right now.</p>${readLine}</div>
  </div>`;
  }
  return `
  <div class="popup-card" role="dialog" aria-modal="true" aria-label="App status">
    <div class="popup-head"><h3>App Status</h3>
      <button type="button" class="popup-close" data-close aria-label="Close">&times;</button></div>
    <div class="popup-body">
      <p class="status-headline"><span class="dot-ind ${esc(status.state || "operational")}"></span>${esc(status.headline || "")}</p>
      ${status.last_change_what ? `<p><strong>Last update:</strong> ${esc(status.last_change_what)}${status.last_change_at ? " &middot; " + esc(fmt(status.last_change_at)) : ""}</p>` : ""}
      ${status.next_change_what ? `<p><strong>Next update:</strong> ${esc(status.next_change_what)}${status.next_change_at ? " &middot; " + esc(fmt(status.next_change_at)) : ""}</p>` : ""}
      ${readLine}
    </div>
  </div>`;
}

export function disclaimerPopupHTML() {
  return `
  <div class="popup-card" role="dialog" aria-modal="true" aria-label="About these assets">
    <div class="popup-head"><h3>About these assets</h3>
      <button type="button" class="popup-close" data-close aria-label="Close">&times;</button></div>
    <div class="popup-body"><p>${esc(PREBUILT_DISCLAIMER)}</p></div>
  </div>`;
}

export function reportPopupHTML() {
  return `
  <div class="popup-card" role="dialog" aria-modal="true" aria-label="Report an issue or suggestion">
    <div class="popup-head"><h3>Report</h3>
      <button type="button" class="popup-close" data-close aria-label="Close">&times;</button></div>
    <div class="popup-body">
      <label class="field"><span>Kind</span>
        <select id="r-kind" class="big-select">
          <option value="issue">Issue</option>
          <option value="suggestion">Suggestion</option>
        </select></label>
      <label class="field"><span>Details</span>
        <textarea id="r-body" rows="4" placeholder="What happened, or what would you suggest?"></textarea></label>
      <label class="field"><span>Email (optional)</span>
        <input type="email" id="r-email" autocomplete="email" placeholder="you@yourbusiness.com" /></label>
      <p class="ferr" id="r-error" hidden>Write a few details first.</p>
      <p class="ok-line" id="r-ok" hidden>Thank you. Your report is in.</p>
      <button type="button" class="btn-primary wide" data-send-report>Send report</button>
    </div>
  </div>`;
}
