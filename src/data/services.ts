/** DRAFT copy for the Services pages. Replace any line freely. The Factory Automation page has its own file, src/data/factory.ts. */

export const services = {
  automation: {
    title: 'Factory Automation', text: 'Sensors on the machines you already have. Live data in an app and a web dashboard.', href: '/services/factory-automation', label: 'See Factory Automation',
    points: ['Your machines stay as they are', 'Trends you can read at a glance', 'An alert when a reading is unusual'],
  },
  twin: {
    title: 'Digital Twin', text: 'A working copy of a machine or a whole line, fed by the same live sensor data.', href: '/services/digital-twin', label: 'See Digital Twin',
    points: ['Try a change before you make it', 'Find the limit without reaching it', 'Train people where nothing can break'],
  },
  firstTitle: 'Which one first?',
  first: [
    { when: 'A machine stops and nobody saw it coming', start: 'Factory Automation', href: '/services/factory-automation' },
    { when: 'Readings are collected on paper', start: 'Factory Automation', href: '/services/factory-automation' },
    { when: 'Stopping the line to try something costs too much', start: 'Digital Twin', href: '/services/digital-twin' },
    { when: 'A machine is about to be changed or replaced', start: 'Digital Twin', href: '/services/digital-twin' },
  ],
  call: { title: 'Not sure which one fits?', text: 'Describe the machine. We will tell you where we would start, and why.', label: 'Talk to us' },
};

export const twin = {
  real: 'The machine',
  copy: 'Its twin',
  scanTitle: 'First, the sensors tell it everything',
  scanText: 'The live readings from your machine build the copy. It stands behind it, with the same limits and the same habits.',
  pushTitle: 'Now push the copy, not the original',
  pushText: 'Raise the speed and see which one of them minds.',
  slider: 'Speed of the twin',
  /** Messages for low, high and too high. */
  messages: ['The twin is steady.', 'The twin is heating up. The original has not noticed.', 'The twin has come apart. The original is fine, and you have learned the limit.'],
  demoNote: 'A demonstration, not a reading from a real machine.',
  testTitle: 'What you can try on a twin',
  tests: [
    { name: 'A faster line', text: 'See where work piles up before it piles up on the floor.' },
    { name: 'A new part', text: 'Find out which settings have to change, and in which order.' },
    { name: 'A fault', text: 'Break something on purpose and practise the repair.' },
    { name: 'A new operator', text: 'Let people learn on a machine that cannot be damaged.' },
  ],
  call: { title: 'Which machine would you copy first?', text: 'Tell us what you would like to try on it.', label: 'Talk to us' },
};
