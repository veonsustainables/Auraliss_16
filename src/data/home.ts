/** DRAFT copy for the home page. Replace any line freely. Lines that start with "Placeholder" need real content. */

export const about = {
  statement: 'We are a technology company for people who run machines. We bring you their live data, and we build digital twins, so every change can be tried before it is made.',
  note: 'We work on the floor with the people who know it, one machine at a time.',
};

export const work = {
  automation: { title: 'Factory Automation', text: 'We fit sensors to the machines you already have. Their data arrives live, in an app on your phone and a dashboard in your browser.', href: '/services/factory-automation', label: 'See Factory Automation' },
  twin: { title: 'Digital Twin', text: 'A working copy of your equipment. Change it, push it and break it, while the real one keeps running.', href: '/services/digital-twin', label: 'See Digital Twin' },
  needsTitle: 'Where does it hurt?',
  needs: [
    { text: 'Nobody notices until it stops', answer: 'Factory Automation', href: '/services/factory-automation' },
    { text: 'Readings are written down by hand', answer: 'Factory Automation', href: '/services/factory-automation' },
    { text: 'A wrong change would stop the line', answer: 'Digital Twin', href: '/services/digital-twin' },
    { text: 'Nobody can see what the machine will do next', answer: 'Digital Twin', href: '/services/digital-twin' },
  ],
};

/** The full-screen scene. Clips in public/videos play behind it. */
export const showcase = { first: 'The work', second: 'and the decision,', third: 'in one place' };

export const testimonials = {
  title: 'In our clients’ words',
  note: 'These are waiting for real quotes.',
  items: [
    { quote: 'Placeholder: a client describes what changed once they could see their machines live.', name: 'Placeholder: client name', role: 'Placeholder: role and company' },
    { quote: 'Placeholder: a client describes a change they tested on a digital twin first.', name: 'Placeholder: client name', role: 'Placeholder: role and company' },
    { quote: 'Placeholder: a client describes what it is like to work with us.', name: 'Placeholder: client name', role: 'Placeholder: role and company' },
  ],
};

export const researchPreview = { title: 'What we are trying to find out', label: 'See our research' };
export const blogPreview = { title: 'Notes from the work', label: 'Read the blog' };

export const team = {
  title: 'The people behind it',
  note: 'Photos and names go here when you are ready to share them.',
  people: [
    { name: 'Placeholder: name', role: 'Placeholder: role' },
    { name: 'Placeholder: name', role: 'Placeholder: role' },
    { name: 'Placeholder: name', role: 'Placeholder: role' },
    { name: 'Placeholder: name', role: 'Placeholder: role' },
  ],
};

export const call = { title: 'Show us the machine that keeps you waiting', text: 'Tell us what it does and where it stops. We will start from there.', label: 'Talk to us' };
