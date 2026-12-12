// Pure submission payload builder. The shape mirrors DEPLOY-PLAN.md
// section 3 (assets_submissions columns). The server re-validates and
// computes the score itself; nothing score-related is ever built here.

import {
  COMPONENTS,
  PRODUCTS,
  HQ_GROUPS,
  ENGINE_GROUPS,
  isPmlIndustry,
} from "./data.mjs";

export function componentById(id) {
  return COMPONENTS.find((c) => c.id === id) || null;
}

// Priced portion of a custom package: nothing in the package builder
// carries a public price (Hayden, 2026-12-12: the GBrands tier picker
// and tier gate are gone; GBrands inside a package is scoped and
// priced on the call, like every other product). The down payment
// slider therefore never renders on the custom review.
export function pricedPortion() {
  return 0;
}

export function downPaymentFloor(priced) {
  return Math.floor(priced / 2);
}

// The industry text the lane checks read: the industry being built.
// On the "new industry" path that is the new-industry input only; the
// current-work answer never triggers a lane on that path.
export function scopedIndustryText(state) {
  return state.custom.industryMode === "new"
    ? state.custom.industryNew || ""
    : state.custom.industryNow || "";
}

export function pmlDetected(state) {
  return isPmlIndustry(scopedIndustryText(state));
}

// Group a custom component selection by delivering product, for the
// review screen and the package column.
export function customPackage(state) {
  const groups = new Map();
  for (const id of state.custom.components || []) {
    const comp = componentById(id);
    if (!comp) continue;
    const productName = PRODUCTS[comp.product];
    if (!groups.has(productName)) groups.set(productName, []);
    groups.get(productName).push({ id: comp.id, label: comp.label });
  }
  const products = [];
  for (const [product, components] of groups) {
    let price = null;
    let priceNote = "Priced on the consultation call.";
    if (product === PRODUCTS.gbrands) {
      priceNote = "Scoped and priced on your call.";
      if (components.some((c) => c.id === "bonuses"))
        priceNote =
          "Scoped and priced on your call. Bonuses are bundled with a build, never priced on their own.";
    }
    if (product === PRODUCTS.custombuild || product === PRODUCTS.helpdesk) {
      priceNote = "Part of every Asset Foundry custom build.";
    }
    products.push({ product, components, price, priceNote });
  }
  return products;
}

function orbSelections(groups, selectedIds) {
  const out = {};
  for (const g of groups) {
    out[g.id] = g.items
      .filter((it) => selectedIds.includes(it.id))
      .map((it) => ({ id: it.id, name: it.name }));
  }
  return out;
}

export function defaultOrbState(groups) {
  const on = [];
  for (const g of groups)
    for (const it of g.items) if (it.on) on.push(it.id);
  return on;
}

export function buildSubmission(state) {
  const answers = {
    intent: state.intent,
    industry_mode: state.custom.industryMode || null,
    industry_now: state.custom.industryNow || null,
    industry_new: state.custom.industryNew || null,
    lane: state.lane || null,
    notes: state.contact.notes || "",
    deflection: state.payment.deflection || null,
    // The server still accepts this optional field; the client can no
    // longer set it (no tier UI exists anywhere, Hayden 2026-12-12).
    gbrands_tier: null,
    exit_choice: state.trucker.exitChoice || null,
  };

  let pathSelections = null;
  let pkg = null;

  if (state.path === "custom") {
    pathSelections = { components: [...(state.custom.components || [])] };
    pkg = { products: customPackage(state) };
  } else if (state.path === "lead_gen") {
    pathSelections = orbSelections(HQ_GROUPS, state.hq.selected || []);
    pkg = {
      products: [
        {
          product: "OpportunityHQ",
          components: Object.values(pathSelections)
            .flat()
            .map((s) => ({ id: s.id, label: s.name })),
          price: null,
          priceNote: "Priced on the consultation call.",
        },
      ],
      strength: {
        label: "OpportunityHQ Strength",
        selected: (state.hq.selected || []).length,
        total: 13,
      },
    };
  } else if (state.path === "ai_engines") {
    pathSelections = orbSelections(ENGINE_GROUPS, state.engine.selected || []);
    pkg = {
      products: [
        {
          product: "AI Engine Build",
          components: Object.values(pathSelections)
            .flat()
            .map((s) => ({ id: s.id, label: s.name })),
          price: null,
          priceNote: "Priced on the consultation call.",
        },
      ],
      strength: {
        label: "Engine Power",
        selected: (state.engine.selected || []).length,
        total: 11,
      },
    };
  } else if (state.path === "prebuilt") {
    const a = state.prebuilt.asset;
    pathSelections = { asset_id: a ? a.id : null };
    pkg = a
      ? {
          products: [
            {
              product: a.name,
              components: [{ id: "asset", label: a.name + " (pre-built asset)" }],
              price: a.ask_price,
              priceNote:
                "Standard down payment $" +
                Number(a.standard_down_payment).toLocaleString("en-US") +
                ". " +
                (a.payment_terms || ""),
            },
          ],
        }
      : null;
  }

  const priced = state.path === "custom" ? pricedPortion(state) : 0;

  return {
    path: state.path,
    name: state.name || "",
    email: state.contact.email || "",
    phone: state.contact.phone || "",
    role: state.role || "",
    team_size: state.teamSize || null,
    industry: state.custom.industryNew || state.custom.industryNow || null,
    lane: state.lane || null,
    answers,
    path_selections: pathSelections,
    package: pkg,
    payment: {
      priced_portion: priced || null,
      down_payment:
        state.payment.deflection || priced === 0
          ? null
          : state.payment.downPayment,
      deflection: state.payment.deflection || null,
    },
  };
}

// Client-side validation mirrors the server's fail-closed rules so the
// prospect gets an inline message instead of a failed submit.
export function validateSubmission(payload) {
  const errors = [];
  if (!payload.path) errors.push("path");
  if (!payload.name || payload.name.trim().length < 2) errors.push("name");
  const needsContact = ["custom", "lead_gen", "ai_engines", "prebuilt", "trucker", "information"];
  if (needsContact.includes(payload.path)) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email || ""))
      errors.push("email");
  }
  if (payload.path === "trucker") {
    if (!payload.phone || payload.phone.replace(/\D/g, "").length < 7)
      errors.push("phone");
  }
  return errors;
}
