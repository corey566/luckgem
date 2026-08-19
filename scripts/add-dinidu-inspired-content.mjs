import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const postsPath = path.join(root, 'server', 'data', 'posts.json');
const fallbackPath = path.join(root, 'src', 'fallbackContent.ts');

const newPosts = [
  {
    id: 'modern-gold-bangle-trends-sri-lanka',
    slug: 'modern-gold-bangle-trends-sri-lanka',
    title: 'Eight modern bangle directions shaping Sri Lankan jewellery',
    excerpt: 'From slim stackable profiles to gemstone-led statement pieces, these are the design decisions that change how a bangle feels on the wrist.',
    image: 'https://images.pexels.com/photos/1457801/pexels-photo-1457801.jpeg?auto=compress&cs=tinysrgb&w=1800',
    category: 'Jewellery guide',
    readTime: '8 min',
    body: [
      'A modern bangle does not have to choose between tradition and contemporary design. The most successful pieces usually start with one familiar proportion and then change a single element: surface texture, gemstone placement, negative space, profile or stacking behaviour.',
      'Slim stackable bangles work well when the wearer wants flexibility. They can be worn alone during the day, paired with a watch, or combined with a heavier heirloom piece. The important design question is not simply width; it is how the inner diameter, hinge or opening and edge profile feel after several hours of wear.',
      'Gemstone-set bangles are becoming more personal when the stones are chosen for colour rather than uniformity. A sequence of sapphires with subtle tonal variation can feel more natural than a perfectly matched row, especially when the design is intended to reflect Sri Lankan gemstone character.',
      'Open cuffs and negative-space bangles reduce visual weight and can make larger gemstones feel easier to wear. They need careful engineering because the tension, metal thickness and stone-setting points must remain secure without making the piece feel rigid.',
      'Texture is another useful way to make gold feel contemporary. Brushed, hammered, satin and high-polish surfaces can be combined in one piece, but the contrast should be deliberate. Too many finishes can make a bangle look busy rather than considered.',
      'For a custom piece, start with the wearer’s wrist size, daily routine and preference for movement. Then choose metal, width, closure and gemstone direction. A bangle that looks dramatic in a render still needs to sit comfortably against the wrist and neighbouring jewellery.',
      'If you are beginning with a family stone or an existing gold piece, ask whether the material can be reused safely. Remodelling can preserve meaning, but the final design should be engineered around the actual condition and dimensions of the materials rather than forcing them into a reference image.',
      'LuckGem treats a saved bangle as a design direction, not a template to copy. The studio can keep the proportion or mood you like and rebuild the details around the gemstone, metal and wearer.'
    ],
    published: true,
    featured: false
  },
  {
    id: 'wedding-rings-design-decisions',
    slug: 'wedding-rings-design-decisions',
    title: 'Eight decisions to make before designing wedding rings',
    excerpt: 'Matching does not have to mean identical. Metal, width, profile, finish, engraving and future resizing all deserve a decision before production.',
    image: 'https://images.pexels.com/photos/265856/pexels-photo-265856.jpeg?auto=compress&cs=tinysrgb&w=1800',
    category: 'Wedding guide',
    readTime: '9 min',
    body: [
      'Couple rings often feel more personal when they share one visual language rather than the same exact design. The connection might be the metal colour, a groove, a hidden gemstone, an engraving style or the way the edges are finished.',
      'Start with width. A difference of one or two millimetres changes the visual weight dramatically, especially on smaller hands. Try to think about the ring beside the wearer’s usual jewellery rather than judging it alone.',
      'Next decide the profile. Flat, court, D-shaped and knife-edge bands all sit differently against the skin. A comfort-fit interior can make a wider band noticeably easier to wear, while a flatter inside surface may suit a very slim ring.',
      'Metal choice affects colour, maintenance and how the band changes over time. Yellow, rose and white gold each wear differently, and platinum develops its own surface patina rather than retaining a mirror finish indefinitely.',
      'If one ring needs to sit beside an engagement ring, test the two profiles together. A high setting, low basket, protruding halo or unusual shoulder shape can determine whether the wedding band sits flush or needs a shaped contour.',
      'Think about future resizing before adding continuous gemstones or engraving around the full circumference. Some designs are intentionally difficult to resize, which is fine if the customer understands that before production.',
      'Engraving is more useful when it is decided early. Dates, initials, coordinates or a short private phrase can change the available internal space and should be included before final dimensions are approved.',
      'Finally, decide what the rings should share. One small repeated detail can make two different pieces feel connected without making either wearer compromise on their own taste.'
    ],
    published: true,
    featured: false
  },
  {
    id: 'white-rose-yellow-gold-engagement-ring-guide',
    slug: 'white-rose-yellow-gold-engagement-ring-guide',
    title: 'White, rose or yellow gold: choosing a metal for an engagement ring',
    excerpt: 'Metal colour changes the way a gemstone reads. Compare it beside the actual stone, not just against a generic ring photograph.',
    image: 'https://images.pexels.com/photos/1457801/pexels-photo-1457801.jpeg?auto=compress&cs=tinysrgb&w=1800',
    category: 'Metal guide',
    readTime: '7 min',
    body: [
      'The metal is the visual frame around the gemstone. White gold can keep blue sapphires crisp, yellow gold can add warmth to green, yellow and peach tones, and rose gold can emphasise pink or orange components in a stone.',
      'That does not mean there is one correct pairing. The same sapphire can feel formal in white metal, richer in yellow gold and softer in rose gold. Whenever possible, compare the actual gemstone beside physical metal samples before committing to the final design.',
      'White gold is commonly rhodium plated to produce a bright white surface. That finish can require maintenance over time. Platinum is naturally white and heavier, while developing a different surface patina with wear.',
      'Yellow gold usually shows the metal colour most honestly and can work particularly well when the design deliberately celebrates gold rather than trying to make the setting disappear.',
      'Rose gold contains copper in the alloy, which gives it warmth. The exact colour varies by alloy and karat, so a photograph of one rose-gold piece does not guarantee the next piece will have an identical tone.',
      'Skin tone can influence preference, but it should not become a rule. Jewellery is worn beside clothing, watches and other pieces, and the wearer’s emotional response usually matters more than a colour-matching formula.',
      'For custom work, LuckGem treats metal selection as part of the stone decision. Once the gemstone is approved, the studio can compare the metal direction, setting style and band proportion together rather than choosing each variable in isolation.'
    ],
    published: true,
    featured: false
  },
  {
    id: 'how-luckgem-designs-custom-engagement-ring',
    slug: 'how-luckgem-designs-custom-engagement-ring',
    title: 'How a custom engagement ring moves from idea to finished piece',
    excerpt: 'A useful custom process turns a reference image into a measured brief, selects the actual stone, then confirms design and price before manufacture.',
    image: 'https://images.pexels.com/photos/6263112/pexels-photo-6263112.jpeg?auto=compress&cs=tinysrgb&w=1800',
    category: 'Bespoke process',
    readTime: '10 min',
    body: [
      'A custom engagement ring can begin with almost anything: a saved photograph, a gemstone colour, an inherited stone, a budget, a setting detail or a sentence describing how the ring should feel.',
      'The first step is to separate the reference into decisions. Which parts are essential? Which are simply a consequence of the original stone? A hidden halo, cathedral shoulder or tapered band may be worth keeping, while the exact proportions often need to change around the new gemstone.',
      'The gemstone is selected before final engineering because its millimetre dimensions, depth and outline affect the entire ring. Two oval sapphires with the same carat weight can require noticeably different baskets and shoulder geometry.',
      'Once the actual stone is chosen, the brief records metal, setting, accent stones, ring size, band width, engraving and any hidden details. At this point a changed specification becomes a custom quotation rather than pretending the original catalogue price still applies.',
      'CAD or detailed drawings are then used to confirm proportions. They are not the finished jewellery; they are a technical checkpoint that allows the customer and studio to correct height, spacing or visual balance before metalwork begins.',
      'Manufacturing, setting and finishing follow the approved design. The final quality check should include stone security, polish, sizing, agreed documentation and any engraving or hidden details listed in the quotation.',
      'The strongest custom rings still feel clear rather than over-designed. Personalisation is most effective when every detail has a reason to exist.'
    ],
    published: true,
    featured: true
  },
  {
    id: 'ceylon-sapphire-engagement-ring-guide',
    slug: 'ceylon-sapphire-engagement-ring-guide',
    title: 'Choosing a Ceylon sapphire for an engagement ring',
    excerpt: 'Colour gets the attention, but treatment, cut, dimensions, origin wording and the intended setting determine whether the stone is right for daily wear.',
    image: 'https://images.pexels.com/photos/15684184/pexels-photo-15684184.jpeg?auto=compress&cs=tinysrgb&w=1800',
    category: 'Sapphire guide',
    readTime: '10 min',
    body: [
      'A sapphire engagement ring is usually chosen first for colour. The most useful comparison is not simply “which stone is bluer,” but how the hue, tone and saturation behave in different light and whether the face-up colour remains lively indoors.',
      'Look at dimensions as well as carat. A deep stone can carry more weight below the setting, while a well-proportioned stone may present a larger face-up area at the same weight. This affects both value perception and the final ring proportions.',
      'Treatment needs to be disclosed clearly. Conventional heat treatment is common in sapphire. No-heat stones can be rarer and more expensive, but treatment status does not replace the need to judge colour, cut and suitability.',
      'Origin should be treated as documented information, not a visual guess. If Sri Lankan origin matters to the purchase, ask whether an independent laboratory has provided an origin opinion and read the exact wording on the report.',
      'Cut matters because sapphire colour is directional. Windowing, extinction and uneven zoning can change how the stone looks after it is set. A stone should be viewed face-up and tilted through several angles before approval.',
      'For daily wear, sapphire is a durable choice, but the setting still matters. Exposed tips, high crowns and delicate pavé need more protection than a low-profile bezel or well-engineered claw setting.',
      'At LuckGem, the gemstone profile stays attached to the jewellery brief so the chosen colour, treatment, dimensions and report do not get lost when the design moves into production.'
    ],
    published: true,
    featured: true
  },
  {
    id: 'engagement-ring-vs-wedding-ring-guide',
    slug: 'engagement-ring-vs-wedding-ring-guide',
    title: 'Engagement ring vs wedding ring: how the two pieces work together',
    excerpt: 'They mark different moments, but the practical design question is how they sit together on the hand over years of wear.',
    image: 'https://images.pexels.com/photos/265856/pexels-photo-265856.jpeg?auto=compress&cs=tinysrgb&w=1800',
    category: 'Wedding guide',
    readTime: '7 min',
    body: [
      'An engagement ring usually carries the principal gemstone or design statement, while the wedding ring marks the marriage itself. They can be worn together, separately or in different arrangements depending on culture and personal preference.',
      'When the two rings will share the same finger, compatibility becomes a design decision. The engagement ring basket, halo, shoulders and gallery height determine whether a straight wedding band can sit flush against it.',
      'A shaped or contoured wedding band can solve spacing around a low or wide setting. Another option is to design the engagement ring with enough clearance from the beginning so a straight band can sit alongside it.',
      'Metal colour does not have to match exactly. Some couples prefer one consistent alloy, while others deliberately mix yellow gold, platinum or rose gold. What matters is that the combination looks intentional and wears comfortably.',
      'Gemstone-set wedding bands need extra thought because continuous pavé or eternity designs can be harder to resize. If future sizing flexibility matters, a partial set of stones may be more practical.',
      'If you already own the engagement ring, bring its dimensions or the ring itself into the wedding-band consultation. Designing from actual measurements is more reliable than assuming two catalogue images will align.'
    ],
    published: true,
    featured: false
  },
  {
    id: 'engagement-ring-buying-guide-sri-lanka',
    slug: 'engagement-ring-buying-guide-sri-lanka',
    title: 'A practical guide to buying an engagement ring in Sri Lanka',
    excerpt: 'Start with the wearer, choose the stone with evidence, understand the fixed-price versus custom-quote distinction, and leave enough time for the work to be done properly.',
    image: 'https://images.pexels.com/photos/5380900/pexels-photo-5380900.jpeg?auto=compress&cs=tinysrgb&w=1800',
    category: 'Buying guide',
    readTime: '12 min',
    body: [
      'The easiest way to make an engagement-ring purchase overwhelming is to start with hundreds of products. Begin with the wearer instead: jewellery they already use, preferred metal colours, lifestyle, ring size if known and whether they are drawn to classic or unusual shapes.',
      'Next decide whether the centre stone should be diamond, sapphire or another durable gemstone. In Sri Lanka, natural sapphire gives buyers access to an unusually rich local gem tradition, but the same due diligence still applies: treatment, dimensions, cut, colour and documentation should be clear.',
      'For diamonds, the traditional 4Cs provide a useful comparison structure. For coloured gemstones, LuckGem adds Treatment, Origin and Certification because these details can materially change how two visually similar stones are understood.',
      'Do not let carat become the only size measure. Ask for millimetre dimensions and look at the stone face-up. A well-cut 1.5 ct stone can sometimes present more attractively than a deeper 1.8 ct stone with less visible spread.',
      'Understand the price model before customization. A stocked or published jewellery specification can have a fixed price. If the customer changes the gemstone, carat range, metal, setting or proportions, the result should become a private quotation based on the actual materials and work required.',
      'Leave enough time. Stone sourcing, approval, CAD, manufacturing, setting and quality control each need their own stage. A custom ring is easier to enjoy when the deadline allows the studio to make decisions carefully rather than rushing them.',
      'Finally, keep the documentation with the piece. The quotation, gemstone report, care information and any warranty or aftercare terms should remain easy to retrieve after delivery.'
    ],
    published: true,
    featured: true
  }
];

const posts = JSON.parse(fs.readFileSync(postsPath, 'utf8'));
const byId = new Map(posts.map((p) => [p.id, p]));
for (const post of newPosts) byId.set(post.id, post);
const merged = [...byId.values()];
fs.writeFileSync(postsPath, JSON.stringify(merged, null, 2) + '\n');

const fallbackRaw = fs.readFileSync(fallbackPath, 'utf8');
const marker = 'export const fallbackContent: Content = ';
const start = fallbackRaw.indexOf(marker);
const end = fallbackRaw.lastIndexOf(' as Content;');
if (start < 0 || end < 0) throw new Error('Could not locate fallbackContent object');
const data = JSON.parse(fallbackRaw.slice(start + marker.length, end));
const fbById = new Map((data.posts || []).map((p) => [p.id, p]));
for (const post of newPosts) fbById.set(post.id, post);
data.posts = [...fbById.values()];
const rebuilt = `import type { Content } from './types';\n\nexport const fallbackContent: Content = ${JSON.stringify(data, null, 2)} as Content;\n`;
fs.writeFileSync(fallbackPath, rebuilt);

const researchDir = path.join(root, 'server', 'data', 'research');
fs.mkdirSync(researchDir, { recursive: true });
const references = [
  ['The Bangle Edit: 8 Design Trends by DINIDU Redefining Luxury in Sri Lanka', 'https://dinidu.com/trending-gold-bangle-designs-sri-lanka/'],
  ['8 Tips Every Sri Lankan Couple Should Know When Designing Their Wedding Rings', 'https://dinidu.com/wedding-rings-for-couples-sri-lanka-guide/'],
  ['Which Gold Colour Suits You Best?', 'https://dinidu.com/white-rose-yellow-gold-engagement-rings/'],
  ['How to Design a Custom Engagement Ring at DINIDU', 'https://dinidu.com/how-to-design-a-custom-engagement-ring/'],
  ['Blue Sapphire Engagement Rings: Sri Lanka’s Signature Choice for Couples at DINIDU', 'https://dinidu.com/blue-sapphire-engagement-rings-sri-lanka/'],
  ['Wedding Ring vs Engagement Ring: What’s the Difference?', 'https://dinidu.com/wedding-ring-vs-engagement-ring/'],
  ['The DINIDU Guide to Buying the Perfect Engagement Ring in Sri Lanka', 'https://dinidu.com/engagement-ring-buying-guide-sri-lanka/']
].map(([title,url], index) => ({ id: `dinidu-blog-${index+1}`, title, url, source: 'DINIDU', use: 'topic-and-structure-research-only', publicCopyImported: false }));
fs.writeFileSync(path.join(researchDir, 'dinidu-blog-index.json'), JSON.stringify(references, null, 2) + '\n');

console.log(`Added/updated ${newPosts.length} original LuckGem articles.`);
console.log('DINIDU source URLs stored privately for topic/structure research; no source article text was imported.');
