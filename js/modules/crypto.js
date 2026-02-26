/* ============================================================
   CRYPTO MODULE — Cryptocurrency Analytics
   ============================================================ */

const CryptoModule = (() => {
    function render(container) {
        container.innerHTML = `
      <div class="split-layout" style="grid-template-columns:2fr 1fr">
        <div style="display:flex;flex-direction:column;gap:2px">
          <div class="panel" style="flex:1">
            <div class="panel__header">
              <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-amber)"></span>Cryptocurrency Prices</div>
              <div class="panel__actions">
                <span style="font-family:var(--font-mono);font-size:10px;color:var(--text-tertiary)">Global MCap: $${MarketData.fmtB(1.85e12)}</span>
              </div>
            </div>
            <div class="panel__body panel__body--no-pad" id="crypto-table"></div>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:2px">
          <div class="panel">
            <div class="panel__header"><div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-green)"></span>Fear & Greed Index</div></div>
            <div class="panel__body" id="crypto-fng" style="text-align:center"></div>
          </div>
          <div class="panel">
            <div class="panel__header"><div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-cyan)"></span>BTC Dominance</div></div>
            <div class="panel__body" id="crypto-dominance"></div>
          </div>
          <div class="panel">
            <div class="panel__header"><div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-purple)"></span>DeFi Overview</div></div>
            <div class="panel__body panel__body--no-pad" id="crypto-defi"></div>
          </div>
          <div class="panel" style="flex:1">
            <div class="panel__header"><div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-orange)"></span>Funding Rates</div></div>
            <div class="panel__body panel__body--no-pad" id="crypto-funding"></div>
          </div>
        </div>
      </div>`;
        renderTable();
        renderFearGreed();
        renderDominance();
        renderDefi();
        renderFunding();
    }

    function renderTable() {
        const el = document.getElementById('crypto-table');
        if (!el) return;
        const crypto = MarketData.crypto;
        let html = `<table class="data-table"><thead><tr>
      <th>#</th><th>Coin</th><th>Price</th><th>24h %</th><th>Market Cap</th><th>24h Volume</th><th>Trend</th>
    </tr></thead><tbody>`;
        let rank = 1;
        const sorted = Object.values(crypto).sort((a, b) => b.mcap - a.mcap);
        sorted.forEach(d => {
            const cls = d.changePct >= 0 ? 'val-pos' : 'val-neg';
            const dec = d.last < 0.01 ? 8 : d.last < 1 ? 4 : d.last < 100 ? 2 : 2;
            const spark = ChartEngine.renderSparklineSVG(d.sparkline, 55, 14);
            html += `<tr>
        <td class="val-muted">${rank++}</td>
        <td><strong style="color:var(--accent-amber)">${d.symbol}</strong> <span class="val-muted">${d.name}</span></td>
        <td class="val-bright">${d.last < 0.01 ? d.last.toExponential(2) : '$' + MarketData.fmt(d.last, dec)}</td>
        <td class="${cls}">${MarketData.fmtPct(d.changePct)}</td>
        <td class="val-muted">$${MarketData.fmtB(d.mcap)}</td>
        <td class="val-muted">$${MarketData.fmtB(d.volume24h)}</td>
        <td>${spark}</td>
      </tr>`;
        });
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function renderFearGreed() {
        const el = document.getElementById('crypto-fng');
        if (!el) return;
        const value = MarketData.randInt(20, 80);
        const label = value < 25 ? 'Extreme Fear' : value < 40 ? 'Fear' : value < 60 ? 'Neutral' : value < 75 ? 'Greed' : 'Extreme Greed';
        const color = value < 30 ? 'var(--accent-red)' : value < 50 ? 'var(--accent-amber)' : value < 70 ? 'var(--accent-green)' : '#00c853';
        el.innerHTML = `
      <div style="font-family:var(--font-mono)">
        <div style="font-size:36px;font-weight:700;color:${color}">${value}</div>
        <div style="font-size:12px;color:${color};margin-top:4px">${label}</div>
        <div style="margin-top:8px;height:8px;background:var(--bg-tertiary);border-radius:4px;overflow:hidden">
          <div style="width:${value}%;height:100%;background:linear-gradient(90deg,var(--accent-red),var(--accent-amber),var(--accent-green));border-radius:4px"></div>
        </div>
      </div>`;
    }

    function renderDominance() {
        const el = document.getElementById('crypto-dominance');
        if (!el) return;
        const btcDom = 52.3 + MarketData.rand(-2, 2);
        const ethDom = 17.8 + MarketData.rand(-1, 1);
        const other = 100 - btcDom - ethDom;
        el.innerHTML = `
      <div style="font-family:var(--font-mono);font-size:11px">
        <div style="display:flex;height:16px;border-radius:3px;overflow:hidden;margin-bottom:8px">
          <div style="flex:${btcDom};background:#f7931a" title="BTC"></div>
          <div style="flex:${ethDom};background:#627eea" title="ETH"></div>
          <div style="flex:${other};background:var(--text-tertiary)" title="Others"></div>
        </div>
        <div style="display:flex;justify-content:space-between">
          <span style="color:#f7931a">BTC ${MarketData.fmt(btcDom, 1)}%</span>
          <span style="color:#627eea">ETH ${MarketData.fmt(ethDom, 1)}%</span>
          <span class="val-muted">Other ${MarketData.fmt(other, 1)}%</span>
        </div>
      </div>`;
    }

    function renderDefi() {
        const el = document.getElementById('crypto-defi');
        if (!el) return;
        const protocols = [
            { name: 'Lido', tvl: 28.5e9 }, { name: 'Aave', tvl: 12.3e9 },
            { name: 'Maker', tvl: 8.7e9 }, { name: 'Uniswap', tvl: 5.4e9 },
            { name: 'Curve', tvl: 3.2e9 }, { name: 'Compound', tvl: 2.8e9 },
        ];
        let html = `<table class="data-table"><thead><tr><th>Protocol</th><th>TVL</th><th>24h Chg</th></tr></thead><tbody>`;
        protocols.forEach(p => {
            const chg = MarketData.rand(-5, 5);
            html += `<tr><td><strong>${p.name}</strong></td><td class="val-bright">$${MarketData.fmtB(p.tvl)}</td>
        <td class="${chg >= 0 ? 'val-pos' : 'val-neg'}">${MarketData.fmtPct(chg)}</td></tr>`;
        });
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function renderFunding() {
        const el = document.getElementById('crypto-funding');
        if (!el) return;
        const coins = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE'];
        let html = `<table class="data-table"><thead><tr><th>Coin</th><th>Rate</th><th>Ann.</th></tr></thead><tbody>`;
        coins.forEach(c => {
            const rate = MarketData.rand(-0.05, 0.15);
            const ann = rate * 365 * 3;
            html += `<tr><td><strong>${c}</strong></td>
        <td class="${rate >= 0 ? 'val-pos' : 'val-neg'}">${MarketData.fmt(rate, 4)}%</td>
        <td class="${ann >= 0 ? 'val-pos' : 'val-neg'}">${MarketData.fmt(ann, 1)}%</td></tr>`;
        });
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function update() { renderTable(); }
    return { render, update };
})();
