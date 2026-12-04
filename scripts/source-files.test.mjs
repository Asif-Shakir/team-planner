import {
  isSourceFile,
  listSourceFiles,
  orderSourceFiles,
  toPrintable,
  wrapLine,
} from './source-files.mjs';

describe('isSourceFile', () => {
  it('keeps code, config and docs', () => {
    for (const path of ['src/app/page.tsx', 'README.md', 'package.json', 'scripts/a.mjs']) {
      expect(isSourceFile(path)).toBe(true);
    }
  });

  it('leaves out generated files and binaries', () => {
    for (const path of ['package-lock.json', 'AGENTS.md', 'src/app/favicon.ico', 'a/b/logo.png']) {
      expect(isSourceFile(path)).toBe(false);
    }
  });
});

describe('orderSourceFiles', () => {
  it('reads from the README down through the layers to the tooling', () => {
    const ordered = orderSourceFiles([
      'scripts/generate.mjs',
      'src/app/page.tsx',
      'src/features/shell/Sidebar.tsx',
      'src/features/tasks/task-service.ts',
      'src/components/ui/Button.tsx',
      'src/data/fake-task-api.ts',
      'src/domain/task.ts',
      'tsconfig.json',
      'package.json',
      'README.md',
    ]);

    expect(ordered).toEqual([
      'README.md',
      'package.json',
      'tsconfig.json',
      'src/domain/task.ts',
      'src/data/fake-task-api.ts',
      'src/components/ui/Button.tsx',
      'src/features/tasks/task-service.ts',
      'src/features/shell/Sidebar.tsx',
      'src/app/page.tsx',
      'scripts/generate.mjs',
    ]);
  });

  it('puts a file before its test', () => {
    expect(orderSourceFiles(['src/domain/task.test.ts', 'src/domain/task.ts'])).toEqual([
      'src/domain/task.ts',
      'src/domain/task.test.ts',
    ]);
  });

  it('does not change the list it is given', () => {
    const input = ['b.ts', 'a.ts'];
    orderSourceFiles(input);
    expect(input).toEqual(['b.ts', 'a.ts']);
  });
});

describe('listSourceFiles', () => {
  it('asks Git for tracked and new files, drops excluded ones and duplicates, and orders them', () => {
    const run = vi.fn(
      () => 'package-lock.json\nsrc/app/page.tsx\nREADME.md\nsrc/app/page.tsx\nlogo.png\n',
    );

    expect(listSourceFiles('/repo', run)).toEqual(['README.md', 'src/app/page.tsx']);
    expect(run).toHaveBeenCalledWith(
      'git',
      ['ls-files', '--cached', '--others', '--exclude-standard'],
      { cwd: '/repo', encoding: 'utf8' },
    );
  });
});

describe('wrapLine', () => {
  it('leaves a short line alone, including an empty one', () => {
    expect(wrapLine('const a = 1;', 20)).toEqual(['const a = 1;']);
    expect(wrapLine('', 20)).toEqual(['']);
  });

  it('keeps a line of exactly the width on one line', () => {
    expect(wrapLine('x'.repeat(20), 20)).toEqual(['x'.repeat(20)]);
  });

  it('splits a long line, indenting the pieces after the first', () => {
    const pieces = wrapLine('  ' + 'a'.repeat(30), 20);

    expect(pieces[0]).toBe('  ' + 'a'.repeat(18));
    expect(pieces[1].startsWith('    ')).toBe(true);
    expect(pieces.every((piece) => piece.length <= 20)).toBe(true);
  });

  it('loses no characters', () => {
    const original = '    ' + 'abcdefghij'.repeat(25);
    const pieces = wrapLine(original, 40);
    const rejoined =
      pieces[0] +
      pieces
        .slice(1)
        .map((piece) => piece.trimStart())
        .join('');

    expect(rejoined).toBe(original);
  });

  it('terminates even when the line is indented almost to the width', () => {
    const pieces = wrapLine(' '.repeat(19) + 'z'.repeat(50), 20);
    expect(pieces.length).toBeGreaterThan(1);
    expect(pieces.every((piece) => piece.length <= 20)).toBe(true);
  });
});

describe('toPrintable', () => {
  it('keeps the curly quotes, dashes and dots the code uses', () => {
    const text = 'We couldn’t load “tasks” – wait… a · b';
    expect(toPrintable(text)).toEqual({ text, replaced: 0 });
  });

  it('turns tabs into spaces and drops carriage returns', () => {
    expect(toPrintable('a\tb\r\nc').text).toBe('a  b\nc');
  });

  it('draws diagram characters with plain look-alikes, without counting them', () => {
    expect(toPrintable('┌─┐\n│ │▲\n└─┘ ──▶')).toEqual({
      text: '+-+\n| |^\n+-+ --' + '>',
      replaced: 0,
    });
  });

  it('replaces characters the font cannot draw, and counts them', () => {
    expect(toPrintable('ok ✓ done 🚀')).toEqual({ text: 'ok ? done ?', replaced: 2 });
  });
});
