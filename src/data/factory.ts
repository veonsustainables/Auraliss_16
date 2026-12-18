/**
 * DRAFT copy for Factory Automation: sensors on machines a factory already has, hardware that reads them, software, phone and web.
 * The system reads data. It never controls or replaces a machine, so please keep new lines that way too.
 */

/** Three headlines to choose from. Put the number of your favourite in `headline`: 0, 1 or 2. */
export const headlines = ['Live data from the machines you already own', 'Your machines already speak. We listen.', 'From sensor to dashboard'];
export const headline = headlines[0]!;

export const journey = {
  steps: [
    { title: 'Your existing machine', text: 'A pump, a motor, a boiler, a press. It stays where it is, and it keeps doing its job.' },
    { title: 'Sensors go on', text: 'Small sensors are fixed to the machine. Each one listens to one thing.' },
    { title: 'Hardware reads them', text: 'A unit at the machine collects every reading and sends it on, live.' },
    { title: 'Software makes sense of it', text: 'Our software stores the readings, turns them into trends, and notices when one is unusual.' },
    { title: 'You see it, wherever you are', text: 'In the app on your phone, and in the dashboard in your browser.' },
  ],
  /** In this order they snap onto the machine. */
  sensors: ['Vibration', 'Temperature', 'Pressure', 'Current', 'Flow', 'Level'],
  unit: 'AURALISS unit',
  software: 'AURALISS software', incoming: 'Readings', trends: 'Trends', alerts: 'Alerts', allGood: 'Everything is steady', look: 'One to look at',
};

export const signatures = {
  title: 'Every sensor has its own handwriting',
  note: 'Illustrative signals.',
  items: [
    { kind: 'vibration', name: 'Vibration', text: 'A worn bearing shakes long before it fails.' },
    { kind: 'temperature', name: 'Temperature', text: 'Heat builds slowly. That is why nobody sees it.' },
    { kind: 'pressure', name: 'Pressure', text: 'It should rise, hold and fall. A leak never holds.' },
    { kind: 'current', name: 'Current', text: 'A motor that works too hard draws more.' },
    { kind: 'flow', name: 'Flow', text: 'What really goes through the pipe, pulse by pulse.' },
    { kind: 'level', name: 'Level', text: 'How full the tank is, without climbing up to look.' },
  ],
} as const;

export const dashboards = {
  title: 'One look for every question',
  views: [
    { name: 'Production', text: 'What is running, and since when.' },
    { name: 'Energy', text: 'Where the power goes, machine by machine.' },
    { name: 'Maintenance', text: 'What will need care, before it needs repair.' },
    { name: 'Alerts', text: 'What is unusual right now, and who has seen it.' },
  ],
  live: 'Live', demo: 'Illustrative demo data',
  machines: ['Pump 1', 'Pump 2', 'Boiler', 'Press'],
  running: 'Running today', load: 'Load', output: 'Output', power: 'Power over the day', share: 'By machine', health: 'Condition', good: 'good', soon: 'soon', wear: 'Vibration, Pump 2',
  alert: 'Pump 2 vibrates more than usual', alertMore: 'Since this morning. Nobody has looked at it yet.', vibration: 'Vibration', older: ['Boiler back to normal', 'Tank refilled', 'Press started'],
};

export const alert = {
  title: 'It tells you, and then it is your turn',
  text: 'A reading crosses its limit. Your phone knows at once, and Zyren says what she would do.',
  limit: 'Limit', options: ['Keep watching', 'Check it today', 'Plan a repair'], chosen: 1,
  note: 'Illustrative. The system recommends. People decide, and people do the work.',
};

export const connect = {
  title: 'What we connect',
  items: [
    { name: 'Pumps and motors', text: 'Vibration, temperature and current show wear while there is still time.' },
    { name: 'Boilers and steam', text: 'Pressure and temperature, watched around the clock.' },
    { name: 'Tanks and pipes', text: 'Level and flow, without a walk across the yard.' },
    { name: 'Presses and the rest', text: 'New or old. If it can be measured safely, we can read it.' },
  ],
};

export const project = {
  title: 'How a project runs',
  steps: [
    { name: 'Walk', text: 'We walk the floor with you and choose the machines worth watching.' },
    { name: 'Plan', text: 'We agree which readings matter, and where the sensors sit.' },
    { name: 'Fit', text: 'We attach the sensors and the hardware. The machine itself stays as it is.' },
    { name: 'Watch', text: 'Your data appears on the phone and in the browser. We set the alerts together.' },
  ],
};

export const call = { title: 'Which machine would you like to hear first?', text: 'One is enough to begin with.', label: 'Talk to us' };
