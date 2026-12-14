const fs = require('fs');
const path = require('path');
const dir = 'content/blog';

fs.readdirSync(dir).forEach(file => {
  if (file.endsWith('.mdx')) {
    const p = path.join(dir, file);
    let content = fs.readFileSync(p, 'utf8');
    // Replace all instances of HTML comments with MDX comments
    content = content.replace(/<!--/g, '{/*');
    content = content.replace(/-->/g, '*/}');
    fs.writeFileSync(p, content);
  }
});
