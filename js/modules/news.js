/* ============================================================
   NEWS MODULE — News & Research Aggregation
   ============================================================ */

const NewsModule = (() => {
    let newsData = [];
    let filterTicker = '';
    let filterSentiment = 'all';

    function render(container) {
        newsData = MarketData.getNews(50);
        container.innerHTML = `
      <div class="split-layout" style="grid-template-columns:2fr 1fr">
        <div class="panel">
          <div class="panel__header">
            <div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-cyan)"></span>News Feed</div>
            <div class="panel__actions">
              <input class="input" id="news-ticker-filter" placeholder="Filter by ticker..." style="width:120px">
              <div class="btn-group" style="margin-left:4px">
                <button class="btn btn--sm btn--active news-sent-btn" data-sent="all">All</button>
                <button class="btn btn--sm news-sent-btn" data-sent="bullish">Bull</button>
                <button class="btn btn--sm news-sent-btn" data-sent="bearish">Bear</button>
              </div>
            </div>
          </div>
          <div class="panel__body" id="news-feed" style="overflow-y:auto"></div>
        </div>
        <div style="display:flex;flex-direction:column;gap:2px">
          <div class="panel">
            <div class="panel__header"><div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-amber)"></span>Market Sentiment</div></div>
            <div class="panel__body" id="news-sentiment"></div>
          </div>
          <div class="panel">
            <div class="panel__header"><div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-green)"></span>Trending Tickers</div></div>
            <div class="panel__body panel__body--no-pad" id="news-trending"></div>
          </div>
          <div class="panel" style="flex:1">
            <div class="panel__header"><div class="panel__title"><span class="panel__title-dot" style="background:var(--accent-purple)"></span>Recent SEC Filings</div></div>
            <div class="panel__body panel__body--no-pad" id="news-filings"></div>
          </div>
        </div>
      </div>`;
        renderFeed();
        renderSentiment();
        renderTrending();
        renderFilings();
        setupEvents();
    }

    function renderFeed() {
        const el = document.getElementById('news-feed');
        if (!el) return;
        let filtered = [...newsData];
        if (filterTicker) filtered = filtered.filter(n => n.ticker.toUpperCase().includes(filterTicker.toUpperCase()));
        if (filterSentiment !== 'all') filtered = filtered.filter(n => n.sentiment === filterSentiment);

        if (filtered.length === 0) {
            el.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-tertiary)">No news matching filters</div>';
            return;
        }

        el.innerHTML = filtered.map(n => {
            const sentColor = n.sentiment === 'bullish' ? 'var(--accent-green)' : n.sentiment === 'bearish' ? 'var(--accent-red)' : 'var(--text-tertiary)';
            const sentLabel = n.sentiment.charAt(0).toUpperCase() + n.sentiment.slice(1);
            const timeAgo = getTimeAgo(n.time);
            return `<div style="padding:8px 0;border-bottom:1px solid var(--border-subtle);cursor:pointer" class="news-item">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
          <div style="flex:1">
            <div style="font-size:12px;color:var(--text-primary);font-weight:500;line-height:1.4;margin-bottom:3px">${n.headline}</div>
            <div style="display:flex;gap:8px;font-size:10px;align-items:center">
              <span class="badge badge--cyan">${n.ticker}</span>
              <span class="val-muted">${n.source}</span>
              <span class="val-muted">${timeAgo}</span>
              <span style="color:${sentColor}">● ${sentLabel} (${(n.confidence * 100).toFixed(0)}%)</span>
            </div>
          </div>
        </div>
      </div>`;
        }).join('');
    }

    function renderSentiment() {
        const el = document.getElementById('news-sentiment');
        if (!el) return;
        const bull = newsData.filter(n => n.sentiment === 'bullish').length;
        const bear = newsData.filter(n => n.sentiment === 'bearish').length;
        const neut = newsData.filter(n => n.sentiment === 'neutral').length;
        const total = newsData.length;
        el.innerHTML = `
      <div style="font-family:var(--font-mono);font-size:11px">
        <div style="display:flex;height:16px;border-radius:3px;overflow:hidden;margin-bottom:8px">
          <div style="flex:${bull};background:var(--accent-green)" title="Bullish"></div>
          <div style="flex:${neut};background:var(--text-tertiary)" title="Neutral"></div>
          <div style="flex:${bear};background:var(--accent-red)" title="Bearish"></div>
        </div>
        <div style="display:flex;justify-content:space-between">
          <span class="val-pos">Bullish ${MarketData.fmt(bull / total * 100, 0)}%</span>
          <span class="val-muted">Neutral ${MarketData.fmt(neut / total * 100, 0)}%</span>
          <span class="val-neg">Bearish ${MarketData.fmt(bear / total * 100, 0)}%</span>
        </div>
      </div>`;
    }

    function renderTrending() {
        const el = document.getElementById('news-trending');
        if (!el) return;
        const tickerCount = {};
        newsData.forEach(n => tickerCount[n.ticker] = (tickerCount[n.ticker] || 0) + 1);
        const sorted = Object.entries(tickerCount).sort((a, b) => b[1] - a[1]).slice(0, 10);
        let html = '<table class="data-table"><thead><tr><th>Ticker</th><th>Mentions</th><th>Sentiment</th></tr></thead><tbody>';
        sorted.forEach(([ticker, count]) => {
            const tickerNews = newsData.filter(n => n.ticker === ticker);
            const bullPct = tickerNews.filter(n => n.sentiment === 'bullish').length / tickerNews.length * 100;
            const sentColor = bullPct > 55 ? 'val-pos' : bullPct < 45 ? 'val-neg' : 'val-muted';
            html += `<tr style="cursor:pointer" onclick="App.navigate('equity','${ticker}')">
        <td><strong style="color:var(--accent-cyan)">${ticker}</strong></td>
        <td class="val-bright">${count}</td>
        <td class="${sentColor}">${MarketData.fmt(bullPct, 0)}% bull</td>
      </tr>`;
        });
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function renderFilings() {
        const el = document.getElementById('news-filings');
        if (!el) return;
        const filingTypes = ['10-K', '10-Q', '8-K', 'DEF 14A', 'S-1', '13F'];
        const tickers = Object.keys(MarketData.tickers);
        let html = '<table class="data-table"><thead><tr><th>Ticker</th><th>Filing</th><th>Date</th></tr></thead><tbody>';
        for (let i = 0; i < 12; i++) {
            const ticker = MarketData.pick(tickers);
            const filing = MarketData.pick(filingTypes);
            const daysAgo = MarketData.randInt(0, 14);
            const date = new Date(Date.now() - daysAgo * 86400000).toLocaleDateString('en', { month: 'short', day: 'numeric' });
            html += `<tr><td><strong style="color:var(--accent-cyan)">${ticker}</strong></td>
        <td><span class="badge badge--amber">${filing}</span></td><td class="val-muted">${date}</td></tr>`;
        }
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    function setupEvents() {
        document.getElementById('news-ticker-filter')?.addEventListener('input', e => {
            filterTicker = e.target.value;
            renderFeed();
        });
        document.querySelectorAll('.news-sent-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.news-sent-btn').forEach(b => b.classList.remove('btn--active'));
                btn.classList.add('btn--active');
                filterSentiment = btn.dataset.sent;
                renderFeed();
            });
        });
    }

    function getTimeAgo(date) {
        const diff = Date.now() - date.getTime();
        const mins = Math.floor(diff / 60000);
        if (mins < 60) return `${mins}m ago`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs}h ago`;
        return `${Math.floor(hrs / 24)}d ago`;
    }

    function update() { }
    return { render, update };
})();
