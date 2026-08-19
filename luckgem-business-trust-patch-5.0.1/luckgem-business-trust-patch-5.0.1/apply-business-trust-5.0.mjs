import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const patchDir = path.dirname(fileURLToPath(import.meta.url));
const root = process.cwd();
const stamp = new Date().toISOString().replace(/[:.]/g,'-');
const backup = path.join(root, `.business-trust-5.0.1-backup-${stamp}`);

function exists(p){ return fs.existsSync(path.join(root,p)); }
if (!exists('package.json') || !exists('src') || !exists('server')) {
  console.error('Run this patch from the LuckGem project root.'); process.exit(1);
}
fs.mkdirSync(backup,{recursive:true});

const copyFiles = [
  'src/components/BusinessProof.tsx','src/components/CertificationSection.tsx','src/components/ReviewSection.tsx','src/components/Footer.tsx','src/components/Header.tsx',
  'src/pages/Home.tsx','src/pages/Learn.tsx','src/pages/Contact.tsx','src/pages/ProductDetail.tsx','src/pages/GemDetail.tsx','src/pages/Admin.tsx',
  'src/types.ts','src/App.tsx',
];
for (const rel of [...copyFiles,'server/index.js','server/aurora-engine.js','scripts/runtime-diagnose.mjs','src/reference-ui.css','server/data/settings.json','server/data/reviews.json','server/data/certifications.json','.env.example']) {
  const src=path.join(root,rel); if (!fs.existsSync(src)) continue;
  const dest=path.join(backup,rel); fs.mkdirSync(path.dirname(dest),{recursive:true}); fs.copyFileSync(src,dest);
}
console.log(`Backup: ${backup}`);

for (const rel of copyFiles) {
  const src=path.join(patchDir,'files',rel); const dest=path.join(root,rel);
  fs.mkdirSync(path.dirname(dest),{recursive:true}); fs.copyFileSync(src,dest);
}

function readJson(rel, fallback){ try{return JSON.parse(fs.readFileSync(path.join(root,rel),'utf8'))}catch{return fallback} }
function writeJson(rel,obj){ fs.writeFileSync(path.join(root,rel), JSON.stringify(obj,null,2)+'\n'); }

// Merge verified business identity without inventing an email/founding date.
const settings=readJson('server/data/settings.json',{});
Object.assign(settings,{
  whatsappNumber:'94778455936', phone:'+94 77 845 5936',
  instagram:'https://www.instagram.com/luckgem_boutique', facebook:'https://www.facebook.com/Luckgemjew',
  address:'No.439, Wawala, Galle Rd, Hikkaduwa, Sri Lanka',
  googleMapsUrl:'https://www.google.com/maps/search/?api=1&query=Luck+Gem+Jewellers+%26+Workshop+Hikkaduwa&query_place_id=ChIJD5g73eZ34ToR934qOiC-8pg',
  googlePlaceId:'ChIJD5g73eZ34ToR934qOiC-8pg', businessHours:'Daily · 9:30 AM–9:30 PM', businessDisplayName:'Luck Gem Jewellers & Workshop',
});
writeJson('server/data/settings.json',settings);

// Remove demo/sample reviews; retain any genuine review records the owner may have added.
let reviews=readJson('server/data/reviews.json',[]).filter(r=>!r?.isDemo && !r?.sample && !String(r?.id||'').startsWith('sample-review'));
let google=reviews.find(r=>/google/i.test(String(r.platform||r.provider||'')));
if(!google){ google={id:'google-hikkaduwa'}; reviews.unshift(google); }
Object.assign(google,{ id:'google-hikkaduwa', platform:'Google Reviews', provider:'google', label:'Luck Gem Jewellers & Workshop', region:'Hikkaduwa · Sri Lanka', profileUrl:'https://www.google.com/maps/search/?api=1&query=Luck+Gem+Jewellers+%26+Workshop+Hikkaduwa&query_place_id=ChIJD5g73eZ34ToR934qOiC-8pg', externalId:'ChIJD5g73eZ34ToR934qOiC-8pg', rating:3.5, reviewCount:6, badgeText:'Public Google Business profile', quote:'', customerName:'', reviewDate:'', isDemo:false, published:true });
let facebook=reviews.find(r=>/facebook/i.test(String(r.platform||r.id||'')));
if(!facebook){ facebook={id:'facebook-recommendations'}; reviews.push(facebook); }
Object.assign(facebook,{ id:'facebook-recommendations', platform:'Facebook Recommendations', provider:'manual', label:'Luck Gem & Jewellers', region:'Hikkaduwa · Sri Lanka', profileUrl:'https://www.facebook.com/Luckgemjew', externalId:'100064598806096', rating:0, recommendationPercent:84, reviewCount:9, badgeText:'Public Facebook recommendation summary', quote:'', customerName:'', reviewDate:'', isDemo:false, published:true });
for(const r of reviews){
  if(/trustpilot/i.test(String(r.platform||r.provider||'')) && !(r.profileUrl && Number(r.rating)>0)){ Object.assign(r,{provider:'trustpilot',published:false,rating:0,reviewCount:0,quote:'',customerName:'',isDemo:false,badgeText:'Publish after a verified LuckGem Trustpilot profile is connected.'}); }
}
writeJson('server/data/reviews.json',reviews);

// Merge independent laboratory directory.
const bundled=JSON.parse(fs.readFileSync(path.join(patchDir,'files/server/data/certifications.json'),'utf8'));
let certs=readJson('server/data/certifications.json',[]);
const byId=new Map(certs.map(x=>[x.id,x]));
for(const c of bundled) byId.set(c.id,{...(byId.get(c.id)||{}),...c});
certs=[...byId.values()].sort((a,b)=>Number(a.sortOrder||0)-Number(b.sortOrder||0));
writeJson('server/data/certifications.json',certs);

// Patch server content collection without touching the current Aurora route/engine version.
const serverPath=path.join(root,'server/index.js');
let server=fs.readFileSync(serverPath,'utf8');
function addArrayItem(source,name,item){
  const re=new RegExp(`const ${name} = \\[([^\\]]*)\\];`);
  return source.replace(re,(whole,inside)=> inside.includes(`'${item}'`) ? whole : `const ${name} = [${inside.trim().replace(/,?\s*$/,'')}, '${item}'];`);
}
server=addArrayItem(server,'collections','certifications');
server=addArrayItem(server,'publicCollections','certifications');
server=server.replace(/reviews:\s*safe\.features\.reviews\s*\?\s*reviews\.filter\(\(x\)\s*=>\s*x\.published\s*&&\s*Number\(x\.rating\)\s*>\s*0\)\s*:\s*\[\]/g, "reviews: safe.features.reviews ? reviews.filter((x) => x.published && (Number(x.rating) > 0 || Number(x.recommendationPercent) > 0)) : []");
if(!server.includes("ensureJson('certifications'")){
  const anchor="await ensureJson('reviews', []);";
  if(server.includes(anchor)) server=server.replace(anchor,`${anchor}\nawait ensureJson('certifications', []);`);
  else if(server.includes("await ensureJson('sources', []);")) server=server.replace("await ensureJson('sources', []);",`await ensureJson('certifications', []);\nawait ensureJson('sources', []);`);
}
const cStart=server.indexOf("app.get('/api/content'");
if(cStart>=0){
  const cEnd=server.indexOf('\napp.',cStart+20)>0?server.indexOf('\napp.',cStart+20):server.length;
  let block=server.slice(cStart,cEnd);
  if(!block.includes('certifications')){
    block=block.replace(/\[products,\s*gems,\s*journeys,\s*stories,\s*posts,\s*pages,\s*reviews,\s*settings\]/,'[products, gems, journeys, stories, posts, pages, reviews, certifications, settings]');
    block=block.replace(/readJson\('reviews'\),\s*readJson\('settings'\)/,"readJson('reviews'), readJson('certifications'), readJson('settings')");
    block=block.replace(/(reviews:\s*safe\.features\.reviews[^\n]+\n)/,`$1      certifications: certifications.filter((x) => x.published !== false).sort((a,b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)),\n`);
    server=server.slice(0,cStart)+block+server.slice(cEnd);
  }
}
fs.writeFileSync(serverPath,server);

// Keep latest Aurora engine, but ground it in the real contact/social/review/lab data when engine exists.
const enginePath=path.join(root,'server/aurora-engine.js');
if(fs.existsSync(enginePath)){
  let e=fs.readFileSync(enginePath,'utf8');
  e=e.replace("phone: settings.contactPhone || settings.whatsappNumber || '',","phone: settings.phone || settings.contactPhone || settings.whatsappNumber || '',\n        instagram: settings.instagram || '',\n        facebook: settings.facebook || '',\n        googleMapsUrl: settings.googleMapsUrl || '',");
  e=e.replace("whatsapp: settings.whatsappNumber || '',","whatsapp: settings.whatsappNumber || '',\n        phone: settings.phone || settings.contactPhone || settings.whatsappNumber || '',\n        address: settings.address || '',\n        googleMapsUrl: settings.googleMapsUrl || '',");
  e=e.replace("searchText: 'reviews google trustpilot verified sample demo ratings customer feedback',","searchText: 'reviews google public rating customer feedback social proof',");
  e=e.replace("integrations: 'The review layer is designed to support Google, Trustpilot and regional review sources.',\n        samples: 'Any review explicitly marked Sample review or Not verified is demonstration content and must not be represented as verified customer feedback.',","google: 'LuckGem publishes the rating tied to its public Google Business profile when available.',\n        trustpilot: 'Trustpilot must remain unpublished until a verified LuckGem profile is connected. No placeholder Trustpilot score should be shown.',");
  e=e.replace(/const \[products, gems, posts, pages, journeys, stories, reviews, settings\] = await Promise\.all\(\[/,"const [products, gems, posts, pages, journeys, stories, reviews, certifications, settings] = await Promise.all([");
  e=e.replace("readJson(dataDir, 'reviews', []),\n    readJson(dataDir, 'settings', {}),","readJson(dataDir, 'reviews', []),\n    readJson(dataDir, 'certifications', []),\n    readJson(dataDir, 'settings', {}),");
  if(!e.includes('const publishedCertificationFacts = certifications')){
    const marker='  const publishedReviewFacts = reviews.filter((x) => x.published).map((review) => ({';
    const idx=e.indexOf(marker);
    if(idx>=0){
      const inject=`  const publishedCertificationFacts = certifications.filter((x) => x.published !== false).map((lab) => ({\n    recordId: \`lab:\${lab.id}\`, type: 'Laboratory reference', id: lab.id, title: lab.name, url: lab.website || '/learn', image: lab.image || '',\n    meta: [lab.scope, lab.country, lab.city].filter(Boolean).join(' · '), category: 'certification', price: 0, currency: '',\n    searchText: clean([lab.name, lab.mark, lab.scope, lab.country, lab.city, lab.description, lab.note, 'laboratory certificate report verification'].filter(Boolean).join(' ')),\n    facts: compactObject({ laboratory: lab.name, scope: lab.scope, country: lab.country, city: lab.city, description: lab.description, verification: lab.verifyUrl, phone: lab.phone, email: lab.email, note: lab.note }),\n  }));\n\n`;
      e=e.slice(0,idx)+inject+e.slice(idx);
      e=e.replace('  records.push(...publishedReviewFacts);','  records.push(...publishedReviewFacts, ...publishedCertificationFacts);');
    }
  }
  e=e.replace("const phone = clean(settings.contactPhone || settings.whatsappNumber || '');","const phone = clean(settings.phone || settings.contactPhone || settings.whatsappNumber || '');");
  fs.writeFileSync(enginePath,e);
}

// Runtime diagnose: add certification collection; don't replace current Groq/model logic.
const diagPath=path.join(root,'scripts/runtime-diagnose.mjs');
if(fs.existsSync(diagPath)){
  let d=fs.readFileSync(diagPath,'utf8');
  if(!d.includes("certifications: ['id', 'name', 'website']")) d=d.replace("reviews: ['id', 'platform', 'provider'],", "reviews: ['id', 'platform', 'provider'],\n  certifications: ['id', 'name', 'website'],");
  d=d.replace("} else if (record.published && (!Number(record.rating) || !record.profileUrl)) fail(`${record.id}: published verified review profiles need a real rating and profile URL`);", "} else if (record.published && (!(Number(record.rating) > 0 || Number(record.recommendationPercent) > 0) || !record.profileUrl)) fail(`${record.id}: published review profiles need a real rating/recommendation summary and profile URL`);");
  if(!d.includes("if (name === 'certifications')")){
    d=d.replace("    if (name === 'sources') {",`    if (name === 'certifications') {\n      try { new URL(record.website); } catch { fail(\`\${record.id}: invalid certification website URL\`); }\n      if (record.verifyUrl) try { new URL(record.verifyUrl); } catch { fail(\`\${record.id}: invalid verification URL\`); }\n    }\n\n    if (name === 'sources') {`);
  }
  fs.writeFileSync(diagPath,d);
}

// Append business UI CSS only once.
const cssPath=path.join(root,'src/reference-ui.css');
let css=fs.readFileSync(cssPath,'utf8');
const cssPatch=fs.readFileSync(path.join(patchDir,'business-trust.css'),'utf8');
if(!css.includes('BUSINESS TRUST + LABORATORY 5.0')) css += `\n\n${cssPatch}\n`;
fs.writeFileSync(cssPath,css);

// Public place ID is not secret. Preserve all current Groq settings.
const envExPath=path.join(root,'.env.example');
if(fs.existsSync(envExPath)){
  let ex=fs.readFileSync(envExPath,'utf8');
  if(/^GOOGLE_PLACE_ID=/m.test(ex)) ex=ex.replace(/^GOOGLE_PLACE_ID=.*$/m,'GOOGLE_PLACE_ID=ChIJD5g73eZ34ToR934qOiC-8pg');
  else ex += '\nGOOGLE_PLACE_ID=ChIJD5g73eZ34ToR934qOiC-8pg\n';
  fs.writeFileSync(envExPath,ex);
}

// Rebuild bundled public fallback from live JSON so temporary API restarts keep the same business data.
const content={};
for(const name of ['products','gems','journeys','stories','posts','pages','reviews','certifications']) content[name]=readJson(`server/data/${name}.json`,[]);
content.settings=readJson('server/data/settings.json',{});
fs.writeFileSync(path.join(root,'src/fallbackContent.ts'),`import type { Content } from './types';\n\nexport const fallbackContent: Content = ${JSON.stringify(content,null,2)} as Content;\n`);

console.log('LuckGem business trust 5.0.1 applied.');
console.log('Real Google aggregate: 3.5/5 from 6 public reviews at patch build time.');
console.log('Trustpilot remains hidden unless a real LuckGem profile is connected.');
console.log('Sri Lanka labs: GIC, GGTL. International references: GIA, Gübelin, SSEF, GRS.');
