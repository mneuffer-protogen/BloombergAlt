/* ============================================================
   SCREENER MODULE — Advanced Equity Screener
   Technical + fundamental filters, sortable columns, CSV export
   ============================================================ */

const ScreenerModule = (() => {
  let sortBy = 'mcap';
  let sortDir = 'desc';

  function render(container) {
    container.innerHTML = `
      <div class="full-layout">
        <div class="panel" style="margin-bottom:2px">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-cyan)"></span>Equity Screener</div>
            <div class="panel__actions">
              <button class="btn btn--sm" id="scr-reset">Reset</button>
              <button class="btn btn--sm btn--primary" id="scr-export">Export CSV</button>
            </div>
          </div>
          <div class="panel__body" id="screener-filters">
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;font-size:11px">
              <!-- Row 1: Basic Filters -->
              <div><label class="metric__label">Sector</label><select class="select" id="scr-sector" style="width:100%">
                <option value="All">All Sectors</option>
                <option>Technology</option><option>Healthcare</option><option>Financial</option>
                <option>Consumer Cyclical</option><option>Consumer Defensive</option><option>Energy</option>
                <option>Industrials</option><option>Communication</option></select></div>
              <div><label class="metric__label">Exchange</label><select class="select" id="scr-exchange" style="width:100%">
                <option value="All">All</option><option>NASDAQ</option><option>NYSE</option></select></div>
              <div><label class="metric__label">Min Mkt Cap</label><select class="select" id="scr-mcap" style="width:100%">
                <option value="0">Any</option><option value="1e9">$1B+</option><option value="10e9">$10B+</option>
                <option value="50e9">$50B+</option><option value="100e9">$100B+</option><option value="500e9">$500B+</option>
                <option value="1e12">$1T+</option></select></div>
              <!-- Row 2: Valuation Filters -->
              <div><label class="metric__label">Max P/E</label><input class="input" id="scr-pe" type="number" value="100" style="width:100%"></div>
              <div><label class="metric__label">Min Div Yield %</label><input class="input" id="scr-div" type="number" value="0" step="0.5" style="width:100%"></div>
              <div><label class="metric__label">Max Beta</label><input class="input" id="scr-beta" type="number" value="5" step="0.1" style="width:100%"></div>
              <!-- Row 3: Technical Filters -->
              <div><label class="metric__label">Min RSI</label><input class="input" id="scr-rsi-min" type="number" value="0" style="width:100%"></div>
              <div><label class="metric__label">Max RSI</label><input class="input" id="scr-rsi-max" type="number" value="100" style="width:100%"></div>
              <div><label class="metric__label">52W Position</label><select class="select" id="scr-52w" style="width:100%">
                <option value="any">Any</option><option value="near-high">Near 52W High (&gt;90%)</option>
                <option value="near-low">Near 52W Low (&lt;10%)</option>
                <option value="upper-half">Upper Half</option><option value="lower-half">Lower Half</option></select></div>
              <!-- Row 4: Fundamental Filters -->
              <div><label class="metric__label">Min ROE %</label><input class="input" id="scr-roe" type="number" value="0" style="width:100%"></div>
              <div><label class="metric__label">Max D/E</label><input class="input" id="scr-de" type="number" value="999" step="0.1" style="width:100%"></div>
              <div><label class="metric__label">Min Margin %</label><input class="input" id="scr-margin" type="number" value="0" style="width:100%"></div>
            </div>
            <div style="margin-top:8px;display:flex;gap:8px;align-items:center">
              <button class="btn btn--primary" id="scr-apply" style="height:26px">Apply Filters</button>
              <span id="scr-count" style="font-family:var(--font-mono);font-size:11px;color:var(--text-tertiary)"></span>
            </div>
          </div>
        </div>
        <div class="panel" style="flex:1">
          <div class="panel__body panel__body--no-pad" id="screener-results" style="overflow:auto"></div>
        </div>
      </div>`;
    applyFilters();
    setupFilterEvents();
  }

  function applyFilters() {
    const sector = document.getElementById('scr-sector')?.value || 'All';
    const exchange = document.getElementById('scr-exchange')?.value || 'All';
    const minMcap = parseFloat(document.getElementById('scr-mcap')?.value) || 0;
    const maxPe = parseFloat(document.getElementById('scr-pe')?.value) || 999;
    const minDiv = parseFloat(document.getElementById('scr-div')?.value) || 0;
    const maxBeta = parseFloat(document.getElementById('scr-beta')?.value) || 99;
    const rsiMin = parseFloat(document.getElementById('scr-rsi-min')?.value) || 0;
    const rsiMax = parseFloat(document.getElementById('scr-rsi-max')?.value) || 100;
    const pos52w = document.getElementById('scr-52w')?.value || 'any';
    const minRoe = parseFloat(document.getElementById('scr-roe')?.value) || 0;
    const maxDe = parseFloat(document.getElementById('scr-de')?.value) || 999;
    const minMargin = parseFloat(document.getElementById('scr-margin')?.value) || 0;

    let stocks = Object.values(MarketData.stocks).map(s => {
      // Compute simulated RSI and fundamentals for screening
      const rsi = 30 + (s.changePct + 3) / 6 * 40 + MarketData.rand(-5, 5); // approx simulated RSI
      const roe = MarketData.rand(5, 45);
      const de = MarketData.rand(0.1, 2.5);
      const margin = MarketData.rand(5, 40);
      const pos52 = s.high52 !== s.low52 ? ((s.last - s.low52) / (s.high52 - s.low52)) * 100 : 50;
      return { ...s, rsi: Math.max(0, Math.min(100, rsi)), roe, de, margin, pos52 };
    });

    if (sector !== 'All') stocks = stocks.filter(s => s.sector === sector);
    if (exchange !== 'All') stocks = stocks.filter(s => s.exchange === exchange);
    if (minMcap > 0) stocks = stocks.filter(s => s.mcap >= minMcap);
    stocks = stocks.filter(s => s.pe <= maxPe);
    if (minDiv > 0) stocks = stocks.filter(s => s.dividend >= minDiv);
    stocks = stocks.filter(s => s.beta <= maxBeta);
    stocks = stocks.filter(s => s.rsi >= rsiMin && s.rsi <= rsiMax);
    if (minRoe > 0) stocks = stocks.filter(s => s.roe >= minRoe);
    if (maxDe < 999) stocks = stocks.filter(s => s.de <= maxDe);
    if (minMargin > 0) stocks = stocks.filter(s => s.margin >= minMargin);
    if (pos52w === 'near-high') stocks = stocks.filter(s => s.pos52 >= 90);
    else if (pos52w === 'near-low') stocks = stocks.filter(s => s.pos52 <= 10);
    else if (pos52w === 'upper-half') stocks = stocks.filter(s => s.pos52 >= 50);
    else if (pos52w === 'lower-half') stocks = stocks.filter(s => s.pos52 < 50);

    // Sort
    stocks.sort((a, b) => {
      let va = a[sortBy], vb = b[sortBy];
      if (typeof va === 'string') va = va.toLowerCase();
      if (typeof vb === 'string') vb = vb.toLowerCase();
      return sortDir === 'asc' ? (va > vb ? 1 : -1) : (va < vb ? 1 : -1);
    });

    const countEl = document.getElementById('scr-count');
    if (countEl) countEl.textContent = `${stocks.length} results`;

    renderResults(stocks);
  }

  function renderResults(stocks) {
    const el = document.getElementById('screener-results');
    if (!el) return;

    const cols = [
      { key: 'symbol', label: 'Ticker', w: '70px' },
      { key: 'name', label: 'Name', w: '160px' },
      { key: 'sector', label: 'Sector', w: '120px' },
      { key: 'last', label: 'Price', w: '80px' },
      { key: 'changePct', label: '%Chg', w: '70px' },
      { key: 'mcap', label: 'Mkt Cap', w: '80px' },
      { key: 'pe', label: 'P/E', w: '55px' },
      { key: 'dividend', label: 'Div%', w: '55px' },
      { key: 'beta', label: 'Beta', w: '55px' },
      { key: 'rsi', label: 'RSI', w: '55px' },
      { key: 'roe', label: 'ROE%', w: '55px' },
      { key: 'de', label: 'D/E', w: '55px' },
      { key: 'margin', label: 'Margin%', w: '65px' },
      { key: 'pos52', label: '52W%', w: '55px' },
      { key: 'sparkline', label: 'Trend', w: '70px' },
    ];

    let html = '<table class="data-table" style="font-size:10px"><thead><tr>';
    cols.forEach(col => {
      const isSorted = sortBy === col.key;
      const arrow = isSorted ? (sortDir === 'asc' ? ' ▲' : ' ▼') : '';
      const style = col.key !== 'sparkline' ? 'cursor:pointer' : '';
      html += `<th style="${style}" data-sort="${col.key}">${col.label}${arrow}</th>`;
    });
    html += '</tr></thead><tbody>';

    if (stocks.length === 0) {
      html += '<tr><td colspan="15" style="text-align:center;padding:20px;color:var(--text-tertiary)">No results match your filters</td></tr>';
    }

    stocks.forEach(s => {
      const cls = s.changePct >= 0 ? 'val-pos' : 'val-neg';
      const spark = ChartEngine.renderSparklineSVG(s.sparkline, 55, 14);
      const rsiColor = s.rsi > 70 ? 'val-neg' : s.rsi < 30 ? 'val-pos' : 'val-muted';
      const posW = s.pos52 >= 80 ? 'val-pos' : s.pos52 <= 20 ? 'val-neg' : 'val-muted';
      html += `<tr class="clickable-row" data-ticker="${s.symbol}" style="cursor:pointer">
        <td><strong style="color:var(--accent-cyan)">${s.symbol}</strong></td>
        <td>${s.name}</td><td class="val-muted">${s.sector}</td>
        <td class="val-bright">$${MarketData.fmt(s.last, 2)}</td>
        <td class="${cls}">${MarketData.fmtPct(s.changePct)}</td>
        <td class="val-muted">${MarketData.fmtB(s.mcap)}</td>
        <td>${MarketData.fmt(s.pe, 1)}</td>
        <td>${MarketData.fmt(s.dividend, 2)}%</td>
        <td>${MarketData.fmt(s.beta, 2)}</td>
        <td class="${rsiColor}">${MarketData.fmt(s.rsi, 0)}</td>
        <td>${MarketData.fmt(s.roe, 1)}%</td>
        <td>${MarketData.fmt(s.de, 2)}</td>
        <td>${MarketData.fmt(s.margin, 1)}%</td>
        <td class="${posW}">${MarketData.fmt(s.pos52, 0)}%</td>
        <td>${spark}</td>
      </tr>`;
    });
    html += '</tbody></table>';
    el.innerHTML = html;

    // Row click → navigate to equity
    el.querySelectorAll('.clickable-row').forEach(row => {
      row.addEventListener('click', () => App.navigate('equity', row.dataset.ticker));
    });

    // Column header click → sort
    el.querySelectorAll('th[data-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const key = th.dataset.sort;
        if (key === 'sparkline') return;
        if (sortBy === key) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
        else { sortBy = key; sortDir = 'desc'; }
        applyFilters();
      });
    });
  }

  function setupFilterEvents() {
    document.getElementById('scr-apply')?.addEventListener('click', applyFilters);
    document.getElementById('scr-reset')?.addEventListener('click', () => {
      const defaults = {
        'scr-sector': 'All', 'scr-exchange': 'All', 'scr-mcap': '0',
        'scr-pe': '100', 'scr-div': '0', 'scr-beta': '5',
        'scr-rsi-min': '0', 'scr-rsi-max': '100', 'scr-52w': 'any',
        'scr-roe': '0', 'scr-de': '999', 'scr-margin': '0',
      };
      for (const [id, val] of Object.entries(defaults)) {
        const el = document.getElementById(id);
        if (el) el.value = val;
      }
      sortBy = 'mcap'; sortDir = 'desc';
      applyFilters();
    });
    document.getElementById('scr-export')?.addEventListener('click', () => {
      const table = document.querySelector('#screener-results table');
      if (!table) return;
      let csv = '';
      table.querySelectorAll('tr').forEach(row => {
        const cells = [];
        row.querySelectorAll('th, td').forEach(cell => cells.push('"' + cell.textContent.trim() + '"'));
        csv += cells.join(',') + '\n';
      });
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'screener_results.csv'; a.click();
      URL.revokeObjectURL(url);
      if (typeof App !== 'undefined') App.toast('Exported to CSV', 'success');
    });
  }

  function update() { }
  return { render, update };
})();
