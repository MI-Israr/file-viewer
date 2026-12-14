const fs = require('fs');
const path = require('path');

const files = [
  { path: 'client/src/app/database-file-viewers/layout.tsx', index: 80 },
  { path: 'client/src/app/database-file-viewers/page.tsx', index: 56 },
  { path: 'client/src/app/finance-file-viewers/layout.tsx', index: 77 },
  { path: 'client/src/app/finance-file-viewers/page.tsx', index: 53 },
  { path: 'client/src/app/map-and-gps-file-viewers/layout.tsx', index: 82 },
  { path: 'client/src/app/map-and-gps-file-viewers/page.tsx', index: 58 }
];

const workspaceRoot = 'e:/0. intern-practice/online-file-viewer';

files.forEach(f => {
  const fullPath = path.join(workspaceRoot, f.path);
  if (!fs.existsSync(fullPath)) {
    console.error(`File does not exist: ${fullPath}`);
    return;
  }
  
  const buf = fs.readFileSync(fullPath);
  console.log(`\n=== File: ${f.path} (Total bytes: ${buf.length}) ===`);
  const start = Math.max(0, f.index - 30);
  const end = Math.min(buf.length, f.index + 30);
  
  console.log(`Bytes around index ${f.index}:`);
  const chunk = buf.slice(start, end);
  
  // Format as hex and character preview
  let hexLine = '';
  let charLine = '';
  for (let i = start; i < end; i++) {
    const byte = buf[i];
    const isErrorIndex = (i === f.index);
    const prefix = isErrorIndex ? '[' : ' ';
    const suffix = isErrorIndex ? ']' : ' ';
    
    hexLine += prefix + byte.toString(16).padStart(2, '0') + suffix;
    
    // Check if printable ASCII
    if (byte >= 32 && byte <= 126) {
      charLine += prefix + String.fromCharCode(byte) + '  ' + suffix;
    } else {
      charLine += prefix + '??' + suffix;
    }
  }
  
  console.log(`Index offset: ${start} to ${end}`);
  console.log(`Hex:  ${hexLine}`);
  console.log(`Char: ${charLine}`);
  
  // Try to decode as Windows-1252 / ISO-8859-1
  try {
    const dec1252 = new TextDecoder('windows-1252').decode(buf);
    const lineNum = dec1252.substring(0, f.index).split('\n').length;
    console.log(`As Windows-1252: ...${dec1252.substring(Math.max(0, f.index - 50), Math.min(dec1252.length, f.index + 50))}...`);
    console.log(`Approximate Line: ${lineNum}`);
  } catch (e) {
    console.error('Failed to decode as Windows-1252', e);
  }
});
