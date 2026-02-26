/* ============================================================
   FIXED INCOME MODULE — Bonds & Yield Curves
   ============================================================ */

const FixedIncomeModule = (() => {
    function render(container) {
        const bonds = MarketData.bonds;
        container.innerHTML = `
      <div class="split-layout">
        <!-- Yield Curve -->
        <div class="panel">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-blue)"></span>US Treasury Yield Curve</div>
          </div>
          <div class="panel__body panel__body--no-pad" id="yield-curve-chart" style="min-height:350px"></div>
        </div>
        <!-- Bond Table + Calculator -->
        <div style="display:flex;flex-direction:column;gap:2px">
          <div class="panel" style="flex:1">
            <div class="panel__header">
              <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-blue)"></span>Treasury Yields</div>
            </div>
            <div class="panel__body panel__body--no-pad" id="bond-table"></div>
          </div>
          <div class="panel">
            <div class="panel__header">
              <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-amber)"></span>Bond Calculator</div>
            </div>
            <div class="panel__body" id="bond-calc">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:11px">
                <div><label class="metric__label">Face Value ($)</label><input class="input" id="bc-face" value="1000" style="width:100%"></div>
                <div><label class="metric__label">Coupon Rate (%)</label><input class="input" id="bc-coupon" value="4.5" style="width:100%"></div>
                <div><label class="metric__label">Yield to Maturity (%)</label><input class="input" id="bc-ytm" value="4.0" style="width:100%"></div>
                <div><label class="metric__label">Years to Maturity</label><input class="input" id="bc-years" value="10" style="width:100%"></div>
                <div style="grid-column:span 2"><button class="btn btn--primary" id="bc-calculate" style="width:100%">Calculate Price</button></div>
                <div style="grid-column:span 2;text-align:center;font-family:var(--font-mono);font-size:16px;color:var(--accent-cyan)" id="bc-result">—</div>
              </div>
            </div>
          </div>
          <div class="panel">
            <div class="panel__header">
              <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-purple)"></span>Central Bank Rates</div>
            </div>
            <div class="panel__body panel__body--no-pad" id="cb-rates"></div>
          </div>
        </div>
      </div>`;

        renderBondTable();
        renderYieldCurve();
        renderCBRates();
        setupCalc();
    }

    function renderBondTable() {
        const el = document.getElementById('bond-table');
        if (!el) return;
        const bonds = MarketData.bonds;
        let html = `<table class="data-table"><thead><tr><th>Bond</th><th>Yield</th><th>Change</th><th>Trend</th></tr></thead><tbody>`;
        for (const name in bonds) {
            const d = bonds[name];
            const cls = d.change >= 0 ? 'val-neg' : 'val-pos';
            const spark = ChartEngine.renderSparklineSVG(d.sparkline, 60, 16, '#3b82f6');
            html += `<tr><td><strong>${d.name}</strong></td><td class="val-bright">${MarketData.fmt(d.last, 3)}%</td>
        <td class="${cls}">${d.change >= 0 ? '+' : ''}${MarketData.fmt(d.change, 3)}</td><td>${spark}</td></tr>`;
        }
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function renderYieldCurve() {
        const el = document.getElementById('yield-curve-chart');
        if (!el) return;
        const maturities = [
            { label: '3M', key: 'US 3M' }, { label: '1Y', key: 'US 1Y' },
            { label: '2Y', key: 'US 2Y' }, { label: '5Y', key: 'US 5Y' },
            { label: '7Y', key: 'US 7Y' }, { label: '10Y', key: 'US 10Y' },
            { label: '30Y', key: 'US 30Y' },
        ];
        const bonds = MarketData.bonds;
        const data = maturities.map(m => ({ label: m.label, value: bonds[m.key] ? bonds[m.key].last : 0 }));

        // Draw with Canvas
        const canvas = document.createElement('canvas');
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        el.appendChild(canvas);
        const ro = new ResizeObserver(() => drawYieldCurve(canvas, data));
        ro.observe(el);
        setTimeout(() => drawYieldCurve(canvas, data), 50);
    }

    function drawYieldCurve(canvas, data) {
        const rect = canvas.parentElement.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        const w = rect.width, h = rect.height;
        const pad = { top: 30, right: 30, bottom: 35, left: 50 };

        ctx.fillStyle = '#111520';
        ctx.fillRect(0, 0, w, h);

        const values = data.map(d => d.value);
        const min = Math.min(...values) - 0.3;
        const max = Math.max(...values) + 0.3;
        const range = max - min || 1;
        const chartW = w - pad.left - pad.right;
        const chartH = h - pad.top - pad.bottom;

        // Grid
        ctx.strokeStyle = '#1e2330';
        ctx.lineWidth = 0.5;
        for (let i = 0; i <= 5; i++) {
            const y = pad.top + (i / 5) * chartH;
            ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
            ctx.fillStyle = '#5a6178';
            ctx.font = '10px JetBrains Mono';
            ctx.textAlign = 'right';
            ctx.fillText(MarketData.fmt(max - (i / 5) * range, 2) + '%', pad.left - 5, y + 3);
        }

        // Line
        const xStep = chartW / (data.length - 1);
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        data.forEach((d, i) => {
            const x = pad.left + i * xStep;
            const y = pad.top + (1 - (d.value - min) / range) * chartH;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // Area
        const lastX = pad.left + (data.length - 1) * xStep;
        ctx.lineTo(lastX, pad.top + chartH);
        ctx.lineTo(pad.left, pad.top + chartH);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + chartH);
        grad.addColorStop(0, 'rgba(59,130,246,0.2)');
        grad.addColorStop(1, 'rgba(59,130,246,0)');
        ctx.fillStyle = grad;
        ctx.fill();

        // Dots + Labels
        data.forEach((d, i) => {
            const x = pad.left + i * xStep;
            const y = pad.top + (1 - (d.value - min) / range) * chartH;
            ctx.fillStyle = '#3b82f6';
            ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#e8eaed';
            ctx.font = '10px JetBrains Mono';
            ctx.textAlign = 'center';
            ctx.fillText(d.value.toFixed(2) + '%', x, y - 10);
            // X label
            ctx.fillStyle = '#5a6178';
            ctx.fillText(d.label, x, h - pad.bottom + 18);
        });

        // Title
        ctx.fillStyle = '#8b92a5';
        ctx.font = '11px DM Sans';
        ctx.textAlign = 'left';
        ctx.fillText('Current Yield Curve', pad.left, 18);
    }

    function renderCBRates() {
        const el = document.getElementById('cb-rates');
        if (!el) return;
        const rates = [
            { bank: 'Federal Reserve', rate: '5.25-5.50%', next: 'Mar 20, 2024', last: 'Jul 2023 (+25bp)' },
            { bank: 'ECB', rate: '4.50%', next: 'Mar 7, 2024', last: 'Sep 2023 (+25bp)' },
            { bank: 'Bank of England', rate: '5.25%', next: 'Mar 21, 2024', last: 'Aug 2023 (+25bp)' },
            { bank: 'Bank of Japan', rate: '-0.10%', next: 'Mar 19, 2024', last: 'Jan 2016 (-20bp)' },
            { bank: 'PBoC', rate: '3.45%', next: 'Mar 20, 2024', last: 'Aug 2023 (-10bp)' },
            { bank: 'RBA', rate: '4.35%', next: 'Mar 19, 2024', last: 'Nov 2023 (+25bp)' },
            { bank: 'Bank of Canada', rate: '5.00%', next: 'Mar 6, 2024', last: 'Jul 2023 (+25bp)' },
            { bank: 'SNB', rate: '1.75%', next: 'Mar 21, 2024', last: 'Jun 2023 (+25bp)' },
        ];
        let html = `<table class="data-table"><thead><tr><th>Central Bank</th><th>Rate</th><th>Next Meeting</th><th>Last Change</th></tr></thead><tbody>`;
        rates.forEach(r => {
            html += `<tr><td><strong>${r.bank}</strong></td><td class="val-bright">${r.rate}</td><td class="val-muted">${r.next}</td><td class="val-muted">${r.last}</td></tr>`;
        });
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function setupCalc() {
        const btn = document.getElementById('bc-calculate');
        if (!btn) return;
        btn.addEventListener('click', () => {
            const face = parseFloat(document.getElementById('bc-face').value) || 1000;
            const coupon = parseFloat(document.getElementById('bc-coupon').value) / 100 || 0;
            const ytm = parseFloat(document.getElementById('bc-ytm').value) / 100 || 0;
            const years = parseInt(document.getElementById('bc-years').value) || 10;
            const c = face * coupon;
            let price = 0;
            for (let t = 1; t <= years; t++) price += c / Math.pow(1 + ytm, t);
            price += face / Math.pow(1 + ytm, years);
            document.getElementById('bc-result').textContent = `Price: $${MarketData.fmt(price, 2)}`;
        });
    }

    function update() { renderBondTable(); }
    return { render, update };
})();
