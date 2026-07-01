const U = 'https://images.unsplash.com/photo-';
const Q = '?w=800&h=500&fit=crop&auto=format';

// Curated Unsplash photos keyed by destination keyword
const DESTINATION_IMAGES: Record<string, string> = {
  maldives:    `${U}1573843981267-be1999ff37cd${Q}`,
  bali:        `${U}1537996194471-e657df975ab4${Q}`,
  paris:       `${U}1499856374910-6bd82de8c1c0${Q}`,
  tokyo:       `${U}1540959733332-eab4deabeeaf${Q}`,
  london:      `${U}1513635269975-59663e0ac1ad${Q}`,
  newyork:     `${U}1534430480872-3498386e7856${Q}`,
  dubai:       `${U}1512453979798-5ea266f8880c${Q}`,
  rome:        `${U}1552832230-c0197dd311b5${Q}`,
  barcelona:   `${U}1539037116277-4db20889f2d4${Q}`,
  amsterdam:   `${U}1512470876302-972faa2aa9a4${Q}`,
  santorini:   `${U}1570077188670-e3f0c6c13f21${Q}`,
  phuket:      `${U}1505118380757-91f5f5632de0${Q}`,
  sydney:      `${U}1506905925346-21bda4d32df4${Q}`,
  capetown:    `${U}1580060839134-75a5edca2e99${Q}`,
  switzerland: `${U}1464822759023-fed622ff2c3b${Q}`,
  alps:        `${U}1464822759023-fed622ff2c3b${Q}`,
  tuscany:     `${U}1566073771259-6a8506099945${Q}`,
  italy:       `${U}1552832230-c0197dd311b5${Q}`,
  greece:      `${U}1570077188670-e3f0c6c13f21${Q}`,
  mexico:      `${U}1510414842594-a61c69b5ae57${Q}`,
  caribbean:   `${U}1507525428034-b723cf961d3e${Q}`,
  hawaii:      `${U}1507525428034-b723cf961d3e${Q}`,
  thailand:    `${U}1473116763249-2fce284a2dc5${Q}`,
  singapore:   `${U}1525625293386-0b00279d5f3f${Q}`,
  malaysia:    `${U}1476514525405-8d4b9c8a6c47${Q}`,
  indonesia:   `${U}1537996194471-e657df975ab4${Q}`,
  india:       `${U}1524492412937-b28074a5d7da${Q}`,
  morocco:     `${U}1558618666-fcd25c85cd64${Q}`,
  kenya:       `${U}1547471080-7cc2caa01a7e${Q}`,
  safari:      `${U}1547471080-7cc2caa01a7e${Q}`,
  mountain:    `${U}1464822759023-fed622ff2c3b${Q}`,
  beach:       `${U}1507525428034-b723cf961d3e${Q}`,
  villa:       `${U}1566073771259-6a8506099945${Q}`,
  hotel:       `${U}1455587734955-081b22074882${Q}`,
};

// Fallback pool used when no keyword match is found
const FALLBACK_DESTINATIONS = [
  `${U}1469854523086-cc02fe5d8800${Q}`,
  `${U}1488085061851-69c9d4e109e0${Q}`,
  `${U}1530789253388-582c481c54b0${Q}`,
  `${U}1476514525405-8d4b9c8a6c47${Q}`,
  `${U}1500534314209-a157b9b2b0e5${Q}`,
];

export function getDestinationImage(destination: string, _width = 800, _height = 500): string {
  if (!destination) return FALLBACK_DESTINATIONS[0];
  const key = destination.toLowerCase().replace(/[^a-z]/g, '');
  // Try exact match first, then substring match
  for (const [kw, url] of Object.entries(DESTINATION_IMAGES)) {
    if (key.includes(kw) || kw.includes(key.slice(0, 5))) return url;
  }
  // Deterministic fallback from pool
  const idx = key.split('').reduce((n, c) => n + c.charCodeAt(0), 0) % FALLBACK_DESTINATIONS.length;
  return FALLBACK_DESTINATIONS[idx];
}

const FALLBACK_PROPERTIES = [
  `${U}1455587734955-081b22074882${Q}`,
  `${U}1551882547-ff40c63fe5fa${Q}`,
  `${U}1566073771259-6a8506099945${Q}`,
  `${U}1512917774080-9991f1c4c750${Q}`,
  `${U}1464822759023-fed622ff2c3b${Q}`,
  `${U}1507525428034-b723cf961d3e${Q}`,
];

export function getPropertyImage(id: string, _width = 800, _height = 500): string {
  const idx = (id || '0').split('').reduce((n, c) => n + c.charCodeAt(0), 0) % FALLBACK_PROPERTIES.length;
  return FALLBACK_PROPERTIES[idx];
}
