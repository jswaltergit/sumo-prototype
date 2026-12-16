// ==========================================================================
// SUMO SAMPLE DATA AND COPY
// The mock bill, the people and every piece of outgoing message text.
// Edit freely: the screens read everything from here.
// ==========================================================================
window.SUMO_DATA = {
  // Placeholder until there's a real domain
  domain: 'sumo.example',
  billCode: 'x7k2',

  organizer: 'jeff',   // the person who fronted the money
  friend: 'dave',      // who the friend screens open as

  bill: {
    title: 'Saturday Dinner',
    short: 'Saturday',  // used in nudges
    place: 'Trattoria',
    date: 'Sat 12/12',
    table: 'Table 7',
    tax: 10.50,
    tipPct: 18,        // tip is a % of the food subtotal
    items: [
      { id: 'i1', name: 'Margherita pizza',  short: 'Margherita',   price: 18, claims: ['jeff'] },
      { id: 'i2', name: 'Burrata',           short: 'Burrata',      price: 14, claims: ['dave', 'priya'] },
      { id: 'i3', name: 'Cacio e pepe',      short: 'Cacio e pepe', price: 22, claims: ['dave'] },
      { id: 'i4', name: 'Caesar salad',      short: 'Caesar salad', price: 13, claims: ['priya'] },
      { id: 'i5', name: 'Tiramisu',          short: 'Tiramisu',     price: 9,  claims: ['sam'] },
      { id: 'i6', name: 'Bottle of Chianti', short: 'Chianti btl',  price: 42, claims: ['jeff', 'dave', 'priya', 'sam'], flag: 'Check' },
    ],
  },

  // color = which --person-N token from tokens.css
  people: [
    { id: 'jeff',  name: 'Jeff',  color: 1 },
    { id: 'dave',  name: 'Dave',  color: 2 },
    { id: 'priya', name: 'Priya', color: 3 },
    { id: 'sam',   name: 'Sam',   color: 4 },
  ],

  // Where the organizer gets paid back. Empty handle = not set up yet.
  handles: [
    { app: 'Venmo',    handle: '@jeff-w' },
    { app: 'Cash App', handle: '$jeffw' },
    { app: 'PayPal',   handle: '' },
  ],

  // Who has already paid when the dashboard first opens
  paid: { priya: 'Venmo', sam: 'Cash App' },

  // Outgoing text. {org} {title} {link} {name} {amount} get filled in.
  copy: {
    share: 'Sumo here. {org} covered {title}. Tap to claim what you had and settle up: {link}',
    nudgeLast: "Sumo here. {name}, you're the last one off the line for {title}. {amount} to {org} and everyone's square: {link}",
    nudge: 'Sumo here. {name}, quick one: {amount} to {org} for {title} whenever you get a sec: {link}',
    tell: 'Everyone square for {title}. Thanks, all. Sent with Sumo.',
  },
};
