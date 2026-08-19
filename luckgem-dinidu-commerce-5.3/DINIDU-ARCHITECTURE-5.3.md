# LuckGem Commerce Architecture 5.3

## Reference reviewed

DINIDU was used as an information-architecture and customer-journey reference. The useful pattern is category-led discovery, editorial engagement/wedding sections, customisation, gifting, education, journal content, services and a conventional commerce footer.

LuckGem does not publish DINIDU's article prose, product photography, names or source code. The private research index keeps source URLs for editorial planning; the public journal articles added in 5.3 are newly written LuckGem content around the same broad customer questions.

## Homepage changes

1. Existing cinematic LuckGem hero remains.
2. Category-first jewellery navigation follows immediately.
3. Engagement and wedding receive separate editorial features.
4. Product-led customisation links directly into a real product rather than configuring on the homepage.
5. Gifts and occasions are separated into a discovery block.
6. LuckGem's gemstone, 4Cs + 3, reviews, journeys, process and Aurora systems remain.
7. A journal preview surfaces recent buying/design guides.
8. The large certification-card deck is removed from the homepage.

## Journal

Seven source article URLs discovered on DINIDU's current blog index are stored in `server/data/research/dinidu-blog-index.json`. Seven original LuckGem articles were added to the public CMS on corresponding high-value customer topics.

## Footer

The certification wall has been replaced by a conventional low-profile laboratory strip inside the footer itself. Logos/marks are visually secondary to LuckGem and link to official/verification destinations when configured.

## Responsive QA targets

- 1440–1920px: full editorial two-column features, six category links, five footer columns.
- 1024px: category grid reduces, footer becomes three columns, lab strip keeps horizontal overflow.
- 768px: editorial feature cards stack before text or imagery can overlap.
- <=720px: category grid becomes two columns; lab logos horizontally scroll; journal becomes one column.
- <=480px: tighter editorial padding and capped headline sizes.
