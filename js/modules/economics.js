/* ============================================================
   ECONOMICS MODULE — Economic Data & Macro
   ============================================================ */

const EconomicsModule = (() => {
    function render(container) {
        container.innerHTML = `
      <div class="split-layout" style="grid-template-columns:2fr 1fr">
        <div style="display:flex;flex-direction:column;gap:2px">
          <div class="panel" style="flex:1">
            <div class="panel__header">
              <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-amber)"></span>Economic Calendar</div>
              <div class="panel__actions">
                <div class="btn-group">
                  <button class="btn btn--sm btn--active">All</button>
                  <button class="btn btn--sm">High</button>
                  <button class="btn btn--sm">US</button>
                  <button class="btn btn--sm">EU</button>
                </div>
              </div>
            </div>
            <div class="panel__body panel__body--no-pad" id="econ-calendar"></div>
          </div>
          <div class="panel">
            <div class="panel__header"><div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-cyan)"></span>US Macro Dashboard</div></div>
            <div class="panel__body" id="econ-macro"></div>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:2px">
          <div class="panel">
            <div class="panel__header"><div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-blue)"></span>Fed Funds Rate</div></div>
            <div class="panel__body" id="econ-fed"></div>
          </div>
          <div class="panel">
            <div class="panel__header"><div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-purple)"></span>Rate Probabilities</div></div>
            <div class="panel__body" id="econ-rate-prob"></div>
          </div>
          <div class="panel" style="flex:1">
            <div class="panel__header"><div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-green)"></span>Global PMI</div></div>
            <div class="panel__body panel__body--no-pad" id="econ-pmi"></div>
          </div>
        </div>
      </div>`;
        renderCalendar();
        renderMacro();
        renderFed();
        renderRateProb();
        renderPMI();
    }

    function renderCalendar() {
        const el = document.getElementById('econ-calendar');
        if (!el) return;
        const events = MarketData.econEvents;
        let html = `<table class="data-table"><thead><tr><th>Time</th><th>Event</th><th>Country</th><th>Impact</th><th>Actual</th><th>Forecast</th><th>Previous</th><th>Surprise</th></tr></thead><tbody>`;
        events.forEach(e => {
            const impColor = e.importance === 'high' ? 'var(--accent-red)' : e.importance === 'medium' ? 'var(--accent-amber)' : 'var(--text-tertiary)';
            const dots = e.importance === 'high' ? '●●●' : e.importance === 'medium' ? '●●○' : '●○○';
            const surprise = e.actual && e.forecast ? (parseFloat(e.actual) > parseFloat(e.forecast) ? '▲ Beat' : '▼ Miss') : '—';
            const surpriseClass = surprise.includes('Beat') ? 'val-pos' : surprise.includes('Miss') ? 'val-neg' : 'val-muted';
            html += `<tr><td class="val-muted">${e.time}</td><td><strong>${e.event}</strong></td><td class="val-muted">${e.country}</td>
        <td style="color:${impColor}">${dots}</td><td class="${e.actual ? 'val-bright' : 'val-muted'}">${e.actual || '—'}</td>
        <td class="val-muted">${e.forecast}</td><td class="val-muted">${e.previous}</td><td class="${surpriseClass}">${surprise}</td></tr>`;
        });
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function renderMacro() {
        const el = document.getElementById('econ-macro');
        if (!el) return;
        const indicators = [
            { name: 'GDP Growth (Q/Q)', value: '3.3%', prev: '4.9%', trend: 'down' },
            { name: 'CPI (Y/Y)', value: '3.1%', prev: '3.4%', trend: 'down' },
            { name: 'Core CPI (Y/Y)', value: '3.9%', prev: '4.0%', trend: 'down' },
            { name: 'Unemployment', value: '3.7%', prev: '3.7%', trend: 'flat' },
            { name: 'Non-Farm Payrolls', value: '353K', prev: '333K', trend: 'up' },
            { name: 'Retail Sales (M/M)', value: '-0.8%', prev: '0.4%', trend: 'down' },
            { name: 'ISM Manufacturing', value: '49.1', prev: '47.4', trend: 'up' },
            { name: 'Consumer Confidence', value: '114.8', prev: '108.0', trend: 'up' },
        ];
        let html = '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">';
        indicators.forEach(i => {
            const arrow = i.trend === 'up' ? '▲' : i.trend === 'down' ? '▼' : '—';
            const color = i.trend === 'up' ? 'var(--accent-green)' : i.trend === 'down' ? 'var(--accent-red)' : 'var(--text-tertiary)';
            html += `<div style="background:var(--bg-tertiary);padding:8px;border-radius:3px;border:1px solid var(--border-primary)">
        <div style="font-family:var(--font-condensed);font-size:10px;color:var(--text-tertiary);text-transform:uppercase">${i.name}</div>
        <div style="font-family:var(--font-mono);font-size:15px;font-weight:600;color:var(--text-bright)">${i.value}</div>
        <div style="font-family:var(--font-mono);font-size:10px;color:${color}">${arrow} prev: ${i.prev}</div>
      </div>`;
        });
        html += '</div>';
        el.innerHTML = html;
    }

    function renderFed() {
        const el = document.getElementById('econ-fed');
        if (!el) return;
        el.innerHTML = `
      <div style="font-family:var(--font-mono);font-size:11px">
        <div style="text-align:center;margin-bottom:12px">
          <div style="font-size:28px;font-weight:700;color:var(--accent-cyan)">5.25 — 5.50%</div>
          <div class="val-muted">Current Fed Funds Target Rate</div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:10px">
          <div><span class="val-muted">Next FOMC:</span> <span class="val-bright">Mar 20, 2024</span></div>
          <div><span class="val-muted">Last Action:</span> <span class="val-bright">Hold (Jan 2024)</span></div>
          <div><span class="val-muted">Balance Sheet:</span> <span class="val-bright">$7.67T</span></div>
          <div><span class="val-muted">QT Pace:</span> <span class="val-bright">$95B/mo</span></div>
        </div>
      </div>`;
    }

    function renderRateProb() {
        const el = document.getElementById('econ-rate-prob');
        if (!el) return;
        const meetings = [
            { date: 'Mar 2024', hold: 89, cut25: 8, cut50: 3 },
            { date: 'May 2024', hold: 52, cut25: 38, cut50: 10 },
            { date: 'Jun 2024', hold: 28, cut25: 48, cut50: 24 },
            { date: 'Jul 2024', hold: 15, cut25: 42, cut50: 43 },
        ];
        let html = '<div style="font-family:var(--font-mono);font-size:10px">';
        meetings.forEach(m => {
            html += `<div style="margin-bottom:8px">
        <div style="display:flex;justify-content:space-between;margin-bottom:2px"><strong>${m.date}</strong></div>
        <div style="display:flex;height:10px;border-radius:2px;overflow:hidden;gap:1px">
          <div style="flex:${m.hold};background:var(--text-tertiary)" title="Hold ${m.hold}%"></div>
          <div style="flex:${m.cut25};background:var(--accent-green)" title="Cut 25bp ${m.cut25}%"></div>
          <div style="flex:${m.cut50};background:#00c853" title="Cut 50bp ${m.cut50}%"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:9px;color:var(--text-tertiary);margin-top:1px">
          <span>Hold ${m.hold}%</span><span style="color:var(--accent-green)">-25bp ${m.cut25}%</span><span style="color:#00c853">-50bp ${m.cut50}%</span>
        </div>
      </div>`;
        });
        html += '</div>';
        el.innerHTML = html;
    }

    function renderPMI() {
        const el = document.getElementById('econ-pmi');
        if (!el) return;
        const countries = [
            { name: 'United States', mfg: 49.1, svc: 52.5 }, { name: 'Eurozone', mfg: 46.6, svc: 48.4 },
            { name: 'United Kingdom', mfg: 47.0, svc: 54.3 }, { name: 'China', mfg: 49.2, svc: 52.7 },
            { name: 'Japan', mfg: 48.0, svc: 53.8 }, { name: 'Germany', mfg: 42.3, svc: 47.7 },
            { name: 'India', mfg: 56.5, svc: 61.8 }, { name: 'Brazil', mfg: 52.8, svc: 53.1 },
        ];
        let html = `<table class="data-table"><thead><tr><th>Country</th><th>Mfg PMI</th><th>Svc PMI</th></tr></thead><tbody>`;
        countries.forEach(c => {
            const mfgCls = c.mfg >= 50 ? 'val-pos' : 'val-neg';
            const svcCls = c.svc >= 50 ? 'val-pos' : 'val-neg';
            html += `<tr><td><strong>${c.name}</strong></td><td class="${mfgCls}">${c.mfg}</td><td class="${svcCls}">${c.svc}</td></tr>`;
        });
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function update() { }
    return { render, update };
})();
