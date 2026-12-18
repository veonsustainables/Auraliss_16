/** DRAFT copy for the scroll sequences added in v2.1. Replace any line freely. Nothing here is a measurement or a real quote. */

export const home = {
  graph: { title: 'Every question leads to another', note: 'Illustrative. The points are placeholders until there is published work to show.' },
  wordmark: [
    { what: 'Lights', state: 'on' },
    { what: 'Ayam', state: 'at his bench' },
    { what: 'Zyren', state: 'watching the floor' },
    { what: 'Your machine', state: 'next' },
  ],
};

export const services = {
  layers: {
    title: 'Three layers, one system',
    items: [
      { name: 'Sensors', text: 'Feel what the machine is doing.' },
      { name: 'Software', text: 'Gives every reading a meaning.' },
      { name: 'Screens', text: 'Show it on your phone and in a browser.' },
    ],
  },
  line: { title: 'What a calmer week looks like', before: 'Before', after: 'Since you can see the machine', note: 'Illustrative, not a measurement.' },
};

export const twin = {
  step: { title: 'Until both beat as one', text: 'At first the copy trails behind. Reading by reading, the sensors teach it the machine’s rhythm.', real: 'The machine', copy: 'Its twin', note: 'Illustrative.' },
  futures: { title: 'Four futures, one choice', text: 'Every branch runs on the twin. Only the one you choose reaches the floor.', now: 'Today', branches: ['Run it faster', 'Change the tool', 'Add a shift', 'Leave it as it is'], chosen: 1 },
};

export const products = {
  talk: {
    title: 'Listen in',
    note: 'An example, written by us.',
    lines: [
      { who: 'ayam', says: 'Station 3 sounds wrong. A bearing, I think.' },
      { who: 'zyren', says: 'How long, if you change it now?' },
      { who: 'ayam', says: 'Not long. The part is on the shelf.' },
      { who: 'zyren', says: 'Then the order moves to station 5. I will ask for a yes.' },
    ],
  },
  orbits: { title: 'Different paths, same centre', ayam: ['finds', 'explains', 'repairs'], zyren: ['plans', 'weighs', 'advises'] },
};

export const ayam = {
  measure: { title: 'He measures twice', text: 'Length, height, shaft. He keeps every measure, so the copy fits the first time.', labels: ['Length', 'Height', 'Shaft'], note: 'Illustrative. These are not real dimensions.' },
  tree: {
    title: 'Every part knows where it belongs',
    root: 'Gear motor',
    branches: [
      { name: 'Drive side', parts: ['Shaft', 'Flange', 'Gears', 'Housing'] },
      { name: 'Power side', parts: ['Rotor', 'Motor body', 'Fan'] },
    ],
  },
};

export const zyren = {
  dial: {
    title: 'One role at a time',
    items: [
      { name: 'Admin', text: 'Keeps everything in its place.' },
      { name: 'Advisor', text: 'Holds the options side by side.' },
      { name: 'Decision', text: 'Recommends one, and says why.' },
    ],
  },
  gates: { title: 'Nothing slips through', text: 'Every recommendation passes the same four gates. The last one is yours.', items: ['Is it safe?', 'Is it possible now?', 'Is it worth it?', 'Your yes'] },
};

export const agents = {
  sentence: { title: 'A sentence goes in, a tool comes out', words: ['Kiln,', 'count', 'the stops', 'on line 2', 'with a reason', 'please'], note: 'An example, written by us.' },
  signal: { title: 'Quiet the noise, keep the one that matters', here: 'Here', note: 'Illustrative.' },
};

export const research = {
  helix: { title: 'What we read along the way', text: 'Placeholder: the papers and books behind our questions.', card: 'Placeholder: a paper' },
  years: { title: 'From question to answer', note: 'Placeholder data. Real years and milestones will replace it.', items: ['A question', 'First trials', 'A working model', 'Tests on a floor', 'Published'] },
};

export const blog = {
  deck: { title: 'Pick a card', spare: 'The next note is being written' },
  topics: {
    title: 'Sorted by what you need',
    chips: ['Getting started', 'Digital twins', 'Connecting machines'],
    /** Which topic each post belongs to. The name is the file name in src/content/blog. Posts that are not listed go to the first topic. */
    of: { 'where-to-start-with-automation': 0, 'what-is-a-digital-twin': 1, 'questions-before-you-connect-a-machine': 2 } as Record<string, number>,
  },
  rail: 'In this post',
};
