import { buildContext, computeInsights } from '../services/aiContextService.js';
import { chatReply, generateProgram, parseProgramRequest, askForDetail } from '../services/aiService.js';

// POST /api/ai/chat → { reply, insights, program?, chips? }
export async function chat(req, res) {
  const { message, history, analytics } = req.body;
  const recent = history.slice(-10).filter((m) => m.content?.trim());
  const programReq = parseProgramRequest(req.user, message, recent);

  const [context, insights] = await Promise.all([
    buildContext(req.user, { includeLibrary: Boolean(programReq && !programReq.missing), analytics: analytics || null }),
    computeInsights(req.user),
  ]);

  if (programReq?.missing) return res.json({ ...askForDetail(programReq.missing), insights });
  if (programReq) {
    const { reply, program } = await generateProgram(context, programReq, message, recent);
    return res.json({ reply, program, insights });
  }
  res.json({ reply: await chatReply(context, message, recent), insights });
}

// GET /api/ai/insights → { history: [], insights } (chat history lives in the client for now)
export async function insights(req, res) {
  res.json({ history: [], insights: await computeInsights(req.user) });
}
