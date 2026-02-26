/* ============================================================
   DASHBOARD MODULE — Market Overview
   Global indices, sector heatmap, movers, currencies, 
   commodities, crypto, bonds, economic calendar
   ============================================================ */

const DashboardModule = (() => {
    function render(container) {
        container.innerHTML = `
      <div class="dashboard-grid" id="dashboard-grid">
        <!-- Row 1: Indices + Heatmap -->
        <div class="panel" style="grid-column: span 2">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot"></span>Global Indices</div>
            <div class="panel__actions">
              <button class="panel__action-btn" title="Refresh">↻</button>
            </div>
          </div>
          <div class="panel__body panel__body--no-pad" id="panel-indices"></div>
        </div>
        <div class="panel">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-green)"></span>Sector Performance</div>
          </div>
          <div class="panel__body panel__body--no-pad" id="panel-sectors"></div>
        </div>

        <!-- Row 2: Movers + Most Active -->
        <div class="panel">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-green)"></span>Top Gainers</div>
          </div>
          <div class="panel__body panel__body--no-pad" id="panel-gainers"></div>
        </div>
        <div class="panel">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-red)"></span>Top Losers</div>
          </div>
          <div class="panel__body panel__body--no-pad" id="panel-losers"></div>
        </div>
        <div class="panel">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-amber)"></span>Most Active</div>
          </div>
          <div class="panel__body panel__body--no-pad" id="panel-active"></div>
        </div>

        <!-- Row 3: Currencies + Commodities -->
        <div class="panel">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-purple)"></span>Currencies</div>
          </div>
          <div class="panel__body panel__body--no-pad" id="panel-currencies"></div>
        </div>
        <div class="panel">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-orange)"></span>Commodities</div>
          </div>
          <div class="panel__body panel__body--no-pad" id="panel-commodities"></div>
        </div>
        <div class="panel">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-amber)"></span>Crypto</div>
          </div>
          <div class="panel__body panel__body--no-pad" id="panel-crypto-summary"></div>
        </div>

        <!-- Row 4: Bonds + Economic Calendar -->
        <div class="panel">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-blue)"></span>Bond Yields</div>
          </div>
          <div class="panel__body panel__body--no-pad" id="panel-bonds"></div>
        </div>
        <div class="panel" style="grid-column: span 2">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-amber)"></span>Economic Calendar</div>
          </div>
          <div class="panel__body panel__body--no-pad" id="panel-econ-cal"></div>
        </div>
      </div>`;
        update();
    }

    function update() {
        updateIndices();
        updateSectors();
        updateMovers();
        updateCurrencies();
        updateCommodities();
        updateCryptoSummary();
        updateBonds();
        updateEconCal();
    }

    function updateIndices() {
        const el = document.getElementById('panel-indices');
        if (!el) return;
        const indices = MarketData.indices;
        let html = `<table class="data-table"><thead><tr>
      <th>Index</th><th>Region</th><th>Last</th><th>Change</th><th>%Chg</th><th>52W H</th><th>52W L</th><th>Trend</th>
    </tr></thead><tbody>`;
        for (const sym in indices) {
            const d = indices[sym];
            const cls = d.changePct >= 0 ? 'val-pos' : 'val-neg';
            const spark = ChartEngine.renderSparklineSVG(d.sparkline, 70, 18);
            html += `<tr>
        <td><strong>${d.symbol}</strong> <span class="val-muted">${d.name}</span></td>
        <td class="val-muted">${d.region}</td>
        <td class="val-bright price-flash" data-sym="${sym}">${MarketData.fmt(d.last, d.last > 10000 ? 0 : 2)}</td>
        <td class="${cls}">${d.change >= 0 ? '+' : ''}${MarketData.fmt(d.change, 2)}</td>
        <td class="${cls}">${MarketData.fmtPct(d.changePct)}</td>
        <td class="val-muted">${MarketData.fmt(d.high52, 0)}</td>
        <td class="val-muted">${MarketData.fmt(d.low52, 0)}</td>
        <td>${spark}</td>
      </tr>`;
        }
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function updateSectors() {
        const el = document.getElementById('panel-sectors');
        if (!el) return;
        const sectors = MarketData.sectors;
        let html = '<div class="heatmap" style="padding:4px">';
        const sorted = Object.values(sectors).sort((a, b) => b.weight - a.weight);
        sorted.forEach(s => {
            const pct = s.changePct;
            const bg = pct >= 0
                ? `rgba(0,255,136,${Math.min(0.6, Math.abs(pct) / 5)})`
                : `rgba(255,59,92,${Math.min(0.6, Math.abs(pct) / 5)})`;
            const w = Math.max(60, s.weight * 3);
            html += `<div class="heatmap__cell" style="background:${bg};flex:${s.weight};min-width:${w}px;min-height:50px">
        <span class="heatmap__cell-label">${s.name}</span>
        <span class="heatmap__cell-value">${MarketData.fmtPct(pct)}</span>
      </div>`;
        });
        html += '</div>';
        el.innerHTML = html;
    }

    function updateMovers() {
        const stocks = Object.values(MarketData.stocks);
        const sorted = [...stocks].sort((a, b) => b.changePct - a.changePct);
        const gainers = sorted.slice(0, 10);
        const losers = sorted.slice(-10).reverse();
        const active = [...stocks].sort((a, b) => b.volume - a.volume).slice(0, 10);

        renderMoverTable('panel-gainers', gainers);
        renderMoverTable('panel-losers', losers);
        renderActiveTable('panel-active', active);
    }

    function renderMoverTable(id, data) {
        const el = document.getElementById(id);
        if (!el) return;
        let html = `<table class="data-table"><thead><tr>
      <th>Ticker</th><th>Last</th><th>Change</th><th>%Chg</th><th>Volume</th><th>Trend</th>
    </tr></thead><tbody>`;
        data.forEach(d => {
            const cls = d.changePct >= 0 ? 'val-pos' : 'val-neg';
            const spark = ChartEngine.renderSparklineSVG(d.sparkline, 55, 16);
            html += `<tr class="clickable-row" data-ticker="${d.symbol}">
        <td><strong style="color:var(--accent-cyan);cursor:pointer">${d.symbol}</strong></td>
        <td class="val-bright">${MarketData.fmt(d.last, 2)}</td>
        <td class="${cls}">${d.change >= 0 ? '+' : ''}${MarketData.fmt(d.change, 2)}</td>
        <td class="${cls}">${MarketData.fmtPct(d.changePct)}</td>
        <td class="val-muted">${MarketData.fmtB(d.volume)}</td>
        <td>${spark}</td>
      </tr>`;
        });
        html += '</tbody></table>';
        el.innerHTML = html;
        el.querySelectorAll('.clickable-row').forEach(row => {
            row.style.cursor = 'pointer';
            row.addEventListener('click', () => {
                if (typeof App !== 'undefined') App.navigate('equity', row.dataset.ticker);
            });
        });
    }

    function renderActiveTable(id, data) {
        const el = document.getElementById(id);
        if (!el) return;
        let html = `<table class="data-table"><thead><tr>
      <th>Ticker</th><th>Last</th><th>%Chg</th><th>Volume</th><th>Avg Vol</th>
    </tr></thead><tbody>`;
        data.forEach(d => {
            const cls = d.changePct >= 0 ? 'val-pos' : 'val-neg';
            html += `<tr class="clickable-row" data-ticker="${d.symbol}">
        <td><strong style="color:var(--accent-cyan);cursor:pointer">${d.symbol}</strong></td>
        <td class="val-bright">${MarketData.fmt(d.last, 2)}</td>
        <td class="${cls}">${MarketData.fmtPct(d.changePct)}</td>
        <td class="val-bright">${MarketData.fmtB(d.volume)}</td>
        <td class="val-muted">${MarketData.fmtB(d.avgVolume)}</td>
      </tr>`;
        });
        html += '</tbody></table>';
        el.innerHTML = html;
        el.querySelectorAll('.clickable-row').forEach(row => {
            row.style.cursor = 'pointer';
            row.addEventListener('click', () => {
                if (typeof App !== 'undefined') App.navigate('equity', row.dataset.ticker);
            });
        });
    }

    function updateCurrencies() {
        const el = document.getElementById('panel-currencies');
        if (!el) return;
        const fx = MarketData.fx;
        let html = `<table class="data-table"><thead><tr>
      <th>Pair</th><th>Bid</th><th>Ask</th><th>%Chg</th><th>Trend</th>
    </tr></thead><tbody>`;
        for (const pair in fx) {
            const d = fx[pair];
            const cls = d.changePct >= 0 ? 'val-pos' : 'val-neg';
            const spark = ChartEngine.renderSparklineSVG(d.sparkline, 50, 14);
            const dec = d.last < 10 ? 4 : 2;
            html += `<tr>
        <td><strong>${d.pair}</strong></td>
        <td class="val-bright">${MarketData.fmt(d.bid, dec)}</td>
        <td class="val-bright">${MarketData.fmt(d.ask, dec)}</td>
        <td class="${cls}">${MarketData.fmtPct(d.changePct)}</td>
        <td>${spark}</td>
      </tr>`;
        }
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function updateCommodities() {
        const el = document.getElementById('panel-commodities');
        if (!el) return;
        const comms = MarketData.commodities;
        let html = `<table class="data-table"><thead><tr>
      <th>Commodity</th><th>Last</th><th>Unit</th><th>%Chg</th><th>Trend</th>
    </tr></thead><tbody>`;
        for (const name in comms) {
            const d = comms[name];
            const cls = d.changePct >= 0 ? 'val-pos' : 'val-neg';
            const spark = ChartEngine.renderSparklineSVG(d.sparkline, 50, 14);
            html += `<tr>
        <td><strong>${d.name}</strong></td>
        <td class="val-bright">${MarketData.fmt(d.last, 2)}</td>
        <td class="val-muted">${d.unit}</td>
        <td class="${cls}">${MarketData.fmtPct(d.changePct)}</td>
        <td>${spark}</td>
      </tr>`;
        }
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function updateCryptoSummary() {
        const el = document.getElementById('panel-crypto-summary');
        if (!el) return;
        const crypto = MarketData.crypto;
        let html = `<table class="data-table"><thead><tr>
      <th>Coin</th><th>Price</th><th>%Chg</th><th>MCap</th><th>Trend</th>
    </tr></thead><tbody>`;
        for (const sym in crypto) {
            const d = crypto[sym];
            const cls = d.changePct >= 0 ? 'val-pos' : 'val-neg';
            const spark = ChartEngine.renderSparklineSVG(d.sparkline, 50, 14);
            const dec = d.last < 1 ? 6 : d.last < 100 ? 4 : 2;
            html += `<tr>
        <td><strong style="color:var(--accent-amber)">${d.symbol}</strong> <span class="val-muted">${d.name}</span></td>
        <td class="val-bright">${d.last < 0.01 ? d.last.toExponential(2) : MarketData.fmt(d.last, dec)}</td>
        <td class="${cls}">${MarketData.fmtPct(d.changePct)}</td>
        <td class="val-muted">${MarketData.fmtB(d.mcap)}</td>
        <td>${spark}</td>
      </tr>`;
        }
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function updateBonds() {
        const el = document.getElementById('panel-bonds');
        if (!el) return;
        const bonds = MarketData.bonds;
        let html = `<table class="data-table"><thead><tr>
      <th>Bond</th><th>Yield</th><th>Change</th><th>Trend</th>
    </tr></thead><tbody>`;
        for (const name in bonds) {
            const d = bonds[name];
            const cls = d.change >= 0 ? 'val-neg' : 'val-pos'; // inverse: higher yield = negative for bonds
            const spark = ChartEngine.renderSparklineSVG(d.sparkline, 50, 14, '#3b82f6');
            html += `<tr>
        <td><strong>${d.name}</strong></td>
        <td class="val-bright">${MarketData.fmt(d.last, 3)}%</td>
        <td class="${cls}">${d.change >= 0 ? '+' : ''}${MarketData.fmt(d.change, 3)}</td>
        <td>${spark}</td>
      </tr>`;
        }
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function updateEconCal() {
        const el = document.getElementById('panel-econ-cal');
        if (!el) return;
        const events = MarketData.econEvents;
        let html = `<table class="data-table"><thead><tr>
      <th>Time</th><th>Event</th><th>Country</th><th>Impact</th><th>Actual</th><th>Forecast</th><th>Previous</th>
    </tr></thead><tbody>`;
        events.forEach(e => {
            const impColor = e.importance === 'high' ? 'var(--accent-red)' :
                e.importance === 'medium' ? 'var(--accent-amber)' : 'var(--text-tertiary)';
            const dots = e.importance === 'high' ? '●●●' : e.importance === 'medium' ? '●●○' : '●○○';
            html += `<tr>
        <td class="val-muted">${e.time}</td>
        <td><strong>${e.event}</strong></td>
        <td class="val-muted">${e.country}</td>
        <td style="color:${impColor}">${dots}</td>
        <td class="${e.actual ? 'val-bright' : 'val-muted'}">${e.actual || '—'}</td>
        <td class="val-muted">${e.forecast}</td>
        <td class="val-muted">${e.previous}</td>
      </tr>`;
        });
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    return { render, update };
})();
