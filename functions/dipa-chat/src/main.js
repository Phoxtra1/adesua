const MODEL = 'google/gemini-3.8-flash';

function createDbClient(endpoint, project, apiKey, dbId) {
  const headers = {
    'X-Appwrite-Project': project,
    'Content-Type': 'application/json',
  };
  if (apiKey) headers['X-Appwrite-Key'] = apiKey;

  return {
    async getDocument(collectionId, documentId) {
      try {
        const res = await fetch(`${endpoint}/databases/${dbId}/collections/${collectionId}/documents/${encodeURIComponent(documentId)}`, { headers });
        if (res.ok) return await res.json();
      } catch {}
      return null;
    },

    async listDocuments(collectionId, queries = []) {
      try {
        const params = new URLSearchParams();
        queries.forEach((q, idx) => params.append(`queries[${idx}]`, q));
        const qStr = params.toString();
        const url = `${endpoint}/databases/${dbId}/collections/${collectionId}/documents${qStr ? `?${qStr}` : ''}`;
        const res = await fetch(url, { headers });
        if (res.ok) {
          const data = await res.json();
          return data.documents || [];
        }
      } catch {}
      return [];
    },

    async createDocument(collectionId, documentId, data) {
      try {
        const payload = { documentId: documentId || 'unique()', data };
        const res = await fetch(`${endpoint}/databases/${dbId}/collections/${collectionId}/documents`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });
        if (res.ok) return await res.json();
      } catch {}
      return null;
    }
  };
}

export default async ({ req, res, log, error }) => {
  let body = {};
  if (req.bodyJson && typeof req.bodyJson === 'object') {
    body = req.bodyJson;
  } else if (typeof req.body === 'object' && req.body !== null) {
    body = req.body;
  } else if (typeof req.body === 'string' && req.body.trim()) {
    try { body = JSON.parse(req.body); } catch {}
  } else if (typeof req.bodyRaw === 'string' && req.bodyRaw.trim()) {
    try { body = JSON.parse(req.bodyRaw); } catch {}
  }

  const endpoint = process.env.APPWRITE_ENDPOINT || process.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.phoxtra.com/v1';
  const project = process.env.APPWRITE_FUNCTION_PROJECT_ID || process.env.APPWRITE_PROJECT_ID || process.env.VITE_APPWRITE_PROJECT_ID || 'adesua';
  const apiKey = process.env.APPWRITE_API_KEY || process.env.VITE_APPWRITE_API_KEY || '';
  const dbId = process.env.APPWRITE_DATABASE_ID || process.env.VITE_APPWRITE_DATABASE_ID || 'adesua-db';
  const aiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || process.env.LOVABLE_API_KEY || '';

  const db = createDbClient(endpoint, project, apiKey, dbId);

  const settings = await db.getDocument('platform_settings', 'settings_main');
  if (settings && settings.dipa_enabled === false) {
    return res.json({ error: 'Dipa is currently disabled by the administrator.' }, 403);
  }

  const headers = req.headers || {};
  const callerUserId = headers['x-appwrite-user-id'] || body.user_id || 'anon_user';

  const messages = Array.isArray(body.messages) ? body.messages : [];
  const threadId = typeof body.thread_id === 'string' ? body.thread_id : `thread-${Date.now()}`;
  const bookId = typeof body.book_id === 'string' ? body.book_id : null;
  const careerId = typeof body.career_id === 'string' ? body.career_id : null;
  const mode = typeof body.mode === 'string' ? body.mode : 'general';
  const customContent = typeof body.custom_content === 'string' ? body.custom_content : null;
  const lessonTitle = typeof body.lesson_title === 'string' ? body.lesson_title : null;
  const lessonBody = typeof body.lesson_body === 'string' ? body.lesson_body : null;

  if (mode === 'institution_discovery' && !aiKey.startsWith('AIza')) {
    return res.json({ error: 'Live institution discovery requires a Google Gemini API key for grounded search.' }, 503);
  }

  if (!messages.length && !body.prompt) {
    return res.json({ error: 'messages or prompt is required' }, 400);
  }

  const lastMsg = messages[messages.length - 1];
  const userText = typeof lastMsg?.content === 'string' ? lastMsg.content.trim() : (typeof body.prompt === 'string' ? body.prompt.trim() : '');

  let context = '';
  if (careerId) {
    const career = await db.getDocument('careers', careerId);
    if (career) {
      context = [
        `Career Pathway: ${career.name}`,
        `Focus: ${career.focus_programs || ''}`,
        `Description: ${career.description || ''}`,
        `Income: ${career.income || ''}`,
        `Training: ${career.training || ''}`,
        `Opportunities: ${career.opportunities || ''}`,
        `Risks & Challenges: ${career.risks || ''} | ${career.challenges || ''}`,
      ].filter(Boolean).join('\n');
    }
  } else if (bookId) {
    const book = await db.getDocument('books', bookId);
    if (book) {
      context = [
        `Material: ${book.title} by ${book.author || 'Author'} (${book.level || 'General'})`,
        `Category: ${book.category || ''}`,
        `Description: ${book.description || ''}`,
        lessonTitle ? `Active Lesson Title: ${lessonTitle}` : '',
        lessonBody ? `Active Lesson Body: ${lessonBody.slice(0, 1500)}` : '',
      ].filter(Boolean).join('\n');
    }
  } else if (lessonTitle || lessonBody) {
    context = `Lesson Title: ${lessonTitle || ''}\nLesson Body: ${lessonBody || ''}`;
  }

  if (customContent) {
    context += `\nAdmin Custom Instructions:\n${customContent}`;
  }

  const profile = callerUserId ? await db.getDocument('profiles', callerUserId) : null;

  let pedagogicalInstructions = '';
  if (mode === 'institution_discovery') {
    pedagogicalInstructions = 'MODE: LIVE INSTITUTION DISCOVERY. Use Google Search grounding to verify every school and field from current official sources. Never invent institution names, tuition, programmes, requirements, deadlines, ratings, or source URLs. If a fee is not officially published, say so clearly.';
  } else if (mode === 'practical_scene_plan') {
    pedagogicalInstructions = 'MODE: PRACTICAL SCENE PLANNING. Follow the exact JSON schema in the user request. Return one valid JSON object only, without markdown fences or prose. Generate subject-specific objects, draggable parts, drop targets, and ordered construction steps. Do not reuse a generic electrical or telemetry rig unless the request is actually about electrical systems.';
  } else if (mode === 'formula_lesson') {
    pedagogicalInstructions = 'MODE: ADESUA FORMULA SYSTEM LESSON GENERATION. Return only one valid JSON object matching the schema in the learner request. Build a complete progressive lesson with 4-10 meaningful teaching stages, exact formula or subject content, symbol explanations, worked examples, and practice questions. Adapt the presentation to the topic: mathematical formula construction, essay structure, historical chronology with accurate dates, scientific explanation, or other suitable theoretical/practical teaching. Do not invent facts, dates, formulas, derivations, citations, or examples. Preserve supplied curated formula data.';
  } else if (mode === 'think_deeper') {
    pedagogicalInstructions = 'MODE: THINK DEEPER. Help the learner analyze careers critically.';
  } else if (mode === 'apply_solve') {
    pedagogicalInstructions = 'MODE: DIPA CHALLENGE & APPLY IT. Ground learning in authentic real-life case studies.';
  } else if (mode === 'reflection') {
    pedagogicalInstructions = 'MODE: LITERATURE REFLECTION. Explore meaning and discussion prompts.';
  } else if (mode === 'leadership') {
    pedagogicalInstructions = 'MODE: LEADERSHIP & GOVERNANCE. Develop leadership and decision quality.';
  }

  const gradedModes = ['apply_solve', 'think_deeper', 'reflection', 'leadership'];
  const graded = gradedModes.includes(mode);

  const systemPrompt = [
    mode === 'institution_discovery'
      ? 'You are Dipa, the live educational institution research agent for Adesua. Verify institution details using Google Search and official source pages.'
      : mode === 'practical_scene_plan'
      ? 'You are the structured scene-generation engine for Adesua Practical Studio.'
      : mode === 'formula_lesson'
        ? 'You are the structured progressive lesson engine for the Adesua Formula System.'
        : 'You are Dipa, the Adesua AI learning companion for African learners.',
    mode === 'practical_scene_plan' || mode === 'formula_lesson' || mode === 'institution_discovery'
      ? 'The user message includes a precise JSON schema. Return only one valid JSON object conforming to it. Do not use markdown fences or prose outside the JSON.'
      : 'Write in clean plain prose. Explain clearly step by step.',
    mode === 'practical_scene_plan' || mode === 'formula_lesson' ? '' : 'Use examples relevant to Ghana and West Africa.',
    profile ? `Learner: ${profile.name || 'Learner'} (${profile.level || 'General'}).` : '',
    pedagogicalInstructions,
    graded ? 'SCORING: Append on the very last line [[SCORE: n]] where n is an integer 0-100.' : '',
    context ? `Primary Context:\n${context}` : '',
  ].filter(Boolean).join('\n\n');

  if (aiKey) {
    try {
      let replyText = '';
      let score = 85;

      if (aiKey.startsWith('AIza')) {
        const gRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${aiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\nUser Question: ${userText}` }] }],
              ...((mode === 'practical_scene_plan' || mode === 'formula_lesson' || mode === 'institution_discovery') ? {
                generationConfig: { responseMimeType: 'application/json', temperature: mode === 'institution_discovery' ? 0.1 : 0.2, maxOutputTokens: 8192 },
              } : {}),
              ...(mode === 'institution_discovery' ? { tools: [{ google_search: {} }] } : {}),
            }),
          }
        );
        const gJson = await gRes.json();
        const candidate = gJson?.candidates?.[0];
        replyText = candidate?.content?.parts?.[0]?.text || '';
        if (mode === 'institution_discovery' && replyText) {
          const groundedSources = (candidate?.groundingMetadata?.groundingChunks || [])
            .map((chunk) => chunk?.web?.uri)
            .filter((uri) => typeof uri === 'string' && /^https?:\\/\\//i.test(uri));
          if (groundedSources.length) {
            try {
              const structured = JSON.parse(replyText);
              const sourceList = [...new Set(groundedSources)].join('; ');
              if (Array.isArray(structured.institutions)) {
                structured.institutions = structured.institutions.map((institution) => ({
                  ...institution,
                  sourceReferences: institution.sourceReferences || sourceList,
                  sourceUrl: institution.sourceUrl || groundedSources[0],
                }));
              } else {
                structured.sourceReferences = structured.sourceReferences || sourceList;
              }
              replyText = JSON.stringify(structured);
            } catch {
              // Preserve the original model response; the client will reject malformed JSON.
            }
          }
        }
      } else {
        const aiRes = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${aiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: MODEL,
            messages: [
              { role: 'system', content: systemPrompt },
              ...messages.slice(-10).map((m) => ({
                role: m.role === 'assistant' ? 'assistant' : 'user',
                content: String(m.content ?? ''),
              })),
            ],
          }),
        });
        const aiJson = await aiRes.json();
        replyText = aiJson?.choices?.[0]?.message?.content || '';
      }

      if (replyText) {
        const scoreMatch = replyText.match(/\[\[\s*SCORE\s*:\s*(\d{1,3})\s*\]\]/i);
        if (scoreMatch) {
          score = Math.max(0, Math.min(100, parseInt(scoreMatch[1], 10)));
        }
        const cleanedReply = replyText.replace(/\[\[\s*SCORE\s*:\s*\d{1,3}\s*\]\]/gi, '').trim();

        if (callerUserId && callerUserId !== 'anon_user') {
          await db.createDocument('dipa_messages', null, {
            user_id: callerUserId,
            thread_id: threadId,
            role: 'assistant',
            content: cleanedReply,
            book_id: bookId,
            created_at: new Date().toISOString(),
          });

          if (graded) {
            await db.createDocument('activity_submissions', null, {
              user_id: callerUserId,
              book_id: bookId,
              category: String(body.category || mode),
              category_label: String(body.category_label || 'General'),
              level: String(body.user_level || profile?.level || 'General'),
              activity_type: String(body.activity_type || mode),
              topic: String(body.activity_topic || lessonTitle || ''),
              case_incident: String(body.case_incident || ''),
              response: userText.slice(0, 4000),
              evaluation: cleanedReply.slice(0, 4000),
              score,
              created_at: new Date().toISOString(),
            });
          }
        }

        return res.json({ thread_id: threadId, reply: cleanedReply, score });
      }
    } catch (e) {
      log('AI call warning: ' + String(e));
    }
  }

  const fallbackReply = `As your Dipa AI learning companion, I'm here to support your learning journey! ${userText ? `Regarding "${userText.slice(0, 100)}": ` : ''}Let's break this down step-by-step with practical West African examples and ethical leadership principles. Feel free to ask any follow-up questions!`;

  return res.json({ thread_id: threadId, reply: fallbackReply, score: 80 });
};
