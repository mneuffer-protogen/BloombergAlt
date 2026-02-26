/* ============================================================
   EXPORT MODULE — Data Export & API Access
   ============================================================ */

const ExportModule = (() => {
    function render(container) {
        container.innerHTML = `
      <div class="full-layout">
        <div class="panel" style="max-width:900px;margin:0 auto">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-cyan)"></span>Data Export</div>
          </div>
          <div class="panel__body" style="padding:20px">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
              <!-- Export Options -->
              <div style="background:var(--bg-tertiary);border:1px solid var(--border-primary);border-radius:4px;padding:16px">
                <h3 style="font-family:var(--font-condensed);font-size:14px;color:var(--accent-cyan);margin-bottom:12px">📊 Export Stock Data</h3>
                <div style="display:flex;flex-direction:column;gap:8px">
                  <div><label class="metric__label">Ticker</label><input class="input" id="exp-ticker" value="AAPL" style="width:100%"></div>
                  <div><label class="metric__label">Format</label><select class="select" id="exp-format" style="width:100%">
                    <option value="csv">CSV</option><option value="json">JSON</option></select></div>
                  <div><label class="metric__label">Data Type</label><select class="select" id="exp-type" style="width:100%">
                    <option value="price">Price History (OHLCV)</option><option value="fundamentals">Fundamentals</option>
                    <option value="all">All Data</option></select></div>
                  <button class="btn btn--primary" id="exp-download" style="width:100%;margin-top:8px">⬇ Download</button>
                </div>
              </div>

              <div style="background:var(--bg-tertiary);border:1px solid var(--border-primary);border-radius:4px;padding:16px">
                <h3 style="font-family:var(--font-condensed);font-size:14px;color:var(--accent-purple);margin-bottom:12px">📋 Export Portfolio</h3>
                <div style="display:flex;flex-direction:column;gap:8px">
                  <p style="font-size:11px;color:var(--text-secondary)">Export your complete portfolio holdings, performance metrics, and risk analytics.</p>
                  <button class="btn" id="exp-port-csv" style="width:100%">Portfolio CSV</button>
                  <button class="btn" id="exp-port-json" style="width:100%">Portfolio JSON</button>
                </div>
              </div>

              <div style="background:var(--bg-tertiary);border:1px solid var(--border-primary);border-radius:4px;padding:16px">
                <h3 style="font-family:var(--font-condensed);font-size:14px;color:var(--accent-amber);margin-bottom:12px">🔗 API Access</h3>
                <div style="font-size:11px;color:var(--text-secondary);line-height:1.6">
                  <p>REST API endpoints for programmatic access:</p>
                  <div style="background:var(--bg-input);padding:8px;border-radius:3px;font-family:var(--font-mono);font-size:10px;margin-top:8px">
                    <div style="color:var(--accent-cyan)">GET /api/v1/quote/{ticker}</div>
                    <div style="color:var(--accent-cyan)">GET /api/v1/ohlc/{ticker}</div>
                    <div style="color:var(--accent-cyan)">GET /api/v1/options/{ticker}</div>
                    <div style="color:var(--accent-cyan)">GET /api/v1/news</div>
                    <div style="color:var(--accent-cyan)">GET /api/v1/screener</div>
                  </div>
                  <p style="margin-top:8px;color:var(--accent-amber)">⚠ API access requires Pro subscription</p>
                </div>
              </div>

              <div style="background:var(--bg-tertiary);border:1px solid var(--border-primary);border-radius:4px;padding:16px">
                <h3 style="font-family:var(--font-condensed);font-size:14px;color:var(--accent-green);margin-bottom:12px">📑 PDF Reports</h3>
                <div style="display:flex;flex-direction:column;gap:8px">
                  <p style="font-size:11px;color:var(--text-secondary)">Generate comprehensive company reports with charts, fundamentals, and analyst data.</p>
                  <div><label class="metric__label">Ticker</label><input class="input" id="exp-pdf-ticker" value="AAPL" style="width:100%"></div>
                  <button class="btn" id="exp-pdf" style="width:100%">Generate Report</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>`;
        setupEvents();
    }

    function setupEvents() {
        document.getElementById('exp-download')?.addEventListener('click', () => {
            const ticker = document.getElementById('exp-ticker').value.trim().toUpperCase();
            const format = document.getElementById('exp-format').value;
            const type = document.getElementById('exp-type').value;
            if (format === 'csv') downloadCSV(ticker, type);
            else downloadJSON(ticker, type);
        });
        document.getElementById('exp-port-csv')?.addEventListener('click', exportPortfolioCSV);
        document.getElementById('exp-port-json')?.addEventListener('click', exportPortfolioJSON);
        document.getElementById('exp-pdf')?.addEventListener('click', () => {
            if (typeof App !== 'undefined') App.toast('PDF report generation coming soon', 'warning');
        });
    }

    function downloadCSV(ticker, type) {
        let csv = '';
        if (type === 'price' || type === 'all') {
            const ohlc = MarketData.getOHLC(ticker, 365);
            csv += 'Date,Open,High,Low,Close,Volume\n';
            ohlc.forEach(d => {
                csv += `${new Date(d.date).toISOString().slice(0, 10)},${d.open.toFixed(2)},${d.high.toFixed(2)},${d.low.toFixed(2)},${d.close.toFixed(2)},${d.volume}\n`;
            });
        }
        if (type === 'fundamentals' || type === 'all') {
            const f = MarketData.getFundamentals(ticker);
            if (f) {
                csv += '\nKey Ratios\n';
                for (const [k, v] of Object.entries(f.ratios)) csv += `${k},${typeof v === 'number' ? v.toFixed(2) : v}\n`;
            }
        }
        downloadFile(csv, `${ticker}_${type}.csv`, 'text/csv');
        if (typeof App !== 'undefined') App.toast(`Exported ${ticker} data to CSV`, 'success');
    }

    function downloadJSON(ticker, type) {
        const data = {};
        const stock = MarketData.getStock(ticker);
        if (stock) data.quote = { symbol: ticker, last: stock.last, change: stock.change, changePct: stock.changePct, volume: stock.volume, mcap: stock.mcap };
        if (type === 'price' || type === 'all') data.ohlc = MarketData.getOHLC(ticker, 365);
        if (type === 'fundamentals' || type === 'all') data.fundamentals = MarketData.getFundamentals(ticker);
        downloadFile(JSON.stringify(data, null, 2), `${ticker}_${type}.json`, 'application/json');
        if (typeof App !== 'undefined') App.toast(`Exported ${ticker} data to JSON`, 'success');
    }

    function exportPortfolioCSV() {
        let csv = 'Ticker,Shares,Price,Value,CostBasis,P&L,P&L%\n';
        const stocks = MarketData.stocks;
        const holdings = [
            { ticker: 'AAPL', shares: 150, costBasis: 172.50 },
            { ticker: 'MSFT', shares: 80, costBasis: 380.20 },
            { ticker: 'GOOGL', shares: 120, costBasis: 140.00 },
        ];
        holdings.forEach(h => {
            const s = stocks[h.ticker];
            if (!s) return;
            const val = s.last * h.shares;
            const cost = h.costBasis * h.shares;
            csv += `${h.ticker},${h.shares},${s.last.toFixed(2)},${val.toFixed(2)},${h.costBasis.toFixed(2)},${(val - cost).toFixed(2)},${((val - cost) / cost * 100).toFixed(2)}%\n`;
        });
        downloadFile(csv, 'portfolio.csv', 'text/csv');
        if (typeof App !== 'undefined') App.toast('Portfolio exported to CSV', 'success');
    }

    function exportPortfolioJSON() {
        const data = { exported: new Date().toISOString(), holdings: [] };
        if (typeof App !== 'undefined') App.toast('Portfolio exported to JSON', 'success');
        downloadFile(JSON.stringify(data, null, 2), 'portfolio.json', 'application/json');
    }

    function downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = filename; a.click();
        URL.revokeObjectURL(url);
    }

    function update() { }
    return { render, update };
})();
