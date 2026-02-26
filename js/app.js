/* ============================================================
   APP.JS — Main Application Controller
   Routing, navigation, tabs, hotkeys, clock, data ticking
   ============================================================ */

const App = (() => {
    let currentModule = 'dashboard';
    let currentTicker = null;
    let tickInterval = null;
    let tabs = [{ id: 'main', label: 'Dashboard', module: 'dashboard', ticker: null }];
    let activeTab = 'main';
    let tabCounter = 1;

    const MODULES = {
        dashboard: { label: 'Dashboard', icon: '◉', mod: () => DashboardModule },
        equity: { label: 'Equities', icon: '📈', mod: () => EquityModule },
        options: { label: 'Options', icon: '⊕', mod: () => OptionsModule },
        'fixed-income': { label: 'Fixed Income', icon: '📊', mod: () => FixedIncomeModule },
        forex: { label: 'Forex', icon: '💱', mod: () => ForexModule },
        crypto: { label: 'Crypto', icon: '₿', mod: () => CryptoModule },
        economics: { label: 'Economics', icon: '🌐', mod: () => EconomicsModule },
        screener: { label: 'Screener', icon: '🔍', mod: () => ScreenerModule },
        news: { label: 'News', icon: '📰', mod: () => NewsModule },
        portfolio: { label: 'Portfolio', icon: '💼', mod: () => PortfolioModule },
        watchlist: { label: 'Watchlists', icon: '★', mod: () => WatchlistModule },
        alerts: { label: 'Alerts', icon: '⚡', mod: () => WatchlistModule }, // same module
        export: { label: 'Export', icon: '↗', mod: () => ExportModule },
    };

    function init() {
        MarketData.init();
        setupClock();
        setupSidebar();
        setupCommandBar();
        setupHotkeys();
        setupTabs();
        renderModule('dashboard');
        startTicking();
        updateMarketStatus();
        toast('TerminalX loaded — real-time data streaming active', 'success');
    }

    // ---- Navigation ---- //
    function navigate(module, ticker) {
        currentModule = module;
        currentTicker = ticker || null;
        // Update sidebar
        document.querySelectorAll('.sidebar__item').forEach(item => {
            item.classList.toggle('active', item.dataset.module === module);
        });
        // Update or create tab
        const existingTab = tabs.find(t => t.module === module && t.ticker === ticker);
        if (existingTab) {
            activeTab = existingTab.id;
        } else {
            const id = 'tab_' + (++tabCounter);
            const label = ticker ? `${ticker}` : MODULES[module]?.label || module;
            tabs.push({ id, label, module, ticker });
            activeTab = id;
        }
        renderTabs();
        renderModule(module, ticker);
        // Update status bar
        const statusEl = document.getElementById('status-module');
        if (statusEl) statusEl.textContent = `Module: ${MODULES[module]?.label || module}`;
    }

    function renderModule(module, ticker) {
        const container = document.getElementById('main-content');
        if (!container) return;
        const modEntry = MODULES[module];
        if (!modEntry) {
            container.innerHTML = `<div style="padding:40px;text-align:center;color:var(--text-tertiary)">
        <h2>Module not found: ${module}</h2></div>`;
            return;
        }
        const modInstance = modEntry.mod();
        if (modInstance && modInstance.render) {
            modInstance.render(container, ticker);
        }
    }

    // ---- Sidebar ---- //
    function setupSidebar() {
        document.querySelectorAll('.sidebar__item[data-module]').forEach(item => {
            item.addEventListener('click', () => {
                navigate(item.dataset.module);
            });
        });
    }

    // ---- Tab Bar ---- //
    function setupTabs() {
        document.getElementById('tab-add')?.addEventListener('click', () => {
            navigate('dashboard');
        });
        renderTabs();
    }

    function renderTabs() {
        const bar = document.getElementById('tab-bar');
        if (!bar) return;
        const addBtn = document.getElementById('tab-add');
        // Remove old tabs
        bar.querySelectorAll('.tab').forEach(t => t.remove());

        tabs.forEach(tab => {
            const el = document.createElement('div');
            el.className = 'tab' + (tab.id === activeTab ? ' active' : '');
            el.dataset.tab = tab.id;
            el.innerHTML = `<span>${tab.label}</span>${tabs.length > 1 ? '<span class="tab__close">×</span>' : ''}`;
            el.addEventListener('click', (e) => {
                if (e.target.classList.contains('tab__close')) {
                    closeTab(tab.id);
                    return;
                }
                activeTab = tab.id;
                currentModule = tab.module;
                currentTicker = tab.ticker;
                renderTabs();
                renderModule(tab.module, tab.ticker);
                document.querySelectorAll('.sidebar__item').forEach(item => {
                    item.classList.toggle('active', item.dataset.module === tab.module);
                });
            });
            bar.insertBefore(el, addBtn);
        });
    }

    function closeTab(tabId) {
        if (tabs.length <= 1) return;
        const idx = tabs.findIndex(t => t.id === tabId);
        tabs = tabs.filter(t => t.id !== tabId);
        if (activeTab === tabId) {
            const newIdx = Math.min(idx, tabs.length - 1);
            activeTab = tabs[newIdx].id;
            currentModule = tabs[newIdx].module;
            currentTicker = tabs[newIdx].ticker;
            renderModule(currentModule, currentTicker);
        }
        renderTabs();
    }

    // ---- Command Bar ---- //
    function setupCommandBar() {
        const input = document.getElementById('command-input');
        const dropdown = document.getElementById('autocomplete-dropdown');
        if (!input || !dropdown) return;

        input.addEventListener('input', () => {
            const q = input.value.trim().toUpperCase();
            if (q.length < 1) { dropdown.classList.remove('active'); return; }

            const tickers = MarketData.tickers;
            const matches = Object.entries(tickers)
                .filter(([sym, info]) => sym.includes(q) || info.name.toUpperCase().includes(q))
                .slice(0, 10);

            if (matches.length === 0) { dropdown.classList.remove('active'); return; }

            dropdown.innerHTML = matches.map(([sym, info]) => `
        <div class="command-bar__autocomplete-item" data-sym="${sym}">
          <span class="ticker">${sym}</span>
          <span class="name">${info.name}</span>
          <span class="type">${info.exchange}</span>
        </div>`).join('');
            dropdown.classList.add('active');

            dropdown.querySelectorAll('.command-bar__autocomplete-item').forEach(item => {
                item.addEventListener('click', () => {
                    navigate('equity', item.dataset.sym);
                    input.value = '';
                    dropdown.classList.remove('active');
                    input.blur();
                });
            });
        });

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const q = input.value.trim().toUpperCase();
                if (MarketData.tickers[q]) {
                    navigate('equity', q);
                    input.value = '';
                    dropdown.classList.remove('active');
                    input.blur();
                } else {
                    // Try to find partial match
                    const match = Object.keys(MarketData.tickers).find(s => s.includes(q));
                    if (match) {
                        navigate('equity', match);
                        input.value = '';
                        dropdown.classList.remove('active');
                        input.blur();
                    }
                }
            }
            if (e.key === 'Escape') {
                input.value = '';
                dropdown.classList.remove('active');
                input.blur();
            }
        });

        input.addEventListener('blur', () => {
            setTimeout(() => dropdown.classList.remove('active'), 200);
        });
    }

    // ---- Hotkeys ---- //
    function setupHotkeys() {
        const overlay = document.getElementById('hotkey-overlay');
        const cmdInput = document.getElementById('command-input');

        document.addEventListener('keydown', (e) => {
            // Don't intercept when typing in inputs
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
                if (e.key === 'Escape') {
                    e.target.blur();
                    overlay?.classList.remove('active');
                }
                return;
            }

            // Navigation shortcuts
            const moduleKeys = {
                '1': 'dashboard', '2': 'equity', '3': 'options', '4': 'fixed-income',
                '5': 'forex', '6': 'crypto', '7': 'economics', '8': 'screener',
                '9': 'news', '0': 'portfolio',
            };
            if (moduleKeys[e.key]) { navigate(moduleKeys[e.key]); return; }

            switch (e.key) {
                case '?':
                    overlay?.classList.toggle('active');
                    break;
                case '/':
                    e.preventDefault();
                    cmdInput?.focus();
                    break;
                case 'Escape':
                    overlay?.classList.remove('active');
                    break;
                case 'w':
                case 'W':
                    navigate('watchlist');
                    break;
                case 'a':
                case 'A':
                    navigate('alerts');
                    break;
                case 'e':
                case 'E':
                    navigate('export');
                    break;
                case 't':
                case 'T':
                    navigate('dashboard');
                    break;
            }
        });

        // Close overlay on click outside
        overlay?.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.classList.remove('active');
        });

        // Hotkey button
        document.getElementById('btn-hotkeys')?.addEventListener('click', () => {
            overlay?.classList.toggle('active');
        });
    }

    // ---- Clock ---- //
    function setupClock() {
        function updateClock() {
            const now = new Date();
            const el = document.getElementById('clock');
            if (el) {
                el.textContent = now.toLocaleDateString('en-US', {
                    weekday: 'short', month: 'short', day: 'numeric',
                }) + ' ' + now.toLocaleTimeString('en-US', {
                    hour: '2-digit', minute: '2-digit', second: '2-digit',
                });
            }
        }
        updateClock();
        setInterval(updateClock, 1000);
    }

    function updateMarketStatus() {
        const now = new Date();
        const hour = now.getHours();
        const day = now.getDay();
        const isOpen = day >= 1 && day <= 5 && hour >= 9 && hour < 16;
        const dot = document.getElementById('market-dot');
        const text = document.getElementById('market-status-text');
        if (dot) dot.className = 'command-bar__market-dot' + (isOpen ? '' : ' closed');
        if (text) text.textContent = isOpen ? 'MARKET OPEN' : 'MARKET CLOSED';
    }

    // ---- Data Ticking ---- //
    function startTicking() {
        tickInterval = setInterval(() => {
            MarketData.tick();
            // Update current module
            const modEntry = MODULES[currentModule];
            if (modEntry) {
                const modInstance = modEntry.mod();
                if (modInstance && modInstance.update) modInstance.update();
            }
        }, 1000);
    }

    // ---- Toast Notifications ---- //
    function toast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const el = document.createElement('div');
        el.className = 'toast toast--' + type;
        el.textContent = message;
        container.appendChild(el);
        setTimeout(() => {
            el.style.opacity = '0';
            el.style.transform = 'translateX(100%)';
            el.style.transition = 'all 0.3s ease';
            setTimeout(() => el.remove(), 300);
        }, 4000);
    }

    // ---- Workspace ---- //
    const workspaceSelector = document.getElementById('workspace-selector');
    if (workspaceSelector) {
        workspaceSelector.addEventListener('click', () => {
            const name = prompt('Enter workspace name:', 'Default');
            if (name) {
                document.getElementById('workspace-name').textContent = name;
                localStorage.setItem('tx_workspace', name);
                toast(`Workspace "${name}" saved`, 'success');
            }
        });
    }

    // Logo click goes to dashboard
    document.getElementById('logo')?.addEventListener('click', () => navigate('dashboard'));

    // ---- Boot ---- //
    document.addEventListener('DOMContentLoaded', init);

    return { navigate, toast, init };
})();
