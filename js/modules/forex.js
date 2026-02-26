/* ============================================================
   FOREX MODULE — Foreign Exchange
   FX rates, cross-rate matrix, central bank rates
   ============================================================ */

const ForexModule = (() => {
    function render(container) {
        container.innerHTML = `
      <div class="split-layout" style="grid-template-columns:1fr 1fr 1fr;grid-template-rows:1fr 1fr">
        <div class="panel" style="grid-column:span 2">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-purple)"></span>FX Rates</div>
          </div>
          <div class="panel__body panel__body--no-pad" id="fx-rates-table"></div>
        </div>
        <div class="panel">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-cyan)"></span>FX Chart</div>
          </div>
          <div class="panel__body panel__body--no-pad" id="fx-chart-container" style="min-height:200px"></div>
        </div>
        <div class="panel" style="grid-column:span 2">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-amber)"></span>Cross-Rate Matrix</div>
          </div>
          <div class="panel__body panel__body--no-pad" id="fx-matrix"></div>
        </div>
        <div class="panel">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-green)"></span>Currency Correlation</div>
          </div>
          <div class="panel__body panel__body--no-pad" id="fx-correlation"></div>
        </div>
      </div>`;
        renderRates();
        renderMatrix();
        renderCorrelation();
        renderFxChart();
    }

    function renderRates() {
        const el = document.getElementById('fx-rates-table');
        if (!el) return;
        const fx = MarketData.fx;
        let html = `<table class="data-table"><thead><tr><th>Pair</th><th>Bid</th><th>Ask</th><th>Spread</th><th>High</th><th>Low</th><th>%Chg</th><th>Trend</th></tr></thead><tbody>`;
        for (const pair in fx) {
            const d = fx[pair];
            const cls = d.changePct >= 0 ? 'val-pos' : 'val-neg';
            const dec = d.last < 10 ? 4 : 2;
            const spread = ((d.ask - d.bid) * (dec === 4 ? 10000 : 100)).toFixed(1);
            const spark = ChartEngine.renderSparklineSVG(d.sparkline, 55, 14);
            html += `<tr>
        <td><strong>${d.pair}</strong></td>
        <td class="val-bright">${MarketData.fmt(d.bid, dec)}</td>
        <td class="val-bright">${MarketData.fmt(d.ask, dec)}</td>
        <td class="val-muted">${spread} ${dec === 4 ? 'pips' : 'pts'}</td>
        <td class="val-muted">${MarketData.fmt(d.high, dec)}</td>
        <td class="val-muted">${MarketData.fmt(d.low, dec)}</td>
        <td class="${cls}">${MarketData.fmtPct(d.changePct)}</td>
        <td>${spark}</td>
      </tr>`;
        }
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function renderMatrix() {
        const el = document.getElementById('fx-matrix');
        if (!el) return;
        const currencies = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'AUD', 'CAD', 'CNY'];
        const rates = {
            'USD': 1, 'EUR': 1.0847, 'GBP': 1.2674, 'JPY': 0.00665,
            'CHF': 1.1349, 'AUD': 0.6558, 'CAD': 0.7409, 'CNY': 0.1389
        };
        let html = '<table class="data-table" style="font-size:10px"><thead><tr><th></th>';
        currencies.forEach(c => html += `<th>${c}</th>`);
        html += '</tr></thead><tbody>';
        currencies.forEach(c1 => {
            html += `<tr><td><strong>${c1}</strong></td>`;
            currencies.forEach(c2 => {
                if (c1 === c2) {
                    html += '<td style="background:var(--bg-tertiary)">—</td>';
                } else {
                    const rate = (rates[c1] || 1) / (rates[c2] || 1);
                    const variation = MarketData.rand(-0.3, 0.3);
                    const color = variation >= 0 ? 'rgba(0,255,136,0.15)' : 'rgba(255,59,92,0.15)';
                    html += `<td style="background:${color}">${MarketData.fmt(rate, 4)}</td>`;
                }
            });
            html += '</tr>';
        });
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function renderCorrelation() {
        const el = document.getElementById('fx-correlation');
        if (!el) return;
        const pairs = ['EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CAD'];
        let html = '<table class="data-table" style="font-size:10px"><thead><tr><th></th>';
        pairs.forEach(p => html += `<th style="font-size:9px">${p}</th>`);
        html += '</tr></thead><tbody>';
        pairs.forEach((p1, i) => {
            html += `<tr><td><strong style="font-size:9px">${p1}</strong></td>`;
            pairs.forEach((p2, j) => {
                if (i === j) {
                    html += '<td style="background:rgba(0,212,255,0.2);text-align:center">1.00</td>';
                } else {
                    const corr = MarketData.rand(-0.8, 0.9);
                    const abs = Math.abs(corr);
                    const color = corr >= 0 ? `rgba(0,255,136,${abs * 0.3})` : `rgba(255,59,92,${abs * 0.3})`;
                    html += `<td style="background:${color}">${MarketData.fmt(corr, 2)}</td>`;
                }
            });
            html += '</tr>';
        });
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function renderFxChart() {
        const el = document.getElementById('fx-chart-container');
        if (!el) return;
        const data = MarketData.generateOHLC(1.0847, 180);
        ChartEngine.createChart(el, { data, type: 'area', showVolume: false, colors: { line: '#a855f7' } });
    }

    function update() { renderRates(); }
    return { render, update };
})();
