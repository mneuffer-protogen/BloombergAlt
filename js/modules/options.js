/* ============================================================
   OPTIONS MODULE — Options Analytics
   Options chain, IV, Greeks, flow, strategy builder
   ============================================================ */

const OptionsModule = (() => {
  let currentTicker = 'AAPL';
  let chainData = null;
  let selectedExp = null;

  function render(container, ticker) {
    currentTicker = ticker || currentTicker;
    chainData = MarketData.getOptionsChain(currentTicker);
    if (!chainData) { container.innerHTML = '<div style="padding:40px;color:var(--text-tertiary)">No options data</div>'; return; }
    selectedExp = chainData.expirations[0];
    const stock = MarketData.getStock(currentTicker);

    container.innerHTML = `
      <div class="full-layout">
        <!-- Header -->
        <div class="panel" style="margin-bottom:2px">
          <div class="panel__body" style="padding:8px 12px;">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
              <div style="display:flex;align-items:center;gap:16px">
                <span style="font-family:var(--font-condensed);font-size:18px;font-weight:700;color:var(--accent-cyan)">${currentTicker} Options</span>
                ${stock ? `<span class="val-bright" style="font-family:var(--font-mono)">${MarketData.fmt(stock.last, 2)}</span>
                <span class="${stock.changePct >= 0 ? 'val-pos' : 'val-neg'}" style="font-family:var(--font-mono)">${MarketData.fmtPct(stock.changePct)}</span>` : ''}
              </div>
              <div style="display:flex;gap:16px;font-family:var(--font-mono);font-size:11px">
                <div class="metric"><span class="metric__label">IV Rank</span><span class="metric__value val-info">${MarketData.fmt(chainData.ivRank, 1)}</span></div>
                <div class="metric"><span class="metric__label">IV Percentile</span><span class="metric__value val-info">${MarketData.fmt(chainData.ivPercentile, 1)}</span></div>
                <div class="metric"><span class="metric__label">Put/Call Ratio</span><span class="metric__value">${MarketData.fmt(MarketData.rand(0.5, 1.5), 2)}</span></div>
              </div>
            </div>
          </div>
        </div>
        <!-- Expiration Selector -->
        <div class="panel" style="margin-bottom:2px">
          <div class="panel__body" style="padding:4px 8px">
            <div style="display:flex;gap:4px;flex-wrap:wrap" id="exp-selector"></div>
          </div>
        </div>
        <!-- Options Chain Table -->
        <div class="panel" style="flex:1">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot"></span>Options Chain — <span id="exp-label">${selectedExp}</span></div>
          </div>
          <div class="panel__body panel__body--no-pad" style="overflow:auto" id="options-chain"></div>
        </div>
      </div>`;

    renderExpSelector();
    renderChain();
  }

  function renderExpSelector() {
    const el = document.getElementById('exp-selector');
    if (!el) return;
    el.innerHTML = chainData.expirations.map(exp => {
      const active = exp === selectedExp ? 'btn--active' : '';
      const dte = Math.max(1, Math.floor((new Date(exp) - new Date()) / 86400000));
      return `<button class="btn btn--sm exp-btn ${active}" data-exp="${exp}">${exp} <span class="val-muted">(${dte}d)</span></button>`;
    }).join('');
    el.querySelectorAll('.exp-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedExp = btn.dataset.exp;
        el.querySelectorAll('.exp-btn').forEach(b => b.classList.remove('btn--active'));
        btn.classList.add('btn--active');
        document.getElementById('exp-label').textContent = selectedExp;
        renderChain();
      });
    });
  }

  function renderChain() {
    const el = document.getElementById('options-chain');
    if (!el || !chainData.chains[selectedExp]) return;
    const strikes = chainData.chains[selectedExp];
    const stock = MarketData.getStock(currentTicker);
    const price = stock ? stock.last : 0;

    let html = `<table class="data-table" style="font-size:10px">
      <thead><tr>
        <th colspan="8" style="text-align:center;background:rgba(0,255,136,0.06);color:var(--accent-green)">CALLS</th>
        <th style="background:var(--bg-panel-header)">Strike</th>
        <th colspan="8" style="text-align:center;background:rgba(255,59,92,0.06);color:var(--accent-red)">PUTS</th>
      </tr><tr>
        <th>Bid</th><th>Ask</th><th>Last</th><th>Vol</th><th>OI</th><th>IV</th><th>Δ</th><th>Θ</th>
        <th style="text-align:center;background:var(--bg-panel-header)">Strike</th>
        <th>Bid</th><th>Ask</th><th>Last</th><th>Vol</th><th>OI</th><th>IV</th><th>Δ</th><th>Θ</th>
      </tr></thead><tbody>`;

    strikes.forEach(s => {
      const isATM = Math.abs(s.strike - price) < (price * 0.005);
      const rowBg = isATM ? 'background:rgba(0,212,255,0.05);' : '';
      const callItm = s.call.itm ? 'background:rgba(0,255,136,0.03);' : '';
      const putItm = s.put.itm ? 'background:rgba(255,59,92,0.03);' : '';
      html += `<tr style="${rowBg}">
        <td style="${callItm}">${MarketData.fmt(s.call.bid, 2)}</td>
        <td style="${callItm}">${MarketData.fmt(s.call.ask, 2)}</td>
        <td style="${callItm}" class="val-bright">${MarketData.fmt(s.call.last, 2)}</td>
        <td style="${callItm}">${MarketData.fmtInt(s.call.volume)}</td>
        <td style="${callItm}">${MarketData.fmtInt(s.call.oi)}</td>
        <td style="${callItm}" class="val-info">${(s.call.iv * 100).toFixed(1)}%</td>
        <td style="${callItm}">${s.call.delta.toFixed(3)}</td>
        <td style="${callItm}" class="val-neg">${s.call.theta.toFixed(3)}</td>
        <td style="text-align:center;font-weight:700;color:var(--text-bright);background:var(--bg-panel-header)">${MarketData.fmt(s.strike, 2)}</td>
        <td style="${putItm}">${MarketData.fmt(s.put.bid, 2)}</td>
        <td style="${putItm}">${MarketData.fmt(s.put.ask, 2)}</td>
        <td style="${putItm}" class="val-bright">${MarketData.fmt(s.put.last, 2)}</td>
        <td style="${putItm}">${MarketData.fmtInt(s.put.volume)}</td>
        <td style="${putItm}">${MarketData.fmtInt(s.put.oi)}</td>
        <td style="${putItm}" class="val-info">${(s.put.iv * 100).toFixed(1)}%</td>
        <td style="${putItm}">${s.put.delta.toFixed(3)}</td>
        <td style="${putItm}" class="val-neg">${s.put.theta.toFixed(3)}</td>
      </tr>`;
    });
    html += '</tbody></table>';
    el.innerHTML = html;
  }

  function update() { }
  return { render, update };
})();
