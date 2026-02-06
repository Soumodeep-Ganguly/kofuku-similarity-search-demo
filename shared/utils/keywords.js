const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
  'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
  'to', 'was', 'will', 'with', 'the', 'this', 'but', 'they', 'have',
  'had', 'what', 'said', 'each', 'which', 'she', 'do', 'how',
  'their', 'if', 'will', 'up', 'other', 'about', 'out', 'many',
  'then', 'them', 'these', 'so', 'some', 'her', 'would', 'make',
  'like', 'into', 'him', 'has', 'two', 'more', 'very', 'after',
  'words', 'just', 'where', 'most', 'know', 'get', 'through',
  'back', 'much', 'go', 'good', 'new', 'write', 'our', 'me',
  'too', 'any', 'day', 'same', 'right', 'look', 'think', 'also',
  'around', 'another', 'came', 'come', 'work', 'three', 'must',
  'because', 'does', 'part', 'even', 'place', 'well', 'such',
  'here', 'take', 'why', 'things', 'help', 'put', 'years',
  'different', 'away', 'again', 'off', 'went', 'old', 'number',
  'great', 'tell', 'men', 'say', 'small', 'every', 'found',
  'still', 'between', 'name', 'should', 'home', 'big', 'give',
  'air', 'line', 'set', 'own', 'under', 'read', 'last', 'never',
  'us', 'left', 'end', 'along', 'while', 'might', 'next',
  'sound', 'below', 'saw', 'something', 'thought', 'both',
  'few', 'those', 'always', 'show', 'large', 'often', 'together',
  'asked', 'house', 'dont', 'world', 'going', 'want', 'school',
  'important', 'until', 'form', 'food', 'keep', 'children',
  'feet', 'land', 'side', 'without', 'boy', 'once', 'enough',
  'almost', 'took', 'however', 'four', 'head', 'above', 'kind',
  ' began', 'almost', 'live', 'page', 'got', 'needed', 'felt',
  'began', 'year', 'still', 'every', 'study', 'learn', 'plant',
  'cover', 'earth', 'father', 'head', 'stand', 'own', 'page',
  'should', 'country', 'found', 'answer', 'school', 'grow',
  'study', 'still', 'learn', 'plant', 'cover', 'earth', 'father',
  'head', 'stand', 'own', 'page', 'should', 'country', 'found',
  'answer', 'school', 'grow', 'study', 'still', 'learn', 'plant',
  'cover', 'earth', 'father', 'head', 'stand', 'own', 'page',
  'should', 'country', 'found', 'answer', 'school', 'grow'
]);

export const extractKeywords = (text, maxKeywords = 20) => {
  const words = text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 2 && !STOP_WORDS.has(word));
  
  const frequency = {};
  words.forEach(word => {
    frequency[word] = (frequency[word] || 0) + 1;
  });
  
  return Object.entries(frequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxKeywords)
    .map(([word]) => word);
};

export const extractKeyPhrases = (text, maxPhrases = 10) => {
  const phrases = [];
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  
  sentences.forEach(sentence => {
    const words = sentence
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 2 && !STOP_WORDS.has(word));
    
    for (let i = 0; i < words.length - 1; i++) {
      const phrase = `${words[i]} ${words[i + 1]}`;
      phrases.push(phrase);
    }
  });
  
  const frequency = {};
  phrases.forEach(phrase => {
    frequency[phrase] = (frequency[phrase] || 0) + 1;
  });
  
  return Object.entries(frequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxPhrases)
    .map(([phrase]) => phrase);
};

export const extractAllKeywords = (text, maxKeywords = 30) => {
  const singleWords = extractKeywords(text, maxKeywords);
  const phrases = extractKeyPhrases(text, Math.floor(maxKeywords / 2));
  
  return [...new Set([...phrases, ...singleWords])].slice(0, maxKeywords);
};
