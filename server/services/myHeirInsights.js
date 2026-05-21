const extractList = (text, keywords) => {
  const lower = text.toLowerCase();
  return keywords.filter((keyword) => lower.includes(keyword)).map((keyword) => keyword);
};

const splitSentences = (text) =>
  text
    .split(/[.\n!?]+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

export const analyzeJournalEntry = (content = '') => {
  const sentences = splitSentences(content);
  const values = extractList(content, ['family', 'faith', 'freedom', 'honesty', 'service', 'growth']);
  const wishes = extractList(content, ['wish', 'hope', 'legacy', 'remember', 'leave behind']);
  const memories = sentences.filter((sentence) => sentence.length > 20).slice(0, 3);
  const relationships = extractList(content, ['mother', 'father', 'sister', 'brother', 'partner', 'child']);

  return {
    topics: Array.from(new Set([...values, ...wishes])),
    insights: {
      values: Array.from(new Set(values)),
      memories,
      relationships: Array.from(new Set(relationships)),
      wishes: Array.from(new Set(wishes)),
    },
  };
};

export const summarizeInsights = (journals = [], questionnaires = []) => {
  const valueSet = new Set();
  const memorySet = new Set();
  const relationshipSet = new Set();
  const wishSet = new Set();

  journals.forEach((entry) => {
    entry?.insights?.values?.forEach((value) => valueSet.add(value));
    entry?.insights?.memories?.forEach((memory) => memorySet.add(memory));
    entry?.insights?.relationships?.forEach((relationship) => relationshipSet.add(relationship));
    entry?.insights?.wishes?.forEach((wish) => wishSet.add(wish));
  });

  questionnaires.forEach((entry) => {
    entry.questions
      .filter((q) => q.answer && q.answer.trim())
      .forEach((q) => {
        if (entry.category === 'values') valueSet.add(q.answer);
        if (entry.category === 'memories') memorySet.add(q.answer);
        if (entry.category === 'wishes') wishSet.add(q.answer);
        if (entry.category === 'family') relationshipSet.add(q.answer);
      });
  });

  return {
    values: Array.from(valueSet).slice(0, 10),
    memories: Array.from(memorySet).slice(0, 10),
    relationships: Array.from(relationshipSet).slice(0, 10),
    wishes: Array.from(wishSet).slice(0, 10),
  };
};
