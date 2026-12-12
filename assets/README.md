# Static assets

The PMFI carousel screenshots belong here at deploy time. Until the
Notion Asset Foundry Inventory row's Screenshots field is populated
(DEPLOY-PLAN.md open item 9), the inventory sync falls back to the five
verified PMFI screenshots used by the Muse artifact:

1. Live homepage
2. Product lineup
3. Borrower intake form
4. HPMOS dashboard
5. Deal pipeline

Pro forma and analytics screenshots stay excluded. The frontend renders
a captioned frame for any screenshot entry without a URL, so the
carousel works before the image files land; dropping the real files in
and pointing the inventory rows at them completes the surface.
