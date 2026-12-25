/* ============================================================================
 * Chimera's Bane — In-Game Gold Store & PayPal Checkout Module (window.GoldStore)
 * Lazily loads the official PayPal JS SDK only when the Store is opened and a
 * PayPal Client ID is configured in js/store-config.js.
 * ============================================================================ */
(function (global) {
  'use strict';

  var sdkPromise = null;
  var sdkLoadedKey = '';
  var mountToken = 0;
  var selectedPackId = 'gold_hoard';
  var lastCompletedReceipt = null;

  function getConfig() {
    return global.StoreConfig || {
      mode: 'live',
      liveClientId: '',
      sandboxClientId: '',
      currency: 'USD',
      merchantLabel: "Chimera's Bane Treasury",
      enableFunding: 'venmo,card',
      packs: []
    };
  }

  function getActiveClientId() {
    var cfg = getConfig();
    var raw = (cfg.mode === 'sandbox') ? (cfg.sandboxClientId || '') : (cfg.liveClientId || '');
    return String(raw || '').trim();
  }

  function isConfigured() {
    var cid = getActiveClientId();
    if (!cid || cid.length < 16) return false;
    if (cid.indexOf('REPLACE_') === 0 || cid.indexOf('YOUR_') === 0) return false;
    return true;
  }

  function fmtInt(n) {
    return Math.round(Number(n) || 0).toLocaleString();
  }

  function fmtMoney(amount, currency) {
    var cur = currency || 'USD';
    var num = Number(amount) || 0;
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur }).format(num);
    } catch (_) {
      return '$' + num.toFixed(2);
    }
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function loadPayPalSdk() {
    var cfg = getConfig();
    var clientId = getActiveClientId();
    var currency = cfg.currency || 'USD';
    var funding = cfg.enableFunding || 'venmo,card';
    var key = clientId + '|' + currency + '|' + funding;

    if (global.paypal && typeof global.paypal.Buttons === 'function' && sdkLoadedKey === key) {
      return Promise.resolve(global.paypal);
    }
    if (sdkPromise && sdkLoadedKey === key) {
      return sdkPromise;
    }

    sdkLoadedKey = key;
    sdkPromise = new Promise(function (resolve, reject) {
      var prev = document.getElementById('cb-paypal-sdk');
      if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

      var params = [
        'client-id=' + encodeURIComponent(clientId),
        'currency=' + encodeURIComponent(currency),
        'intent=capture',
        'components=buttons'
      ];
      if (funding) params.push('enable-funding=' + encodeURIComponent(funding));

      var script = document.createElement('script');
      script.id = 'cb-paypal-sdk';
      script.async = true;
      script.src = 'https://www.paypal.com/sdk/js?' + params.join('&');
      script.onload = function () {
        if (global.paypal && typeof global.paypal.Buttons === 'function') {
          resolve(global.paypal);
        } else {
          sdkPromise = null;
          reject(new Error('PayPal SDK loaded, but Checkout Buttons are unavailable.'));
        }
      };
      script.onerror = function () {
        sdkPromise = null;
        reject(new Error('Could not load PayPal Checkout. Check your internet connection or disable content blockers for paypal.com.'));
      };
      document.head.appendChild(script);
    });
    return sdkPromise;
  }

  function getSelectedPack(packs) {
    for (var i = 0; i < packs.length; i++) {
      if (packs[i].id === selectedPackId) return packs[i];
    }
    return packs[0] || null;
  }

  function mount(containerEl, opts) {
    if (!containerEl) return;
    opts = opts || {};
    var cfg = getConfig();
    var packs = Array.isArray(cfg.packs) ? cfg.packs : [];
    var currency = cfg.currency || 'USD';
    var configured = isConfigured();
    var isSandbox = (cfg.mode === 'sandbox');
    var token = ++mountToken;

    containerEl.textContent = '';

    var root = document.createElement('div');
    root.className = 'store-root';
    containerEl.appendChild(root);

    // 1. Treasury Header Banner
    var hero = document.createElement('div');
    hero.className = 'store-hero';
    var statusBadgeHtml = configured
      ? (isSandbox
        ? '<span class="store-mode-badge sandbox">SANDBOX TEST</span>'
        : '<span class="store-mode-badge live">🔒 PAYPAL LIVE</span>')
      : '<span class="store-mode-badge setup">⚙️ SETUP NEEDED</span>';

    hero.innerHTML =
      '<div class="store-hero-left">' +
        '<div class="store-hero-eyebrow">ROYAL TREASURY EXCHANGE</div>' +
        '<div class="store-hero-bal">Your Gold: <span id="store-live-gold">' + fmtInt(opts.getGold ? opts.getGold() : 0) + 'g</span></div>' +
        '<div class="store-hero-sub">Instant gold delivery upon PayPal confirmation.</div>' +
      '</div>' +
      '<div class="store-hero-right">' + statusBadgeHtml + '</div>';
    root.appendChild(hero);

    // 2. Pack Selection Grid
    var grid = document.createElement('div');
    grid.className = 'store-pack-grid';
    root.appendChild(grid);

    // 3. Checkout Drawer Container
    var checkoutWrap = document.createElement('div');
    checkoutWrap.className = 'store-checkout-box';
    root.appendChild(checkoutWrap);

    // 4. Purchase Receipt History
    var historyWrap = document.createElement('div');
    historyWrap.className = 'store-history-wrap';
    root.appendChild(historyWrap);

    // 5. Device Save Notice Footer
    var foot = document.createElement('div');
    foot.className = 'store-footnote';
    foot.textContent = 'Payments are processed securely by PayPal. Gold is credited immediately to your hero save stored on this browser/device.';
    root.appendChild(foot);

    function refreshBalance() {
      var el = document.getElementById('store-live-gold');
      if (el && opts.getGold) el.textContent = fmtInt(opts.getGold()) + 'g';
    }

    function renderHistory() {
      historyWrap.textContent = '';
      var receipts = (opts.getReceipts ? opts.getReceipts() : []) || [];
      var det = document.createElement('details');
      det.className = 'store-history-details';
      if (lastCompletedReceipt) det.open = true;

      var sum = document.createElement('summary');
      sum.className = 'store-history-summary';
      sum.textContent = '🧾 Purchase Receipts (' + receipts.length + ')';
      det.appendChild(sum);

      if (!receipts.length) {
        var empty = document.createElement('div');
        empty.className = 'store-history-empty';
        empty.textContent = 'No gold store purchases yet on this device.';
        det.appendChild(empty);
      } else {
        var list = document.createElement('div');
        list.className = 'store-history-list';
        for (var i = receipts.length - 1; i >= 0; i--) {
          var r = receipts[i];
          var row = document.createElement('div');
          row.className = 'store-receipt-row';
          var when = '';
          try {
            when = r.timestamp ? new Date(r.timestamp).toLocaleString() : '';
          } catch (_) { when = ''; }
          row.innerHTML =
            '<div class="store-receipt-top">' +
              '<b>' + escHtml(r.packName || 'Gold Pack') + ' (+' + fmtInt(r.gold) + 'g)</b>' +
              '<span class="store-receipt-price">' + escHtml(fmtMoney(r.priceUsd, r.currency || currency)) + '</span>' +
            '</div>' +
            '<div class="store-receipt-meta">Order: <code>' + escHtml(r.orderId || 'N/A') + '</code>' +
              (r.mode === 'sandbox' ? ' · <b>SANDBOX</b>' : '') +
              (when ? ' · ' + escHtml(when) : '') +
            '</div>';
          list.appendChild(row);
        }
        det.appendChild(list);
      }
      historyWrap.appendChild(det);
    }

    var buttonRenderSeq = 0;

    function renderCheckout() {
      var pack = getSelectedPack(packs);
      checkoutWrap.textContent = '';
      if (!pack) return;

      var perDollar = Math.round(pack.gold / Math.max(0.01, pack.priceUsd));

      var hdr = document.createElement('div');
      hdr.className = 'store-checkout-hdr';
      hdr.innerHTML =
        '<div class="store-checkout-pack">' +
          '<span class="store-checkout-ico">' + escHtml(pack.icon || '🪙') + '</span>' +
          '<div>' +
            '<div class="store-checkout-name">' + escHtml(pack.name) + '</div>' +
            '<div class="store-checkout-amt">+' + fmtInt(pack.gold) + ' Gold' +
              (pack.bonusPct > 0 ? ' <span class="store-bonus-inline">(+' + pack.bonusPct + '% bonus)</span>' : '') +
              ' · ~' + fmtInt(perDollar) + 'g / $1' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="store-checkout-total">' + escHtml(fmtMoney(pack.priceUsd, currency)) + '</div>';
      checkoutWrap.appendChild(hdr);

      if (lastCompletedReceipt && lastCompletedReceipt.packId === pack.id) {
        var okBox = document.createElement('div');
        okBox.className = 'store-success-banner';
        okBox.innerHTML =
          '<div><b>✅ Payment Complete!</b> +' + fmtInt(lastCompletedReceipt.gold) + ' Gold added to your hero.</div>' +
          '<div class="store-success-sub">PayPal Order ID: <code>' + escHtml(lastCompletedReceipt.orderId) + '</code></div>';
        checkoutWrap.appendChild(okBox);
      }

      if (!configured) {
        var setup = document.createElement('div');
        setup.className = 'store-setup-box';
        setup.innerHTML =
          '<div class="store-setup-title">⚙️ Connect Your PayPal Account to Enable Checkout</div>' +
          '<p class="store-setup-desc">To send Gold Store purchases straight to your PayPal and auto-deliver gold inside the game:</p>' +
          '<ol class="store-setup-steps">' +
            '<li>Open <a href="https://developer.paypal.com/dashboard/applications/live" target="_blank" rel="noopener noreferrer">developer.paypal.com</a> &rarr; <b>Apps &amp; Credentials</b> &rarr; switch to <b>Live</b> &rarr; <b>Create App</b>.</li>' +
            '<li>Copy your public <b>Client ID</b> <i>(never paste your Client Secret or password!)</i>.</li>' +
            '<li>Paste it into <code>liveClientId</code> in <code>js/store-config.js</code> and push to GitHub.</li>' +
          '</ol>' +
          '<div class="store-setup-note">Tip: You can also paste a Sandbox Client ID into <code>sandboxClientId</code> and set <code>mode: \'sandbox\'</code> in <code>js/store-config.js</code> to test purchases risk-free first.</div>';
        checkoutWrap.appendChild(setup);
        return;
      }

      var statusEl = document.createElement('div');
      statusEl.className = 'store-pp-status';
      statusEl.textContent = 'Loading secure PayPal Checkout…';
      checkoutWrap.appendChild(statusEl);

      var btnSlot = document.createElement('div');
      btnSlot.id = 'store-paypal-buttons';
      btnSlot.className = 'store-pp-slot';
      checkoutWrap.appendChild(btnSlot);

      var mySeq = ++buttonRenderSeq;
      var myToken = token;

      loadPayPalSdk().then(function (paypal) {
        if (myToken !== mountToken || mySeq !== buttonRenderSeq) return;
        statusEl.textContent = '';
        statusEl.style.display = 'none';
        btnSlot.textContent = '';

        var buttons = paypal.Buttons({
          style: {
            layout: 'vertical',
            color: 'gold',
            shape: 'rect',
            label: 'paypal',
            height: 42
          },
          createOrder: function (_data, actions) {
            return actions.order.create({
              intent: 'CAPTURE',
              application_context: {
                brand_name: cfg.merchantLabel || "Chimera's Bane Treasury",
                shipping_preference: 'NO_SHIPPING'
              },
              purchase_units: [{
                reference_id: pack.id,
                custom_id: 'chimeras_bane:' + pack.id + ':' + pack.gold,
                description: pack.name + ' (' + fmtInt(pack.gold) + ' Gold) — ' + (cfg.merchantLabel || "Chimera's Bane"),
                amount: {
                  currency_code: currency,
                  value: Number(pack.priceUsd).toFixed(2)
                }
              }]
            });
          },
          onApprove: function (data, actions) {
            statusEl.style.display = 'block';
            statusEl.className = 'store-pp-status info';
            statusEl.textContent = 'Confirming PayPal payment…';

            return actions.order.capture().then(function (details) {
              var orderId = (details && details.id) || (data && data.orderID) || ('PP-' + Date.now());
              var status = details && details.status ? String(details.status).toUpperCase() : '';
              if (status && status !== 'COMPLETED') {
                statusEl.className = 'store-pp-status error';
                statusEl.textContent = 'Payment status was "' + status + '". Gold is only credited for COMPLETED payments.';
                return;
              }

              if (opts.hasReceipt && opts.hasReceipt(orderId)) {
                statusEl.className = 'store-pp-status info';
                statusEl.textContent = 'Order ' + orderId + ' was already credited to your hero.';
                return;
              }

              var payer = (details && details.payer) || {};
              var payerName = (payer.name && ((payer.name.given_name || '') + ' ' + (payer.name.surname || '')).trim()) || '';
              var receipt = {
                orderId: orderId,
                packId: pack.id,
                packName: pack.name,
                gold: pack.gold,
                priceUsd: pack.priceUsd,
                currency: currency,
                payerEmail: payer.email_address || '',
                payerName: payerName,
                mode: isSandbox ? 'sandbox' : 'live',
                timestamp: Date.now()
              };

              lastCompletedReceipt = receipt;
              if (opts.creditGold) opts.creditGold(pack, receipt);
              if (myToken === mountToken) {
                refreshBalance();
                renderHistory();
                renderCheckout();
              }
            });
          },
          onCancel: function () {
            if (opts.onToast) opts.onToast('PayPal checkout cancelled — no charge was made.', 2400);
          },
          onError: function (err) {
            if (myToken !== mountToken) return;
            statusEl.style.display = 'block';
            statusEl.className = 'store-pp-status error';
            statusEl.textContent = 'PayPal Checkout error: ' + (err && err.message ? err.message : 'Unable to complete transaction. Please try again.');
          }
        });

        if (buttons && typeof buttons.render === 'function') {
          return buttons.render(btnSlot);
        }
      }).catch(function (err) {
        if (myToken !== mountToken || mySeq !== buttonRenderSeq) return;
        statusEl.style.display = 'block';
        statusEl.className = 'store-pp-status error';
        statusEl.textContent = (err && err.message) ? err.message : 'Failed to load PayPal Checkout.';

        var retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'store-retry-btn';
        retryBtn.textContent = '↻ Retry Loading PayPal';
        retryBtn.onclick = function () {
          sdkPromise = null;
          renderCheckout();
        };
        btnSlot.textContent = '';
        btnSlot.appendChild(retryBtn);
      });
    }

    function renderGrid() {
      grid.textContent = '';
      var activePack = getSelectedPack(packs);
      for (var i = 0; i < packs.length; i++) {
        (function (p) {
          var isSel = activePack && activePack.id === p.id;
          var card = document.createElement('button');
          card.type = 'button';
          card.className = 'store-pack-card' + (isSel ? ' selected' : '') + (p.badge ? ' featured' : '');
          card.setAttribute('data-pack-id', p.id);

          var badgeHtml = p.badge
            ? '<span class="store-pack-ribbon' + (p.badge === 'BEST VALUE' ? ' best' : '') + '">' + escHtml(p.badge) + '</span>'
            : '';
          var bonusHtml = p.bonusPct > 0
            ? '<div class="store-pack-bonus">+' + p.bonusPct + '% BONUS (+' + fmtInt(p.bonusGold) + 'g)</div>'
            : '<div class="store-pack-bonus starter">Starter Bundle</div>';

          card.innerHTML =
            badgeHtml +
            '<div class="store-pack-icon">' + escHtml(p.icon || '🪙') + '</div>' +
            '<div class="store-pack-name">' + escHtml(p.name) + '</div>' +
            '<div class="store-pack-gold">' + fmtInt(p.gold) + ' <span>Gold</span></div>' +
            bonusHtml +
            '<div class="store-pack-tagline">' + escHtml(p.tagline || '') + '</div>' +
            '<div class="store-pack-price">' + escHtml(fmtMoney(p.priceUsd, currency)) + '</div>';

          card.onclick = function () {
            selectedPackId = p.id;
            renderGrid();
            renderCheckout();
            if (checkoutWrap && checkoutWrap.scrollIntoView) {
              try { checkoutWrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
            }
          };
          grid.appendChild(card);
        })(packs[i]);
      }
    }

    renderGrid();
    renderCheckout();
    renderHistory();
  }

  function unmount() {
    mountToken++;
  }

  global.GoldStore = {
    mount: mount,
    unmount: unmount,
    isConfigured: isConfigured,
    getActiveClientId: getActiveClientId
  };
})(window);
