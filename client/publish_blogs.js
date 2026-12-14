const fs = require('fs');
const path = require('path');
const dir = 'content/blog';

fs.readdirSync(dir).forEach(file => {
  if (file.endsWith('.mdx')) {
    const p = path.join(dir, file);
    const content = fs.readFileSync(p, 'utf8');
    fs.writeFileSync(p, content.replace(/status: "(draft|review)"/g, 'status: "published"'));
  }
});
