const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

async function main() {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  
  db.run(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE
    );
    INSERT INTO users (name, email) VALUES
    ('Alice Smith', 'alice@example.com'),
    ('Bob Jones', 'bob@example.com');
  `);
  
  const data = db.export();
  const buffer = Buffer.from(data);
  
  const outputPath = path.join(__dirname, 'test.sqlite');
  fs.writeFileSync(outputPath, buffer);
  console.log('Created test database at:', outputPath);
}

main().catch(console.error);
