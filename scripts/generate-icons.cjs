// Run with Electron, not Node: npm run build:icons uses the pinned Chromium rasterizer.
const { app, BrowserWindow } = require('electron');
const { readFile, writeFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { createHash } = require('node:crypto');
app.disableHardwareAcceleration();
app
  .whenReady()
  .then(async () => {
    const root = resolve(__dirname, '..');
    const svg = await readFile(resolve(root, 'build/icon.svg'), 'utf8');
    if (/<(?:image|script|foreignObject)\b|(?:href|src)=/i.test(svg))
      throw new Error('Icon SVG must remain self-contained original vector art.');
    const window = new BrowserWindow({
      show: false,
      webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
    });
    await window.loadURL('data:text/html,<html><body></body></html>');
    const frames = [];
    for (const size of [16, 32, 48, 64, 128, 256]) {
      const png = await window.webContents.executeJavaScript(
        `(async()=>{const image=new Image();image.src=${JSON.stringify('data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'))};await image.decode();const canvas=document.createElement('canvas');canvas.width=canvas.height=${size};const context=canvas.getContext('2d');context.drawImage(image,0,0,${size},${size});return canvas.toDataURL('image/png').split(',')[1];})()`,
      );
      frames.push({ size, bytes: Buffer.from(png, 'base64') });
    }
    const header = Buffer.alloc(6 + frames.length * 16);
    header.writeUInt16LE(1, 2);
    header.writeUInt16LE(frames.length, 4);
    let offset = header.length;
    frames.forEach((frame, index) => {
      const at = 6 + index * 16;
      header[at] = header[at + 1] = frame.size === 256 ? 0 : frame.size;
      header.writeUInt16LE(1, at + 4);
      header.writeUInt16LE(32, at + 6);
      header.writeUInt32LE(frame.bytes.length, at + 8);
      header.writeUInt32LE(offset, at + 12);
      offset += frame.bytes.length;
    });
    const png = frames.at(-1).bytes;
    const ico = Buffer.concat([header, ...frames.map((frame) => frame.bytes)]);
    await writeFile(resolve(root, 'build/icon.png'), png);
    await writeFile(resolve(root, 'build/icon.ico'), ico);
    await writeFile(
      resolve(root, 'build/icon-hashes.json'),
      JSON.stringify(
        {
          source: 'build/icon.svg',
          png: createHash('sha256').update(png).digest('hex'),
          ico: createHash('sha256').update(ico).digest('hex'),
        },
        null,
        2,
      ) + '\n',
    );
    window.destroy();
    app.quit();
  })
  .catch((error) => {
    console.error(error);
    app.exit(1);
  });
