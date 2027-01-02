/**
 * MARROW — Live Storefront Configuration (marrowart.com)
 * Edit this single file to activate live checkout, waitlist capture,
 * and live Drop 01 minted counts.
 */
window.MARROW_CONFIG = {
  // Drop status: "open" (active rotating archive) or "retired" (permanently closed when Drop 02 launches)
  dropStatus: "open",

  // Checkout mode: "waitlist" (pre-launch), "shopify" (Cart Permalink), or "stripe" (Payment Links)
  // Flip to "shopify" once Shopify products are switched from Draft to Active.
  checkoutMode: "waitlist",

  // Contact email for pre-launch reservation / support fallbacks
  contactEmail: "hello@marrowart.com",

  // --- OPTION A: SHOPIFY CART PERMALINK (Recommended for multi-shirt bags) ---
  // Ready for launch: just flip checkoutMode above to "shopify".
  shopifyDomain: "8h9uv8-u6.myshopify.com",
  shopifyVariants: {
    "01": { S: "69125577212091", M: "69125577244859", L: "69125577277627", XL: "69125577310395", "2XL": "69125577343163" }, // Pirouette in Ash
    "02": { S: "69125588385979", M: "69125588418747", L: "69125588451515", XL: "69125588484283", "2XL": "69125588517051" }, // The Butcher's Familiar
    "03": { S: "69125595496635", M: "69125595529403", L: "69125595562171", XL: "69125595594939", "2XL": "69125595627707" }, // Still Water, Dead Stag
    "04": { S: "69125602115771", M: "69125602148539", L: "69125602181307", XL: "69125602214075", "2XL": "69125602246843" }, // The Orchard Butcher
    "05": { S: "69125610963131", M: "69125610995899", L: "69125611028667", XL: "69125611061435", "2XL": "69125611094203" }, // Portrait in Red Ash
    "06": { S: "69125619155131", M: "69125619187899", L: "69125619220667", XL: "69125619253435", "2XL": "69125619286203" }, // Wheel of Hooks
    "07": { S: "69125630001339", M: "69125630034107", L: "69125630066875", XL: "69125630099643", "2XL": "69125630132411" }, // Cinder Rift
    "08": { S: "69125637308603", M: "69125637341371", L: "69125637374139", XL: "69125637406907", "2XL": "69125637439675" }, // The Impossible Tea Service
    "09": { S: "69125642518715", M: "69125642551483", L: "69125642584251", XL: "69125642617019", "2XL": "69125642649787" }, // Oxblood Shroud
    "10": { S: "69125651726523", M: "69125651759291", L: "69125651792059", XL: "69125651824827", "2XL": "69125651857595" }, // Winter Hare
    "11": { S: "69125661393083", M: "69125661425851", L: "69125661458619", XL: "69125661491387", "2XL": "69125661524155" }, // Caretaker of the Ribbed Nave
    "12": { S: "69125670830267", M: "69125670863035", L: "69125670895803", XL: "69125670928571", "2XL": "69125670961339" }  // Bellows Witness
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

  // --- LIVE MINTED COUNTS PER PLATE ---
  // Optional internal order counters per active edition
  // When Drop 02 launches, set dropStatus: "retired" to lock final counts.
  mintedByPlate: {
    "01": 0, "02": 0, "03": 0, "04": 0, "05": 0, "06": 0, "07": 0, "08": 0, "09": 0, "10": 0, "11": 0, "12": 0
  }
};
