/* ============================================================
   EQUITY MODULE — Stock Research & Analysis
   Full ticker view with charts, fundamentals, analyst data
   ============================================================ */

const EquityModule = (() => {
  let currentTicker = 'AAPL';
  let chart = null;
  let ohlcData = [];
  let chartType = 'candlestick';
  let overlays = [];
  let fundamentals = null;

  function render(container, ticker) {
    currentTicker = ticker || currentTicker;
    const stock = MarketData.getStock(currentTicker);
    if (!stock) {
      container.innerHTML = `<div style="padding:40px;text-align:center;color:var(--text-tertiary)">
        <h2>Ticker not found: ${currentTicker}</h2>
        <p>Try searching for AAPL, MSFT, GOOGL, NVDA, etc.</p>
      </div>`;
      return;
    }
    ohlcData = MarketData.getOHLC(currentTicker, 365);
    fundamentals = MarketData.getFundamentals(currentTicker);

    container.innerHTML = `
      <div class="equity-layout" id="equity-layout">
        <!-- Header Bar -->
        <div class="panel" style="grid-column: span 2" id="equity-header-panel">
          <div class="panel__body" style="padding:8px 12px" id="equity-header"></div>
        </div>

        <!-- Chart Panel -->
        <div class="panel" style="min-height:400px">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot"></span>Price Chart</div>
            <div class="panel__actions" id="chart-controls">
              <div class="btn-group">
                <button class="btn btn--sm chart-type-btn btn--active" data-type="candlestick">Candle</button>
                <button class="btn btn--sm chart-type-btn" data-type="ohlc">OHLC</button>
                <button class="btn btn--sm chart-type-btn" data-type="line">Line</button>
                <button class="btn btn--sm chart-type-btn" data-type="area">Area</button>
              </div>
              <div class="btn-group" style="margin-left:8px">
                <button class="btn btn--sm overlay-btn" data-overlay="sma20">SMA20</button>
                <button class="btn btn--sm overlay-btn" data-overlay="sma50">SMA50</button>
                <button class="btn btn--sm overlay-btn" data-overlay="ema20">EMA20</button>
                <button class="btn btn--sm indicator-btn" data-ind="bbands">BBands</button>
              </div>
              <div class="btn-group" style="margin-left:4px">
                <button class="btn btn--sm indicator-btn" data-ind="rsi">RSI</button>
                <button class="btn btn--sm indicator-btn" data-ind="macd">MACD</button>
              </div>
              <div style="display:flex;align-items:center;gap:4px;margin-left:8px;font-size:11px">
                <span class="val-muted">Range:</span>
                <select class="select" id="chart-range" style="padding:2px 4px;height:24px;font-size:11px">
                  <option value="1">1D</option>
                  <option value="5">5D</option>
                  <option value="14">2W</option>
                  <option value="30">1M</option>
                  <option value="90">3M</option>
                  <option value="180">6M</option>
                  <option value="365" selected>1Y</option>
                  <option value="1825">5Y</option>
                  <option value="3650">10Y</option>
                </select>
                <span class="val-muted" style="margin-left:4px">Interval:</span>
                <select class="select" id="chart-interval" style="padding:2px 4px;height:24px;font-size:11px">
                  <option value="1">1m</option>
                  <option value="5">5m</option>
                  <option value="15">15m</option>
                  <option value="30">30m</option>
                  <option value="60">1H</option>
                  <option value="240">4H</option>
                  <option value="0" selected>1D</option>
                </select>
              </div>
            </div>
          </div>
          <div class="panel__body panel__body--no-pad" style="position:relative" id="chart-container"></div>
        </div>

        <!-- Right Info Panel -->
        <div style="display:flex;flex-direction:column;gap:2px;overflow-y:auto">
          <!-- Key Stats -->
          <div class="panel">
            <div class="panel__header">
              <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-amber)"></span>Key Statistics</div>
            </div>
            <div class="panel__body" id="equity-stats"></div>
          </div>
          <!-- Analyst Ratings -->
          <div class="panel">
            <div class="panel__header">
              <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-green)"></span>Analyst Consensus</div>
            </div>
            <div class="panel__body" id="equity-analyst"></div>
          </div>
          <!-- Fundamentals quick -->
          <div class="panel" style="flex:1">
            <div class="panel__header">
              <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-purple)"></span>Financials</div>
              <div class="panel__actions">
                <div class="btn-group">
                  <button class="btn btn--sm fin-tab-btn btn--active" data-tab="income">Income</button>
                  <button class="btn btn--sm fin-tab-btn" data-tab="balance">Balance</button>
                  <button class="btn btn--sm fin-tab-btn" data-tab="cashflow">Cash Flow</button>
                  <button class="btn btn--sm fin-tab-btn" data-tab="ratios">Ratios</button>
                </div>
              </div>
            </div>
            <div class="panel__body panel__body--no-pad" id="equity-financials"></div>
          </div>
        </div>
      </div>`;

    // Setup
    renderHeader();
    setupChart();
    renderStats();
    renderAnalyst();
    renderFinancials('income');
    setupControls();
  }

  function renderHeader() {
    const el = document.getElementById('equity-header');
    if (!el) return;
    const s = MarketData.getStock(currentTicker);
    if (!s) return;
    const cls = s.changePct >= 0 ? 'val-pos' : 'val-neg';
    const arrow = s.changePct >= 0 ? '▲' : '▼';
    el.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
        <div style="display:flex;align-items:center;gap:16px">
          <div>
            <span style="font-family:var(--font-condensed);font-size:20px;font-weight:700;color:var(--accent-cyan)">${s.symbol}</span>
            <span style="font-size:13px;color:var(--text-secondary);margin-left:8px">${s.name}</span>
            <span class="badge badge--cyan" style="margin-left:8px">${s.exchange}</span>
          </div>
          <div style="display:flex;align-items:baseline;gap:10px">
            <span style="font-family:var(--font-mono);font-size:24px;font-weight:700;color:var(--text-bright)" id="eq-price">${MarketData.fmt(s.last, 2)}</span>
            <span class="${cls}" style="font-family:var(--font-mono);font-size:14px" id="eq-change">${arrow} ${MarketData.fmt(Math.abs(s.change), 2)} (${MarketData.fmtPct(s.changePct)})</span>
          </div>
        </div>
        <div style="display:flex;gap:20px;font-family:var(--font-mono);font-size:11px">
          <div class="metric"><span class="metric__label">Open</span><span class="metric__value">${MarketData.fmt(s.open, 2)}</span></div>
          <div class="metric"><span class="metric__label">High</span><span class="metric__value">${MarketData.fmt(s.high, 2)}</span></div>
          <div class="metric"><span class="metric__label">Low</span><span class="metric__value">${MarketData.fmt(s.low, 2)}</span></div>
          <div class="metric"><span class="metric__label">Volume</span><span class="metric__value">${MarketData.fmtB(s.volume)}</span></div>
          <div class="metric"><span class="metric__label">Mkt Cap</span><span class="metric__value">${MarketData.fmtB(s.mcap)}</span></div>
          <div class="metric"><span class="metric__label">P/E</span><span class="metric__value">${MarketData.fmt(s.pe, 1)}</span></div>
          <div class="metric"><span class="metric__label">Bid</span><span class="metric__value">${MarketData.fmt(s.bid, 2)}</span></div>
          <div class="metric"><span class="metric__label">Ask</span><span class="metric__value">${MarketData.fmt(s.ask, 2)}</span></div>
          <div class="metric"><span class="metric__label">52W High</span><span class="metric__value">${MarketData.fmt(s.high52, 2)}</span></div>
          <div class="metric"><span class="metric__label">52W Low</span><span class="metric__value">${MarketData.fmt(s.low52, 2)}</span></div>
        </div>
      </div>`;
  }

  function setupChart() {
    const container = document.getElementById('chart-container');
    if (!container) return;
    if (chart) chart.destroy();
    chart = ChartEngine.createChart(container, {
      data: ohlcData,
      type: chartType,
      overlays: overlays,
      indicators: [],
      showVolume: true,
      showCrosshair: true,
    });
  }

  function renderStats() {
    const el = document.getElementById('equity-stats');
    if (!el || !fundamentals) return;
    const s = MarketData.getStock(currentTicker);
    const r = fundamentals.ratios;
    const rows = [
      ['P/E (TTM)', MarketData.fmt(r.pe, 1)],
      ['P/E Forward', MarketData.fmt(r.peForward, 1)],
      ['P/S', MarketData.fmt(r.ps, 2)],
      ['P/B', MarketData.fmt(r.pb, 2)],
      ['EV/EBITDA', MarketData.fmt(r.evEbitda, 1)],
      ['Debt/Equity', MarketData.fmt(r.debtEquity, 2)],
      ['ROE', MarketData.fmt(r.roe, 1) + '%'],
      ['ROA', MarketData.fmt(r.roa, 1) + '%'],
      ['Gross Margin', MarketData.fmt(r.grossMargin, 1) + '%'],
      ['Net Margin', MarketData.fmt(r.netMargin, 1) + '%'],
      ['Dividend Yield', MarketData.fmt(s.dividend, 2) + '%'],
      ['Beta', MarketData.fmt(s.beta, 2)],
      ['Short Float', MarketData.fmt(s.floatShort, 1) + '%'],
    ];
    let html = '<table class="data-table">';
    rows.forEach(([k, v]) => {
      html += `<tr><td>${k}</td><td class="val-bright">${v}</td></tr>`;
    });
    html += '</table>';
    el.innerHTML = html;
  }

  function renderAnalyst() {
    const el = document.getElementById('equity-analyst');
    if (!el || !fundamentals) return;
    const a = fundamentals.analyst;
    const total = a.strongBuy + a.buy + a.hold + a.sell + a.strongSell;
    const s = MarketData.getStock(currentTicker);
    const upside = ((a.targetMean - s.last) / s.last * 100);

    el.innerHTML = `
      <div style="font-family:var(--font-mono);font-size:11px">
        <div style="display:flex;justify-content:space-between;margin-bottom:6px">
          <span>Target: <strong class="val-bright">$${MarketData.fmt(a.targetMean, 2)}</strong></span>
          <span class="${upside >= 0 ? 'val-pos' : 'val-neg'}">${MarketData.fmtPct(upside)} upside</span>
        </div>
        <div style="display:flex;height:12px;border-radius:2px;overflow:hidden;margin-bottom:6px">
          <div style="flex:${a.strongBuy};background:#00c853" title="Strong Buy"></div>
          <div style="flex:${a.buy};background:#69f0ae" title="Buy"></div>
          <div style="flex:${a.hold};background:#ffaa00" title="Hold"></div>
          <div style="flex:${a.sell};background:#ff6b6b" title="Sell"></div>
          <div style="flex:${a.strongSell};background:#ff1744" title="Strong Sell"></div>
        </div>
        <div style="display:flex;justify-content:space-between;color:var(--text-tertiary);font-size:10px">
          <span>SB ${a.strongBuy}</span><span>B ${a.buy}</span><span>H ${a.hold}</span><span>S ${a.sell}</span><span>SS ${a.strongSell}</span>
        </div>
        <div style="margin-top:8px;display:flex;justify-content:space-between;font-size:10px">
          <span>Low: <span class="val-neg">$${MarketData.fmt(a.targetLow, 2)}</span></span>
          <span>High: <span class="val-pos">$${MarketData.fmt(a.targetHigh, 2)}</span></span>
        </div>
      </div>`;
  }

  function renderFinancials(tab) {
    const el = document.getElementById('equity-financials');
    if (!el || !fundamentals) return;
    let rows = [];
    if (tab === 'income') {
      const is = fundamentals.incomeStatement;
      rows = [
        ['Revenue', '$' + MarketData.fmtB(is.revenue)],
        ['Gross Profit', '$' + MarketData.fmtB(is.grossProfit)],
        ['EBITDA', '$' + MarketData.fmtB(is.ebitda)],
        ['Operating Income', '$' + MarketData.fmtB(is.operatingIncome)],
        ['Net Income', '$' + MarketData.fmtB(is.netIncome)],
        ['EPS (Basic)', '$' + MarketData.fmt(is.epsBasic, 2)],
        ['EPS (Diluted)', '$' + MarketData.fmt(is.epsDiluted, 2)],
        ['Revenue Growth', MarketData.fmtPct(is.revenueGrowth)],
        ['Net Income Growth', MarketData.fmtPct(is.netIncomeGrowth)],
      ];
    } else if (tab === 'balance') {
      const bs = fundamentals.balanceSheet;
      rows = [
        ['Total Assets', '$' + MarketData.fmtB(bs.totalAssets)],
        ['Total Liabilities', '$' + MarketData.fmtB(bs.totalLiabilities)],
        ['Equity', '$' + MarketData.fmtB(bs.shareholdersEquity)],
        ['Cash & Equiv.', '$' + MarketData.fmtB(bs.cash)],
        ['Total Debt', '$' + MarketData.fmtB(bs.totalDebt)],
        ['Net Debt', '$' + MarketData.fmtB(bs.totalDebt - bs.cash)],
        ['Working Capital', '$' + MarketData.fmtB(bs.workingCapital)],
      ];
    } else if (tab === 'cashflow') {
      const cf = fundamentals.cashFlow;
      rows = [
        ['Operating CF', '$' + MarketData.fmtB(cf.operatingCF)],
        ['Investing CF', '$' + MarketData.fmtB(cf.investingCF)],
        ['Financing CF', '$' + MarketData.fmtB(cf.financingCF)],
        ['Free Cash Flow', '$' + MarketData.fmtB(cf.fcf)],
        ['CapEx', '$' + MarketData.fmtB(cf.capex)],
      ];
    } else if (tab === 'ratios') {
      const r = fundamentals.ratios;
      rows = [
        ['P/E (TTM)', MarketData.fmt(r.pe, 1)],
        ['P/S', MarketData.fmt(r.ps, 2)],
        ['P/B', MarketData.fmt(r.pb, 2)],
        ['P/FCF', MarketData.fmt(r.pfcf, 1)],
        ['EV/EBITDA', MarketData.fmt(r.evEbitda, 1)],
        ['EV/Revenue', MarketData.fmt(r.evRevenue, 1)],
        ['ROE', MarketData.fmt(r.roe, 1) + '%'],
        ['ROA', MarketData.fmt(r.roa, 1) + '%'],
        ['ROIC', MarketData.fmt(r.roic, 1) + '%'],
        ['Gross Margin', MarketData.fmt(r.grossMargin, 1) + '%'],
        ['Op Margin', MarketData.fmt(r.opMargin, 1) + '%'],
        ['Net Margin', MarketData.fmt(r.netMargin, 1) + '%'],
        ['D/E', MarketData.fmt(r.debtEquity, 2)],
        ['Current Ratio', MarketData.fmt(r.currentRatio, 2)],
      ];
    }
    let html = '<table class="data-table">';
    rows.forEach(([k, v]) => {
      const color = typeof v === 'string' && v.startsWith('-') ? 'val-neg' :
        typeof v === 'string' && v.startsWith('+') ? 'val-pos' : 'val-bright';
      html += `<tr><td>${k}</td><td class="${color}">${v}</td></tr>`;
    });
    html += '</table>';
    el.innerHTML = html;
  }

  function setupControls() {
    // Chart type buttons
    document.querySelectorAll('.chart-type-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.chart-type-btn').forEach(b => b.classList.remove('btn--active'));
        btn.classList.add('btn--active');
        chartType = btn.dataset.type;
        if (chart) chart.setType(chartType);
      });
    });

    // Overlay buttons
    document.querySelectorAll('.overlay-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        btn.classList.toggle('btn--active');
        updateOverlays();
      });
    });

    // Indicator buttons (BBands, RSI, MACD)
    document.querySelectorAll('.indicator-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        btn.classList.toggle('btn--active');
        updateIndicators();
      });
    });

    // Range & Interval Selects
    const updateChartData = () => {
      const rangeSelect = document.getElementById('chart-range');
      const intervalSelect = document.getElementById('chart-interval');
      if (!rangeSelect || !intervalSelect) return;
      const days = parseInt(rangeSelect.value);
      const interval = parseInt(intervalSelect.value);

      if (interval > 0) {
        ohlcData = MarketData.getIntradayOHLC(currentTicker, days, interval);
      } else {
        ohlcData = MarketData.getOHLC(currentTicker, days);
      }
      if (chart) chart.setData(ohlcData);
    };

    const rangeSelect = document.getElementById('chart-range');
    const intervalSelect = document.getElementById('chart-interval');
    if (rangeSelect) rangeSelect.addEventListener('change', updateChartData);
    if (intervalSelect) intervalSelect.addEventListener('change', updateChartData);

    // Financial tabs
    document.querySelectorAll('.fin-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.fin-tab-btn').forEach(b => b.classList.remove('btn--active'));
        btn.classList.add('btn--active');
        renderFinancials(btn.dataset.tab);
      });
    });
  }

  function updateOverlays() {
    overlays = [];
    document.querySelectorAll('.overlay-btn.btn--active').forEach(btn => {
      const ov = btn.dataset.overlay;
      if (ov === 'sma20') overlays.push({ type: 'sma', period: 20, color: '#ffaa00' });
      if (ov === 'sma50') overlays.push({ type: 'sma', period: 50, color: '#a855f7' });
      if (ov === 'ema20') overlays.push({ type: 'ema', period: 20, color: '#3b82f6' });
    });
    if (chart) chart.setOverlays(overlays);
  }

  function updateIndicators() {
    const indicators = [];
    document.querySelectorAll('.indicator-btn.btn--active').forEach(btn => {
      indicators.push({ type: btn.dataset.ind });
    });
    if (chart) chart.setIndicators(indicators);
  }

  function update() {
    const s = MarketData.getStock(currentTicker);
    if (!s) return;
    // Update header price
    const priceEl = document.getElementById('eq-price');
    const changeEl = document.getElementById('eq-change');
    if (priceEl) {
      priceEl.textContent = MarketData.fmt(s.last, 2);
      priceEl.classList.remove('flash-up', 'flash-down');
      const prev = MarketData.prevPrices[currentTicker];
      if (prev) {
        if (s.last > prev) priceEl.classList.add('flash-up');
        else if (s.last < prev) priceEl.classList.add('flash-down');
        setTimeout(() => priceEl.classList.remove('flash-up', 'flash-down'), 500);
      }
    }
    if (changeEl) {
      const cls = s.changePct >= 0 ? 'val-pos' : 'val-neg';
      const arrow = s.changePct >= 0 ? '▲' : '▼';
      changeEl.className = cls;
      changeEl.style.fontFamily = 'var(--font-mono)';
      changeEl.style.fontSize = '14px';
      changeEl.textContent = `${arrow} ${MarketData.fmt(Math.abs(s.change), 2)} (${MarketData.fmtPct(s.changePct)})`;
    }
  }

  function getTicker() { return currentTicker; }

  return { render, update, getTicker };
})();
