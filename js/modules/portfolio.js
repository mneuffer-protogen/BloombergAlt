/* ============================================================
   PORTFOLIO MODULE — Portfolio & Risk Analytics
   ============================================================ */

const PortfolioModule = (() => {
    let holdings = [
        { ticker: 'AAPL', shares: 150, costBasis: 172.50 },
        { ticker: 'MSFT', shares: 80, costBasis: 380.20 },
        { ticker: 'GOOGL', shares: 120, costBasis: 140.00 },
        { ticker: 'NVDA', shares: 40, costBasis: 620.00 },
        { ticker: 'AMZN', shares: 60, costBasis: 178.50 },
        { ticker: 'META', shares: 30, costBasis: 380.00 },
        { ticker: 'JPM', shares: 100, costBasis: 170.00 },
        { ticker: 'JNJ', shares: 50, costBasis: 162.00 },
        { ticker: 'XOM', shares: 75, costBasis: 95.00 },
        { ticker: 'V', shares: 45, costBasis: 260.00 },
    ];

    function render(container) {
        container.innerHTML = `
      <div class="split-layout" style="grid-template-columns:2fr 1fr">
        <div style="display:flex;flex-direction:column;gap:2px">
          <div class="panel">
            <div class="panel__header"><div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-cyan)"></span>Portfolio Summary</div></div>
            <div class="panel__body" id="port-summary"></div>
          </div>
          <div class="panel" style="flex:1">
            <div class="panel__header">
              <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-green)"></span>Holdings</div>
              <div class="panel__actions"><button class="btn btn--sm btn--primary" id="port-add-btn">+ Add Position</button></div>
            </div>
            <div class="panel__body panel__body--no-pad" id="port-holdings"></div>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:2px">
          <div class="panel">
            <div class="panel__header"><div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-purple)"></span>Risk Metrics</div></div>
            <div class="panel__body" id="port-risk"></div>
          </div>
          <div class="panel">
            <div class="panel__header"><div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-amber)"></span>Sector Allocation</div></div>
            <div class="panel__body" id="port-allocation"></div>
          </div>
          <div class="panel" style="flex:1">
            <div class="panel__header"><div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-blue)"></span>Correlation Matrix</div></div>
            <div class="panel__body panel__body--no-pad" id="port-correlation"></div>
          </div>
        </div>
      </div>`;
        renderSummary();
        renderHoldings();
        renderRisk();
        renderAllocation();
        renderCorrelation();
    }

    function calcPortfolio() {
        let totalValue = 0, totalCost = 0, dailyPL = 0;
        const positions = holdings.map(h => {
            const stock = MarketData.getStock(h.ticker);
            if (!stock) return null;
            const value = stock.last * h.shares;
            const cost = h.costBasis * h.shares;
            const pl = value - cost;
            const plPct = (pl / cost) * 100;
            const dayPL = stock.change * h.shares;
            totalValue += value;
            totalCost += cost;
            dailyPL += dayPL;
            return { ...h, stock, value, cost, pl, plPct, dayPL, weight: 0 };
        }).filter(Boolean);
        positions.forEach(p => p.weight = (p.value / totalValue) * 100);
        return {
            positions, totalValue, totalCost, totalPL: totalValue - totalCost,
            totalPLpct: ((totalValue - totalCost) / totalCost) * 100, dailyPL
        };
    }

    function renderSummary() {
        const el = document.getElementById('port-summary');
        if (!el) return;
        const p = calcPortfolio();
        const cls = p.totalPL >= 0 ? 'val-pos' : 'val-neg';
        const dayCls = p.dailyPL >= 0 ? 'val-pos' : 'val-neg';
        el.innerHTML = `
      <div style="display:flex;gap:24px;flex-wrap:wrap;font-family:var(--font-mono)">
        <div class="metric"><span class="metric__label">Portfolio Value</span><span class="metric__value" style="font-size:22px">$${MarketData.fmtB(p.totalValue)}</span></div>
        <div class="metric"><span class="metric__label">Total P&L</span><span class="metric__value ${cls}" style="font-size:18px">${p.totalPL >= 0 ? '+' : ''}$${MarketData.fmt(p.totalPL, 0)} (${MarketData.fmtPct(p.totalPLpct)})</span></div>
        <div class="metric"><span class="metric__label">Daily P&L</span><span class="metric__value ${dayCls}">${p.dailyPL >= 0 ? '+' : ''}$${MarketData.fmt(p.dailyPL, 0)}</span></div>
        <div class="metric"><span class="metric__label">Cost Basis</span><span class="metric__value val-muted">$${MarketData.fmtB(p.totalCost)}</span></div>
        <div class="metric"><span class="metric__label">Positions</span><span class="metric__value">${holdings.length}</span></div>
      </div>`;
    }

    function renderHoldings() {
        const el = document.getElementById('port-holdings');
        if (!el) return;
        const p = calcPortfolio();
        let html = `<table class="data-table"><thead><tr><th>Ticker</th><th>Shares</th><th>Price</th><th>Value</th><th>Cost Basis</th><th>P&L</th><th>P&L %</th><th>Day P&L</th><th>Weight</th></tr></thead><tbody>`;
        p.positions.forEach(pos => {
            const plCls = pos.pl >= 0 ? 'val-pos' : 'val-neg';
            const dayCls = pos.dayPL >= 0 ? 'val-pos' : 'val-neg';
            html += `<tr>
        <td><strong style="color:var(--accent-cyan);cursor:pointer" onclick="App.navigate('equity','${pos.ticker}')">${pos.ticker}</strong></td>
        <td>${pos.shares}</td><td class="val-bright">$${MarketData.fmt(pos.stock.last, 2)}</td>
        <td class="val-bright">$${MarketData.fmtInt(Math.round(pos.value))}</td>
        <td class="val-muted">$${MarketData.fmt(pos.costBasis, 2)}</td>
        <td class="${plCls}">${pos.pl >= 0 ? '+' : ''}$${MarketData.fmt(pos.pl, 0)}</td>
        <td class="${plCls}">${MarketData.fmtPct(pos.plPct)}</td>
        <td class="${dayCls}">${pos.dayPL >= 0 ? '+' : ''}$${MarketData.fmt(pos.dayPL, 0)}</td>
        <td class="val-muted">${MarketData.fmt(pos.weight, 1)}%</td>
      </tr>`;
        });
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function renderRisk() {
        const el = document.getElementById('port-risk');
        if (!el) return;
        const metrics = [
            ['Sharpe Ratio', MarketData.fmt(MarketData.rand(0.5, 2.5), 2)],
            ['Sortino Ratio', MarketData.fmt(MarketData.rand(0.8, 3.0), 2)],
            ['Beta (vs SPX)', MarketData.fmt(MarketData.rand(0.7, 1.4), 2)],
            ['Alpha', MarketData.fmtPct(MarketData.rand(-2, 8))],
            ['Max Drawdown', MarketData.fmtPct(-MarketData.rand(5, 25))],
            ['Volatility (Ann)', MarketData.fmt(MarketData.rand(12, 28), 1) + '%'],
            ['VaR (95%)', '-$' + MarketData.fmt(MarketData.rand(5000, 25000), 0)],
            ['VaR (99%)', '-$' + MarketData.fmt(MarketData.rand(10000, 40000), 0)],
        ];
        let html = '<table class="data-table">';
        metrics.forEach(([k, v]) => {
            html += `<tr><td>${k}</td><td class="val-bright">${v}</td></tr>`;
        });
        html += '</table>';
        el.innerHTML = html;
    }

    function renderAllocation() {
        const el = document.getElementById('port-allocation');
        if (!el) return;
        const p = calcPortfolio();
        const sectorMap = {};
        p.positions.forEach(pos => {
            const sector = pos.stock.sector || 'Other';
            sectorMap[sector] = (sectorMap[sector] || 0) + pos.value;
        });
        const totalVal = p.totalValue;
        const sectors = Object.entries(sectorMap).sort((a, b) => b[1] - a[1]);
        const colors = ['#00d4ff', '#00ff88', '#ffaa00', '#a855f7', '#f97316', '#3b82f6', '#ff3b5c'];
        let html = '<div style="font-family:var(--font-mono);font-size:11px">';
        html += '<div style="display:flex;height:18px;border-radius:3px;overflow:hidden;margin-bottom:8px">';
        sectors.forEach(([name, val], i) => {
            html += `<div style="flex:${val};background:${colors[i % colors.length]}" title="${name} ${MarketData.fmt(val / totalVal * 100, 1)}%"></div>`;
        });
        html += '</div>';
        sectors.forEach(([name, val], i) => {
            html += `<div style="display:flex;justify-content:space-between;padding:2px 0">
        <span><span style="color:${colors[i % colors.length]}">●</span> ${name}</span>
        <span>${MarketData.fmt(val / totalVal * 100, 1)}%</span>
      </div>`;
        });
        html += '</div>';
        el.innerHTML = html;
    }

    function renderCorrelation() {
        const el = document.getElementById('port-correlation');
        if (!el) return;
        const tickers = holdings.slice(0, 6).map(h => h.ticker);
        let html = '<table class="data-table" style="font-size:10px"><thead><tr><th></th>';
        tickers.forEach(t => html += `<th>${t}</th>`);
        html += '</tr></thead><tbody>';
        tickers.forEach((t1, i) => {
            html += `<tr><td><strong>${t1}</strong></td>`;
            tickers.forEach((t2, j) => {
                if (i === j) html += '<td style="background:rgba(0,212,255,0.2)">1.00</td>';
                else {
                    const corr = MarketData.rand(0.1, 0.85);
                    html += `<td style="background:rgba(0,255,136,${corr * 0.25})">${MarketData.fmt(corr, 2)}</td>`;
                }
            });
            html += '</tr>';
        });
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function update() { renderSummary(); renderHoldings(); }
    return { render, update };
})();
