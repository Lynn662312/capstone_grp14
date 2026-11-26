import { answers } from './data.js';

// Deterministic school demonstration: no network request or AI provider.
export async function askMock(question, turns = []) {
  const patterns = [
    ['bathing', /bath|wash|shower/i],
    ['medication', /medic|tablet|pill/i],
    ['communication', /communicat|repeat|talk|speak/i],
    ['safety', /safe|fall|wander|well-being/i],
    ['daily', /daily|routin|activit|dress/i],
    ['behaviour', /aggress|angry|behavio[u]?r|upset|dementia|progress/i],
  ];
  let topic = patterns.find(([, pattern]) => pattern.test(question))?.[0];
  if (!topic && /^(what else|tell me more|why|how|can you explain|and |then )/i.test(question.trim())) {
    topic = turns.at(-1)?.response?.mock_topic || turns.at(-1)?.answer;
  }
  const example = answers[topic];
  if (!example) return {
    mode: 'mock',
    answer: 'This demo uses prepared examples. Try a suggested question about bathing, medication, communication, daily routines, behaviour or home safety.',
    citations: [],
  };
  return {
    mode: 'mock', mock_topic: topic,
    answer: 'Why might this happen?\n' + example.explanation + '\n\nWhat can you do?\n' + example.steps.map((step, i) => (i + 1) + '. ' + step).join('\n'),
    citations: example.sources.map(([name, title, source]) => ({ title: name + ' - ' + title, source })),
  };
}
