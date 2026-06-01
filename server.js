const express = require('express');
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Bypass SSL verification for private/dev certificates
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const app = express();
const PORT = process.env.PORT || 3000;
const DEFAULT_HOST = (process.env.OPENMETADATA_HOST || 'http://localhost:8585').trim().replace(/\/$/, '');
const DEFAULT_TOKEN = process.env.OPENMETADATA_JWT_TOKEN || '';

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Helper function to extract connection settings from request headers or env fallbacks
function getConnection(req) {
  const customHost = req.headers['x-openmetadata-host'];
  const customToken = req.headers['x-openmetadata-token'];

  const host = (customHost || DEFAULT_HOST).trim().replace(/\/$/, '');
  const token = customToken || DEFAULT_TOKEN;

  return { host, token };
}

// Helper function to build headers
function getHeaders(contentType = 'application/json', token = '') {
  const headers = {
    'Accept': 'application/json',
  };
  if (contentType) {
    headers['Content-Type'] = contentType;
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}



// 1. Live Metadata Search
app.get('/api/search', async (req, res) => {
  const query = req.query.q || '*';
  const size = req.query.size || 10;
  const from = req.query.from || 0;
  const entityType = req.query.entityType || 'table';
  const index = req.query.index || `${entityType}_search_index`;

  const { host, token } = getConnection(req);
  console.log(`[Proxy] Searching for: "${query}" (Index: ${index}) on Host: ${host} (Size: ${size}, From: ${from})`);

  try {
    const url = new URL(`${host}/api/v1/search/query`);
    url.searchParams.append('q', query);
    url.searchParams.append('size', size);
    url.searchParams.append('from', from);
    url.searchParams.append('index', index);

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: getHeaders('application/json', token)
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenMetadata Search API error: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    
    // Extract useful fields for the frontend
    const hits = data.hits?.hits || [];
    const results = hits.map(hit => {
      const source = hit._source || {};
      return {
        id: source.id,
        name: source.name,
        displayName: source.displayName || source.name,
        fullyQualifiedName: source.fullyQualifiedName,
        description: source.description || 'No description provided.',
        entityType: source.entityType || entityType,
        service: source.service?.name || source.service || 'Unknown',
        databaseSchema: source.databaseSchema?.name || 'Unknown',
        database: source.database?.name || 'Unknown',
        tags: source.tags || [],
        columns: source.columns || []
      };
    });

    res.json({ success: true, results, total: data.hits?.total?.value || 0 });
  } catch (error) {
    console.error('[Error] Search proxy failed:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 2. Fetch specific table details
app.get('/api/table/:fqn', async (req, res) => {
  const fqn = req.params.fqn;
  const { host, token } = getConnection(req);
  console.log(`[Proxy] Fetching table details on Host: ${host} for FQN: "${fqn}"`);

  try {
    const url = `${host}/api/v1/tables/name/${encodeURIComponent(fqn)}?fields=columns,owners,tags,database,databaseSchema`;
    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders('application/json', token)
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenMetadata Table API error: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    res.json({ success: true, table: data });
  } catch (error) {
    console.error('[Error] Table fetch failed:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 3. Patch table (Tags / Description)
app.patch('/api/table/:id', async (req, res) => {
  const id = req.params.id;
  const patchOperations = req.body; // Expect JSON patch array
  const { host, token } = getConnection(req);

  console.log(`[Proxy] Patching table ${id} on Host: ${host} with operations:`, JSON.stringify(patchOperations));

  try {
    const url = `${host}/api/v1/tables/${id}`;
    const response = await fetch(url, {
      method: 'PATCH',
      headers: getHeaders('application/json-patch+json', token),
      body: JSON.stringify(patchOperations)
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenMetadata Patch API error: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    res.json({ success: true, table: data });
  } catch (error) {
    console.error('[Error] Table patch failed:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 4. Fetch table lineage
app.get('/api/lineage/:fqn', async (req, res) => {
  const fqn = req.params.fqn;
  const { host, token } = getConnection(req);
  console.log(`[Proxy] Fetching lineage on Host: ${host} for table: "${fqn}"`);

  try {
    const url = `${host}/api/v1/lineage/table/name/${encodeURIComponent(fqn)}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders('application/json', token)
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenMetadata Lineage API error: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    res.json({ success: true, lineage: data });
  } catch (error) {
    console.error('[Error] Lineage fetch failed:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});
// 5. AI Semantic Recommendation (Gemini API)
app.post('/api/ai/recommend', async (req, res) => {
  const { query, tables } = req.body;
  const customGeminiKey = req.headers['x-gemini-api-key'];
  const geminiKey = customGeminiKey || process.env.GEMINI_API_KEY;
  const { host, token } = getConnection(req);

  console.log(`[AI] Processing semantic query: "${query}"`);

  if (!geminiKey) {
    return res.status(400).json({ 
      success: false, 
      error: 'Gemini API Key is missing. Configure it in settings or .env file.' 
    });
  }

  // 1. Run an automated background search to pull matching tables if they aren't fully populated
  let candidateTables = tables || [];
  
  try {
    let correctedQuery = query;
    // Extract raw alphanumeric keywords directly from the query as a first-class citizen
    const rawKeywords = query.match(/[a-zA-Z0-9_]+/g) || [];
    let parsedKeywords = [];

    try {
      // 1. Ask Gemini to translate natural query into technical schema terms (casing correction, underscores, spelling)
      const parserPrompt = `You are a Metadata Intent Parser.
Extract the 2-3 most likely exact technical database table names or keywords (in English, corrected for common database naming conventions, e.g. adding underscores like 'factorder' -> 'fact_order', 'dimproduct' -> 'dim_product') from this natural query: "${query}"

Respond with ONLY a comma-separated list of the corrected English search terms, with no other text, symbols, or punctuation. Example response: "fact_order, status"`;

      const parserRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: parserPrompt }] }]
          })
        }
      );

      if (parserRes.ok) {
        const parserData = await parserRes.json();
        const rawTerms = parserData.candidates?.[0]?.content?.parts?.[0]?.text || '';
        parsedKeywords = rawTerms.split(',').map(t => t.trim().replace(/[*`"]/g, '')).filter(Boolean);
      }
    } catch (parserErr) {
      console.warn('[AI] Background intent parser failed, using raw keywords:', parserErr.message);
    }

    // Combine BOTH raw keywords and AI-parsed keywords to be 100% bulletproof!
    // This protects against Gemini "over-correcting" terms that are already correct in the database (e.g., 'factorder' -> 'fact_order')
    const allKeywords = [...new Set([...rawKeywords, ...parsedKeywords])];
    
    // Check if the query is an analytical/global question asking about the whole catalog
    const isGlobalQuery = /มากที่สุด|ลึกที่สุด|ทั้งหมด|อันดับ|สูงสุด|all|deepest|most|top|maximum/i.test(query);

    if (isGlobalQuery) {
      correctedQuery = '*';
      console.log(`[AI] Global/Analytical query detected. Searching all tables using wildcard: "${correctedQuery}"`);
    } else if (allKeywords.length > 0) {
      // 1. Filter out extremely common column keywords to focus search on TABLE name keywords!
      // This prevents "status", "id", or "name" from matching 100 tables and pushing the actual target table out of search hits.
      const commonColumnNames = new Set(['status', 'id', 'name', 'type', 'created_at', 'updated_at', 'created_by', 'updated_by', 'value', 'val', 'key', 'date', 'time', 'desc', 'description', 'field', 'column', 'table']);
      let tableKeywords = allKeywords.filter(k => !commonColumnNames.has(k.toLowerCase()));
      
      // If filtering leaves nothing (e.g. user just asks a very generic question), keep everything
      if (tableKeywords.length === 0) {
        tableKeywords = allKeywords;
      }

      // 2. Search for technical terms using exact match and trailing wildcards (e.g. 'kw*')
      // Suffix wildcards are fast and efficient in Elasticsearch, avoiding MaxClauseCount limit overflows or parsing errors.
      correctedQuery = tableKeywords.map(k => `(${k} OR ${k}*)`).join(' OR ');
      console.log(`[AI] Dual Search table keywords: [${tableKeywords.join(', ')}]. Compiled query: "${correctedQuery}"`);
    }

    const searchUrl = new URL(`${host}/api/v1/search/query`);
    searchUrl.searchParams.append('q', correctedQuery);
    searchUrl.searchParams.append('size', 50); // Increased from 8 to 50 for global schema discovery
    searchUrl.searchParams.append('index', 'table_search_index');

    let searchRes = await fetch(searchUrl.toString(), {
      method: 'GET',
      headers: getHeaders('application/json', token)
    });

    let hits = [];
    if (searchRes.ok) {
      const searchData = await searchRes.json();
      hits = searchData.hits?.hits || [];
      console.log(`[AI] Dual Search found ${hits.length} background candidate tables.`);
    }

    // Secondary Fallback: If 0 hits, try searching tableKeywords with simple exact matching
    if (hits.length === 0) {
      const tableKeywords = allKeywords.filter(k => !['status', 'id', 'name', 'type', 'created_at', 'updated_at', 'value', 'val', 'key', 'field', 'column', 'table'].includes(k.toLowerCase()));
      const fallbackList = tableKeywords.length > 0 ? tableKeywords : allKeywords;
      
      if (fallbackList.length > 0) {
        console.log(`[AI] 0 hits found for compiled query. Executing secondary fallback search...`);
        const fallbackQuery = fallbackList.map(kw => `(${kw} OR ${kw}*)`).join(' OR ');
        const fallbackUrl = new URL(`${host}/api/v1/search/query`);
        fallbackUrl.searchParams.append('q', fallbackQuery);
        fallbackUrl.searchParams.append('size', 50); // Increased from 8 to 50
        fallbackUrl.searchParams.append('index', 'table_search_index');

        const fallbackRes = await fetch(fallbackUrl.toString(), {
          method: 'GET',
          headers: getHeaders('application/json', token)
        });
        if (fallbackRes.ok) {
          const fallbackData = await fallbackRes.json();
          hits = fallbackData.hits?.hits || [];
          console.log(`[AI] Secondary fallback returned ${hits.length} background candidate tables.`);
        }
      }
    }

      const mapColumnRecursive = (c) => {
        const mapped = {
          name: c.name || '',
          dataType: c.dataType || '',
          description: c.description || '',
          tags: (c.tags || []).map(tag => typeof tag === 'string' ? tag : tag.tagFQN || tag)
        };
        if (c.children && c.children.length > 0) {
          mapped.children = c.children.map(mapColumnRecursive);
        }
        return mapped;
      };

      const backgroundTables = hits.map(hit => {
        const source = hit._source || {};
        return {
          name: source.name,
          displayName: source.displayName || source.name,
          fullyQualifiedName: source.fullyQualifiedName,
          description: source.description || '',
          columns: (source.columns || []).map(mapColumnRecursive)
        };
      });
      // Combine background tables and frontend tables, unique by fullyQualifiedName
      const uniqueTables = {};
      [...candidateTables, ...backgroundTables].forEach(t => {
        if (t.fullyQualifiedName) uniqueTables[t.fullyQualifiedName] = t;
      });
      candidateTables = Object.values(uniqueTables);
  } catch (err) {
    console.warn('[AI] Background catalog search warning:', err.message);
  }

  if (candidateTables.length === 0) {
    return res.json({ 
      success: true, 
      recommendation: "⚠️ **No matching tables found in the catalog.** Please verify the spelling of table names or search targets in your question." 
    });
  }

  // Construct prompt focusing on Q&A, schemas, column values, PK/FK, and SQL
  const prompt = `You are a Senior Data Engineer, Database Catalog Specialist, and Q&A Co-Pilot.
The user is asking a natural language question about a schema or field in their database: "${query}"

Here are the most relevant tables and column schemas retrieved from the OpenMetadata catalog:
${JSON.stringify(candidateTables, null, 2)}

Your goal is to answer the user's question directly, accurately, and comprehensively.
1. Identify the exact table(s) and column(s) the user is asking about (e.g. 'fact_order', 'status').
2. Read the column types, descriptions, tags, and look for any documented possible values, constraints, or glossary terms.
3. If the user asks about possible values for a field (e.g. 'status'), list them clearly in a Markdown table with descriptions if available.
4. If they ask how to join tables, write a clean, optimal SQL JOIN query in a syntactically correct code block.
5. Format your response professionally and comfortably in Thai (since the query may be in Thai or English) using standard Markdown (headers, lists, bolding) with helpful emojis.`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API error: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated from Gemini.';

    res.json({ success: true, recommendation: textResponse });
  } catch (error) {
    console.error('[Error] Gemini recommendation failed:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🎮 RETRO OPENMETADATA OPERATOR CONSOLE RUNNING!`);
  console.log(`🔗 Local Address: http://localhost:${PORT}`);
  console.log(`🔌 Default Connection: ${DEFAULT_HOST}`);
  console.log(`=======================================================`);
});
