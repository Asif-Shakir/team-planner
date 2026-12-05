import { execFileSync } from 'node:child_process';

const EXCLUDED_FILES = new Set(['package-lock.json', 'AGENTS.md']);

const BINARY_FILE = /\.(ico|png|jpe?g|gif|webp|svg|pdf|woff2?)$/i;

export function isSourceFile(path) {
  return !EXCLUDED_FILES.has(path) && !BINARY_FILE.test(path);
}

const GROUPS = [
  (path) => !path.includes('/'),
  (path) => path.startsWith('src/domain/'),
  (path) => path.startsWith('src/data/'),
  (path) => path.startsWith('src/components/'),
  (path) => path.startsWith('src/features/tasks/'),
  (path) => path.startsWith('src/features/shell/'),
  (path) => path.startsWith('src/test/'),
  (path) => path.startsWith('src/app/'),
  (path) => path.startsWith('src/'),
  (path) => path.startsWith('scripts/'),
];

const ROOT_FIRST = ['README.md', 'package.json'];

function groupOf(path) {
  const index = GROUPS.findIndex((matches) => matches(path));
  return index === -1 ? GROUPS.length : index;
}

function nameKey(path) {
  return path.replace(/\.test\./, '.zz-test.');
}

export function orderSourceFiles(paths) {
  return [...paths].sort((a, b) => {
    const byGroup = groupOf(a) - groupOf(b);
    if (byGroup !== 0) return byGroup;

    const rootRank = (path) => {
      const index = ROOT_FIRST.indexOf(path);
      return index === -1 ? ROOT_FIRST.length : index;
    };
    if (groupOf(a) === 0 && rootRank(a) !== rootRank(b)) return rootRank(a) - rootRank(b);

    return nameKey(a).localeCompare(nameKey(b), 'en');
  });
}

export function listSourceFiles(cwd, run = execFileSync) {
  const output = run('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    cwd,
    encoding: 'utf8',
  });
  const paths = new Set(output.split('\n').filter(Boolean));
  return orderSourceFiles([...paths].filter(isSourceFile));
}

export function wrapLine(line, width) {
  if (line.length <= width) return [line];

  const leading = /^ */.exec(line)[0].length;
  const indent = Math.min(leading + 2, Math.floor(width / 2));
  const pieces = [line.slice(0, width)];
  let rest = line.slice(width);

  while (rest.length > 0) {
    pieces.push(' '.repeat(indent) + rest.slice(0, width - indent));
    rest = rest.slice(width - indent);
  }
  return pieces;
}

const WIN_ANSI_EXTRAS = new Set([...'€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ']);

const LOOK_ALIKES = new Map([
  ...[...'─━'].map((c) => [c, '-']),
  ...[...'│┃'].map((c) => [c, '|']),
  ...[...'┌┐└┘├┤┬┴┼'].map((c) => [c, '+']),
  ['▲', '^'],
  ['▼', 'v'],
  ['▶', '>'],
  ['◀', '<'],
  ['→', '->'],
]);

export function toPrintable(text) {
  let replaced = 0;
  const printable = [...text.replace(/\r/g, '').replace(/\t/g, '  ')]
    .map((character) => {
      const code = character.codePointAt(0);
      const supported = (code >= 32 && code <= 126) || (code >= 160 && code <= 255) || code === 10;
      if (supported || WIN_ANSI_EXTRAS.has(character)) return character;
      if (LOOK_ALIKES.has(character)) return LOOK_ALIKES.get(character);
      replaced += 1;
      return '?';
    })
    .join('');
  return { text: printable, replaced };
}
