const fs = require('fs');
const path = require('path');

const projectRoot = 'e:/0. intern-practice/online-file-viewer';
const clientSrcDir = path.join(projectRoot, 'client/src');

function walkDir(dir, callback) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      walkDir(filePath, callback);
    } else {
      callback(filePath);
    }
  }
}

console.log('Scanning client/src directory for any invalid UTF-8 files...');
const invalidFiles = [];
walkDir(clientSrcDir, (filePath) => {
  const ext = path.extname(filePath);
  if (!['.tsx', '.ts', '.js', '.jsx', '.css', '.html', '.md'].includes(ext)) {
    return;
  }
  
  const buf = fs.readFileSync(filePath);
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch (e) {
    invalidFiles.push(filePath);
    console.log(`Detected invalid UTF-8 file: ${path.relative(projectRoot, filePath)}`);
  }
});

console.log(`Scan complete. Total invalid files found in client/src: ${invalidFiles.length}`);
if (invalidFiles.length > 0) {
  console.log('Action required for these files.');
} else {
  console.log('All code files in client/src are valid UTF-8.');
}
