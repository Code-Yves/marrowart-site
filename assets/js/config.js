/**
 * MARROW — Live Storefront Configuration (marrowart.com)
 * Edit this single file to activate live checkout, waitlist capture,
 * charity partner attribution, and live Drop 01 minted counts.
 */
window.MARROW_CONFIG = {
  // Drop status: "open" (active rotating archive) or "retired" (permanently closed when Drop 02 launches)
  dropStatus: "open",

  // Checkout mode: "waitlist" (pre-launch), "shopify" (Cart Permalink), or "stripe" (Payment Links)
  checkoutMode: "waitlist",

  // Contact email for pre-launch reservation / support fallbacks
  contactEmail: "hello@marrowart.com",

  // --- OPTION A: SHOPIFY CART PERMALINK (Recommended for multi-shirt bags) ---
  // 1. Set checkoutMode: "shopify"
  // 2. Set shopifyDomain to your store domain (e.g. "marrowart.myshopify.com")
  // 3. Paste each plate's Shopify Variant IDs (S, M, L, XL, 2XL) from Shopify Admin
  shopifyDomain: "",
  shopifyVariants: {
    // Example:
    // "01": { S: "44000000000001", M: "44000000000002", L: "44000000000003", XL: "44000000000004", "2XL": "44000000000005" }
  },

  // --- OPTION B: STRIPE PAYMENT LINKS ---
  // 1. Set checkoutMode: "stripe"
  // 2. Paste each plate's Stripe Payment Link URL (configured with a Size dropdown)
  stripeLinks: {
    // Example:
    // "01": "https://buy.stripe.com/..."
  },

  // --- WAITLIST FORM ENDPOINT ---
  // Paste a Formspree (https://formspree.io/f/xxxxxxxx), Basin, or Google Apps Script URL.
  // Leave blank to use local confirmation + one-click email fallback.
  waitlistEndpoint: "",

  // --- CHARITY PARTNER ($5 CAD / SHIRT, UNCAPPED) ---
  // Fill in once you select your Drop 01 charity partner to display it live in the #charity section.
  charityPartner: {
    name: "",        // e.g. "Canadian Mental Health Association (CMHA)"
    url: "",         // e.g. "https://cmha.ca"
    note: ""         // e.g. "Supporting community mental health programs across Canada."
  },

  // --- LIVE MINTED COUNTS PER PLATE ---
  // Update as orders come in so /verify/ always shows collectors how many of their plate have been made
  // and the $5/shirt charity counter stays live. When Drop 02 launches, set dropStatus: "retired" to lock final counts.
  mintedByPlate: {
    "01": 0, "02": 0, "03": 0, "04": 0, "05": 0, "06": 0,
    "07": 0, "08": 0, "09": 0, "10": 0, "11": 0
  }
};
