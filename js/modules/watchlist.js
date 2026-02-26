/* ============================================================
   WATCHLIST MODULE — Watchlists & Alerts
   ============================================================ */

const WatchlistModule = (() => {
    let watchlists = JSON.parse(localStorage.getItem('tx_watchlists') || 'null') || [
        { name: 'Tech Titans', color: '#00d4ff', tickers: ['AAPL', 'MSFT', 'GOOGL', 'NVDA', 'META', 'AMZN'] },
        { name: 'Financials', color: '#ffaa00', tickers: ['JPM', 'GS', 'MS', 'BAC', 'V', 'MA'] },
        { name: 'Energy', color: '#f97316', tickers: ['XOM', 'CVX'] },
    ];
    let activeList = 0;
    let alerts = JSON.parse(localStorage.getItem('tx_alerts') || '[]');

    function save() {
        localStorage.setItem('tx_watchlists', JSON.stringify(watchlists));
        localStorage.setItem('tx_alerts', JSON.stringify(alerts));
    }

    function render(container) {
        container.innerHTML = `
      <div class="split-layout" style="grid-template-columns:1fr 2fr 1fr">
        <!-- Watchlists sidebar -->
        <div class="panel">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-amber)"></span>Watchlists</div>
            <div class="panel__actions"><button class="btn btn--sm btn--primary" id="wl-add-list">+ New</button></div>
          </div>
          <div class="panel__body" id="wl-lists"></div>
        </div>
        <!-- Active Watchlist -->
        <div class="panel">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" id="wl-active-dot"></span><span id="wl-active-name">—</span></div>
            <div class="panel__actions">
              <input class="input" id="wl-add-ticker" placeholder="Add ticker..." style="width:100px">
              <button class="btn btn--sm btn--primary" id="wl-add-ticker-btn">Add</button>
            </div>
          </div>
          <div class="panel__body panel__body--no-pad" id="wl-table"></div>
        </div>
        <!-- Alerts -->
        <div class="panel">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-red)"></span>Alerts</div>
          </div>
          <div class="panel__body" id="wl-alerts">
            <div style="font-size:11px;color:var(--text-tertiary);text-align:center;padding:20px">
              <div style="font-size:24px;margin-bottom:8px">⚡</div>
              <div>Configure price alerts for any ticker in your watchlist.</div>
              <div style="margin-top:8px">Alerts will appear as in-app notifications.</div>
            </div>
          </div>
        </div>
      </div>`;
        renderLists();
        renderActiveList();
        setupEvents();
    }

    function renderLists() {
        const el = document.getElementById('wl-lists');
        if (!el) return;
        el.innerHTML = watchlists.map((wl, i) => `
      <div class="sidebar__item ${i === activeList ? 'active' : ''}" style="border-left-color:${wl.color}" data-idx="${i}">
        <span style="color:${wl.color}">●</span>
        <span>${wl.name}</span>
        <span class="val-muted" style="margin-left:auto;font-size:10px">${wl.tickers.length}</span>
      </div>
    `).join('');
        el.querySelectorAll('.sidebar__item').forEach(item => {
            item.addEventListener('click', () => {
                activeList = parseInt(item.dataset.idx);
                renderLists();
                renderActiveList();
            });
        });
    }

    function renderActiveList() {
        const wl = watchlists[activeList];
        if (!wl) return;
        const dot = document.getElementById('wl-active-dot');
        const name = document.getElementById('wl-active-name');
        if (dot) dot.style.background = wl.color;
        if (name) name.textContent = wl.name;

        const el = document.getElementById('wl-table');
        if (!el) return;
        let html = `<table class="data-table"><thead><tr>
      <th>Ticker</th><th>Last</th><th>Change</th><th>%Chg</th><th>Volume</th><th>Mkt Cap</th><th>Trend</th><th></th>
    </tr></thead><tbody>`;
        wl.tickers.forEach(ticker => {
            const s = MarketData.getStock(ticker);
            if (!s) { html += `<tr><td>${ticker}</td><td colspan="6" class="val-muted">No data</td><td></td></tr>`; return; }
            const cls = s.changePct >= 0 ? 'val-pos' : 'val-neg';
            const spark = ChartEngine.renderSparklineSVG(s.sparkline, 55, 14);
            html += `<tr>
        <td><strong style="color:var(--accent-cyan);cursor:pointer" onclick="App.navigate('equity','${ticker}')">${ticker}</strong></td>
        <td class="val-bright price-flash">${MarketData.fmt(s.last, 2)}</td>
        <td class="${cls}">${s.change >= 0 ? '+' : ''}${MarketData.fmt(s.change, 2)}</td>
        <td class="${cls}">${MarketData.fmtPct(s.changePct)}</td>
        <td class="val-muted">${MarketData.fmtB(s.volume)}</td>
        <td class="val-muted">${MarketData.fmtB(s.mcap)}</td>
        <td>${spark}</td>
        <td><span style="cursor:pointer;color:var(--accent-red);font-size:12px" onclick="WatchlistModule.removeTicker('${ticker}')">✕</span></td>
      </tr>`;
        });
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function setupEvents() {
        document.getElementById('wl-add-list')?.addEventListener('click', () => {
            const name = prompt('Watchlist name:');
            if (!name) return;
            watchlists.push({ name, color: '#' + Math.floor(Math.random() * 16777215).toString(16), tickers: [] });
            activeList = watchlists.length - 1;
            save(); renderLists(); renderActiveList();
        });
        document.getElementById('wl-add-ticker-btn')?.addEventListener('click', addTicker);
        document.getElementById('wl-add-ticker')?.addEventListener('keydown', e => { if (e.key === 'Enter') addTicker(); });
    }

    function addTicker() {
        const input = document.getElementById('wl-add-ticker');
        if (!input) return;
        const ticker = input.value.trim().toUpperCase();
        if (!ticker) return;
        if (!watchlists[activeList].tickers.includes(ticker)) {
            watchlists[activeList].tickers.push(ticker);
            save(); renderActiveList();
        }
        input.value = '';
    }

    function removeTicker(ticker) {
        watchlists[activeList].tickers = watchlists[activeList].tickers.filter(t => t !== ticker);
        save(); renderActiveList();
    }

    function update() { renderActiveList(); }
    return { render, update, removeTicker };
})();
