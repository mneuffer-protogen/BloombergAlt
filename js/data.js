/* ============================================================
   DATA ENGINE — Simulated Financial Data
   Generates realistic market data for all modules
   ============================================================ */

const MarketData = (() => {
  // ---- Utility Functions ---- //
  const rand = (min, max) => Math.random() * (max - min) + min;
  const randInt = (min, max) => Math.floor(rand(min, max + 1));
  const pick = arr => arr[randInt(0, arr.length - 1)];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fmt = (n, d = 2) => Number(n).toFixed(d);
  const fmtPct = (n, d = 2) => (n >= 0 ? '+' : '') + fmt(n, d) + '%';
  const fmtInt = n => Number(n).toLocaleString('en-US');
  const fmtB = n => n >= 1e12 ? fmt(n / 1e12, 2) + 'T' : n >= 1e9 ? fmt(n / 1e9, 2) + 'B' : n >= 1e6 ? fmt(n / 1e6, 2) + 'M' : fmtInt(n);

  // ---- Ticker Database ---- //
  const TICKERS = {
    AAPL: { name: 'Apple Inc.', sector: 'Technology', industry: 'Consumer Electronics', exchange: 'NASDAQ', price: 189.84, mcap: 2.95e12 },
    MSFT: { name: 'Microsoft Corp.', sector: 'Technology', industry: 'Software', exchange: 'NASDAQ', price: 415.50, mcap: 3.09e12 },
    GOOGL: { name: 'Alphabet Inc.', sector: 'Technology', industry: 'Internet Services', exchange: 'NASDAQ', price: 175.98, mcap: 2.18e12 },
    AMZN: { name: 'Amazon.com Inc.', sector: 'Consumer Cyclical', industry: 'E-Commerce', exchange: 'NASDAQ', price: 207.89, mcap: 2.16e12 },
    NVDA: { name: 'NVIDIA Corp.', sector: 'Technology', industry: 'Semiconductors', exchange: 'NASDAQ', price: 875.35, mcap: 2.16e12 },
    META: { name: 'Meta Platforms Inc.', sector: 'Technology', industry: 'Social Media', exchange: 'NASDAQ', price: 512.19, mcap: 1.30e12 },
    TSLA: { name: 'Tesla Inc.', sector: 'Consumer Cyclical', industry: 'Auto Manufacturers', exchange: 'NASDAQ', price: 193.57, mcap: 616e9 },
    BRK_B: { name: 'Berkshire Hathaway B', sector: 'Financial', industry: 'Diversified', exchange: 'NYSE', price: 414.92, mcap: 895e9 },
    JPM: { name: 'JPMorgan Chase & Co.', sector: 'Financial', industry: 'Banks', exchange: 'NYSE', price: 198.47, mcap: 571e9 },
    V: { name: 'Visa Inc.', sector: 'Financial', industry: 'Credit Services', exchange: 'NYSE', price: 289.78, mcap: 594e9 },
    JNJ: { name: 'Johnson & Johnson', sector: 'Healthcare', industry: 'Pharmaceuticals', exchange: 'NYSE', price: 156.74, mcap: 377e9 },
    WMT: { name: 'Walmart Inc.', sector: 'Consumer Defensive', industry: 'Discount Stores', exchange: 'NYSE', price: 173.39, mcap: 468e9 },
    MA: { name: 'Mastercard Inc.', sector: 'Financial', industry: 'Credit Services', exchange: 'NYSE', price: 465.20, mcap: 432e9 },
    PG: { name: 'Procter & Gamble', sector: 'Consumer Defensive', industry: 'Household Products', exchange: 'NYSE', price: 162.55, mcap: 383e9 },
    XOM: { name: 'Exxon Mobil Corp.', sector: 'Energy', industry: 'Oil & Gas', exchange: 'NYSE', price: 106.84, mcap: 426e9 },
    HD: { name: 'Home Depot Inc.', sector: 'Consumer Cyclical', industry: 'Home Improvement', exchange: 'NYSE', price: 365.01, mcap: 364e9 },
    CVX: { name: 'Chevron Corp.', sector: 'Energy', industry: 'Oil & Gas', exchange: 'NYSE', price: 155.72, mcap: 289e9 },
    MRK: { name: 'Merck & Co.', sector: 'Healthcare', industry: 'Pharmaceuticals', exchange: 'NYSE', price: 128.65, mcap: 325e9 },
    ABBV: { name: 'AbbVie Inc.', sector: 'Healthcare', industry: 'Biotechnology', exchange: 'NYSE', price: 176.54, mcap: 311e9 },
    PEP: { name: 'PepsiCo Inc.', sector: 'Consumer Defensive', industry: 'Beverages', exchange: 'NASDAQ', price: 171.78, mcap: 235e9 },
    KO: { name: 'Coca-Cola Co.', sector: 'Consumer Defensive', industry: 'Beverages', exchange: 'NYSE', price: 60.94, mcap: 263e9 },
    BAC: { name: 'Bank of America', sector: 'Financial', industry: 'Banks', exchange: 'NYSE', price: 37.11, mcap: 294e9 },
    COST: { name: 'Costco Wholesale', sector: 'Consumer Defensive', industry: 'Discount Stores', exchange: 'NASDAQ', price: 730.78, mcap: 324e9 },
    TMO: { name: 'Thermo Fisher Scientific', sector: 'Healthcare', industry: 'Diagnostics', exchange: 'NYSE', price: 572.30, mcap: 219e9 },
    AVGO: { name: 'Broadcom Inc.', sector: 'Technology', industry: 'Semiconductors', exchange: 'NASDAQ', price: 1320.45, mcap: 547e9 },
    DIS: { name: 'Walt Disney Co.', sector: 'Communication', industry: 'Entertainment', exchange: 'NYSE', price: 112.55, mcap: 206e9 },
    NFLX: { name: 'Netflix Inc.', sector: 'Communication', industry: 'Streaming', exchange: 'NASDAQ', price: 628.15, mcap: 273e9 },
    AMD: { name: 'Advanced Micro Devices', sector: 'Technology', industry: 'Semiconductors', exchange: 'NASDAQ', price: 177.62, mcap: 286e9 },
    CRM: { name: 'Salesforce Inc.', sector: 'Technology', industry: 'Software', exchange: 'NYSE', price: 279.34, mcap: 271e9 },
    INTC: { name: 'Intel Corp.', sector: 'Technology', industry: 'Semiconductors', exchange: 'NASDAQ', price: 43.28, mcap: 183e9 },
    CSCO: { name: 'Cisco Systems', sector: 'Technology', industry: 'Networking', exchange: 'NASDAQ', price: 50.84, mcap: 207e9 },
    ACN: { name: 'Accenture plc', sector: 'Technology', industry: 'IT Services', exchange: 'NYSE', price: 374.21, mcap: 235e9 },
    IBM: { name: 'IBM Corp.', sector: 'Technology', industry: 'IT Services', exchange: 'NYSE', price: 188.72, mcap: 173e9 },
    GS: { name: 'Goldman Sachs', sector: 'Financial', industry: 'Investment Banking', exchange: 'NYSE', price: 408.55, mcap: 134e9 },
    MS: { name: 'Morgan Stanley', sector: 'Financial', industry: 'Investment Banking', exchange: 'NYSE', price: 94.23, mcap: 153e9 },
    UNH: { name: 'UnitedHealth Group', sector: 'Healthcare', industry: 'Health Plans', exchange: 'NYSE', price: 527.84, mcap: 486e9 },
    LLY: { name: 'Eli Lilly & Co.', sector: 'Healthcare', industry: 'Pharmaceuticals', exchange: 'NYSE', price: 780.65, mcap: 741e9 },
    NKE: { name: 'Nike Inc.', sector: 'Consumer Cyclical', industry: 'Footwear', exchange: 'NYSE', price: 97.34, mcap: 147e9 },
    BA: { name: 'Boeing Co.', sector: 'Industrials', industry: 'Aerospace', exchange: 'NYSE', price: 214.78, mcap: 130e9 },
    CAT: { name: 'Caterpillar Inc.', sector: 'Industrials', industry: 'Farm & Construction', exchange: 'NYSE', price: 319.45, mcap: 155e9 },
    QCOM: { name: 'Qualcomm Inc.', sector: 'Technology', industry: 'Semiconductors', exchange: 'NASDAQ', price: 169.82, mcap: 189e9 },
    TXN: { name: 'Texas Instruments', sector: 'Technology', industry: 'Semiconductors', exchange: 'NASDAQ', price: 174.25, mcap: 158e9 },
    PYPL: { name: 'PayPal Holdings', sector: 'Financial', industry: 'Fintech', exchange: 'NASDAQ', price: 63.84, mcap: 69e9 },
    SQ: { name: 'Block Inc.', sector: 'Financial', industry: 'Fintech', exchange: 'NYSE', price: 78.33, mcap: 47e9 },
    UBER: { name: 'Uber Technologies', sector: 'Technology', industry: 'Ride-Sharing', exchange: 'NYSE', price: 78.14, mcap: 161e9 },
    SNAP: { name: 'Snap Inc.', sector: 'Communication', industry: 'Social Media', exchange: 'NYSE', price: 17.22, mcap: 28e9 },
    PLTR: { name: 'Palantir Technologies', sector: 'Technology', industry: 'Software', exchange: 'NYSE', price: 24.56, mcap: 54e9 },
    COIN: { name: 'Coinbase Global', sector: 'Financial', industry: 'Crypto Exchange', exchange: 'NASDAQ', price: 178.23, mcap: 42e9 },
    RIVN: { name: 'Rivian Automotive', sector: 'Consumer Cyclical', industry: 'Auto Manufacturers', exchange: 'NASDAQ', price: 17.55, mcap: 16e9 },
    SOFI: { name: 'SoFi Technologies', sector: 'Financial', industry: 'Fintech', exchange: 'NASDAQ', price: 9.84, mcap: 9.5e9 },
  };

  // ---- Live State ---- //
  const liveState = {};
  const prevPrices = {};

  function initLiveState() {
    for (const [sym, info] of Object.entries(TICKERS)) {
      const price = info.price;
      const dailyChange = rand(-3, 3);
      const vol = randInt(5e6, 80e6);
      liveState[sym] = {
        ...info,
        symbol: sym,
        last: price,
        open: price * (1 - dailyChange / 100 * rand(0.3, 0.7)),
        high: price * (1 + Math.abs(dailyChange) / 100 * rand(0.5, 1.2)),
        low: price * (1 - Math.abs(dailyChange) / 100 * rand(0.5, 1.2)),
        close: price,
        prevClose: price / (1 + dailyChange / 100),
        change: 0,
        changePct: 0,
        volume: vol,
        avgVolume: randInt(10e6, 60e6),
        bid: price - rand(0.01, 0.05),
        ask: price + rand(0.01, 0.05),
        high52: price * rand(1.05, 1.45),
        low52: price * rand(0.55, 0.92),
        pe: rand(10, 60),
        eps: rand(1, 30),
        dividend: rand(0, 3),
        beta: rand(0.5, 2.2),
        floatShort: rand(1, 15),
        sparkline: generateSparkline(price, 30),
      };
      const s = liveState[sym];
      s.change = s.last - s.prevClose;
      s.changePct = (s.change / s.prevClose) * 100;
      prevPrices[sym] = s.last;
    }
  }

  function tickPrices() {
    for (const sym in liveState) {
      const s = liveState[sym];
      prevPrices[sym] = s.last;
      const volatility = s.beta * 0.0004;
      const drift = rand(-volatility, volatility);
      s.last = Math.max(0.01, s.last * (1 + drift));
      s.bid = s.last - rand(0.01, 0.05);
      s.ask = s.last + rand(0.01, 0.05);
      s.high = Math.max(s.high, s.last);
      s.low = Math.min(s.low, s.last);
      s.change = s.last - s.prevClose;
      s.changePct = (s.change / s.prevClose) * 100;
      s.volume += randInt(100, 50000);
      // update sparkline
      s.sparkline.push(s.last);
      if (s.sparkline.length > 60) s.sparkline.shift();
    }
  }

  function generateSparkline(basePrice, points) {
    const data = [];
    let p = basePrice * rand(0.95, 1.02);
    for (let i = 0; i < points; i++) {
      p = p * (1 + rand(-0.008, 0.008));
      data.push(p);
    }
    return data;
  }

  function generateOHLC(basePrice, days) {
    // Generate backward from basePrice so last candle close === current price
    const closes = [basePrice];
    for (let i = 1; i <= days; i++) {
      const prev = closes[closes.length - 1];
      closes.push(prev / (1 + rand(-0.025, 0.025)));
    }
    closes.reverse(); // oldest first
    const data = [];
    const now = Date.now();
    for (let i = 0; i <= days; i++) {
      const close = closes[i];
      const prevClose = i > 0 ? closes[i - 1] : close * (1 - rand(-0.01, 0.01));
      const open = prevClose;
      const high = Math.max(open, close) * (1 + rand(0, 0.015));
      const low = Math.min(open, close) * (1 - rand(0, 0.015));
      const vol = randInt(5e6, 80e6);
      data.push({
        date: now - (days - i) * 86400000,
        open, high, low, close, volume: vol
      });
    }
    return data;
  }

  function generateIntradayOHLC(basePrice, days, intervalMinutes) {
    // Generate backward from basePrice so last candle close === current price
    const barsPerDay = Math.floor(390 / intervalMinutes);
    const totalBars = days * barsPerDay;
    const intervalMs = intervalMinutes * 60000;
    const volatility = 0.001 * Math.sqrt(intervalMinutes / 5);
    const closes = [basePrice];
    for (let i = 1; i <= totalBars; i++) {
      const prev = closes[closes.length - 1];
      closes.push(prev / (1 + rand(-volatility, volatility)));
    }
    closes.reverse();
    const data = [];
    const now = Date.now();
    for (let i = 0; i <= totalBars; i++) {
      const close = closes[i];
      const prevClose = i > 0 ? closes[i - 1] : close;
      const open = prevClose;
      const high = Math.max(open, close) * (1 + rand(0, volatility * 0.5));
      const low = Math.min(open, close) * (1 - rand(0, volatility * 0.5));
      const vol = Math.round(randInt(50000, 2000000) * (intervalMinutes / 5));
      data.push({
        date: now - (totalBars - i) * intervalMs,
        open, high, low, close, volume: vol
      });
    }
    return data;
  }

  // ---- Indices ---- //
  const INDICES = [
    { symbol: 'SPX', name: 'S&P 500', region: 'US', price: 5088.80 },
    { symbol: 'NDX', name: 'Nasdaq 100', region: 'US', price: 17937.65 },
    { symbol: 'DJI', name: 'Dow Jones', region: 'US', price: 38996.39 },
    { symbol: 'RUT', name: 'Russell 2000', region: 'US', price: 2056.37 },
    { symbol: 'VIX', name: 'CBOE VIX', region: 'US', price: 13.88 },
    { symbol: 'FTSE', name: 'FTSE 100', region: 'UK', price: 7706.28 },
    { symbol: 'DAX', name: 'DAX', region: 'EU', price: 17419.33 },
    { symbol: 'N225', name: 'Nikkei 225', region: 'JP', price: 39098.68 },
    { symbol: 'HSI', name: 'Hang Seng', region: 'HK', price: 16725.86 },
    { symbol: 'SHCOMP', name: 'Shanghai', region: 'CN', price: 3015.17 },
    { symbol: 'SENSEX', name: 'BSE Sensex', region: 'IN', price: 72643.43 },
    { symbol: 'STOXX', name: 'Euro Stoxx 50', region: 'EU', price: 4877.77 },
  ];
  const indexState = {};

  function initIndices() {
    INDICES.forEach(idx => {
      const chg = rand(-1.5, 1.5);
      indexState[idx.symbol] = {
        ...idx,
        last: idx.price,
        change: idx.price * chg / 100,
        changePct: chg,
        high52: idx.price * rand(1.02, 1.20),
        low52: idx.price * rand(0.78, 0.96),
        sparkline: generateSparkline(idx.price, 30),
      };
    });
  }

  function tickIndices() {
    for (const sym in indexState) {
      const s = indexState[sym];
      const drift = rand(-0.0003, 0.0003);
      s.last = s.last * (1 + drift);
      s.change = s.last - INDICES.find(i => i.symbol === sym).price;
      s.changePct = (s.change / INDICES.find(i => i.symbol === sym).price) * 100;
      s.sparkline.push(s.last);
      if (s.sparkline.length > 60) s.sparkline.shift();
    }
  }

  // ---- Sectors ---- //
  const SECTORS = [
    { name: 'Technology', weight: 28.5 },
    { name: 'Healthcare', weight: 13.2 },
    { name: 'Financial', weight: 12.8 },
    { name: 'Consumer Cyclical', weight: 10.5 },
    { name: 'Communication', weight: 8.9 },
    { name: 'Industrials', weight: 8.5 },
    { name: 'Consumer Defensive', weight: 6.8 },
    { name: 'Energy', weight: 4.2 },
    { name: 'Utilities', weight: 2.5 },
    { name: 'Real Estate', weight: 2.3 },
    { name: 'Materials', weight: 1.8 },
  ];
  const sectorState = {};
  function initSectors() {
    SECTORS.forEach(s => {
      sectorState[s.name] = {
        ...s,
        changePct: rand(-3, 3),
      };
    });
  }
  function tickSectors() {
    for (const name in sectorState) {
      sectorState[name].changePct += rand(-0.03, 0.03);
    }
  }

  // ---- Currencies ---- //
  const FX_PAIRS = [
    { pair: 'EUR/USD', price: 1.0847 }, { pair: 'USD/JPY', price: 150.42 },
    { pair: 'GBP/USD', price: 1.2674 }, { pair: 'USD/CHF', price: 0.8812 },
    { pair: 'AUD/USD', price: 0.6558 }, { pair: 'USD/CAD', price: 1.3497 },
    { pair: 'NZD/USD', price: 0.6172 }, { pair: 'USD/CNY', price: 7.1987 },
    { pair: 'USD/INR', price: 82.98 }, { pair: 'USD/MXN', price: 17.14 },
    { pair: 'USD/BRL', price: 4.97 }, { pair: 'USD/ZAR', price: 18.92 },
    { pair: 'USD/TRY', price: 30.87 }, { pair: 'USD/SEK', price: 10.38 },
    { pair: 'USD/NOK', price: 10.52 }, { pair: 'USD/SGD', price: 1.3418 },
    { pair: 'USD/HKD', price: 7.8221 }, { pair: 'USD/KRW', price: 1334.55 },
    { pair: 'EUR/GBP', price: 0.8557 }, { pair: 'EUR/JPY', price: 163.19 },
    { pair: 'GBP/JPY', price: 190.64 }, { pair: 'AUD/JPY', price: 98.64 },
    { pair: 'EUR/CHF', price: 0.9558 }, { pair: 'USD/PLN', price: 3.98 },
  ];
  const fxState = {};
  function initFx() {
    FX_PAIRS.forEach(f => {
      const chg = rand(-0.5, 0.5);
      fxState[f.pair] = {
        pair: f.pair,
        last: f.price,
        change: f.price * chg / 100,
        changePct: chg,
        bid: f.price - rand(0.0001, 0.001),
        ask: f.price + rand(0.0001, 0.001),
        high: f.price * (1 + rand(0.001, 0.008)),
        low: f.price * (1 - rand(0.001, 0.008)),
        sparkline: generateSparkline(f.price, 30),
      };
    });
  }
  function tickFx() {
    for (const pair in fxState) {
      const s = fxState[pair];
      const drift = rand(-0.00015, 0.00015);
      s.last = s.last * (1 + drift);
      s.bid = s.last - rand(0.0001, 0.001);
      s.ask = s.last + rand(0.0001, 0.001);
      s.high = Math.max(s.high, s.last);
      s.low = Math.min(s.low, s.last);
      const base = FX_PAIRS.find(f => f.pair === pair).price;
      s.change = s.last - base;
      s.changePct = (s.change / base) * 100;
      s.sparkline.push(s.last);
      if (s.sparkline.length > 60) s.sparkline.shift();
    }
  }

  // ---- Commodities ---- //
  const COMMODITIES = [
    { name: 'Gold', unit: '$/oz', price: 2033.70 },
    { name: 'Silver', unit: '$/oz', price: 22.68 },
    { name: 'Crude Oil WTI', unit: '$/bbl', price: 77.05 },
    { name: 'Brent Crude', unit: '$/bbl', price: 82.53 },
    { name: 'Natural Gas', unit: '$/MMBtu', price: 1.73 },
    { name: 'Copper', unit: '$/lb', price: 3.84 },
    { name: 'Wheat', unit: '$/bu', price: 594.75 },
    { name: 'Corn', unit: '$/bu', price: 442.50 },
    { name: 'Soybeans', unit: '$/bu', price: 1176.25 },
    { name: 'Platinum', unit: '$/oz', price: 896.40 },
    { name: 'Palladium', unit: '$/oz', price: 978.20 },
  ];
  const commodityState = {};
  function initCommodities() {
    COMMODITIES.forEach(c => {
      const chg = rand(-2, 2);
      commodityState[c.name] = {
        ...c,
        last: c.price,
        change: c.price * chg / 100,
        changePct: chg,
        sparkline: generateSparkline(c.price, 30),
      };
    });
  }
  function tickCommodities() {
    for (const name in commodityState) {
      const s = commodityState[name];
      const drift = rand(-0.0004, 0.0004);
      s.last = s.last * (1 + drift);
      const base = COMMODITIES.find(c => c.name === name).price;
      s.change = s.last - base;
      s.changePct = (s.change / base) * 100;
      s.sparkline.push(s.last);
      if (s.sparkline.length > 60) s.sparkline.shift();
    }
  }

  // ---- Crypto ---- //
  const CRYPTOS = [
    { symbol: 'BTC', name: 'Bitcoin', price: 51235.78, mcap: 1005e9 },
    { symbol: 'ETH', name: 'Ethereum', price: 2945.12, mcap: 354e9 },
    { symbol: 'BNB', name: 'BNB', price: 362.45, mcap: 54e9 },
    { symbol: 'SOL', name: 'Solana', price: 108.67, mcap: 47e9 },
    { symbol: 'XRP', name: 'XRP', price: 0.5423, mcap: 29e9 },
    { symbol: 'ADA', name: 'Cardano', price: 0.5912, mcap: 21e9 },
    { symbol: 'DOGE', name: 'Dogecoin', price: 0.0834, mcap: 12e9 },
    { symbol: 'AVAX', name: 'Avalanche', price: 36.78, mcap: 14e9 },
    { symbol: 'DOT', name: 'Polkadot', price: 7.42, mcap: 10e9 },
    { symbol: 'MATIC', name: 'Polygon', price: 0.9123, mcap: 8.5e9 },
    { symbol: 'LINK', name: 'Chainlink', price: 18.34, mcap: 10.7e9 },
    { symbol: 'UNI', name: 'Uniswap', price: 7.56, mcap: 5.7e9 },
    { symbol: 'SHIB', name: 'Shiba Inu', price: 0.00000922, mcap: 5.4e9 },
    { symbol: 'LTC', name: 'Litecoin', price: 68.42, mcap: 5.1e9 },
    { symbol: 'ATOM', name: 'Cosmos', price: 9.34, mcap: 3.6e9 },
    { symbol: 'XLM', name: 'Stellar', price: 0.1123, mcap: 3.2e9 },
    { symbol: 'FIL', name: 'Filecoin', price: 6.78, mcap: 3.5e9 },
    { symbol: 'NEAR', name: 'NEAR Protocol', price: 3.45, mcap: 3.8e9 },
    { symbol: 'APT', name: 'Aptos', price: 9.12, mcap: 3.7e9 },
    { symbol: 'IMX', name: 'ImmutableX', price: 2.34, mcap: 3.1e9 },
  ];
  const cryptoState = {};
  function initCrypto() {
    CRYPTOS.forEach(c => {
      const chg = rand(-5, 5);
      cryptoState[c.symbol] = {
        ...c,
        last: c.price,
        change: c.price * chg / 100,
        changePct: chg,
        volume24h: c.mcap * rand(0.02, 0.15),
        sparkline: generateSparkline(c.price, 30),
      };
    });
  }
  function tickCrypto() {
    for (const sym in cryptoState) {
      const s = cryptoState[sym];
      const drift = rand(-0.001, 0.001);
      s.last = Math.max(0.0000001, s.last * (1 + drift));
      const base = CRYPTOS.find(c => c.symbol === sym).price;
      s.change = s.last - base;
      s.changePct = (s.change / base) * 100;
      s.sparkline.push(s.last);
      if (s.sparkline.length > 60) s.sparkline.shift();
    }
  }

  // ---- Bonds ---- //
  const BONDS = [
    { name: 'US 2Y', yield: 4.69 }, { name: 'US 5Y', yield: 4.28 },
    { name: 'US 10Y', yield: 4.31 }, { name: 'US 30Y', yield: 4.49 },
    { name: 'UK 10Y', yield: 4.12 }, { name: 'DE 10Y', yield: 2.42 },
    { name: 'JP 10Y', yield: 0.72 }, { name: 'US 3M', yield: 5.37 },
    { name: 'US 1Y', yield: 5.05 }, { name: 'US 7Y', yield: 4.30 },
  ];
  const bondState = {};
  function initBonds() {
    BONDS.forEach(b => {
      const chg = rand(-0.05, 0.05);
      bondState[b.name] = {
        ...b,
        last: b.yield,
        change: chg,
        prevYield: b.yield - chg,
        sparkline: generateSparkline(b.yield, 30),
      };
    });
  }
  function tickBonds() {
    for (const name in bondState) {
      const s = bondState[name];
      s.last += rand(-0.002, 0.002);
      s.last = Math.max(0, s.last);
      s.change = s.last - s.prevYield;
      s.sparkline.push(s.last);
      if (s.sparkline.length > 60) s.sparkline.shift();
    }
  }

  // ---- Economic Calendar ---- //
  const ECON_EVENTS = [
    { time: '08:30', event: 'Core CPI (MoM)', country: 'US', importance: 'high', actual: '0.4%', forecast: '0.3%', previous: '0.3%' },
    { time: '08:30', event: 'CPI (YoY)', country: 'US', importance: 'high', actual: '3.1%', forecast: '2.9%', previous: '3.4%' },
    { time: '08:30', event: 'Initial Jobless Claims', country: 'US', importance: 'medium', actual: '212K', forecast: '220K', previous: '218K' },
    { time: '10:00', event: 'Consumer Confidence', country: 'US', importance: 'medium', actual: null, forecast: '114.8', previous: '110.7' },
    { time: '14:00', event: 'FOMC Minutes', country: 'US', importance: 'high', actual: null, forecast: '-', previous: '-' },
    { time: '09:30', event: 'Retail Sales (MoM)', country: 'UK', importance: 'medium', actual: '-3.2%', forecast: '-1.5%', previous: '1.3%' },
    { time: '10:00', event: 'ZEW Economic Sentiment', country: 'DE', importance: 'medium', actual: '19.9', forecast: '17.5', previous: '15.2' },
    { time: '19:50', event: 'GDP (QoQ)', country: 'JP', importance: 'high', actual: null, forecast: '0.3%', previous: '-0.7%' },
    { time: '08:30', event: 'Non-Farm Payrolls', country: 'US', importance: 'high', actual: null, forecast: '185K', previous: '353K' },
    { time: '08:30', event: 'Unemployment Rate', country: 'US', importance: 'high', actual: null, forecast: '3.7%', previous: '3.7%' },
  ];

  // ---- Generate Fundamentals ---- //
  function generateFundamentals(sym) {
    const stock = liveState[sym];
    if (!stock) return null;
    const price = stock.last;
    const pe = stock.pe;
    const eps = price / pe;
    const revenue = stock.mcap / rand(3, 12);
    const grossMargin = rand(0.25, 0.75);
    const opMargin = grossMargin * rand(0.3, 0.7);
    const netMargin = opMargin * rand(0.5, 0.9);

    return {
      incomeStatement: {
        revenue, grossProfit: revenue * grossMargin,
        ebitda: revenue * opMargin * 1.15, operatingIncome: revenue * opMargin,
        netIncome: revenue * netMargin, epsBasic: eps, epsDiluted: eps * 0.98,
        revenueGrowth: rand(-5, 25), netIncomeGrowth: rand(-10, 30),
      },
      balanceSheet: {
        totalAssets: stock.mcap * rand(0.3, 0.8),
        totalLiabilities: stock.mcap * rand(0.1, 0.5),
        shareholdersEquity: stock.mcap * rand(0.1, 0.4),
        cash: stock.mcap * rand(0.02, 0.15),
        totalDebt: stock.mcap * rand(0.05, 0.3),
        workingCapital: stock.mcap * rand(-0.02, 0.1),
      },
      cashFlow: {
        operatingCF: revenue * netMargin * rand(1.1, 1.8),
        investingCF: -(revenue * rand(0.05, 0.2)),
        financingCF: -(revenue * rand(0.02, 0.15)),
        fcf: revenue * netMargin * rand(0.8, 1.5),
        capex: -(revenue * rand(0.03, 0.12)),
      },
      ratios: {
        pe, peForward: pe * rand(0.8, 1.1), ps: stock.mcap / revenue,
        pb: rand(2, 20), pfcf: rand(15, 50),
        evEbitda: rand(8, 30), evRevenue: rand(2, 15),
        debtEquity: rand(0.1, 2.5), currentRatio: rand(0.8, 3),
        quickRatio: rand(0.5, 2.5), roe: rand(5, 45),
        roa: rand(2, 20), roic: rand(5, 35),
        grossMargin: grossMargin * 100, netMargin: netMargin * 100,
        opMargin: opMargin * 100, assetTurnover: rand(0.3, 1.5),
      },
      dividend: {
        yield: stock.dividend, payoutRatio: rand(15, 80),
        exDate: '2024-02-09', payDate: '2024-02-15',
      },
      analyst: {
        strongBuy: randInt(5, 20), buy: randInt(5, 15), hold: randInt(3, 12),
        sell: randInt(0, 5), strongSell: randInt(0, 3),
        targetHigh: price * rand(1.2, 1.8), targetLow: price * rand(0.5, 0.85),
        targetMean: price * rand(1.0, 1.3), targetMedian: price * rand(1.0, 1.25),
      },
    };
  }

  // ---- Generate Options Chain ---- //
  function generateOptionsChain(sym) {
    const stock = liveState[sym];
    if (!stock) return [];
    const price = stock.last;
    const expirations = ['2024-03-15', '2024-03-22', '2024-04-19', '2024-05-17', '2024-06-21', '2024-09-20', '2024-12-20', '2025-01-17'];
    const chains = {};
    expirations.forEach(exp => {
      const dte = Math.max(1, Math.floor((new Date(exp) - new Date()) / 86400000));
      const strikes = [];
      const strikeStep = price > 500 ? 5 : price > 100 ? 2.5 : price > 50 ? 1 : 0.5;
      const baseStrike = Math.round(price / strikeStep) * strikeStep;
      for (let i = -15; i <= 15; i++) {
        const strike = baseStrike + i * strikeStep;
        if (strike <= 0) continue;
        const itm = price - strike;
        const moneyness = itm / price;
        const iv = rand(0.15, 0.65) + Math.abs(moneyness) * rand(0.05, 0.2);
        const callBid = Math.max(0, itm + rand(0, 3));
        const callAsk = callBid + rand(0.05, 0.5);
        const putBid = Math.max(0, -itm + rand(0, 3));
        const putAsk = putBid + rand(0.05, 0.5);
        const delta = clamp(0.5 + moneyness * 2 + rand(-0.1, 0.1), 0, 1);
        strikes.push({
          strike, expiration: exp, dte,
          call: {
            bid: callBid, ask: callAsk, last: (callBid + callAsk) / 2,
            volume: randInt(0, 5000), oi: randInt(100, 50000),
            iv: iv, delta: delta, gamma: rand(0.001, 0.05),
            theta: -rand(0.01, 0.3), vega: rand(0.01, 0.5), rho: rand(0, 0.1),
            itm: itm > 0,
          },
          put: {
            bid: putBid, ask: putAsk, last: (putBid + putAsk) / 2,
            volume: randInt(0, 5000), oi: randInt(100, 50000),
            iv: iv + rand(-0.02, 0.02), delta: -(1 - delta), gamma: rand(0.001, 0.05),
            theta: -rand(0.01, 0.3), vega: rand(0.01, 0.5), rho: -rand(0, 0.1),
            itm: itm < 0,
          },
        });
      }
      chains[exp] = strikes;
    });
    return { expirations, chains, ivRank: rand(5, 95), ivPercentile: rand(10, 90) };
  }

  // ---- Generate News ---- //
  const NEWS_TEMPLATES = [
    '{company} Reports {adj} Q{q} Earnings, Beats Revenue Estimate',
    '{company} Announces ${amount}B Share Buyback Program',
    '{company} Stock {dir} After Analyst {action} from {firm}',
    'Breaking: {company} to Acquire {target} for ${amount}B',
    '{company} CEO Comments on AI Strategy at Annual Meeting',
    '{sector} Stocks {dir} as Treasury Yields {yieldDir}',
    'Fed Officials Signal {fedAction} at Next Meeting',
    '{company} Raises Full-Year Guidance Above Consensus',
    'Options Activity Surges in {company} Ahead of {event}',
    '{company} Expands Into {market} With New Partnership',
    'Short Sellers Target {company}, Float Shorted Rises to {pct}%',
    '{company} Files 10-K Report With SEC',
  ];
  const FIRMS = ['Goldman Sachs', 'Morgan Stanley', 'JPMorgan', 'BofA Securities', 'Citi', 'Wells Fargo', 'Jefferies', 'Barclays', 'UBS', 'Deutsche Bank', 'RBC', 'Piper Sandler'];
  const SENTIMENTS = ['bullish', 'bearish', 'neutral'];

  function generateNews(count = 30) {
    const news = [];
    const syms = Object.keys(TICKERS);
    for (let i = 0; i < count; i++) {
      const sym = pick(syms);
      const stock = TICKERS[sym];
      const template = pick(NEWS_TEMPLATES);
      const headline = template
        .replace('{company}', stock.name.replace(/[.,]?\s*(Inc|Corp|Co|plc|Ltd)\.?$/i, ''))
        .replace('{adj}', pick(['Strong', 'Mixed', 'Record', 'Better-Than-Expected', 'Disappointing']))
        .replace('{q}', pick(['1', '2', '3', '4']))
        .replace('{amount}', fmt(rand(0.5, 50), 1))
        .replace('{dir}', pick(['Surge', 'Slide', 'Rally', 'Dip', 'Edge Higher', 'Fall']))
        .replace('{action}', pick(['Upgrade', 'Downgrade', 'Initiation']))
        .replace('{firm}', pick(FIRMS))
        .replace('{target}', pick(syms))
        .replace('{sector}', stock.sector)
        .replace('{yieldDir}', pick(['Rise', 'Fall', 'Stabilize']))
        .replace('{fedAction}', pick(['Rate Hold', 'Potential Cut', 'Hawkish Stance', 'Dovish Pivot']))
        .replace('{event}', pick(['Earnings', 'FDA Decision', 'Product Launch', 'Investor Day']))
        .replace('{market}', pick(['European', 'Asian', 'Latin American', 'Middle Eastern']))
        .replace('{pct}', fmt(rand(5, 25), 1));

      const sentiment = pick(SENTIMENTS);
      news.push({
        id: i,
        time: new Date(Date.now() - randInt(0, 86400000 * 3)),
        ticker: sym,
        headline,
        source: pick(['Reuters', 'Bloomberg', 'WSJ', 'CNBC', 'AP', 'PR Newswire', 'SEC Filing', 'Dow Jones']),
        sentiment,
        confidence: rand(0.5, 0.98),
        sector: stock.sector,
      });
    }
    return news.sort((a, b) => b.time - a.time);
  }

  // ---- Initialize Everything ---- //
  function init() {
    initLiveState();
    initIndices();
    initSectors();
    initFx();
    initCommodities();
    initCrypto();
    initBonds();
  }

  function tick() {
    tickPrices();
    tickIndices();
    tickSectors();
    tickFx();
    tickCommodities();
    tickCrypto();
    tickBonds();
  }

  // ---- Public API ---- //
  return {
    init, tick,
    get stocks() { return liveState; },
    get prevPrices() { return prevPrices; },
    get indices() { return indexState; },
    get sectors() { return sectorState; },
    get fx() { return fxState; },
    get commodities() { return commodityState; },
    get crypto() { return cryptoState; },
    get bonds() { return bondState; },
    get econEvents() { return ECON_EVENTS; },
    get tickers() { return TICKERS; },
    getStock: sym => liveState[sym],
    getOHLC: (sym, days = 365) => generateOHLC((TICKERS[sym] || { price: 100 }).price, days),
    getIntradayOHLC: (sym, days, intervalMin) => generateIntradayOHLC((TICKERS[sym] || { price: 100 }).price, days, intervalMin),
    getFundamentals: sym => generateFundamentals(sym),
    getOptionsChain: sym => generateOptionsChain(sym),
    getNews: (count) => generateNews(count),
    fmt, fmtPct, fmtInt, fmtB, rand, randInt, pick, clamp,
    generateSparkline, generateOHLC, generateIntradayOHLC,
  };
})();
