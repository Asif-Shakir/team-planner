import { execFileSync } from 'node:child_process';
import { createWriteStream, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';
import { listSourceFiles, toPrintable, wrapLine } from './source-files.mjs';

/**
 * Writes ONE PDF with the project's source files, for reading or printing.
 *
 *   npm run pdf                    writes team-planner-source.pdf in the project folder
 *   npm run pdf -- some/where.pdf  writes it somewhere else
 *
 * Page 1 is a cover with a clickable table of contents. Then every file follows, each
 * starting with its path, ordered from the business rules (src/domain) up to the pages.
 * The file list comes from Git, so new files are included before they are committed and
 * ignored files never are. See source-files.mjs for what is left out and why.
 */

const PAGE = { width: 595.28, height: 841.89 }; // A4, in points
const MARGIN = { left: 36, right: 36, top: 40, bottom: 44 };
const CONTENT_WIDTH = PAGE.width - MARGIN.left - MARGIN.right;
const BOTTOM = PAGE.height - MARGIN.bottom;

const CODE = { size: 7.5, lineHeight: 9.4, gutter: 34, columns: 108 };
const HEADING_HEIGHT = 15;
const TOC = { rowHeight: 11.5, firstPageTop: 215 };

const COLORS = {
  text: '#14171F',
  muted: '#646B7A',
  faint: '#8A92A0',
  band: '#E6E9F5',
};

/** How many rows of the table of contents fit on the first page and on each page after it. */
function tocCapacity() {
  return {
    first: Math.floor((BOTTOM - TOC.firstPageTop) / TOC.rowHeight),
    other: Math.floor((BOTTOM - MARGIN.top) / TOC.rowHeight),
  };
}

function tocPageCount(fileCount) {
  const { first, other } = tocCapacity();
  return fileCount <= first ? 1 : 1 + Math.ceil((fileCount - first) / other);
}

/** Where row `index` of the table of contents goes: which page after the cover start, and y. */
function tocPosition(index) {
  const { first, other } = tocCapacity();
  if (index < first) return { page: 0, y: TOC.firstPageTop + index * TOC.rowHeight };
  const rest = index - first;
  return {
    page: 1 + Math.floor(rest / other),
    y: MARGIN.top + (rest % other) * TOC.rowHeight,
  };
}

function gitCommit(cwd) {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd, encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}

function drawCover(doc, { fileCount, lineCount, commit }) {
  doc.font('Helvetica-Bold').fontSize(26).fillColor(COLORS.text);
  doc.text('Team Planner', MARGIN.left, 70, { lineBreak: false });
  doc.font('Helvetica').fontSize(13).fillColor(COLORS.muted);
  doc.text('Source code', MARGIN.left, 104, { lineBreak: false });

  const generated = new Date().toLocaleDateString('en-CA');
  const facts = [
    `${fileCount} files, ${lineCount.toLocaleString('en-US')} lines`,
    `Generated ${generated}${commit ? `, commit ${commit}` : ''}`,
  ];
  doc.fontSize(10).fillColor(COLORS.text);
  facts.forEach((fact, index) =>
    doc.text(fact, MARGIN.left, 132 + index * 15, { lineBreak: false }),
  );

  doc.fontSize(9).fillColor(COLORS.muted);
  doc.text(
    'Every file starts with its path. Files run from the business rules (src/domain) up to the ' +
      'pages, followed by the tooling. Entries below are links.',
    MARGIN.left,
    172,
    { width: CONTENT_WIDTH },
  );

  doc.font('Helvetica-Bold').fontSize(11).fillColor(COLORS.text);
  doc.text('Contents', MARGIN.left, TOC.firstPageTop - 18, { lineBreak: false });
}

function drawTocRow(doc, { path, page, destination, index }) {
  const { page: tocPage, y } = tocPosition(index);
  doc.switchToPage(tocPage);

  doc.font('Courier').fontSize(8).fillColor(COLORS.text);
  doc.text(path, MARGIN.left, y, { lineBreak: false, goTo: destination });

  doc.font('Helvetica').fontSize(8).fillColor(COLORS.muted);
  const number = String(page);
  const numberWidth = doc.widthOfString(number);
  doc.text(number, PAGE.width - MARGIN.right - numberWidth, y + 0.5, { lineBreak: false });

  // Dots between the path and the page number, to lead the eye across.
  doc.font('Courier').fontSize(8);
  const pathEnd = MARGIN.left + doc.widthOfString(path) + 6;
  const dotsEnd = PAGE.width - MARGIN.right - numberWidth - 6;
  const dot = doc.widthOfString('.');
  const dots = Math.floor((dotsEnd - pathEnd) / dot);
  if (dots > 2) {
    doc.fillColor(COLORS.faint).text('.'.repeat(dots), pathEnd, y, { lineBreak: false });
  }
}

function drawFooters(doc) {
  const { count } = doc.bufferedPageRange();
  for (let index = 0; index < count; index++) {
    doc.switchToPage(index);
    // The footer sits inside the bottom margin; pdfkit would start a new page for it otherwise.
    doc.page.margins.bottom = 0;
    doc.font('Helvetica').fontSize(7.5).fillColor(COLORS.muted);
    const y = PAGE.height - 28;
    doc.text('Team Planner · source code', MARGIN.left, y, { lineBreak: false });
    doc.text(`Page ${index + 1} of ${count}`, MARGIN.left, y, {
      width: CONTENT_WIDTH,
      align: 'right',
      lineBreak: false,
    });
    doc.page.margins.bottom = MARGIN.bottom;
  }
}

/** Reads a file and returns its printable lines, each wrapped to fit the page width. */
function readRows(cwd, path) {
  const { text, replaced } = toPrintable(readFileSync(resolve(cwd, path), 'utf8'));
  const lines = text.split('\n');
  if (lines.at(-1) === '') lines.pop(); // the newline that ends the file is not an extra line
  if (lines.length === 0) lines.push('');

  const rows = lines.flatMap((line, index) =>
    wrapLine(line, CODE.columns).map((piece, part) => ({
      number: part === 0 ? index + 1 : null,
      text: piece,
    })),
  );
  return { rows, lineCount: lines.length, replaced };
}

export async function generateSourcePdf({ cwd, output }) {
  const paths = listSourceFiles(cwd);
  const files = paths.map((path) => ({ path, ...readRows(cwd, path) }));
  const lineCount = files.reduce((sum, file) => sum + file.lineCount, 0);
  const replaced = files.reduce((sum, file) => sum + file.replaced, 0);

  const doc = new PDFDocument({
    size: 'A4',
    margins: MARGIN,
    bufferPages: true,
    info: { Title: 'Team Planner - source code', Subject: 'Source files of the Team Planner app' },
  });
  const done = new Promise((resolveDone, reject) => {
    const stream = createWriteStream(output);
    stream.on('finish', resolveDone);
    stream.on('error', reject);
    doc.pipe(stream);
  });

  drawCover(doc, { fileCount: files.length, lineCount, commit: gitCommit(cwd) });
  // Pages for the table of contents come first; it is filled in once the page numbers are known.
  for (let page = 1; page < tocPageCount(files.length); page++) doc.addPage();

  let y = BOTTOM; // forces the first file onto a fresh page
  let currentPath = '';
  const startPages = [];

  function startPage(continued) {
    doc.addPage();
    y = MARGIN.top;
    if (continued) {
      doc.font('Courier').fontSize(7).fillColor(COLORS.faint);
      doc.text(`${currentPath} (continued)`, MARGIN.left, y, { lineBreak: false });
      y += 14;
    }
  }

  files.forEach((file, index) => {
    currentPath = file.path;
    // Never leave a file's heading alone at the bottom of a page.
    if (y + HEADING_HEIGHT + CODE.lineHeight * 5 > BOTTOM) startPage(false);

    startPages.push(doc.bufferedPageRange().count);
    doc.addNamedDestination(`file-${index}`);

    doc.rect(MARGIN.left, y, CONTENT_WIDTH, HEADING_HEIGHT).fill(COLORS.band);
    doc.font('Courier-Bold').fontSize(9).fillColor(COLORS.text);
    doc.text(file.path, MARGIN.left + 6, y + 3.5, { lineBreak: false });
    doc.font('Helvetica').fontSize(7.5).fillColor(COLORS.muted);
    const label = `${file.lineCount} ${file.lineCount === 1 ? 'line' : 'lines'}`;
    doc.text(label, MARGIN.left, y + 4, {
      width: CONTENT_WIDTH - 6,
      align: 'right',
      lineBreak: false,
    });
    y += HEADING_HEIGHT + 5;

    for (const row of file.rows) {
      if (y + CODE.lineHeight > BOTTOM) startPage(true);

      if (row.number !== null) {
        doc.font('Courier').fontSize(6.5).fillColor(COLORS.faint);
        const number = String(row.number);
        doc.text(number, MARGIN.left, y + 0.6, {
          width: CODE.gutter - 6,
          align: 'right',
          lineBreak: false,
        });
      }
      if (row.text.length > 0) {
        doc.font('Courier').fontSize(CODE.size).fillColor(COLORS.text);
        doc.text(row.text, MARGIN.left + CODE.gutter, y, { lineBreak: false });
      }
      y += CODE.lineHeight;
    }
    y += 12; // space before the next file
  });

  files.forEach((file, index) => {
    drawTocRow(doc, {
      path: file.path,
      page: startPages[index],
      destination: `file-${index}`,
      index,
    });
  });
  drawFooters(doc);

  const pageCount = doc.bufferedPageRange().count;
  doc.flushPages();
  doc.end();
  await done;

  return {
    output,
    files: files.map((file) => file.path),
    startPages,
    lineCount,
    pageCount,
    replaced,
  };
}

async function main() {
  const cwd = process.cwd();
  const output = resolve(cwd, process.argv[2] ?? 'team-planner-source.pdf');

  const result = await generateSourcePdf({ cwd, output });

  console.log(`Wrote ${result.output}`);
  console.log(
    `${result.files.length} files, ${result.lineCount} lines, ${result.pageCount} pages.`,
  );
  if (result.replaced > 0) {
    console.warn(`${result.replaced} characters the PDF font cannot draw were shown as "?".`);
  }
}

// Run only when started from the command line, so the functions above can be imported.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
