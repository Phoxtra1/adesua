import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const functionsDir = path.resolve(__dirname, '../functions');
const outDir = path.resolve(__dirname, '../tmp/appwrite-function-packages');

if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const entries = fs.readdirSync(functionsDir, { withFileTypes: true })
  .filter(e => e.isDirectory())
  .map(e => e.name)
  .sort();

const packages: string[] = [];

for (const fn of entries) {
  const fnDir = path.join(functionsDir, fn);
  const pkgPath = path.join(fnDir, 'package.json');
  const srcDir = path.join(fnDir, 'src');

  if (!fs.existsSync(pkgPath) || !fs.existsSync(srcDir)) {
    console.log(`[skip] ${fn}: missing package.json or src/`);
    continue;
  }

  const tarName = `${fn}.tar.gz`;
  const tarPath = path.join(outDir, tarName);
  if (fs.existsSync(tarPath)) fs.unlinkSync(tarPath);

  execSync(`tar -czf "${tarPath}" -C "${fnDir}" package.json src`, { stdio: 'inherit' });
  packages.push(tarName);
  console.log(`[packed] ${fn} -> ${tarPath}`);
}

const indexPath = path.join(outDir, 'README.txt');
fs.writeFileSync(indexPath, `Appwrite Function Packages\n==========================\nGenerated: ${new Date().toISOString()}\n\nUpload each .tar.gz in Appwrite Console → Functions → [your function] → Deploy → Manual.\n\nFunctions:\n${entries.join('\n')}\n`);

console.log(`\nDone. ${packages.length} packages ready in: ${outDir}`);
