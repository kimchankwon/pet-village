import { openStudio, save } from './lib.mjs';

const [out, kind, ...wanted] = process.argv.slice(2);
const { page, close } = await openStudio();
const sheet = await page.evaluate(async ([kind, wanted]) => {
  const studio = window.studio;
  const shots = studio.board(kind, wanted);
  const cell = 200;
  const columns = Math.max(...shots.map((row) => row.cells.length));
  const canvas = document.createElement('canvas');
  canvas.width = cell * columns;
  canvas.height = (cell + 22) * shots.length;
  const context = canvas.getContext('2d');
  context.fillStyle = '#b9dca0';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.font = '16px sans-serif';
  for (const [row, { id, cells, labels }] of shots.entries()) for (const [column, source] of cells.entries()) {
    const image = new Image();
    image.src = source;
    await image.decode();
    const fit = Math.min(cell / image.width, cell / image.height);
    context.drawImage(image, column * cell + (cell - image.width * fit) / 2, row * (cell + 22) + (cell - image.height * fit) / 2, image.width * fit, image.height * fit);
    context.fillStyle = '#2d2438';
    context.fillText(labels ? labels[column] : column ? '' : id, column * cell + 6, row * (cell + 22) + cell + 14);
  }
  return canvas.toDataURL('image/png');
}, [kind, wanted]);
save(out, sheet);
await close();
