/* ============================================================
   CHART ENGINE — Canvas-based Charting Library
   Supports: Candlestick, OHLC, Line, Area + Bollinger, RSI, MACD
   ============================================================ */

const ChartEngine = (() => {
    const DPR = window.devicePixelRatio || 1;

    function createChart(container, options = {}) {
        const canvas = document.createElement('canvas');
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        container.appendChild(canvas);

        const state = {
            canvas, ctx: canvas.getContext('2d'),
            data: options.data || [],
            type: options.type || 'candlestick',
            overlays: options.overlays || [],
            indicators: options.indicators || [], // [{type:'rsi'}, {type:'macd'}, {type:'bbands'}]
            colors: {
                bg: '#111520', grid: '#1e2330', text: '#5a6178',
                up: '#00ff88', down: '#ff3b5c', line: '#00d4ff',
                volume: 'rgba(0,212,255,0.15)', volumeUp: 'rgba(0,255,136,0.2)',
                volumeDown: 'rgba(255,59,92,0.2)',
                crosshair: 'rgba(255,255,255,0.15)',
                ...options.colors,
            },
            padding: { top: 20, right: 70, bottom: 30, left: 10 },
            volumeHeight: 0.15,
            showVolume: options.showVolume !== false,
            showCrosshair: options.showCrosshair !== false,
            showGrid: options.showGrid !== false,
            mouseX: -1, mouseY: -1,
            hoveredIdx: -1,
            panOffset: 0,
            visibleBars: options.visibleBars || 120,
        };

        function resize() {
            const rect = container.getBoundingClientRect();
            canvas.width = rect.width * DPR;
            canvas.height = rect.height * DPR;
            state.ctx.scale(DPR, DPR);
            state.width = rect.width;
            state.height = rect.height;
            draw();
        }

        function setData(data) { state.data = data; draw(); }
        function setType(type) { state.type = type; draw(); }
        function setOverlays(overlays) { state.overlays = overlays; draw(); }
        function setIndicators(indicators) { state.indicators = indicators; draw(); }

        function getVisibleData() {
            const d = state.data;
            if (!d.length) return [];
            const end = d.length - state.panOffset;
            const start = Math.max(0, end - state.visibleBars);
            return d.slice(start, end);
        }

        // ========== INDICATOR CALCULATIONS ========== //
        function calcSMA(data, period) {
            const out = [];
            for (let i = 0; i < data.length; i++) {
                if (i < period - 1) { out.push(null); continue; }
                let sum = 0;
                for (let j = i - period + 1; j <= i; j++) sum += data[j].close;
                out.push(sum / period);
            }
            return out;
        }
        function calcEMA(data, period) {
            const out = [];
            const k = 2 / (period + 1);
            for (let i = 0; i < data.length; i++) {
                if (i < period - 1) { out.push(null); continue; }
                if (i === period - 1) {
                    let sum = 0;
                    for (let j = 0; j < period; j++) sum += data[j].close;
                    out.push(sum / period);
                } else {
                    out.push(data[i].close * k + out[i - 1] * (1 - k));
                }
            }
            return out;
        }
        function calcBBands(data, period = 20, mult = 2) {
            const sma = calcSMA(data, period);
            const upper = [], lower = [], mid = sma;
            for (let i = 0; i < data.length; i++) {
                if (sma[i] === null) { upper.push(null); lower.push(null); continue; }
                let variance = 0;
                for (let j = i - period + 1; j <= i; j++) {
                    variance += Math.pow(data[j].close - sma[i], 2);
                }
                const std = Math.sqrt(variance / period);
                upper.push(sma[i] + mult * std);
                lower.push(sma[i] - mult * std);
            }
            return { upper, mid, lower };
        }
        function calcRSI(data, period = 14) {
            const out = [];
            for (let i = 0; i < data.length; i++) {
                if (i < period) { out.push(null); continue; }
                let avgGain = 0, avgLoss = 0;
                for (let j = i - period + 1; j <= i; j++) {
                    const change = data[j].close - data[j - 1].close;
                    if (change > 0) avgGain += change;
                    else avgLoss -= change;
                }
                avgGain /= period; avgLoss /= period;
                const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
                out.push(100 - 100 / (1 + rs));
            }
            return out;
        }
        function calcMACD(data, fast = 12, slow = 26, signal = 9) {
            const emaFast = calcEMA(data, fast);
            const emaSlow = calcEMA(data, slow);
            const macdLine = [];
            for (let i = 0; i < data.length; i++) {
                if (emaFast[i] === null || emaSlow[i] === null) { macdLine.push(null); continue; }
                macdLine.push(emaFast[i] - emaSlow[i]);
            }
            // Signal line = EMA of MACD line
            const signalLine = [];
            const k = 2 / (signal + 1);
            let firstValid = -1;
            for (let i = 0; i < macdLine.length; i++) {
                if (macdLine[i] === null) { signalLine.push(null); continue; }
                if (firstValid < 0) { firstValid = i; signalLine.push(macdLine[i]); continue; }
                const count = i - firstValid;
                if (count < signal) {
                    // Simple average for warmup
                    let sum = 0, c = 0;
                    for (let j = firstValid; j <= i; j++) { if (macdLine[j] !== null) { sum += macdLine[j]; c++; } }
                    signalLine.push(sum / c);
                } else {
                    signalLine.push(macdLine[i] * k + signalLine[i - 1] * (1 - k));
                }
            }
            const histogram = [];
            for (let i = 0; i < macdLine.length; i++) {
                if (macdLine[i] === null || signalLine[i] === null) { histogram.push(null); continue; }
                histogram.push(macdLine[i] - signalLine[i]);
            }
            return { macdLine, signalLine, histogram };
        }

        // ========== DRAWING ========== //
        function draw() {
            const { ctx, width, height, colors, padding } = state;
            if (!width || !height) return;
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = colors.bg;
            ctx.fillRect(0, 0, width, height);

            const vd = getVisibleData();
            if (!vd.length) return;

            // Determine sub-panel layout
            const activeIndicators = state.indicators.filter(ind => ind.type === 'rsi' || ind.type === 'macd');
            const subPanelCount = activeIndicators.length;
            const SUB_PANEL_H = 60;
            const totalSubH = subPanelCount * SUB_PANEL_H;

            const totalH = height - padding.top - padding.bottom;
            const volH = state.showVolume ? Math.min(totalH * state.volumeHeight, 50) : 0;
            const priceH = totalH - volH - totalSubH;
            const chartW = width - padding.left - padding.right;

            // Price range
            let minP = Infinity, maxP = -Infinity, maxV = 0;
            vd.forEach(d => {
                const hi = d.high || d.close || d.value || 0;
                const lo = d.low || d.close || d.value || 0;
                if (hi > maxP) maxP = hi;
                if (lo < minP) minP = lo;
                if (d.volume && d.volume > maxV) maxV = d.volume;
            });

            // Expand range for Bollinger Bands
            const hasBB = state.indicators.some(ind => ind.type === 'bbands');
            if (hasBB) {
                const bb = calcBBands(state.data);
                const startIdx = Math.max(0, state.data.length - state.panOffset - state.visibleBars);
                const visU = bb.upper.slice(startIdx, startIdx + vd.length);
                const visL = bb.lower.slice(startIdx, startIdx + vd.length);
                visU.forEach(v => { if (v !== null && v > maxP) maxP = v; });
                visL.forEach(v => { if (v !== null && v < minP) minP = v; });
            }

            const pRange = maxP - minP || 1;
            const pPad = pRange * 0.05;
            minP -= pPad; maxP += pPad;
            const finalRange = maxP - minP;

            const barW = chartW / vd.length;
            const candleW = Math.max(1, barW * 0.7);

            const xForIdx = i => padding.left + i * barW + barW / 2;
            const yForPrice = p => padding.top + (1 - (p - minP) / finalRange) * priceH;
            const yForVol = v => padding.top + priceH + volH - (v / (maxV || 1)) * volH;

            // ---- Grid ---- //
            if (state.showGrid) {
                ctx.strokeStyle = colors.grid;
                ctx.lineWidth = 0.5;
                const priceSteps = 6;
                for (let i = 0; i <= priceSteps; i++) {
                    const y = padding.top + (i / priceSteps) * priceH;
                    ctx.beginPath();
                    ctx.moveTo(padding.left, y);
                    ctx.lineTo(width - padding.right, y);
                    ctx.stroke();
                    const price = maxP - (i / priceSteps) * finalRange;
                    ctx.fillStyle = colors.text;
                    ctx.font = '10px JetBrains Mono, monospace';
                    ctx.textAlign = 'left';
                    ctx.fillText(MarketData.fmt(price, price > 1000 ? 0 : 2), width - padding.right + 5, y + 3);
                }
            }

            // ---- Volume ---- //
            if (state.showVolume && maxV > 0) {
                vd.forEach((d, i) => {
                    const x = xForIdx(i);
                    const vH = (d.volume / maxV) * volH;
                    const isUp = d.close >= d.open;
                    ctx.fillStyle = isUp ? colors.volumeUp : colors.volumeDown;
                    ctx.fillRect(x - candleW / 2, padding.top + priceH + volH - vH, candleW, vH);
                });
            }

            // ---- Price Data ---- //
            if (state.type === 'candlestick' || state.type === 'ohlc') {
                vd.forEach((d, i) => {
                    const x = xForIdx(i);
                    const isUp = d.close >= d.open;
                    const color = isUp ? colors.up : colors.down;
                    ctx.strokeStyle = color;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(x, yForPrice(d.high));
                    ctx.lineTo(x, yForPrice(d.low));
                    ctx.stroke();
                    if (state.type === 'candlestick') {
                        const bodyTop = yForPrice(Math.max(d.open, d.close));
                        const bodyBot = yForPrice(Math.min(d.open, d.close));
                        const bodyH = Math.max(1, bodyBot - bodyTop);
                        if (isUp) {
                            ctx.strokeStyle = color;
                            ctx.lineWidth = 1;
                            ctx.strokeRect(x - candleW / 2, bodyTop, candleW, bodyH);
                        } else {
                            ctx.fillStyle = color;
                            ctx.fillRect(x - candleW / 2, bodyTop, candleW, bodyH);
                        }
                    } else {
                        ctx.strokeStyle = color;
                        ctx.lineWidth = 1.5;
                        ctx.beginPath();
                        ctx.moveTo(x - candleW / 2, yForPrice(d.open));
                        ctx.lineTo(x, yForPrice(d.open));
                        ctx.stroke();
                        ctx.beginPath();
                        ctx.moveTo(x, yForPrice(d.close));
                        ctx.lineTo(x + candleW / 2, yForPrice(d.close));
                        ctx.stroke();
                    }
                });
            } else if (state.type === 'line' || state.type === 'area') {
                ctx.strokeStyle = colors.line;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                vd.forEach((d, i) => {
                    const x = xForIdx(i);
                    const y = yForPrice(d.close || d.value || 0);
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                });
                ctx.stroke();
                if (state.type === 'area') {
                    const lastX = xForIdx(vd.length - 1);
                    const firstX = xForIdx(0);
                    ctx.lineTo(lastX, padding.top + priceH);
                    ctx.lineTo(firstX, padding.top + priceH);
                    ctx.closePath();
                    const grad = ctx.createLinearGradient(0, padding.top, 0, padding.top + priceH);
                    grad.addColorStop(0, 'rgba(0,212,255,0.15)');
                    grad.addColorStop(1, 'rgba(0,212,255,0.01)');
                    ctx.fillStyle = grad;
                    ctx.fill();
                }
            }

            // ---- Overlays (SMA, EMA) on Price Area ---- //
            const allData = state.data;
            const startIdx = Math.max(0, allData.length - state.panOffset - state.visibleBars);

            state.overlays.forEach(ov => {
                if (ov.type === 'sma' || ov.type === 'ema') {
                    const vals = ov.type === 'sma' ? calcSMA(allData, ov.period || 20) : calcEMA(allData, ov.period || 20);
                    const visibleVals = vals.slice(startIdx, startIdx + vd.length);
                    ctx.strokeStyle = ov.color || '#ffaa00';
                    ctx.lineWidth = 1;
                    ctx.setLineDash(ov.dash || []);
                    ctx.beginPath();
                    let started = false;
                    visibleVals.forEach((v, i) => {
                        if (v === null) return;
                        const x = xForIdx(i);
                        const y = yForPrice(v);
                        if (!started) { ctx.moveTo(x, y); started = true; }
                        else ctx.lineTo(x, y);
                    });
                    ctx.stroke();
                    ctx.setLineDash([]);
                }
            });

            // ---- Bollinger Bands ---- //
            if (hasBB) {
                const bb = calcBBands(allData);
                const visU = bb.upper.slice(startIdx, startIdx + vd.length);
                const visM = bb.mid.slice(startIdx, startIdx + vd.length);
                const visL = bb.lower.slice(startIdx, startIdx + vd.length);
                // Shaded area
                ctx.fillStyle = 'rgba(100,120,200,0.06)';
                ctx.beginPath();
                let startedU = false;
                visU.forEach((v, i) => {
                    if (v === null) return;
                    const x = xForIdx(i);
                    if (!startedU) { ctx.moveTo(x, yForPrice(v)); startedU = true; }
                    else ctx.lineTo(x, yForPrice(v));
                });
                for (let i = visL.length - 1; i >= 0; i--) {
                    if (visL[i] !== null) ctx.lineTo(xForIdx(i), yForPrice(visL[i]));
                }
                ctx.closePath();
                ctx.fill();
                // Upper line
                ctx.strokeStyle = 'rgba(100,140,255,0.5)';
                ctx.lineWidth = 1;
                ctx.setLineDash([4, 2]);
                ctx.beginPath();
                let s1 = false;
                visU.forEach((v, i) => {
                    if (v === null) return;
                    const x = xForIdx(i);
                    if (!s1) { ctx.moveTo(x, yForPrice(v)); s1 = true; }
                    else ctx.lineTo(x, yForPrice(v));
                });
                ctx.stroke();
                // Lower line
                ctx.beginPath();
                s1 = false;
                visL.forEach((v, i) => {
                    if (v === null) return;
                    const x = xForIdx(i);
                    if (!s1) { ctx.moveTo(x, yForPrice(v)); s1 = true; }
                    else ctx.lineTo(x, yForPrice(v));
                });
                ctx.stroke();
                ctx.setLineDash([]);
                // Middle line
                ctx.strokeStyle = 'rgba(100,140,255,0.35)';
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                s1 = false;
                visM.forEach((v, i) => {
                    if (v === null) return;
                    const x = xForIdx(i);
                    if (!s1) { ctx.moveTo(x, yForPrice(v)); s1 = true; }
                    else ctx.lineTo(x, yForPrice(v));
                });
                ctx.stroke();
            }

            // ---- Sub-Panels (RSI, MACD) ---- //
            let subPanelY = padding.top + priceH + volH;
            activeIndicators.forEach(ind => {
                const panelTop = subPanelY + 2;
                const panelH = SUB_PANEL_H - 4;
                subPanelY += SUB_PANEL_H;

                // Panel separator
                ctx.fillStyle = '#0d1017';
                ctx.fillRect(padding.left, panelTop - 2, chartW, 2);

                // Panel bg
                ctx.fillStyle = 'rgba(17,21,32,0.5)';
                ctx.fillRect(padding.left, panelTop, chartW, panelH);

                if (ind.type === 'rsi') {
                    drawRSIPanel(ctx, allData, vd, startIdx, panelTop, panelH, chartW, barW);
                } else if (ind.type === 'macd') {
                    drawMACDPanel(ctx, allData, vd, startIdx, panelTop, panelH, chartW, barW);
                }
            });

            // ---- Crosshair ---- //
            if (state.showCrosshair && state.mouseX >= padding.left && state.mouseX <= width - padding.right) {
                const idx = Math.floor((state.mouseX - padding.left) / barW);
                if (idx >= 0 && idx < vd.length) {
                    state.hoveredIdx = idx;
                    const d = vd[idx];
                    const x = xForIdx(idx);
                    const y = state.mouseY;

                    ctx.strokeStyle = colors.crosshair;
                    ctx.lineWidth = 0.5;
                    ctx.setLineDash([3, 3]);
                    ctx.beginPath();
                    ctx.moveTo(x, padding.top);
                    ctx.lineTo(x, height - padding.bottom);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(padding.left, y);
                    ctx.lineTo(width - padding.right, y);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    // Price label
                    if (y < padding.top + priceH) {
                        const hoverPrice = minP + (1 - (y - padding.top) / priceH) * finalRange;
                        ctx.fillStyle = '#1e2538';
                        ctx.fillRect(width - padding.right, y - 8, padding.right, 16);
                        ctx.fillStyle = '#e8eaed';
                        ctx.font = '10px JetBrains Mono, monospace';
                        ctx.textAlign = 'left';
                        ctx.fillText(MarketData.fmt(hoverPrice, 2), width - padding.right + 4, y + 3);
                    }

                    // OHLCV tooltip
                    if (d.open !== undefined) {
                        ctx.fillStyle = 'rgba(17,21,32,0.9)';
                        ctx.fillRect(padding.left, 2, 500, 16);
                        ctx.font = '10px JetBrains Mono, monospace';
                        ctx.textAlign = 'left';
                        const dateStr = new Date(d.date).toLocaleDateString();
                        const timeStr = new Date(d.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                        const parts = [
                            `${dateStr} ${timeStr}`,
                            `O: ${MarketData.fmt(d.open, 2)}`,
                            `H: ${MarketData.fmt(d.high, 2)}`,
                            `L: ${MarketData.fmt(d.low, 2)}`,
                            `C: ${MarketData.fmt(d.close, 2)}`,
                            `V: ${MarketData.fmtInt(d.volume)}`,
                        ];
                        let tx = padding.left + 4;
                        parts.forEach(p => {
                            ctx.fillStyle = '#8b92a5';
                            ctx.fillText(p, tx, 14);
                            tx += ctx.measureText(p).width + 12;
                        });
                    }
                }
            }

            // Date labels
            ctx.fillStyle = colors.text;
            ctx.font = '9px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            const dateStep = Math.max(1, Math.floor(vd.length / 8));
            for (let i = 0; i < vd.length; i += dateStep) {
                const d = vd[i];
                if (!d.date) continue;
                const x = xForIdx(i);
                const dateStr = new Date(d.date).toLocaleDateString('en', { month: 'short', day: 'numeric' });
                ctx.fillText(dateStr, x, height - padding.bottom + 15);
            }
        }

        // ---- RSI Sub-Panel Draw ---- //
        function drawRSIPanel(ctx, allData, vd, startIdx, panelTop, panelH, chartW, barW) {
            const rsi = calcRSI(allData);
            const visRSI = rsi.slice(startIdx, startIdx + vd.length);
            const pad = state.padding;
            const xForIdx = i => pad.left + i * barW + barW / 2;
            const yForRSI = v => panelTop + (1 - v / 100) * panelH;

            // Label
            ctx.fillStyle = '#5a6178';
            ctx.font = '9px DM Sans, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText('RSI (14)', pad.left + 2, panelTop + 10);

            // Overbought / oversold lines
            [70, 30].forEach(level => {
                const y = yForRSI(level);
                ctx.strokeStyle = level === 70 ? 'rgba(255,59,92,0.2)' : 'rgba(0,255,136,0.2)';
                ctx.lineWidth = 0.5;
                ctx.setLineDash([3, 3]);
                ctx.beginPath();
                ctx.moveTo(pad.left, y);
                ctx.lineTo(pad.left + chartW, y);
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.fillStyle = level === 70 ? 'rgba(255,59,92,0.4)' : 'rgba(0,255,136,0.4)';
                ctx.font = '8px JetBrains Mono, monospace';
                ctx.fillText(level.toString(), pad.left + chartW + 5, y + 3);
            });
            // 50 line
            ctx.strokeStyle = 'rgba(255,255,255,0.05)';
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(pad.left, yForRSI(50));
            ctx.lineTo(pad.left + chartW, yForRSI(50));
            ctx.stroke();

            // RSI line
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            let started = false;
            visRSI.forEach((v, i) => {
                if (v === null) return;
                const x = xForIdx(i);
                const y = yForRSI(v);
                if (!started) { ctx.moveTo(x, y); started = true; }
                else ctx.lineTo(x, y);
            });
            ctx.stroke();

            // Current RSI value label
            const lastRSI = visRSI.filter(v => v !== null).pop();
            if (lastRSI !== undefined) {
                const color = lastRSI > 70 ? '#ff3b5c' : lastRSI < 30 ? '#00ff88' : '#a855f7';
                ctx.fillStyle = color;
                ctx.font = '9px JetBrains Mono, monospace';
                ctx.textAlign = 'left';
                ctx.fillText(MarketData.fmt(lastRSI, 1), pad.left + chartW + 5, panelTop + panelH / 2 + 3);
            }
        }

        // ---- MACD Sub-Panel Draw ---- //
        function drawMACDPanel(ctx, allData, vd, startIdx, panelTop, panelH, chartW, barW) {
            const macd = calcMACD(allData);
            const visMACD = macd.macdLine.slice(startIdx, startIdx + vd.length);
            const visSig = macd.signalLine.slice(startIdx, startIdx + vd.length);
            const visHist = macd.histogram.slice(startIdx, startIdx + vd.length);
            const pad = state.padding;
            const xForIdx = i => pad.left + i * barW + barW / 2;

            // Label
            ctx.fillStyle = '#5a6178';
            ctx.font = '9px DM Sans, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText('MACD (12,26,9)', pad.left + 2, panelTop + 10);

            // Find range
            let min = Infinity, max = -Infinity;
            visMACD.forEach(v => { if (v !== null) { min = Math.min(min, v); max = Math.max(max, v); } });
            visSig.forEach(v => { if (v !== null) { min = Math.min(min, v); max = Math.max(max, v); } });
            visHist.forEach(v => { if (v !== null) { min = Math.min(min, v); max = Math.max(max, v); } });
            const range = max - min || 1;
            const mPad = range * 0.1;
            min -= mPad; max += mPad;
            const mRange = max - min;
            const yFor = v => panelTop + (1 - (v - min) / mRange) * panelH;

            // Zero line
            const zeroY = yFor(0);
            ctx.strokeStyle = 'rgba(255,255,255,0.1)';
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(pad.left, zeroY);
            ctx.lineTo(pad.left + chartW, zeroY);
            ctx.stroke();

            // Histogram
            const histW = Math.max(1, barW * 0.5);
            visHist.forEach((v, i) => {
                if (v === null) return;
                const x = xForIdx(i);
                const y = yFor(v);
                ctx.fillStyle = v >= 0 ? 'rgba(0,255,136,0.4)' : 'rgba(255,59,92,0.4)';
                ctx.fillRect(x - histW / 2, Math.min(y, zeroY), histW, Math.abs(y - zeroY));
            });

            // MACD line
            ctx.strokeStyle = '#00d4ff';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            let s1 = false;
            visMACD.forEach((v, i) => {
                if (v === null) return;
                const x = xForIdx(i);
                if (!s1) { ctx.moveTo(x, yFor(v)); s1 = true; }
                else ctx.lineTo(x, yFor(v));
            });
            ctx.stroke();

            // Signal line
            ctx.strokeStyle = '#ff6b6b';
            ctx.lineWidth = 1;
            ctx.beginPath();
            s1 = false;
            visSig.forEach((v, i) => {
                if (v === null) return;
                const x = xForIdx(i);
                if (!s1) { ctx.moveTo(x, yFor(v)); s1 = true; }
                else ctx.lineTo(x, yFor(v));
            });
            ctx.stroke();
        }

        // ---- Mouse events ---- //
        canvas.addEventListener('mousemove', e => {
            const rect = canvas.getBoundingClientRect();
            state.mouseX = e.clientX - rect.left;
            state.mouseY = e.clientY - rect.top;
            draw();
        });
        canvas.addEventListener('mouseleave', () => {
            state.mouseX = -1;
            state.mouseY = -1;
            state.hoveredIdx = -1;
            draw();
        });
        canvas.addEventListener('wheel', e => {
            e.preventDefault();
            if (e.deltaY < 0) state.visibleBars = Math.max(20, state.visibleBars - 10);
            else state.visibleBars = Math.min(state.data.length, state.visibleBars + 10);
            draw();
        }, { passive: false });

        const ro = new ResizeObserver(() => resize());
        ro.observe(container);
        resize();

        return {
            setData, setType, setOverlays, setIndicators, resize, draw,
            destroy: () => { ro.disconnect(); canvas.remove(); },
            getState: () => state,
        };
    }

    // ---- SVG Sparkline ---- //
    function renderSparklineSVG(data, width = 80, height = 20, color = null) {
        if (!data || data.length < 2) return '';
        const min = Math.min(...data);
        const max = Math.max(...data);
        const range = max - min || 1;
        const isUp = data[data.length - 1] >= data[0];
        const c = color || (isUp ? '#00ff88' : '#ff3b5c');
        const step = width / (data.length - 1);
        let path = '';
        data.forEach((v, i) => {
            const x = i * step;
            const y = height - ((v - min) / range) * (height - 2) - 1;
            path += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
        });
        const lastX = (data.length - 1) * step;
        const areaPath = path + `L${lastX.toFixed(1)},${height} L0,${height} Z`;
        const gid = 'sg' + Math.random().toString(36).slice(2, 8);
        return `<svg class="sparkline" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${c}" stop-opacity="0.2"/>
        <stop offset="100%" stop-color="${c}" stop-opacity="0"/>
      </linearGradient></defs>
      <path d="${areaPath}" fill="url(#${gid})" opacity="0.5"/>
      <path d="${path}" fill="none" stroke="${c}" stroke-width="1.2" stroke-linecap="round"/>
    </svg>`;
    }

    function renderGaugeBar(value, max = 100, color = '#00d4ff', width = 60, height = 6) {
        const pct = Math.min(100, (value / max) * 100);
        return `<div class="progress-bar" style="width:${width}px;height:${height}px">
      <div class="progress-bar__fill" style="width:${pct}%;background:${color}"></div>
    </div>`;
    }

    return { createChart, renderSparklineSVG, renderGaugeBar };
})();
