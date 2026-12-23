import mongoose from 'mongoose';

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const isValidObjectId = (id: string): boolean =>
  OBJECT_ID_REGEX.test(id) && mongoose.Types.ObjectId.isValid(id);

export const normalizeTextForComparison = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const tokenizeText = (text: string): Set<string> => {
  const normalized = normalizeTextForComparison(text);
  const stopWords = new Set([
    'the', 'is', 'in', 'of', 'and', 'to', 'a', 'an', 'for', 'on', 'with', 'as', 'by', 'at', 'from',
    'that', 'this', 'are', 'be', 'or', 'which', 'what', 'how', 'why', 'define', 'explain', 'describe',
    'state', 'list', 'give', 'write', 'following', 'briefly', 'detail',
  ]);
  const tokens = normalized
    .split(' ')
    .filter((token) => token.length > 2 && !stopWords.has(token));
  return new Set(tokens.length > 0 ? tokens : normalized.split(' ').filter(Boolean));
};

export const calculateJaccardSimilarity = (a: string, b: string): number => {
  const setA = tokenizeText(a);
  const setB = tokenizeText(b);
  if (setA.size === 0 || setB.size === 0) {
    return 0;
  }

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) {
      intersection += 1;
    }
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : Number((intersection / union).toFixed(3));
};

export const sanitizePlainObject = <T>(data: T): T => data;
