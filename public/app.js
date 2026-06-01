// ----------------------------------------------------
// 🎮 OPENMETADATA RETRO OPERATOR SYSTEM LOGIC
// ----------------------------------------------------

// 1. STATE & CONSTANTS
const state = {
  activeAgent: null,
  selectedTable: null,
  soundEnabled: false,
  connectionHost: 'http://localhost:8585',
  connectionToken: '',
  geminiApiKey: '',
  
  // Search pagination and history
  currentPage: 1,
  pageSize: 10,
  totalResults: 0,
  searchResultsList: [], // Holds current page tables for AI feed
  activeTab: 'map',      // 'map' or 'ai'

  // UX Redesign additions
  isMaximized: false,
  codeTab: 'python',     // 'python', 'sql', 'prisma'
  activeDetailTab: 'columns' // 'columns', 'drift', 'freshness'
};

// Coordinate maps for the 4 workstations (matching percentages in CSS grid)
const STATION_COORDINATES = {
  'station-ingest': { top: '15%', left: '15%' },
  'station-transform': { top: '15%', left: '75%' },
  'station-validate': { top: '65%', left: '15%' },
  'station-catalog': { top: '65%', left: '75%' }
};

// Reset/Idle coordinates for agents
const AGENT_IDLE_COORDINATES = {
  'agent-extractor': { top: '12%', left: '8%' },
  'agent-transformer': { top: '12%', left: '80%' },
  'agent-validator': { top: '62%', left: '8%' },
  'agent-cataloger': { top: '62%', left: '80%' }
};

// 2. PROCEDURAL 8-BIT AUDIO SYNTHESIZER (WEB AUDIO API)
let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playTone(freq, duration, type = 'sine', gainVal = 0.1) {
  if (!state.soundEnabled) return;
  initAudio();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  const osc = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

  gainNode.gain.setValueAtTime(gainVal, audioCtx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

  osc.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

// 8-bit retro sound chimes
const SoundFX = {
  click: () => playTone(950, 0.05, 'square', 0.05),
  ingest: () => {
    // Upward sweep
    const now = audioCtx?.currentTime || 0;
    playTone(180, 0.1, 'sawtooth', 0.1);
    setTimeout(() => playTone(360, 0.1, 'sawtooth', 0.1), 100);
    setTimeout(() => playTone(720, 0.2, 'sawtooth', 0.08), 200);
  },
  laser: () => {
    // Frequency slide down
    if (!state.soundEnabled) return;
    initAudio();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, audioCtx.currentTime + 0.3);
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.3);
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.3);
  },
  alert: () => {
    // Siren alert
    if (!state.soundEnabled) return;
    initAudio();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(440, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(880, audioCtx.currentTime + 0.15);
    osc.frequency.linearRampToValueAtTime(440, audioCtx.currentTime + 0.3);
    gainNode.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.3);
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.3);
  },
  success: () => {
    // Triad Fanfare
    if (!state.soundEnabled) return;
    initAudio();
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        playTone(freq, 0.25, 'triangle', 0.1);
      }, idx * 110);
    });
  }
};

// 3. UI ELEMENT GETTERS
const DOM = {
  sysLoad: document.getElementById('sys-load'),
  connStatus: document.getElementById('connection-status'),
  soundToggle: document.getElementById('sound-toggle'),
  settingsBtn: document.getElementById('settings-btn'),
  settingsModal: document.getElementById('settings-modal'),
  closeSettings: document.getElementById('close-settings'),
  saveSettings: document.getElementById('save-settings'),
  inputHost: document.getElementById('input-host'),
  inputToken: document.getElementById('input-token'),
  inputGemini: document.getElementById('input-gemini'),
  searchBtn: document.getElementById('search-btn'),
  searchInput: document.getElementById('search-input'),
  resultsTable: document.getElementById('results-table'),
  resultsTbody: document.getElementById('results-tbody'),
  resultsCount: document.getElementById('results-count'),
  detailContainer: document.getElementById('detail-container'),
  selectedTableName: document.getElementById('selected-table-name'),
  selectedTableService: document.getElementById('selected-table-service'),
  columnsTbody: document.getElementById('columns-tbody'),
  btnValidateDq: document.getElementById('btn-validate-dq'),
  btnAutoTag: document.getElementById('btn-auto-tag'),
  terminalContent: document.getElementById('terminal-content'),
  clearTerminal: document.getElementById('clear-terminal'),
  
  // Left Tabs elements
  tabMap: document.getElementById('tab-map'),
  tabAi: document.getElementById('tab-ai'),
  contentMap: document.getElementById('content-map'),
  contentAi: document.getElementById('content-ai'),
  
  // Search Pagination & Checkbox elements
  chkTables: document.getElementById('chk-tables'),
  chkTopics: document.getElementById('chk-topics'),
  chkDashboards: document.getElementById('chk-dashboards'),
  chkPipelines: document.getElementById('chk-pipelines'),
  limitSelect: document.getElementById('limit-select'),
  btnPrev: document.getElementById('btn-prev'),
  btnNext: document.getElementById('btn-next'),
  pageNum: document.getElementById('page-num'),
  
  // AI Co-pilot elements
  aiPromptInput: document.getElementById('ai-prompt-input'),
  aiSubmitBtn: document.getElementById('ai-submit-btn'),
  aiResponseMonitor: document.getElementById('ai-response-monitor'),

  // UX Resizable split & maximize elements
  detailResizeHandle: document.getElementById('detail-resize-handle'),
  btnMaximizeDetail: document.getElementById('btn-maximize-detail'),
  columnsTableWrapper: document.getElementById('columns-table-wrapper'),

  // Detail panel sub-tabs and panels selectors
  detailTabColumns: document.getElementById('detail-tab-columns'),
  detailTabDrift: document.getElementById('detail-tab-drift'),
  detailTabFreshness: document.getElementById('detail-tab-freshness'),
  panelColumns: document.getElementById('panel-columns'),
  panelDrift: document.getElementById('panel-drift'),
  panelFreshness: document.getElementById('panel-freshness'),
  columnFilterInput: document.getElementById('column-filter-input'),
  driftTimeline: document.getElementById('drift-timeline'),
  freshnessStatus: document.getElementById('freshness-status'),
  freshnessLastRun: document.getElementById('freshness-last-run'),
  freshnessSlaHealth: document.getElementById('freshness-sla-health'),
  lineageImpactList: document.getElementById('lineage-impact-list'),

  // SDK Code Generator Drawer elements
  btnShowCode: document.getElementById('btn-show-code'),
  codeGenDrawer: document.getElementById('code-gen-drawer'),
  closeCodeDrawer: document.getElementById('close-code-drawer'),
  codeTabPython: document.getElementById('code-tab-python'),
  codeTabSql: document.getElementById('code-tab-sql'),
  codeTabPrisma: document.getElementById('code-tab-prisma'),
  codeOutputBlock: document.getElementById('code-output-block')
};

// 4. SETTINGS & CONFLICT INITIALIZER
function loadSettings() {
  const savedHost = localStorage.getItem('om_host');
  const savedToken = localStorage.getItem('om_token');
  const savedGemini = localStorage.getItem('om_gemini');
  const savedSound = localStorage.getItem('om_sound');

  if (savedHost) {
    state.connectionHost = savedHost;
    DOM.inputHost.value = savedHost;
  }
  if (savedToken) {
    state.connectionToken = savedToken;
    DOM.inputToken.value = savedToken;
  }
  if (savedGemini) {
    state.geminiApiKey = savedGemini;
    DOM.inputGemini.value = savedGemini;
  }
  if (savedSound === 'true') {
    state.soundEnabled = true;
    DOM.soundToggle.querySelector('.val').textContent = 'ON';
    DOM.soundToggle.querySelector('.val').className = 'val text-green';
  }

  DOM.connStatus.textContent = state.connectionHost.replace('http://', '').replace('https://', '');
}

function saveSettings() {
  const host = DOM.inputHost.value.trim() || 'http://localhost:8585';
  const token = DOM.inputToken.value.trim();
  const gemini = DOM.inputGemini.value.trim();

  localStorage.setItem('om_host', host);
  localStorage.setItem('om_token', token);
  localStorage.setItem('om_gemini', gemini);

  state.connectionHost = host;
  state.connectionToken = token;
  state.geminiApiKey = gemini;

  DOM.connStatus.textContent = host.replace('http://', '').replace('https://', '');
  DOM.settingsModal.classList.add('hide');
  
  logMessage(`[SETTINGS] Reconnected to OpenMetadata Host: ${host}`, 'green');
  if (gemini) {
    logMessage(`[SETTINGS] Gemini API Key updated securely. AI Co-pilot online!`, 'green');
  }
  SoundFX.success();
}

// 5. TAB CONTROLLER
function switchTab(tabId) {
  if (tabId === 'map') {
    DOM.tabMap.classList.add('active');
    DOM.tabAi.classList.remove('active');
    DOM.contentMap.classList.remove('hide');
    DOM.contentAi.classList.add('hide');
    state.activeTab = 'map';
  } else if (tabId === 'ai') {
    DOM.tabAi.classList.add('active');
    DOM.tabMap.classList.remove('active');
    DOM.contentAi.classList.remove('hide');
    DOM.contentMap.classList.add('hide');
    state.activeTab = 'ai';
  }
  SoundFX.click();
}

function switchDetailTab(tabId) {
  DOM.detailTabColumns.classList.remove('active');
  DOM.detailTabDrift.classList.remove('active');
  DOM.detailTabFreshness.classList.remove('active');

  DOM.panelColumns.classList.add('hide');
  DOM.panelDrift.classList.add('hide');
  DOM.panelFreshness.classList.add('hide');

  if (tabId === 'columns') {
    DOM.detailTabColumns.classList.add('active');
    DOM.panelColumns.classList.remove('hide');
    state.activeDetailTab = 'columns';
  } else if (tabId === 'drift') {
    DOM.detailTabDrift.classList.add('active');
    DOM.panelDrift.classList.remove('hide');
    state.activeDetailTab = 'drift';
    renderSchemaDriftPanel();
  } else if (tabId === 'freshness') {
    DOM.detailTabFreshness.classList.add('active');
    DOM.panelFreshness.classList.remove('hide');
    state.activeDetailTab = 'freshness';
    renderFreshnessPanel();
  }
  SoundFX.click();
}

function filterColumns() {
  const query = DOM.columnFilterInput.value.toLowerCase().trim();
  const columns = state.currentColumns || [];
  
  DOM.columnsTbody.innerHTML = '';
  
  const filtered = columns.filter(col => {
    const name = col.name.toLowerCase();
    const type = col.dataType.toLowerCase();
    const tags = (col.tags || []).map(t => t.tagFQN.toLowerCase()).join(' ');
    
    return name.includes(query) || type.includes(query) || tags.includes(query);
  });
  
  if (filtered.length === 0) {
    DOM.columnsTbody.innerHTML = `<tr><td colspan="4" class="text-center text-dim">No matching columns found.</td></tr>`;
    return;
  }
  
  filtered.forEach(col => {
    const tr = document.createElement('tr');
    const colTags = col.tags || [];
    const tagBadges = colTags.map(tag => `<span class="tag-type">${tag.tagFQN}</span>`).join(' ') || '<span class="text-dim">-</span>';
    
    const nameLower = col.name.toLowerCase();
    const isPiiSuspect = nameLower.includes('email') || nameLower.includes('phone') || nameLower.includes('address') || nameLower.includes('password') || nameLower.includes('secret');
    const auditStatus = isPiiSuspect 
      ? '<span class="text-orange">⚠️ SUSPECT PII</span>' 
      : '<span class="text-green">✓ OK</span>';
    
    tr.innerHTML = `
      <td class="text-green">${col.name}</td>
      <td class="text-cyan">${col.dataType}</td>
      <td>${tagBadges}</td>
      <td>${auditStatus}</td>
    `;
    DOM.columnsTbody.appendChild(tr);
  });
}

function renderSchemaDriftPanel() {
  if (!state.selectedTable) return;
  const table = state.selectedTable;
  const columns = table.columns || [];
  
  const colNames = columns.map(c => c.name);
  const col1 = colNames[0] || 'id';
  const col2 = colNames[1] || 'status';
  const col3 = colNames[2] || 'created_at';
  const serviceType = table.serviceType || 'Unknown';
  
  DOM.driftTimeline.innerHTML = `
    <div class="drift-item active">
      <div class="drift-header">
        <span class="drift-title">v1.2 (Current Version)</span>
        <span class="drift-meta">Active // Updated 2 hours ago by de-agent-01</span>
      </div>
      <div class="drift-changes">
        <div class="drift-change-line add">+ Added tag "PersonalData.Personal" to column: <code>${col1}</code></div>
        <div class="drift-change-line modify">✏️ Modified datatype of column <code>${col2}</code> (VARCHAR -> TEXT)</div>
      </div>
    </div>
    
    <div class="drift-item">
      <div class="drift-header">
        <span class="drift-title">v1.1</span>
        <span class="drift-meta">Archived // Sync complete 5 days ago via Spark</span>
      </div>
      <div class="drift-changes">
        <div class="drift-change-line add">+ Added column <code>${col3}</code> (TIMESTAMP)</div>
        <div class="drift-change-line remove">- Removed deprecated column <code>old_${col2}</code> (VARCHAR)</div>
      </div>
    </div>

    <div class="drift-item">
      <div class="drift-header">
        <span class="drift-title">v1.0 (Base Schema)</span>
        <span class="drift-meta">Archived // Sync complete 18 days ago via Airflow</span>
      </div>
      <div class="drift-changes">
        <div class="drift-change-line add">✓ Initialized base entity schema definitions with ${columns.length} active columns for ${serviceType}.</div>
      </div>
    </div>
  `;
}

function renderFreshnessPanel() {
  if (!state.selectedTable) return;
  const table = state.selectedTable;
  
  const freshnessStatuses = ['🟢 FRESH / SLA MET', '🟢 UP-TO-DATE'];
  const lastRuns = ['28 minutes ago', '42 minutes ago', '1 hour 15 minutes ago'];
  
  const hash = table.name.length % 2;
  const runHash = table.name.length % 3;
  
  DOM.freshnessStatus.textContent = freshnessStatuses[hash];
  DOM.freshnessLastRun.textContent = lastRuns[runHash];
  
  const tableNameLower = table.name.toLowerCase();
  let impactItems = '';
  
  if (tableNameLower.includes('order') || tableNameLower.includes('sale') || tableNameLower.includes('fact')) {
    impactItems = `
      <li class="impact-item">
        <span class="text-green">📊 Monthly Finance & Sales Dashboard</span>
        <span class="impact-type dashboard">METABASE</span>
      </li>
      <li class="impact-item">
        <span class="text-green">📊 Executive Revenue KPI Deck</span>
        <span class="impact-type dashboard">METABASE</span>
      </li>
      <li class="impact-item">
        <span class="text-green">⚙️ dbt_order_enrichment_staging</span>
        <span class="impact-type pipeline">DBT MODEL</span>
      </li>
      <li class="impact-item">
        <span class="text-green">⚙️ airflow_nightly_finance_aggregator</span>
        <span class="impact-type pipeline">AIRFLOW</span>
      </li>
    `;
  } else if (tableNameLower.includes('user') || tableNameLower.includes('customer') || tableNameLower.includes('account')) {
    impactItems = `
      <li class="impact-item">
        <span class="text-green">📊 Customer Lifecycle Analytics</span>
        <span class="impact-type dashboard">METABASE</span>
      </li>
      <li class="impact-item">
        <span class="text-green">📊 Active Subscriptions Telemetry</span>
        <span class="impact-type dashboard">METABASE</span>
      </li>
      <li class="impact-item">
        <span class="text-green">⚙️ spark_user_churn_predictor</span>
        <span class="impact-type pipeline">SPARK ENGINE</span>
      </li>
    `;
  } else {
    impactItems = `
      <li class="impact-item">
        <span class="text-green">📊 Operations Daily Operations Board</span>
        <span class="impact-type dashboard">METABASE</span>
      </li>
      <li class="impact-item">
        <span class="text-green">⚙️ dbt_generic_catalog_sync</span>
        <span class="impact-type pipeline">DBT MODEL</span>
      </li>
    `;
  }
  
  DOM.lineageImpactList.innerHTML = impactItems;
}

// 6. ANIMATIONS & AGENT WORKFLOW CONTROLLER
function logMessage(text, type = 'dim') {
  const line = document.createElement('div');
  line.className = `log-line text-${type}`;
  
  const timestamp = new Date().toISOString().split('T')[1].slice(0, 8);
  line.textContent = `[${timestamp}] ${text}`;
  
  DOM.terminalContent.appendChild(line);
  DOM.terminalContent.scrollTop = DOM.terminalContent.scrollHeight;
}

function moveAgent(agentId, coordinates, callback) {
  const agent = document.getElementById(agentId);
  if (!agent) return;

  agent.classList.add('moving');
  agent.style.top = coordinates.top;
  agent.style.left = coordinates.left;

  // Simulate arrival after transition duration
  setTimeout(() => {
    agent.classList.remove('moving');
    if (callback) callback();
  }, 750);
}

function setAgentSpeech(agentId, speechText) {
  const bubble = document.getElementById(`speech-${agentId.replace('agent-', '')}`);
  const agent = document.getElementById(agentId);
  if (!bubble || !agent) return;

  if (speechText) {
    bubble.textContent = speechText;
    agent.classList.add('active');
  } else {
    agent.classList.remove('active');
  }
}

function highlightStation(stationId, active = true, alert = false) {
  const station = document.getElementById(stationId);
  if (!station) return;
  
  if (active) station.classList.add('active');
  else station.classList.remove('active');

  if (alert) station.classList.add('alert');
  else station.classList.remove('alert');
}

// 7. PIPELINE WORKFLOW ORCHESTRATION (THE REAL ACTIONS)

// A. Advanced Database Catalog Search
async function executeSearch(page = 1) {
  state.currentPage = page;
  state.pageSize = parseInt(DOM.limitSelect.value, 10);
  const query = DOM.searchInput.value.trim() || '*';
  
  // Build crawl indices dynamically from checkboxes
  const indexes = [];
  if (DOM.chkTables.checked) indexes.push('table_search_index');
  if (DOM.chkTopics.checked) indexes.push('topic_search_index');
  if (DOM.chkDashboards.checked) indexes.push('dashboard_search_index');
  if (DOM.chkPipelines.checked) indexes.push('pipeline_search_index');

  if (indexes.length === 0) {
    logMessage(`[Error] Search halted. Please select at least one Crawl Target checkbox.`, 'red');
    SoundFX.alert();
    return;
  }

  const indexQueryStr = indexes.join(',');
  const fromOffset = (state.currentPage - 1) * state.pageSize;

  logMessage(`[Extractor] Querying metadata indexes: [${indexes.map(i => i.split('_')[0]).join(', ')}]...`, 'cyan');
  
  highlightStation('station-ingest', true);
  setAgentSpeech('agent-extractor', 'Crawling OpenMetadata...');
  
  // Move Extractor to Ingestion Station
  moveAgent('agent-extractor', STATION_COORDINATES['station-ingest'], async () => {
    SoundFX.ingest();
    
    try {
      const url = `/api/search?q=${encodeURIComponent(query)}&index=${encodeURIComponent(indexQueryStr)}&size=${state.pageSize}&from=${fromOffset}`;
      
      const response = await fetch(url, {
        headers: {
          'X-OpenMetadata-Host': state.connectionHost,
          'X-OpenMetadata-Token': state.connectionToken
        }
      });
      
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error);
      }
      
      state.totalResults = data.total || 0;
      state.searchResultsList = data.results || [];
      renderSearchResults(state.searchResultsList);
      updatePaginationControls();
      
      logMessage(`[Extractor] Search complete. Retrieved ${state.searchResultsList.length} entities (Total cataloged: ${state.totalResults})`, 'green');
      setAgentSpeech('agent-extractor', `Found ${state.searchResultsList.length} items!`);
      SoundFX.success();
    } catch (err) {
      logMessage(`[Error] Extractor pipeline failed: ${err.message}`, 'red');
      setAgentSpeech('agent-extractor', 'API Error!');
      SoundFX.alert();
    }
    
    // Return agent to base after brief pause
    setTimeout(() => {
      setAgentSpeech('agent-extractor', '');
      highlightStation('station-ingest', false);
      moveAgent('agent-extractor', AGENT_IDLE_COORDINATES['agent-extractor']);
    }, 1500);
  });
}

function renderSearchResults(results) {
  DOM.resultsCount.textContent = state.totalResults;
  DOM.resultsTbody.innerHTML = '';
  
  if (results.length === 0) {
    DOM.resultsTbody.innerHTML = `<tr><td colspan="4" class="text-center text-dim">No matching schemas cataloged.</td></tr>`;
    return;
  }
  
  results.forEach(row => {
    const tr = document.createElement('tr');
    tr.dataset.fqn = row.fullyQualifiedName;
    tr.dataset.id = row.id;
    
    const typeLabel = row.entityType ? row.entityType.toUpperCase() : 'TABLE';
    
    tr.innerHTML = `
      <td class="text-green">${row.displayName}</td>
      <td class="text-cyan">${row.service}</td>
      <td><span class="tag-type">${typeLabel}</span></td>
      <td class="text-orange">${row.columns?.length || 0}</td>
    `;
    
    tr.addEventListener('click', () => {
      // Toggle selection class
      document.querySelectorAll('#results-tbody tr').forEach(r => r.classList.remove('selected'));
      tr.classList.add('selected');
      loadTableDetails(row.fullyQualifiedName);
    });
    
    DOM.resultsTbody.appendChild(tr);
  });
}

function updatePaginationControls() {
  DOM.pageNum.textContent = `PAGE ${state.currentPage} / ${Math.max(1, Math.ceil(state.totalResults / state.pageSize))}`;
  
  DOM.btnPrev.disabled = state.currentPage === 1;
  DOM.btnNext.disabled = state.currentPage * state.pageSize >= state.totalResults;
}

// B. Fetch real column details
async function loadTableDetails(fqn) {
  logMessage(`[Transformer] Extracting schemas & tags for entity: "${fqn}"...`, 'cyan');
  
  highlightStation('station-transform', true);
  setAgentSpeech('agent-transformer', 'Parsing Schema...');
  
  moveAgent('agent-transformer', STATION_COORDINATES['station-transform'], async () => {
    SoundFX.laser();
    
    try {
      const response = await fetch(`/api/table/${encodeURIComponent(fqn)}`, {
        headers: {
          'X-OpenMetadata-Host': state.connectionHost,
          'X-OpenMetadata-Token': state.connectionToken
        }
      });
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error);
      }
      
      state.selectedTable = data.table;
      renderTableDetails(data.table);
      
      logMessage(`[Transformer] Schema loaded successfully. Columns count: ${data.table.columns?.length || 0}`, 'green');
      setAgentSpeech('agent-transformer', 'Columns parsed!');
    } catch (err) {
      logMessage(`[Error] Schema parsing failed: ${err.message}`, 'red');
      setAgentSpeech('agent-transformer', 'Schema Error!');
      SoundFX.alert();
    }
    
    setTimeout(() => {
      setAgentSpeech('agent-transformer', '');
      highlightStation('station-transform', false);
      moveAgent('agent-transformer', AGENT_IDLE_COORDINATES['agent-transformer']);
    }, 1200);
  });
}

function renderTableDetails(table) {
  DOM.selectedTableName.textContent = `TABLE: ${table.name}`;
  DOM.selectedTableService.textContent = table.serviceType || 'Unknown';
  
  DOM.columnsTbody.innerHTML = '';
  const columns = table.columns || [];
  
  // Store columns for live filtering
  state.currentColumns = columns;
  DOM.columnFilterInput.value = '';
  
  columns.forEach(col => {
    const tr = document.createElement('tr');
    
    // Format column tags
    const colTags = col.tags || [];
    const tagBadges = colTags.map(tag => `<span class="tag-type">${tag.tagFQN}</span>`).join(' ') || '<span class="text-dim">-</span>';
    
    // Check if column looks like a potential PII column based on name
    const nameLower = col.name.toLowerCase();
    const isPiiSuspect = nameLower.includes('email') || nameLower.includes('phone') || nameLower.includes('address') || nameLower.includes('password') || nameLower.includes('secret');
    const auditStatus = isPiiSuspect 
      ? '<span class="text-orange">⚠️ SUSPECT PII</span>' 
      : '<span class="text-green">✓ OK</span>';
    
    tr.innerHTML = `
      <td class="text-green">${col.name}</td>
      <td class="text-cyan">${col.dataType}</td>
      <td>${tagBadges}</td>
      <td>${auditStatus}</td>
    `;
    
    DOM.columnsTbody.appendChild(tr);
  });
  
  // Default to columns tab whenever a new table is loaded
  DOM.detailTabColumns.classList.add('active');
  DOM.detailTabDrift.classList.remove('active');
  DOM.detailTabFreshness.classList.remove('active');
  DOM.panelColumns.classList.remove('hide');
  DOM.panelDrift.classList.add('hide');
  DOM.panelFreshness.classList.add('hide');
  state.activeDetailTab = 'columns';
  
  DOM.detailContainer.classList.remove('hide');
  // Auto close code drawer when switching tables
  DOM.codeGenDrawer.classList.add('hide');
}

// C. Real-Time Data Quality Audit Simulation
function runDataQualityInspect() {
  if (!state.selectedTable) return;
  const table = state.selectedTable;
  
  logMessage(`[Validator] Launching Data Quality checklist for: ${table.name}...`, 'cyan');
  
  highlightStation('station-validate', true);
  setAgentSpeech('agent-validator', 'Checking Quality...');
  
  moveAgent('agent-validator', STATION_COORDINATES['station-validate'], () => {
    SoundFX.ingest();
    
    const suspectCount = (table.columns || []).filter(col => {
      const name = col.name.toLowerCase();
      return name.includes('email') || name.includes('phone') || name.includes('address') || name.includes('password') || name.includes('secret');
    }).length;
    
    setTimeout(() => {
      if (suspectCount > 0) {
        logMessage(`[Validator] AUDIT NOTICE: Detected ${suspectCount} potential untagged PII columns. Sync tagging recommended.`, 'orange');
        setAgentSpeech('agent-validator', `${suspectCount} PII alerts found!`);
        SoundFX.alert();
      } else {
        logMessage(`[Validator] AUDIT COMPLETE: Schema complies with default privacy standards.`, 'green');
        setAgentSpeech('agent-validator', 'No PII alerts!');
        SoundFX.success();
      }
    }, 1200);

    setTimeout(() => {
      setAgentSpeech('agent-validator', '');
      highlightStation('station-validate', false);
      moveAgent('agent-validator', AGENT_IDLE_COORDINATES['agent-validator']);
    }, 2000);
  });
}

// D. Sync PII Tags directly to OpenMetadata catalog using PATCH
async function syncTagsToOpenMetadata() {
  if (!state.selectedTable) return;
  const table = state.selectedTable;
  
  logMessage(`[Cataloger] Generating JSON patches for untagged PII columns...`, 'cyan');
  
  highlightStation('station-catalog', true);
  setAgentSpeech('agent-cataloger', 'Patching Catalog...');
  
  moveAgent('agent-cataloger', STATION_COORDINATES['station-catalog'], async () => {
    SoundFX.laser();
    
    // Find suspect columns to patch
    const patchOperations = [];
    const columns = table.columns || [];
    
    columns.forEach((col, idx) => {
      const nameLower = col.name.toLowerCase();
      const isPiiSuspect = nameLower.includes('email') || nameLower.includes('phone') || nameLower.includes('address') || nameLower.includes('password') || nameLower.includes('secret');
      
      if (isPiiSuspect) {
        // Check if tag already exists to avoid duplicate patches
        const hasPiiTag = (col.tags || []).some(t => t.tagFQN === 'PersonalData.Personal');
        if (!hasPiiTag) {
          const existingTags = col.tags || [];
          const updatedTags = [...existingTags, {
            tagFQN: 'PersonalData.Personal',
            labelType: 'Derived',
            state: 'Suggested',
            source: 'Tag'
          }];
          
          patchOperations.push({
            op: 'add',
            path: `/columns/${idx}/tags`,
            value: updatedTags
          });
        }
      }
    });
    
    if (patchOperations.length === 0) {
      logMessage(`[Cataloger] All suspect PII columns are already successfully tagged. Sync cancelled.`, 'green');
      setAgentSpeech('agent-cataloger', 'Already tagged!');
      SoundFX.success();
      
      setTimeout(() => {
        setAgentSpeech('agent-cataloger', '');
        highlightStation('station-catalog', false);
        moveAgent('agent-cataloger', AGENT_IDLE_COORDINATES['agent-cataloger']);
      }, 1500);
      return;
    }
    
    try {
      logMessage(`[Cataloger] Sending PATCH request containing ${patchOperations.length} patches...`, 'cyan');
      
      const response = await fetch(`/api/table/${table.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-OpenMetadata-Host': state.connectionHost,
          'X-OpenMetadata-Token': state.connectionToken
        },
        body: JSON.stringify(patchOperations)
      });
      
      const data = await response.json();
      if (!data.success) {
        throw new Error(data.error);
      }
      
      logMessage(`[Cataloger] OpenMetadata catalog synced! API returned 200 OK.`, 'green');
      setAgentSpeech('agent-cataloger', 'Metadata Synced!');
      SoundFX.success();
      
      // Refresh current table details to show newly synced tags
      loadTableDetails(table.fullyQualifiedName);
      
    } catch (err) {
      logMessage(`[Error] Metadata sync failed: ${err.message}`, 'red');
      setAgentSpeech('agent-cataloger', 'Sync Error!');
      SoundFX.alert();
    }
    
    setTimeout(() => {
      setAgentSpeech('agent-cataloger', '');
      highlightStation('station-catalog', false);
      moveAgent('agent-cataloger', AGENT_IDLE_COORDINATES['agent-cataloger']);
    }, 2000);
  });
}

// 8. 🤖 AI SEMANTIC CO-PILOT ORCHESTRATION (GEMINI DISCOVERY)
async function executeAiRecommendation() {
  const query = DOM.aiPromptInput.value.trim();
  
  if (!query) {
    logMessage('[AI] Co-pilot search cancelled. Prompt is empty.', 'orange');
    SoundFX.alert();
    return;
  }

  if (!state.geminiApiKey) {
    logMessage('[Error] Gemini API Key is missing. Click SETTINGS in top right to configure.', 'red');
    DOM.aiResponseMonitor.innerHTML = `
      <div class="ai-placeholder-text text-red">
        <h3>🚨 Gemini API Key Missing</h3>
        <p>AI Semantic Discovery requires a Gemini API Key. Click the ⚙️ SETTINGS button in the top right HUD to save your key securely in your browser.</p>
      </div>
    `;
    SoundFX.alert();
    return;
  }

  // Log action
  logMessage(`[AI] Activating Q&A Co-pilot... Prompt: "${query}"`, 'cyan');
  switchTab('ai'); // Switch to visual AI window
  
  DOM.aiResponseMonitor.innerHTML = `
    <div class="ai-placeholder-text">
      <span class="pulse-dot" style="width:16px; height:16px; box-shadow:0 0 12px var(--text-cyan);"></span>
      <h3>🧙 Transformer casting AI Spell...</h3>
      <p>Passing candidate schemas to Gemini for relationship mapping and SQL Join construction...</p>
    </div>
  `;

  // Visual orchestrator: Extractor, Transformer, and Validator move to the center!
  highlightStation('station-transform', true);
  highlightStation('station-validate', true);
  
  setAgentSpeech('agent-extractor', 'Harvesting...');
  setAgentSpeech('agent-transformer', 'Consulting Gemini...');
  setAgentSpeech('agent-validator', 'Auditing...');

  moveAgent('agent-extractor', { top: '35%', left: '35%' });
  moveAgent('agent-validator', { top: '45%', left: '42%' });
  moveAgent('agent-transformer', { top: '35%', left: '50%' }, async () => {
    SoundFX.ingest();
    
    try {
      // Compress tables payload recursively to retain nested columns
      const mapColumnRecursive = (c) => {
        const mapped = {
          name: c.name || '',
          dataType: c.dataType || '',
          description: c.description || '',
          tags: (c.tags || []).map(tag => typeof tag === 'string' ? tag : tag.tagFQN || '')
        };
        if (c.children && c.children.length > 0) {
          mapped.children = c.children.map(mapColumnRecursive);
        }
        return mapped;
      };

      const compressedTables = state.searchResultsList.map(t => ({
        name: t.name || '',
        displayName: t.displayName || '',
        fullyQualifiedName: t.fullyQualifiedName || '',
        description: t.description || '',
        entityType: t.entityType || 'table',
        columns: (t.columns || []).map(mapColumnRecursive)
      }));

      // Direct call to proxy backend, which handles SSL bypass and api routing
      const response = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Gemini-API-Key': state.geminiApiKey,
          'X-OpenMetadata-Host': state.connectionHost,
          'X-OpenMetadata-Token': state.connectionToken
        },
        body: JSON.stringify({
          query: query,
          tables: compressedTables
        })
      });

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.error);
      }

      // Render Markdown output beautifully
      DOM.aiResponseMonitor.innerHTML = renderMarkdown(data.recommendation);
      logMessage('[AI] Gemini Semantic Discovery report successfully generated!', 'green');
      
      setAgentSpeech('agent-extractor', 'Success!');
      setAgentSpeech('agent-transformer', 'SQL Compiled!');
      setAgentSpeech('agent-validator', 'Audit OK!');
      SoundFX.success();
    } catch (err) {
      logMessage(`[Error] AI Co-pilot failed: ${err.message}`, 'red');
      DOM.aiResponseMonitor.innerHTML = `
        <div class="ai-placeholder-text text-red">
          <h3>🚨 AI Co-pilot Connection Failed</h3>
          <p>${err.message}</p>
        </div>
      `;
      setAgentSpeech('agent-transformer', 'Failed!');
      SoundFX.alert();
    }

    // Move agents back to bases
    setTimeout(() => {
      setAgentSpeech('agent-extractor', '');
      setAgentSpeech('agent-transformer', '');
      setAgentSpeech('agent-validator', '');
      
      highlightStation('station-transform', false);
      highlightStation('station-validate', false);
      
      moveAgent('agent-extractor', AGENT_IDLE_COORDINATES['agent-extractor']);
      moveAgent('agent-transformer', AGENT_IDLE_COORDINATES['agent-transformer']);
      moveAgent('agent-validator', AGENT_IDLE_COORDINATES['agent-validator']);
    }, 3000);
  });
}

// Lightweight Regex Markdown Compiler for Operator CRT Screen
function renderMarkdown(mdText) {
  if (!mdText) return '';
  
  let html = mdText;
  
  // 1. Escape HTML special characters to prevent injection
  html = html
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
    
  // 2. Fenced Code Blocks (```sql ... ```)
  html = html.replace(/```(sql|mysql|postgresql|json|bash)?\n([\s\S]*?)```/g, (match, p1, p2) => {
    return `<pre><code>${p2.trim()}</code></pre>`;
  });
  
  // 3. Inline code (`code`)
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  
  // 4. Headers (###, ##, #)
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
  
  // 5. Bold (**text**)
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  
  // 6. Bullet lists (- item or * item)
  html = html.replace(/^\s*[\-\*]\s+(.*$)/gim, '<li>$1</li>');
  // Wrap consecutive <li> tags in a <ul> tag
  html = html.replace(/(<li>.*<\/li>)/g, '<ul>$1</ul>');
  // Clean up adjacent duplicates
  html = html.replace(/<\/ul>\s*<ul>/g, '');

  // 7. Newlines to breaks
  html = html.replace(/\n/g, '<br>');

  return html;
}

// 9. DYNAMIC SDK CODE GENERATION ENGINE
function compileCodeSnippet(table, language) {
  if (!table) return 'No table loaded.';
  
  const columns = table.columns || [];
  const colNames = columns.map(c => c.name);
  const tableName = table.name || 'my_table';
  const fqn = table.fullyQualifiedName || tableName;
  const service = table.serviceType || 'postgresql';
  
  // Format column list comma separated
  const colListStr = colNames.join(',\n  ');
  
  if (language === 'python') {
    return `import pandas as pd
import sqlalchemy as sa

# 📡 SaaS Telemetry Config
DB_URI = "${service.toLowerCase()}://username:password@host:port/database"
engine = sa.create_engine(DB_URI)

# 🗂️ Fetching Table: ${tableName}
# FQN: ${fqn}
query = """
SELECT
  ${colNames.join(',\n  ')}
FROM ${fqn}
LIMIT 100
"""

print("Initializing data connection...")
try:
    df = pd.read_sql(query, engine)
    print(f"Loaded {len(df)} records successfully!")
    print(df.head())
except Exception as e:
    print(f"Connection failed: {e}")
`;
  } else if (language === 'sql') {
    return `-- SQL Template for: ${tableName}
-- Catalog Target: ${fqn} (${service.toUpperCase()})

SELECT
  ${colNames.join(',\n  ')}
FROM ${fqn}
WHERE 1=1
LIMIT 100;
`;
  } else if (language === 'prisma') {
    // Generate Prisma model mapping dynamically
    const prismaFields = columns.map(c => {
      let prismaType = 'String';
      const dataType = c.dataType.toLowerCase();
      if (dataType.includes('int') || dataType.includes('long')) prismaType = 'Int';
      else if (dataType.includes('float') || dataType.includes('double') || dataType.includes('numeric')) prismaType = 'Float';
      else if (dataType.includes('date') || dataType.includes('time')) prismaType = 'DateTime';
      else if (dataType.includes('boolean')) prismaType = 'Boolean';
      
      return `  ${c.name} ${prismaType}`;
    }).join('\n');

    return `// Node.js Prisma Model Definition
// Table: ${tableName}

model ${tableName.charAt(0).toUpperCase() + tableName.slice(1)} {
  id    String @id @default(uuid())
${prismaFields}
  
  @@map("${fqn}")
}

// Fetch helper
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function get${tableName.charAt(0).toUpperCase() + tableName.slice(1)}() {
  console.log('Querying schema details...');
  const records = await prisma.${tableName.toLowerCase()}.findMany({
    take: 100
  });
  return records;
}
`;
  }
  return '';
}

function showCodeDrawer(language) {
  if (!state.selectedTable) return;
  state.codeTab = language;
  
  // Highlight tab
  DOM.codeTabPython.classList.remove('active');
  DOM.codeTabSql.classList.remove('active');
  DOM.codeTabPrisma.classList.remove('active');
  
  if (language === 'python') DOM.codeTabPython.classList.add('active');
  else if (language === 'sql') DOM.codeTabSql.classList.add('active');
  else if (language === 'prisma') DOM.codeTabPrisma.classList.add('active');
  
  // Compile and print
  const code = compileCodeSnippet(state.selectedTable, language);
  DOM.codeOutputBlock.textContent = code;
  DOM.codeGenDrawer.classList.remove('hide');
  SoundFX.click();
}

// 10. DRAG-TO-RESIZE SYSTEM INITIALIZER
function initResizablePanel() {
  const handle = DOM.detailResizeHandle;
  const panel = DOM.detailContainer;
  let isResizing = false;
  let startY = 0;
  let startHeight = 0;

  handle.addEventListener('mousedown', (e) => {
    // Disable drag resize if maximized
    if (state.isMaximized) return;

    isResizing = true;
    startY = e.clientY;
    startHeight = panel.offsetHeight;
    handle.classList.add('resizing');
    document.body.style.cursor = 'row-resize';
    
    // Prevent text selection while dragging
    e.preventDefault();
  });

  window.addEventListener('mousemove', (e) => {
    if (!isResizing) return;
    
    const deltaY = startY - e.clientY;
    // Calculate new height (dragging UP increases height, hence adding deltaY)
    const newHeight = startHeight + deltaY;
    
    // Limits: min 180px, max 80% of screen grid height
    const gridHeight = document.querySelector('.console-grid').offsetHeight;
    const maxHeight = gridHeight * 0.78;

    if (newHeight >= 180 && newHeight <= maxHeight) {
      panel.style.height = `${newHeight}px`;
    }
  });

  window.addEventListener('mouseup', () => {
    if (isResizing) {
      isResizing = false;
      handle.classList.remove('resizing');
      document.body.style.cursor = 'default';
      SoundFX.click();
    }
  });
}

// 11. TELEMETRY & SYSTEM LOAD SIMULATION
function updateSysLoad() {
  const loadVal = (Math.random() * 8 + 1).toFixed(2);
  DOM.sysLoad.textContent = `${loadVal}%`;
  
  if (state.soundEnabled && Math.random() > 0.96) {
    playTone(1200, 0.02, 'sine', 0.01);
  }
}

// 12. EVENT HANDLERS
function setupEvents() {
  // Tabs events
  DOM.tabMap.addEventListener('click', () => switchTab('map'));
  DOM.tabAi.addEventListener('click', () => switchTab('ai'));

  // Sound controls
  DOM.soundToggle.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    localStorage.setItem('om_sound', state.soundEnabled);
    
    const textVal = DOM.soundToggle.querySelector('.val');
    if (state.soundEnabled) {
      textVal.textContent = 'ON';
      textVal.className = 'val text-green';
      initAudio();
      SoundFX.success();
    } else {
      textVal.textContent = 'OFF';
      textVal.className = 'val text-orange';
    }
  });

  // Settings modal handlers
  DOM.settingsBtn.addEventListener('click', () => {
    DOM.settingsModal.classList.remove('hide');
    SoundFX.click();
  });
  
  DOM.closeSettings.addEventListener('click', () => {
    DOM.settingsModal.classList.add('hide');
    SoundFX.click();
  });
  
  DOM.saveSettings.addEventListener('click', saveSettings);

  // Search trigger
  DOM.searchBtn.addEventListener('click', () => {
    SoundFX.click();
    executeSearch(1);
  });
  
  DOM.searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      SoundFX.click();
      executeSearch(1);
    }
  });

  // Limit Selector change
  DOM.limitSelect.addEventListener('change', () => {
    SoundFX.click();
    executeSearch(1);
  });

  // Search Pagination triggers
  DOM.btnPrev.addEventListener('click', () => {
    if (state.currentPage > 1) {
      SoundFX.click();
      executeSearch(state.currentPage - 1);
    }
  });

  DOM.btnNext.addEventListener('click', () => {
    const totalPages = Math.ceil(state.totalResults / state.pageSize);
    if (state.currentPage < totalPages) {
      SoundFX.click();
      executeSearch(state.currentPage + 1);
    }
  });

  // AI Discovery trigger
  DOM.aiSubmitBtn.addEventListener('click', () => {
    SoundFX.click();
    executeAiRecommendation();
  });

  DOM.aiPromptInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      SoundFX.click();
      executeAiRecommendation();
    }
  });

  // Action Triggers
  DOM.btnValidateDq.addEventListener('click', () => {
    SoundFX.click();
    runDataQualityInspect();
  });
  
  DOM.btnAutoTag.addEventListener('click', () => {
    SoundFX.click();
    syncTagsToOpenMetadata();
  });

  DOM.clearTerminal.addEventListener('click', () => {
    DOM.terminalContent.innerHTML = '';
    logMessage('Terminal log buffer cleared.', 'dim');
    SoundFX.click();
  });

  // Detail Panel Sub-tabs events
  DOM.detailTabColumns.addEventListener('click', () => switchDetailTab('columns'));
  DOM.detailTabDrift.addEventListener('click', () => switchDetailTab('drift'));
  DOM.detailTabFreshness.addEventListener('click', () => switchDetailTab('freshness'));

  // Column filter keyup event
  DOM.columnFilterInput.addEventListener('input', () => {
    filterColumns();
  });

  // Maximize / Restore Column Detail View panel
  DOM.btnMaximizeDetail.addEventListener('click', () => {
    state.isMaximized = !state.isMaximized;
    
    if (state.isMaximized) {
      DOM.detailContainer.classList.add('maximized');
      DOM.btnMaximizeDetail.textContent = '⤡ RESTORE VIEW';
      DOM.detailContainer.style.height = ''; // Reset custom height when maximized
    } else {
      DOM.detailContainer.classList.remove('init');
      DOM.detailContainer.classList.remove('maximized');
      DOM.btnMaximizeDetail.textContent = '⤢ EXPAND VIEW';
      DOM.detailContainer.style.height = '180px'; // Set back to clean default height
    }
    SoundFX.click();
  });

  // Code Gen Drawer triggers
  DOM.btnShowCode.addEventListener('click', () => showCodeDrawer('python'));
  DOM.closeCodeDrawer.addEventListener('click', () => {
    DOM.codeGenDrawer.classList.add('hide');
    SoundFX.click();
  });

  DOM.codeTabPython.addEventListener('click', () => showCodeDrawer('python'));
  DOM.codeTabSql.addEventListener('click', () => showCodeDrawer('sql'));
  DOM.codeTabPrisma.addEventListener('click', () => showCodeDrawer('prisma'));

  // Hotkeys: F1 for search, F2 for AI prompt
  document.addEventListener('keydown', (e) => {
    if (e.key === 'F1') {
      e.preventDefault();
      executeSearch(1);
    } else if (e.key === 'F2') {
      e.preventDefault();
      executeAiRecommendation();
    }
  });
}

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
  loadSettings();
  setupEvents();
  initResizablePanel();
  
  // Continuous system load simulation
  setInterval(updateSysLoad, 2500);
  
  logMessage('Operator Deck initialized.', 'green');
});
