// Shared backend adapter. Fixtures are used only for the sample conversations.
export async function askKnowledge(question, turns, token, language) {
  const settingsResponse = await fetch('/api/school/config');
  if (!settingsResponse.ok) throw new Error('Cannot load assistant settings. Please try again.');
  const settings = await settingsResponse.json();
  const history = turns.flatMap(turn => turn.response ? [
    { role: 'user', content: turn.question },
    { role: 'assistant', content: turn.response.answer.slice(0, 8000) },
  ] : []).slice(-6);
  const response = await fetch('/api/knowledge/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: JSON.stringify({ question, history, use_llm: settings.external_ai, response_language: { EN: 'en', MS: 'ms', ZH: 'zh' }[language] }),
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) throw new Error(response.status === 401 ? 'Please sign in again.' : 'Care guidance is unavailable. Please try again.');
  return response.json();
}
