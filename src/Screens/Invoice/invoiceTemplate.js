/** Trip details are typed by people, so escape them before they go into the page. */
const esc = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const fact = (label, value) => (value ? `
              <div>
                <div class="fact-label">${label}</div>
                <div class="fact-value">${esc(value)}</div>
              </div>` : '');

const stat = (label, value) => (value ? `
            <div class="route-stat">
              <span class="val">${esc(value)}</span>
              <span class="lbl">${label}</span>
            </div>` : '');

const point = (kind, label, address) => (address ? `
              <div class="route-point">
                <div class="point-icon ${kind}"></div>
                <div class="point-label">${label}</div>
                <div class="point-address">${esc(address)}</div>
              </div>` : '');

// Addresses often open with a door number, which says nothing on its own.
const shortPlace = (address) => {
  const parts = address.split(',').map((part) => part.trim());
  return parts.find((part) => /\p{L}{3}/u.test(part)) ?? parts[0];
};

const place = (address) => (address ? `<span class="place">${esc(shortPlace(address))}</span>` : '');

/** `data` comes from buildReceipt(). Details the trip doesn't have are left off. */
export const getInvoiceHTML = (data, logoBase64) => {
  const style = `
  <style>
    :root {
      --ink: #14192B;
      --ink-soft: #545A6E;
      --paper: #FBFAF6;
      --paper-alt: #F1EEE4;
      --teal: #0E7C66;
      --teal-dark: #0A5B4C;
      --amber: #D98E2B;
      --brick: #B94A3D;
      --rule: #DCD6C7;
      --white: #FFFFFF;
    }

    * { box-sizing: border-box; }

    body {
      font-family: 'IBM Plex Sans', -apple-system, sans-serif;
      padding: 0;
      margin: 0;
      color: var(--ink);
      background-color: var(--paper);
    }

    .mono { font-family: 'IBM Plex Mono', 'Courier New', monospace; }

    .page {
      padding: 36px 40px;
      page-break-after: always;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
      background-color: var(--paper);
    }

    .page:last-child { page-break-after: auto; }

    /* ---------- Header ---------- */

    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 28px;
    }

    .eyebrow {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      font-weight: 500;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: var(--teal);
      margin: 0 0 6px 0;
    }

    .invoice-meta {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 12px;
      color: var(--ink-soft);
      margin: 4px 0 0 0;
    }

    .logo { width: 108px; opacity: 0.92; }

    /* ---------- Route headline (odometer strip) ---------- */

    .route-headline {
      background: var(--ink);
      color: var(--paper);
      border-radius: 14px;
      padding: 22px 28px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 22px;
      gap: 20px;
    }

    .route-cities {
      display: flex;
      align-items: center;
      gap: 14px;
      font-family: 'Space Grotesk', sans-serif;
      font-size: 22px;
      font-weight: 600;
      letter-spacing: -0.01em;
      min-width: 0;
    }

    .route-cities span.place {
      max-width: 220px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .route-dots {
      flex: 1;
      min-width: 40px;
      height: 1px;
      background-image: linear-gradient(to right, rgba(251,250,246,0.45) 0 6px, transparent 6px 12px);
      background-size: 12px 1px;
      position: relative;
    }

    .route-dots::after {
      content: '';
      position: absolute;
      right: -2px;
      top: -3px;
      width: 7px;
      height: 7px;
      border-top: 2px solid rgba(251,250,246,0.75);
      border-right: 2px solid rgba(251,250,246,0.75);
      transform: rotate(45deg);
    }

    .route-stats {
      display: flex;
      gap: 26px;
      flex-shrink: 0;
    }

    .route-stat { text-align: right; }

    .route-stat .val {
      display: block;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 17px;
      font-weight: 600;
      color: var(--paper);
    }

    .route-stat .lbl {
      display: block;
      font-size: 10px;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: rgba(251,250,246,0.6);
      margin-top: 2px;
    }

    /* ---------- Ticket stub layout ---------- */

    .ticket-wrap {
      position: relative;
      display: flex;
      background: var(--white);
      border-radius: 14px;
      border: 1px solid var(--rule);
      overflow: hidden;
      margin-bottom: 24px;
    }

    .ticket-main {
      flex: 1;
      padding: 26px 28px;
      display: grid;
      grid-template-columns: 1.4fr 1fr;
      gap: 32px;
    }

    .perf-notch-top, .perf-notch-bottom {
      position: absolute;
      width: 18px;
      height: 18px;
      background: var(--paper);
      border-radius: 50%;
      right: 96px;
      margin-right: -9px;
      z-index: 2;
      border: 1px solid var(--rule);
    }

    .perf-notch-top { top: -9px; }
    .perf-notch-bottom { bottom: -9px; }

    .route-details { position: relative; padding-left: 26px; align-self: start; }

    .route-line {
      position: absolute;
      left: 8px;
      top: 9px;
      bottom: 9px;
      width: 2px;
      background: repeating-linear-gradient(to bottom, var(--rule), var(--rule) 4px, transparent 4px, transparent 8px);
    }

    .route-point { position: relative; margin-bottom: 22px; }
    .route-point:last-child { margin-bottom: 0; }

    .point-icon {
      position: absolute;
      left: -26px;
      top: 2px;
      width: 16px;
      height: 16px;
      background: white;
      border: 3px solid var(--rule);
      border-radius: 50%;
      z-index: 1;
    }

    .point-icon.pickup { border-color: var(--teal); }
    .point-icon.drop { border-color: var(--brick); }

    .point-label {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10px;
      font-weight: 500;
      letter-spacing: 0.08em;
      color: var(--ink-soft);
      text-transform: uppercase;
      margin-bottom: 4px;
    }

    .point-address { font-size: 13.5px; font-weight: 500; line-height: 1.5; }

    .ride-facts { display: flex; flex-direction: column; gap: 16px; }

    .fact-label {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10px;
      font-weight: 500;
      letter-spacing: 0.08em;
      color: var(--ink-soft);
      text-transform: uppercase;
      margin-bottom: 3px;
    }

    .fact-value { font-size: 14px; font-weight: 600; }

    .status-badge {
      display: inline-block;
      padding: 3px 11px;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      margin-top: 2px;
    }

    .status-completed { background: #E1F3ED; color: var(--teal-dark); }
    .status-other { background: var(--paper-alt); color: var(--ink-soft); }
    .status-paid { background: #FBEEDD; color: #9A5F0F; }

    /* ---------- Stub (right side of ticket) ---------- */

    .ticket-stub {
      width: 108px;
      flex-shrink: 0;
      background: var(--ink);
      color: var(--paper);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 22px 0 16px 0;
      border-left: 2px dashed var(--rule);
    }

    .stub-id {
      writing-mode: vertical-rl;
      transform: rotate(180deg);
      font-family: 'IBM Plex Mono', monospace;
      font-size: 12px;
      letter-spacing: 0.12em;
      font-weight: 500;
    }

    .stub-barcode {
      width: 26px;
      height: 70px;
      background: repeating-linear-gradient(to right, var(--paper) 0 2px, transparent 2px 3px, var(--paper) 3px 4px, transparent 4px 7px, var(--paper) 7px 9px, transparent 9px 10px);
      opacity: 0.85;
    }

    /* ---------- Fare table ---------- */

    .invoice-card {
      background: var(--white);
      border: 1px solid var(--rule);
      border-radius: 14px;
      padding: 26px 28px 30px 28px;
      margin-bottom: 24px;
    }

    .bill-table { width: 100%; border-collapse: collapse; }

    .bill-table th {
      text-align: left;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10.5px;
      font-weight: 500;
      letter-spacing: 0.08em;
      color: var(--ink-soft);
      text-transform: uppercase;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--ink);
    }

    .bill-table td {
      padding: 14px 0;
      border-bottom: 1px dashed var(--rule);
      font-size: 13.5px;
    }

    .bill-table .amount {
      text-align: right;
      font-family: 'IBM Plex Mono', monospace;
      font-weight: 500;
    }

    .total-row td { border-bottom: none; padding-top: 20px; }

    .total-label {
      font-family: 'Space Grotesk', sans-serif;
      font-size: 15px;
      font-weight: 600;
    }

    .total-amount {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 24px;
      font-weight: 600;
      text-align: right;
      color: var(--teal-dark);
    }

    .total-box {
      background: var(--paper-alt);
      border-radius: 10px;
      padding: 2px 16px;
    }

    /* ---------- Footer ---------- */

    .footer {
      margin-top: auto;
      padding-top: 28px;
      text-align: center;
    }

    .footer-rule {
      width: 100%;
      height: 1px;
      background-image: linear-gradient(to right, var(--rule) 0 6px, transparent 6px 12px);
      background-size: 12px 1px;
      margin-bottom: 20px;
    }

    .thank-you {
      font-family: 'Space Grotesk', sans-serif;
      font-size: 16px;
      font-weight: 600;
      margin-bottom: 10px;
      color: var(--ink);
    }

    .footer-text {
      font-size: 11.5px;
      color: var(--ink-soft);
      line-height: 1.7;
    }

    @media print {
      .page { box-shadow: none; margin: 0; width: 100%; min-height: 100%; }
      body { background: white; }
    }
  </style>`;

  return `
  <!DOCTYPE html>
  <html>
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      ${style}
    </head>
    <body>
      <div class="page">
        <div class="header">
          <div>
            <p class="eyebrow">Trip receipt</p>
            <p class="invoice-meta">${[data.receiptId, data.date].filter(Boolean).map(esc).join(' &nbsp;·&nbsp; ')}</p>
          </div>
          ${logoBase64 ? `<img src="data:image/png;base64,${logoBase64}" class="logo" alt="T2Drive" />` : ''}
        </div>

        <div class="route-headline">
          <div class="route-cities">
            ${[place(data.pickup), place(data.drop)].filter(Boolean).join('<span class="route-dots"></span>') || '<span class="place">T2Drive trip</span>'}
          </div>
          <div class="route-stats">${stat('Distance', data.distance)}${stat('Duration', data.time)}
          </div>
        </div>

        <div class="ticket-wrap">
          <div class="perf-notch-top"></div>
          <div class="perf-notch-bottom"></div>
          <div class="ticket-main">
            <div class="route-details">
              ${data.pickup && data.drop ? '<div class="route-line"></div>' : ''}${point('pickup', 'Pickup', data.pickup)}${point('drop', 'Drop', data.drop)}
            </div>

            <div class="ride-facts">${fact('Driver', data.driver)}${fact('Car number', data.carNumber)}${fact('Customer', data.customer)}
              <div>
                <div class="fact-label">Status</div>
                <div class="status-badge ${data.status === 'Completed' ? 'status-completed' : 'status-other'}">${data.status}</div>
                ${data.paid ? '<div class="status-badge status-paid">Paid</div>' : ''}
              </div>
            </div>
          </div>
          <div class="ticket-stub">
            <div class="stub-id">${esc(data.receiptId)}</div>
            <div class="stub-barcode"></div>
          </div>
        </div>

        <div class="invoice-card">
          <table class="bill-table">
            <thead>
              <tr>
                <th>Description</th>
                <th style="text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${data.lines.map((l) => `
              <tr>
                <td>${esc(l.label)}</td>
                <td class="amount">${esc(l.amount)}</td>
              </tr>`).join('')}
              <tr class="total-row">
                <td class="total-label">${data.totalLabel}</td>
                <td>
                  <div class="total-box">
                    <div class="total-amount">${esc(data.total)}</div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="footer">
          <div class="footer-rule"></div>
          <div class="thank-you">Thanks for choosing T2Drive${data.customer ? `, ${esc(data.customer)}` : ''}.</div>
          <div class="footer-text">
            This receipt was created by the T2Drive app. It is not a tax invoice.<br />
            Questions? Open Help in the app.
          </div>
        </div>
      </div>
    </body>
  </html>
  `;
};
