// Asset Foundry funnel controller. State machine over the steps in
// render.mjs; the canvas orb (orb.mjs) is decorative and the HTML dots
// carry interaction. All three orb steps (package, HQ, engine) share
// the tap-to-toggle orb view (Hayden's 2026-12-12 orb update; the
// package orb's drag-to-center and service-card modal are gone).

import {
  CALENDLY_ASSET_FOUNDRY,
  GBRANDS_PAGE_URL,
  COMPONENTS,
  HQ_GROUPS,
  ENGINE_GROUPS,
  TRUCKING_PATTERN,
  TRUCKER_QUIZ_URL,
} from "./data.mjs";
import {
  buildSubmission,
  validateSubmission,
  defaultOrbState,
  scopedIndustryText,
  pmlDetected,
} from "./payload.mjs";
import {
  renderStep,
  calendlyPopupHTML,
  statusPopupHTML,
  reportPopupHTML,
  disclaimerPopupHTML,
  groupArcs,
  orbCenterTitle,
  orbCountsHTML,
  orbDetailZoneHTML,
  orbStrengthHTML,
} from "./render.mjs";
import { createOrb, dotPositions, arcLabelPositions } from "./orb.mjs";
import * as api from "./api.mjs";

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => [...(root || document).querySelectorAll(sel)];

const state = {
  step: "welcome",
  name: "",
  role: "",
  teamSize: 3,
  intent: null,
  path: null,
  lane: null,
  contact: { email: "", phone: "", notes: "" },
  custom: {
    industryMode: null,
    industryNow: "",
    industryNew: "",
    components: [],
    detailId: null,
    pmlRedirect: false,
  },
  hq: { selected: defaultOrbState(HQ_GROUPS), detailId: null },
  engine: { selected: defaultOrbState(ENGINE_GROUPS), detailId: null },
  payment: { downPayment: null, deflection: null },
  prebuilt: { assets: [], asset: null, loaded: false, loading: false, loadError: false, shot: 0, viaGate: false },
  trucker: { exitChoice: null },
  fieldErrors: [],
  submitError: false,
  submittedId: null,
};

let history = [];
let orb = null;
let appStatus = null;
let appStatusFetchedAt = 0;

const root = $("#step-root");
const backPill = $("#back-pill");
const popupRoot = $("#popup-root");

// ------------------------------------------------------------ navigation

function go(step) {
  captureInputs();
  history.push(state.step);
  state.step = step;
  state.fieldErrors = [];
  state.submitError = false;
  render();
}

function back() {
  captureInputs();
  const prev = history.pop();
  if (prev) state.step = prev;
  state.fieldErrors = [];
  state.submitError = false;
  render();
}

function render() {
  if (orb) {
    orb.destroy();
    orb = null;
  }
  const { html, boxed } = renderStep(state);
  root.innerHTML = `<div class="${boxed ? "shell" : "float-wrap"}">${html}</div>`;
  backPill.hidden = history.length === 0;
  bindStep();
  mountOrb();
  root.scrollTop = 0;
  window.scrollTo(0, 0);
}

// ------------------------------------------------------------ input capture

function captureInputs() {
  const name = $("#f-name");
  if (name) state.name = name.value;
  const role = $("#f-role");
  if (role) state.role = role.value;
  const team = $("#f-team");
  if (team) state.teamSize = Number(team.value);
  const inow = $("#f-industry-now");
  if (inow) state.custom.industryNow = inow.value;
  const inew = $("#f-industry-new");
  if (inew) state.custom.industryNew = inew.value;
  const email = $("#f-email");
  if (email) state.contact.email = email.value;
  const phone = $("#f-phone");
  if (phone) state.contact.phone = phone.value;
  const notes = $("#f-notes");
  if (notes) state.contact.notes = notes.value;
}

// ------------------------------------------------------------ orb mounting

function orbConfig() {
  if (state.step === "orb") {
    return {
      items: COMPONENTS,
      selected: state.custom.components,
      onFresh: true,
      arcs: null, // products interleave on this ring; per-dot tags instead
    };
  }
  if (state.step === "leadgen") {
    return {
      items: HQ_GROUPS.flatMap((g) => g.items),
      selected: state.hq.selected,
      arcs: groupArcs(HQ_GROUPS),
    };
  }
  if (state.step === "engines") {
    return {
      items: ENGINE_GROUPS.flatMap((g) => g.items),
      selected: state.engine.selected,
      arcs: groupArcs(ENGINE_GROUPS),
    };
  }
  return null;
}

function mountOrb() {
  const cfg = orbConfig();
  const canvas = $(".orb-canvas");
  if (!cfg || !canvas) return;
  const model = { freshIndex: null };
  orb = createOrb(canvas, () => ({
    count: cfg.items.length,
    on: cfg.items.map((it) => cfg.selected.includes(it.id)),
    warm: cfg.items.length ? cfg.selected.length / cfg.items.length : 0,
    freshIndex: model.freshIndex,
  }));
  orb._model = model;
}

function refreshOrb(freshId) {
  if (!orb) return;
  const cfg = orbConfig();
  if (!cfg) return;
  const idx = freshId ? cfg.items.findIndex((it) => it.id === freshId) : null;
  orb.refresh(idx != null && idx >= 0 ? idx : undefined);
  // Reposition HTML dots for the new warmth (contraction), with the
  // positions animated by the CSS transition on .odot / .odot-label.
  const warm = cfg.selected.length / cfg.items.length;
  const pts = dotPositions(cfg.items.length, warm);
  $$(".odot").forEach((el, i) => {
    el.style.left = pts[i].x * 100 + "%";
    el.style.top = pts[i].y * 100 + "%";
  });
  $$(".odot-label").forEach((el, i) => {
    el.style.left = pts[i].x * 100 + "%";
    el.style.top = pts[i].y * 100 + "%";
  });
  // Group arc labels ride the same warmth contraction as the dots.
  if (cfg.arcs) {
    const arcPts = arcLabelPositions(cfg.arcs, cfg.items.length, warm);
    $$(".orb-arc-label").forEach((el, i) => {
      if (!arcPts[i]) return;
      el.style.left = arcPts[i].x * 100 + "%";
      el.style.top = arcPts[i].y * 100 + "%";
    });
  }
}

// ------------------------------------------------------------ popups

function openPopup(html) {
  popupRoot.innerHTML = `<div class="popup-backdrop">${html}</div>`;
  popupRoot.hidden = false;
  const backdrop = $(".popup-backdrop", popupRoot);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closePopup();
  });
  $$("[data-close]", popupRoot).forEach((b) =>
    b.addEventListener("click", closePopup)
  );
}

function closePopup() {
  popupRoot.hidden = true;
  popupRoot.innerHTML = "";
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !popupRoot.hidden) closePopup();
});

// ------------------------------------------------------------ submit

// GUI plan item 9: while a save is in flight the submit controls
// disable and the primary button reads "Saving", so the wait is
// visible and a second submit cannot fire. Every exit path from
// doSubmit re-renders (validation error, save error, or the success
// navigation), which restores the buttons.
function setSubmitPending() {
  $$("[data-act='submit'], [data-act='booked'], [data-exit-choice]", root).forEach(
    (b) => {
      b.disabled = true;
      b.classList.add("is-disabled");
    }
  );
  const primary = $("[data-act='submit'], [data-act='booked']", root);
  if (primary) primary.textContent = "Saving";
}

async function doSubmit(after) {
  captureInputs();
  const payload = buildSubmission(state);
  const errors = validateSubmission(payload);
  if (errors.length) {
    state.fieldErrors = errors;
    render();
    return;
  }
  setSubmitPending();
  try {
    const res = await api.submitFunnel(payload);
    state.submittedId = res && res.id;
    state.submitError = false;
    after();
  } catch {
    state.submitError = true;
    render();
  }
}

// ------------------------------------------------------------ step wiring

// Industry step exit. Detection is scoped to the industry being
// built (payload.scopedIndustryText): on the "new industry" path the
// current-work answer never triggers a lane. Private money lending
// ends the funnel at this step (Hayden, 2026-12-12): the step
// re-renders with the GBrands notice and a "Continue to GBrands"
// button, and continuing leaves for the GBrands page.
function industryNext() {
  captureInputs();
  if (pmlDetected(state)) {
    state.custom.pmlRedirect = true;
    render();
    return;
  }
  state.custom.pmlRedirect = false;
  const text = scopedIndustryText(state);
  if (TRUCKING_PATTERN.test(text || "")) {
    state.lane = "trucker";
    go("trucker");
  } else {
    state.lane = null;
    go("orb");
  }
}

function bindStep() {
  const step = state.step;

  $$("[data-act]", root).forEach((el) => {
    el.addEventListener("click", () => act(el.dataset.act));
  });

  if (step === "name") {
    const input = $("#f-name");
    if (input)
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") act("next");
      });
  }
  if (step === "team") {
    const slider = $("#f-team");
    const read = $("#team-read");
    if (slider && read)
      slider.addEventListener("input", () => {
        const v = Number(slider.value);
        read.textContent = v === 1 ? "Just me" : v >= 25 ? "25+" : v + " people";
      });
  }
  if (step === "intent") {
    $$("[data-intent]", root).forEach((el) =>
      el.addEventListener("click", () => {
        state.intent = el.dataset.intent;
        if (state.intent === "information") {
          state.path = "information";
          go("info");
        } else if (state.intent === "build") {
          go("fork");
        } else if (state.intent === "lead_gen") {
          state.path = "lead_gen";
          go("leadgen");
        } else if (state.intent === "ai_engines") {
          state.path = "ai_engines";
          go("engines");
        }
      })
    );
  }
  if (step === "fork") {
    $$("[data-fork]", root).forEach((el) =>
      el.addEventListener("click", () => {
        if (el.dataset.fork === "prebuilt") {
          state.path = "prebuilt";
          go("disclaimer");
        } else {
          state.path = "custom";
          go("industry-mode");
        }
      })
    );
  }
  if (step === "browse") {
    $$("[data-asset]", root).forEach((el) =>
      el.addEventListener("click", () => {
        state.prebuilt.asset = state.prebuilt.assets.find(
          (a) => a.id === el.dataset.asset
        );
        state.prebuilt.shot = 0;
        go("asset");
      })
    );
    // HWAF Step 2: browse cards are glance level only and carry no
    // carousel; the carousel lives on the detail view alone.
  }
  if (step === "asset") {
    // HWAF Step 4: the carousel answers buttons, keyboard, and a
    // horizontal drag or swipe alike, and the position counter in
    // "1 of 5" form tracks every change.
    const switchShot = (dir) => {
      const shots = $$(".shot", root);
      if (!shots.length) return;
      shots[state.prebuilt.shot].classList.remove("active");
      state.prebuilt.shot =
        (state.prebuilt.shot + dir + shots.length) % shots.length;
      shots[state.prebuilt.shot].classList.add("active");
      const counter = $(".carousel-count", root);
      if (counter)
        counter.textContent = state.prebuilt.shot + 1 + " of " + shots.length;
    };
    $$("[data-act='shot-prev'], [data-act='shot-next']", root).forEach((el) =>
      el.addEventListener("click", () =>
        switchShot(el.dataset.act === "shot-next" ? 1 : -1)
      )
    );
    const carousel = $(".carousel", root);
    if (carousel) {
      let dragX = null;
      carousel.addEventListener("pointerdown", (e) => {
        dragX = e.clientX;
      });
      carousel.addEventListener("pointerup", (e) => {
        if (dragX == null) return;
        const dx = e.clientX - dragX;
        dragX = null;
        if (Math.abs(dx) > 40) switchShot(dx < 0 ? 1 : -1);
      });
    }
  }
  if (step === "industry-mode") {
    $$("[data-mode]", root).forEach((el) =>
      el.addEventListener("click", () => {
        state.custom.industryMode = el.dataset.mode;
        state.custom.pmlRedirect = false;
        go("industry-now");
      })
    );
  }
  if (step === "trucker") {
    $$("[data-exit-choice]", root).forEach((el) =>
      el.addEventListener("click", (e) => {
        e.preventDefault();
        state.trucker.exitChoice = el.dataset.exitChoice;
        const prevPath = state.path;
        state.path = "trucker";
        doSubmit(() => {
          if (state.trucker.exitChoice === "package") {
            state.path = "custom";
            go("orb");
          } else {
            state.path = prevPath;
            if (TRUCKER_QUIZ_URL) window.open(TRUCKER_QUIZ_URL, "_blank");
            go("done");
          }
        });
        // If validation failed, doSubmit re-rendered with errors and
        // the path stays trucker for the retry.
        if (state.fieldErrors.length) state.path = "trucker";
      })
    );
  }
  if (step === "orb") bindPackageOrb();
  if (step === "leadgen") bindToggleOrb("hq");
  if (step === "engines") bindToggleOrb("engine");
  if (step === "review") {
    $$("[data-deflection]", root).forEach((el) =>
      el.addEventListener("click", () => {
        const d = el.dataset.deflection;
        state.payment.deflection = state.payment.deflection === d ? null : d;
        render();
      })
    );
  }

  bindSwipe();
}

function act(action) {
  switch (action) {
    case "next": {
      captureInputs();
      const order = ["welcome", "name", "role", "team"];
      const idx = order.indexOf(state.step);
      if (state.step === "name") {
        if (!state.name || state.name.trim().length < 2) {
          state.fieldErrors = ["name"];
          render();
          return;
        }
        go("role");
      } else if (state.step === "industry-now") {
        if (state.custom.industryMode === "new") go("industry-new");
        else industryNext();
      } else if (state.step === "industry-new") {
        industryNext();
      } else if (idx >= 0 && idx < order.length - 1) {
        go(order[idx + 1]);
      } else if (state.step === "team") {
        go("intent");
      }
      break;
    }
    case "back":
      back();
      break;
    case "to-gbrands":
      window.location.assign(GBRANDS_PAGE_URL);
      break;
    case "to-talk":
      go("talk");
      break;
    case "open-calendly":
      captureInputs();
      openPopup(calendlyPopupHTML(CALENDLY_ASSET_FOUNDRY, "Schedule a call"));
      break;
    case "booked":
      doSubmit(() => go("done"));
      break;
    case "accept-disclaimer":
      // Gate arrivals get the collapsed one-line disclaimer on the
      // browse step (GUI plan item 10); deep links never set this.
      state.prebuilt.viaGate = true;
      loadInventory();
      break;
    case "show-disclaimer":
      openPopup(disclaimerPopupHTML());
      break;
    case "retry-inventory":
      loadInventory(true);
      break;
    case "to-custom":
      state.path = "custom";
      go("industry-mode");
      break;
    case "book-demo": {
      const a = state.prebuilt.asset;
      openPopup(
        calendlyPopupHTML(
          (a && a.demo_booking) || CALENDLY_ASSET_FOUNDRY,
          "Book a private demo"
        )
      );
      break;
    }
    case "to-prebuilt-confirm":
      go("prebuilt-confirm");
      break;
    case "to-review":
      go("review");
      break;
    case "submit":
      doSubmit(() => go("schedule"));
      break;
    case "booked-done":
      go("done");
      break;
  }
}

async function loadInventory(force = false) {
  if (state.prebuilt.loaded && !force) {
    // Deep links land on browse directly; re-render in place rather
    // than pushing browse onto its own history.
    if (state.step === "browse") render();
    else go("browse");
    return;
  }
  // The browse step renders its loading state while the read is in
  // flight (never the empty state), so land on browse first, then
  // fetch. A failed read keeps loaded=false and sets loadError, so
  // the step shows the failure state with a retry, and the retry
  // re-runs this load (HWAF Step 1, RES-0001 mechanic 9).
  state.prebuilt.loading = true;
  state.prebuilt.loadError = false;
  if (state.step === "browse") render();
  else go("browse");
  try {
    const res = await api.getInventory();
    state.prebuilt.assets = (res && res.assets) || [];
    state.prebuilt.loaded = true;
  } catch {
    state.prebuilt.assets = [];
    state.prebuilt.loadError = true;
  }
  state.prebuilt.loading = false;
  if (state.step === "browse") render();
}

// ------------------------------------------------------------ orbs

// GUI plan item 3: a dot toggle updates the step in place. The dot's
// pressed state, the center count, the counts line, the detail zone,
// and the strength block are patched where they sit; the step is
// never rebuilt, so the tapped dot keeps keyboard focus and the
// answer stays under the 100ms bar (RES-0001 mechanics 4 and 6).
function selectedForStep() {
  if (state.step === "orb") return state.custom.components;
  if (state.step === "leadgen") return state.hq.selected;
  if (state.step === "engines") return state.engine.selected;
  return [];
}

function updateOrbDom(freshId) {
  const selected = selectedForStep();
  $$(".odot", root).forEach((el) => {
    const on = selected.includes(el.dataset.dot);
    el.classList.toggle("on", on);
    el.setAttribute("aria-pressed", String(on));
  });
  const title = orbCenterTitle(state);
  if (title != null) {
    const t = $(".orb-center-t", root);
    if (t) t.textContent = title;
  }
  const zone = $(".orb-detail-zone", root);
  if (zone) {
    zone.innerHTML = orbDetailZoneHTML(state);
    bindChipRemoves();
  }
  const counts = $(".counts-line", root);
  if (counts) counts.innerHTML = orbCountsHTML(state);
  const strength = $(".strength", root);
  if (strength) strength.outerHTML = orbStrengthHTML(state);
  if (state.step === "orb") {
    const btn = $("[data-act='to-review']", root);
    if (btn) btn.disabled = !state.custom.components.length;
  }
  refreshOrb(freshId);
}

function bindToggleOrb(key) {
  const bucket = state[key];
  $$(".odot", root).forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.dataset.dot;
      bucket.detailId = id;
      const i = bucket.selected.indexOf(id);
      if (i >= 0) bucket.selected.splice(i, 1);
      else bucket.selected.push(id);
      updateOrbDom(id);
    });
  });
}

function bindChipRemoves() {
  $$("[data-remove]", root).forEach((el) =>
    el.addEventListener("click", () => {
      state.custom.components = state.custom.components.filter(
        (c) => c !== el.dataset.remove
      );
      updateOrbDom();
    })
  );
}

// The package orb shares the toggle-orb view with the Lead Gen and
// AI Engine steps: tap a dot to toggle it, the detail area under the
// orb describes the last tapped dot, chips remove in one tap.
function bindPackageOrb() {
  $$(".odot", root).forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.dataset.dot;
      state.custom.detailId = id;
      const i = state.custom.components.indexOf(id);
      if (i >= 0) state.custom.components.splice(i, 1);
      else state.custom.components.push(id);
      updateOrbDom(id);
    });
  });

  bindChipRemoves();
}

// ------------------------------------------------------------ swipe

function bindSwipe() {
  const { swipe } = renderStep(state);
  if (!swipe) return;
  let startX = null;
  root.onpointerdown = (e) => {
    startX = e.clientX;
  };
  root.onpointerup = (e) => {
    if (startX == null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) < 60) return;
    if (dx < 0) {
      const next = $("[data-act='next']", root);
      if (next) next.click();
    } else if (history.length) {
      back();
    }
  };
}

// ------------------------------------------------------------ global chrome

backPill.addEventListener("click", back);

// The Standard 5 cluster is the only status surface (GUI plan item
// 1: the duplicate top-bar status pill is removed). Opening the popup
// refetches when the cached copy is stale and shows when the status
// was read (item 8, RES-0001 mechanic 9).
const STATUS_STALE_MS = 60000;

$("#status-btn").addEventListener("click", async () => {
  if (!appStatus || Date.now() - appStatusFetchedAt > STATUS_STALE_MS) {
    try {
      appStatus = await api.getAppStatus();
      appStatusFetchedAt = Date.now();
    } catch {
      // Keep any cached copy; the popup shows its read time.
    }
    paintStatusDot();
  }
  openPopup(statusPopupHTML(appStatus, appStatusFetchedAt));
});

$("#report-btn").addEventListener("click", () => {
  openPopup(reportPopupHTML());
  const send = $("[data-send-report]", popupRoot);
  if (send)
    send.addEventListener("click", async () => {
      const kind = $("#r-kind").value;
      const body = $("#r-body").value.trim();
      const email = $("#r-email").value.trim();
      if (body.length < 3) {
        $("#r-error").hidden = false;
        return;
      }
      try {
        await api.submitReport({
          kind,
          body,
          contact_email: email || undefined,
        });
        $("#r-ok").hidden = false;
        send.disabled = true;
      } catch {
        const err = $("#r-error");
        err.textContent = "The report could not be sent. Try again in a moment.";
        err.hidden = false;
      }
    });
});

function paintStatusDot() {
  const cls =
    "dot-ind " + (appStatus && appStatus.state ? appStatus.state : "unknown");
  const dot = $("#status-dot-2");
  if (dot) dot.className = cls;
}

// ------------------------------------------------------------ boot

async function boot() {
  const bootEl = $("#boot");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  setTimeout(
    () => {
      bootEl.classList.add("fade");
      setTimeout(() => bootEl.remove(), 300);
    },
    reduced ? 50 : 250
  );

  // Deep link: ?view=prebuilt lands directly on the PreBuilt
  // inventory browser (the "Browse Prebuilt Inventory" link
  // target, Hayden 2026-12-12). The steps it skips stay at their
  // defaults, and Back returns to the funnel start.
  const view = new URLSearchParams(window.location.search).get("view");
  // Deep link for verification and support: #/step/<id>
  const m = window.location.hash.match(/#\/step\/([a-z-]+)/);
  if (view === "prebuilt") {
    state.path = "prebuilt";
    state.step = "browse";
    history.push("welcome");
    loadInventory();
  } else if (m) {
    const known = [
      "welcome","name","role","team","intent","info","talk","fork","disclaimer",
      "browse","asset","prebuilt-confirm","industry-mode","industry-now",
      "industry-new","trucker","orb","leadgen","engines","review","schedule","done",
    ];
    if (known.includes(m[1])) {
      state.step = m[1];
      if (m[1] === "browse") loadInventory();
      if (m[1] === "review" && !state.path) state.path = "custom";
    }
  }

  render();

  try {
    appStatus = await api.getAppStatus();
    appStatusFetchedAt = Date.now();
  } catch {
    appStatus = null;
  }
  paintStatusDot();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

boot();
