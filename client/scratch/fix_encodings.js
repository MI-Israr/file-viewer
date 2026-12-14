const fs = require('fs');
const path = require('path');

const projectRoot = 'e:/0. intern-practice/online-file-viewer';
const srcAppDir = path.join(projectRoot, 'client/src/app');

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

// 1. Scan and detect invalid UTF-8 files
console.log('Scanning src/app directory for invalid UTF-8 files...');
const invalidFiles = [];
walkDir(srcAppDir, (filePath) => {
  // Only check code files (tsx, ts, js, css, etc.)
  const ext = path.extname(filePath);
  if (!['.tsx', '.ts', '.js', '.jsx', '.css', '.html', '.md'].includes(ext)) {
    return;
  }
  
  const buf = fs.readFileSync(filePath);
  try {
    // Try to decode as UTF-8
    new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch (e) {
    invalidFiles.push(filePath);
    console.log(`Detected invalid UTF-8 file: ${path.relative(projectRoot, filePath)}`);
  }
});

console.log(`Total invalid files found: ${invalidFiles.length}\n`);

// 2. For each invalid file, decode as windows-1252, compare with invalid offsets, and fix
invalidFiles.forEach(filePath => {
  const relativePath = path.relative(projectRoot, filePath);
  const buf = fs.readFileSync(filePath);
  
  // Find all non-UTF-8 bytes or just show where they are.
  // We can do this by checking which bytes are > 0x7F and are not part of valid UTF-8 sequences.
  // Instead of complex parsing, let's decode as Windows-1252, and compare it.
  const decodedWindows1252 = new TextDecoder('windows-1252').decode(buf);
  
  // Let's also check if it contains any special characters and what they correspond to.
  // Let's write the converted file to UTF-8.
  fs.writeFileSync(filePath, decodedWindows1252, 'utf8');
  console.log(`Successfully converted ${relativePath} to UTF-8.`);
  
  // Verify it is now valid UTF-8
  const newBuf = fs.readFileSync(filePath);
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(newBuf);
    console.log(`Verified: ${relativePath} is now valid UTF-8!`);
  } catch (e) {
    console.error(`Verification FAILED for ${relativePath} after writing:`, e);
  }
});
