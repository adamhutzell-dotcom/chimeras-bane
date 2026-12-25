/* ============================================================================
 * Chimera's Bane — PayPal Gold Store Configuration
 * ============================================================================
 *
 * HOW TO CONNECT YOUR PAYPAL ACCOUNT (2 MINUTES):
 *   1. Sign in to https://developer.paypal.com/dashboard/applications/live
 *      using your PayPal Business account (free to upgrade a personal account).
 *   2. Switch the toggle at the top to "Live" and click "Create App"
 *      (e.g., name it "Chimeras Bane Gold Store").
 *   3. Copy ONLY the public "Client ID" and paste it into `liveClientId` below.
 *      (NEVER paste your PayPal "Secret" or password into this file!)
 *   4. Commit & push `js/store-config.js` to GitHub — payments will go straight
 *      to your PayPal account and players will receive Gold automatically once
 *      PayPal confirms capture.
 *
 * OPTIONAL SANDBOX TESTING:
 *   To test purchases with fake money first, paste a Sandbox Client ID into
 *   `sandboxClientId` and change `mode` from 'live' to 'sandbox'. Switch back
 *   to 'live' when ready for real payments.
 * ============================================================================ */
(function (global) {
  'use strict';

  global.StoreConfig = {
    // 'live' for real PayPal payouts, or 'sandbox' for risk-free test purchases
    mode: 'live',

    // Public PayPal Live Client ID (safe for client-side PayPal JS SDK)
    liveClientId: 'REPLACE_WITH_YOUR_PAYPAL_LIVE_CLIENT_ID',

    // Optional PayPal Sandbox Client ID (used only when mode === 'sandbox')
    sandboxClientId: '',

    // ISO 4217 currency code supported by PayPal ('USD', 'EUR', 'GBP', etc.)
    currency: 'USD',

    // Shown on PayPal checkout receipts
    merchantLabel: "Chimera's Bane Treasury",

    // Extra PayPal-hosted payment methods shown alongside PayPal button
    enableFunding: 'venmo,card',

    // 6 Balanced RPG Gold Bundles ($0.99 -> $49.99)
    packs: [
      {
        id: 'gold_pouch',
        name: "Adventurer's Pouch",
        icon: '🪙',
        baseGold: 1000,
        bonusGold: 0,
        gold: 1000,
        bonusPct: 0,
        priceUsd: 0.99,
        tagline: 'Quick pouch of coins for supplies & potions.',
        badge: ''
      },
      {
        id: 'gold_chest',
        name: "Merchant's Coffer",
        icon: '💰',
        baseGold: 3000,
        bonusGold: 500,
        gold: 3500,
        bonusPct: 17,
        priceUsd: 2.99,
        tagline: 'Great for upgrades, seeds & town gear.',
        badge: ''
      },
      {
        id: 'gold_hoard',
        name: "Knight's Hoard",
        icon: '🏺',
        baseGold: 7000,
        bonusGold: 3000,
        gold: 10000,
        bonusPct: 43,
        priceUsd: 6.99,
        tagline: 'Heavy warchest with +43% bonus gold.',
        badge: 'POPULAR'
      },
      {
        id: 'gold_vault',
        name: "Dragon's Vault",
        icon: '👑',
        baseGold: 15000,
        bonusGold: 15000,
        gold: 30000,
        bonusPct: 100,
        priceUsd: 14.99,
        tagline: 'Double gold value for mid-to-late realm gear.',
        badge: ''
      },
      {
        id: 'gold_sovereign',
        name: 'Sovereign Treasury',
        icon: '💎',
        baseGold: 30000,
        bonusGold: 45000,
        gold: 75000,
        bonusPct: 150,
        priceUsd: 29.99,
        tagline: 'Commanding fortune with +150% bonus gold.',
        badge: ''
      },
      {
        id: 'gold_mythic',
        name: 'Mythic Crown Reserve',
        icon: '🌟',
        baseGold: 50000,
        bonusGold: 110000,
        gold: 160000,
        bonusPct: 220,
        priceUsd: 49.99,
        tagline: 'Astral endgame treasury with +220% bonus gold.',
        badge: 'BEST VALUE'
      }
    ]
  };
})(window);
