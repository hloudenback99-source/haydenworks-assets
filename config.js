// Asset Foundry funnel shell config. Public values only, same as every
// sibling HaydenWorks shell. The API base is baked at package time for
// the production origin (DEPLOY-PLAN.md section 2.4). A local or test
// package may override it with ?api=<base> in the page URL.
window.ASSETS_CONFIG = {
  apiBase: "https://fafowzslfscgtahqokpu.supabase.co/functions/v1/assets",
  appKey: "asset-foundry",
};
