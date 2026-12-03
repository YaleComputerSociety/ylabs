import fs from 'node:fs';
import path from 'node:path';

export const OUTBOUND_FETCH_SCAN_ROOTS = ['server/src'];

export const REVIEWED_OUTBOUND_FETCHES = new Map([
  [
    'server/src/scripts/servedCheckStudentCore.ts',
    {
      calls: 1,
      reason:
        'reads the served-check student API this process just bound to 127.0.0.1; only the operator-named /api/ path varies and redirects are refused',
    },
  ],
  [
    'server/src/utils/publicDnsResolution.ts',
    {
      calls: 1,
      reason: 'asks the fixed DNS-over-HTTPS endpoint; only the query string varies',
    },
  ],
  [
    'server/src/scrapers/utils/ssrfGuardedForwardProxy.ts',
    {
      calls: 1,
      reason: 'connects to the IP address the proxy already vetted with ssrfSafeLookup',
    },
  ],
  [
    'server/src/utils/casStrategy.ts',
    {
      calls: 1,
      reason:
        'asks the operator-configured SSOBASEURL /validate endpoint, which deployed runtimes require to be public https; only the encoded query string varies and redirects are refused',
    },
  ],
  [
    'server/src/services/yalemojiService.ts',
    {
      calls: 1,
      reason:
        'asks the fixed Yalemoji API origin, or an operator-configured YALEMOJI_API_URL that must be https (http only for loopback in development), for the session netid; only the validated netid varies in the path and redirects are refused',
    },
  ],
  [
    'server/src/services/posthogPersonDeletionService.ts',
    {
      calls: 1,
      reason:
        'asks the fixed PostHog US private API origin to delete one person; only a digits-only project id from the environment varies in the path, and redirects are refused',
    },
  ],
]);

const SOURCE_FILE = /\.(?:ts|mts|cts|js|mjs|cjs)$/;
const TEST_FILE = /\.(?:test|spec)\.[cm]?[jt]s$/;

export function listOutboundFetchScanFiles(repoRoot) {
  const files = [];
  const walk = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== '__tests__' && entry.name !== 'node_modules') walk(entryPath);
      } else if (SOURCE_FILE.test(entry.name) && !TEST_FILE.test(entry.name)) {
        files.push(entryPath);
      }
    }
  };
  for (const root of OUTBOUND_FETCH_SCAN_ROOTS) walk(path.join(repoRoot, root));
  return files.sort();
}

const REGEX_PRECEDING_PUNCTUATION = new Set('(,=:[!&|?{};+-*%<>~^'.split(''));
const REGEX_PRECEDING_KEYWORDS = new Set([
  'return',
  'typeof',
  'case',
  'in',
  'of',
  'new',
  'delete',
  'void',
  'throw',
  'yield',
  'await',
]);

const POSTFIX_OPERATOR_CHARS = new Set(['!', '+', '-']);

function closesPostfixOperand(source, cursor) {
  const operator = source[cursor];
  if (!POSTFIX_OPERATOR_CHARS.has(operator)) return false;
  let operand = cursor - 1;
  if (operator !== '!' && source[operand] === operator) operand -= 1;
  return operand >= 0 && /[\w$)\]]/.test(source[operand]);
}

function slashStartsRegex(source, index) {
  let cursor = index - 1;
  while (cursor >= 0 && /\s/.test(source[cursor])) cursor -= 1;
  if (cursor < 0) return true;
  if (closesPostfixOperand(source, cursor)) return false;
  if (REGEX_PRECEDING_PUNCTUATION.has(source[cursor])) return true;
  const word = /[A-Za-z_$][\w$]*$/.exec(source.slice(0, cursor + 1));
  return Boolean(word && REGEX_PRECEDING_KEYWORDS.has(word[0]));
}

function regexLiteralEnd(source, index) {
  let inClass = false;
  for (let cursor = index + 1; cursor < source.length; cursor += 1) {
    const char = source[cursor];
    if (char === '\n') return -1;
    if (char === '\\') cursor += 1;
    else if (char === '[') inClass = true;
    else if (char === ']') inClass = false;
    else if (char === '/' && !inClass) return cursor;
  }
  return -1;
}

function maskCommentsAndStrings(source) {
  const out = source.split('');
  let index = 0;
  const blank = (from, to) => {
    for (let i = from; i < to; i += 1) if (out[i] !== '\n') out[i] = ' ';
  };
  while (index < source.length) {
    const char = source[index];
    const next = source[index + 1];
    if (char === '/' && next === '/') {
      const end = source.indexOf('\n', index);
      const stop = end === -1 ? source.length : end;
      blank(index, stop);
      index = stop;
    } else if (char === '/' && next === '*') {
      const end = source.indexOf('*/', index + 2);
      const stop = end === -1 ? source.length : end + 2;
      blank(index, stop);
      index = stop;
    } else if (
      char === '/' &&
      slashStartsRegex(source, index) &&
      regexLiteralEnd(source, index) !== -1
    ) {
      const end = regexLiteralEnd(source, index);
      blank(index + 1, end);
      index = end + 1;
    } else if (char === "'" || char === '"' || char === '`') {
      let cursor = index + 1;
      while (cursor < source.length && source[cursor] !== char) {
        cursor += source[cursor] === '\\' ? 2 : 1;
      }
      blank(index + 1, cursor);
      index = cursor + 1;
    } else {
      index += 1;
    }
  }
  return out.join('');
}

function argumentListAt(masked, openParenIndex) {
  let depth = 0;
  for (let i = openParenIndex; i < masked.length; i += 1) {
    const char = masked[i];
    if (char === '(' || char === '{' || char === '[') depth += 1;
    else if (char === ')' || char === '}' || char === ']') {
      depth -= 1;
      if (depth === 0) return { start: openParenIndex + 1, end: i };
    }
  }
  return { start: openParenIndex + 1, end: masked.length };
}

function firstArgumentEnd(masked, start, end) {
  let depth = 0;
  for (let i = start; i < end; i += 1) {
    const char = masked[i];
    if (char === '(' || char === '{' || char === '[') depth += 1;
    else if (char === ')' || char === '}' || char === ']') depth -= 1;
    else if (char === ',' && depth === 0) return i;
  }
  return end;
}

const isConstantUrlExpression = (argument) =>
  /^(['"])[^'"]*\1$/.test(argument) ||
  /^`[^`$]*`$/.test(argument) ||
  /^`https?:\/\/[a-z0-9.-]+\//i.test(argument) ||
  /^[A-Z][A-Z0-9_]*$/.test(argument);

const shadowsGlobalFetch = (masked) =>
  /[(,]\s*fetch\s*\??\s*:/.test(masked) || /\b(?:const|let|var|function)\s+fetch\b/.test(masked);

const callsSsrfSafeAgents = (masked) => /(?<![\w.$])ssrfSafeAgents\s*\(/.test(masked);

const CALL_PATTERNS = [
  { kind: 'global fetch', pattern: /(?<![\w.$])fetch\s*\(/g, guarded: () => false },
  {
    kind: 'axios',
    pattern:
      /(?<![\w.$])axios\s*(?:\.\s*(?:get|head|post|put|patch|delete|request|options)\s*)?\(/g,
    guarded: (callText, masked) =>
      callsSsrfSafeAgents(masked) &&
      /\bhttpsAgent\b/.test(callText) &&
      /\bhttpAgent\b/.test(callText),
  },
  {
    kind: 'node http',
    pattern: /(?<![\w.$])https?\s*\.\s*(?:get|request)\s*\(/g,
    guarded: (callText, masked) => callsSsrfSafeAgents(masked) && /\bagent\s*:/.test(callText),
  },
];

export function findUnguardedOutboundFetches(source) {
  const masked = maskCommentsAndStrings(source);
  const findings = [];
  for (const { kind, pattern, guarded } of CALL_PATTERNS) {
    if (kind === 'global fetch' && shadowsGlobalFetch(masked)) continue;
    for (const match of masked.matchAll(pattern)) {
      const openParen = match.index + match[0].length - 1;
      const { start, end } = argumentListAt(masked, openParen);
      const argument = source.slice(start, firstArgumentEnd(masked, start, end)).trim();
      if (isConstantUrlExpression(argument)) continue;
      if (guarded(source.slice(start, end), masked)) continue;
      findings.push({
        kind,
        line: source.slice(0, match.index).split('\n').length,
        argument: argument.replace(/\s+/g, ' ').slice(0, 80),
      });
    }
  }
  return findings.sort((a, b) => a.line - b.line);
}

export function unreviewedOutboundFetches(
  relativePath,
  findings,
  exemptions = REVIEWED_OUTBOUND_FETCHES,
) {
  const exemption = exemptions.get(relativePath);
  return exemption && findings.length === exemption.calls ? [] : findings;
}
