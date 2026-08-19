import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const project = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
const required = ['src/pages/Home.tsx','src/pages/Journal.tsx','src/components/Footer.tsx','src/components/CertificationSection.tsx','src/reference-ui.css','src/fallbackContent.ts','server/data/posts.json'];
for (const rel of required) if (!fs.existsSync(path.join(project, rel))) throw new Error(`Missing expected project file: ${rel}`);

const stamp = new Date().toISOString().replace(/[.:]/g,'-');
const backup = path.join(project, `.dinidu-commerce-5.3-backup-${stamp}`);
for (const rel of required) {
  const src = path.join(project, rel); const dest = path.join(backup, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.copyFileSync(src,dest);
}

for (const rel of ['src/components/CertificationSection.tsx','src/components/Footer.tsx','src/components/EditorialCommerceSections.tsx','src/pages/Home.tsx','src/pages/Journal.tsx']) {
  const src = path.join(here,'files',rel); const dest = path.join(project,rel);
  fs.mkdirSync(path.dirname(dest),{recursive:true}); fs.copyFileSync(src,dest);
}

const cssPath = path.join(project,'src','reference-ui.css');
let css = fs.readFileSync(cssPath,'utf8');
const marker = '/* === DINIDU ARCHITECTURE + TRADITIONAL FOOTER 5.3 === */';
if (!css.includes(marker)) css += '\n' + fs.readFileSync(path.join(here,'dinidu-commerce-5.3.css'),'utf8');
fs.writeFileSync(cssPath,css);

const scriptDest = path.join(project,'scripts','add-dinidu-inspired-content.mjs');
fs.mkdirSync(path.dirname(scriptDest),{recursive:true});
fs.copyFileSync(path.join(here,'scripts','add-dinidu-inspired-content.mjs'),scriptDest);
const run = spawnSync(process.execPath,[scriptDest],{cwd:project,stdio:'inherit'});
if (run.status !== 0) throw new Error('Could not merge LuckGem journal content. Backup is available.');

const researchDir = path.join(project,'server','data','research');
fs.mkdirSync(researchDir,{recursive:true});
for (const name of ['dinidu-blog-index.json','dinidu-architecture.json']) fs.copyFileSync(path.join(here,'research',name),path.join(researchDir,name));
fs.copyFileSync(path.join(here,'DINIDU-ARCHITECTURE-5.3.md'),path.join(project,'DINIDU-ARCHITECTURE-5.3.md'));

console.log('LuckGem commerce architecture 5.3 applied.');
console.log(`Backup: ${backup}`);
console.log('Certification card wall removed from homepage; compact traditional lab strip moved inside footer.');
console.log('Seven original LuckGem journal articles added; source URLs stored privately for topic/structure research.');
