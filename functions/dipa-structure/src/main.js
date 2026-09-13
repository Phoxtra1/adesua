const MODEL = 'google/gemini-2.5-flash';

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

  const aiKey = process.env.LOVABLE_API_KEY || process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '';

  const raw = String(body.raw ?? '').trim();
  const title = String(body.title ?? '').trim();
  const level = String(body.level ?? 'General');
  const category = String(body.category ?? '');
  const description = String(body.description ?? '').trim();

  if (!raw && !description) {
    return res.json({ error: 'raw content or description is required' }, 400);
  }

  if (aiKey) {
    try {
      const system = [
        'You are Dipa, the Adesua curriculum structurer for African learners.',
        'Restructure raw teaching material into a clean pedagogical course.',
        'Return STRICT JSON only, no markdown fences, matching:',
        '{"objectives": ["..."], "lessons": [{"title": "...", "body": "..."}], "summary": "..."}',
      ].join('\n');

      const userPrompt = [
        title ? `Material title: ${title}` : '',
        category ? `Category: ${category}` : '',
        `Target level: ${level}`,
        description ? `Description: ${description}` : '',
        raw ? `Raw content:\n${raw}` : '',
      ].filter(Boolean).join('\n\n');

      let contentText = '';
      if (aiKey.startsWith('AIza')) {
        const gRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${aiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: `${system}\n\n${userPrompt}` }] }]
            }),
          }
        );
        const gJson = await gRes.json();
        contentText = gJson?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      } else {
        const aiRes = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: { Authorization: `Bearer ${aiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: MODEL,
            messages: [
              { role: 'system', content: system },
              { role: 'user', content: userPrompt },
            ],
          }),
        });
        const aiJson = await aiRes.json();
        contentText = aiJson?.choices?.[0]?.message?.content || '';
      }

      if (contentText) {
        const cleaned = contentText.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
        let parsed = {};
        try {
          parsed = JSON.parse(cleaned);
        } catch {
          const start = cleaned.indexOf('{');
          const end = cleaned.lastIndexOf('}');
          if (start >= 0 && end > start) {
            try { parsed = JSON.parse(cleaned.slice(start, end + 1)); } catch {}
          }
        }

        const objectives = Array.isArray(parsed.objectives)
          ? parsed.objectives.map((o) => String(o)).filter(Boolean)
          : [];
        const lessons = Array.isArray(parsed.lessons)
          ? parsed.lessons.map((l) => ({
              title: String(l.title ?? '').trim(),
              body: String(l.body ?? '').trim(),
            })).filter((l) => l.title || l.body)
          : [];

        if (lessons.length > 0) {
          return res.json({
            ok: true,
            objectives,
            lessons,
            summary: typeof parsed.summary === 'string' ? parsed.summary : '',
          });
        }
      }
    } catch (e) {
      log('AI structure warning: ' + String(e));
    }
  }

  // Pure deterministic fallback if AI is unconfigured or failed
  const lines = raw.split('\n').filter(Boolean);
  const firstHeading = lines[0] && lines[0].length < 80 ? lines[0].replace(/^#+\s*/, '').trim() : title;

  return res.json({
    ok: true,
    objectives: [description || 'Understand fundamental concepts.'],
    lessons: [
      {
        title: firstHeading || title || 'Lesson 1',
        body: raw || description || 'Lesson content.',
      },
    ],
    summary: description || title,
  });
};
