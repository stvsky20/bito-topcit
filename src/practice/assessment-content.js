import { question } from './question.js';

function text(id, prompt, label, accepted, answer) {
  return { id, type: 'identification', prompt, fields: [{ label, accepted }], answer };
}

function blanks(id, prompt, fields, answer) {
  return { id, type: 'blanks', prompt, fields, answer };
}

function trueFalse(id, prompt, correct, answer) {
  return { ...question(id, 'True or false', prompt, ['True', 'False'], correct ? 0 : 1, answer), type: 'true-false' };
}

function code(id, prompt, scenario, language, starter, expected, solution, answer, seed) {
  return {
    id, type: 'code', prompt, scenario, answer,
    lab: { language, title: { java: 'Java', python: 'Python', sql: 'SQL' }[language] + ' workspace',
      code: starter, expected, solution, seed, note: 'Run your code to inspect its output.' },
  };
}

const javaStarter = [
  'class Main {',
  '  public static void main(String[] args) {',
  '    int[] readings = {7, 2, 10, 5, 8, 0};',
  '    int count = 0;',
  '    for (int i = 0; i < readings.length; i++) {',
  '      // Count only the even readings.',
  '    }',
  '    System.out.println(count);',
  '  }',
  '}',
].join('\n');

const sqlSeed = [
  'CREATE TABLE reservations (room TEXT, nights INTEGER);',
  "INSERT INTO reservations VALUES ('Lab A', 2), ('Lab B', 4), ('Lab A', 3), ('Lab C', 1), ('Lab C', 2);",
].join('\n');

const pythonStarter = 'earned, actual, planned = 90, 120, 100\ncpi = 0\nspi = 0\nprint("%.2f" % cpi)\nprint("%.2f" % spi)';

const additions = {
  'java-and-data-structures': [
    code('interactive-java-even', 'Count the even readings', 'Complete the Java loop so it prints the number of even values. Zero counts as even.',
      'java', javaStarter, '4', javaStarter.replace('// Count only the even readings.', 'if (readings[i] % 2 == 0) {\n        count++;\n      }'),
      'A value is even when its remainder after division by 2 is zero. The even values are 2, 10, 8, and 0.'),
  ],
  'ux-and-software-lifecycle': [
    text('interactive-ux-prototype', 'Name the early model a team builds to try a design with users before implementing it.',
      'Design artifact', ['prototype', 'a prototype', 'working prototype', 'interactive prototype'], 'A prototype lets the team observe how people use a proposed design while changes are still cheap.'),
  ],
  'uml-and-use-cases': [{
    id: 'interactive-uml-members', type: 'diagram', prompt: 'Build the member class hierarchy',
    answer: 'Member holds the shared member ID. Student and Tutor inherit from Member and add their own behavior.',
    board: {
      title: 'Generalization diagram', layout: 'software',
      tiles: [
        { id: 'tutor', label: 'Tutor', note: '+ giveFeedback()' },
        { id: 'student', label: 'Student', note: '+ submitWork()' },
        { id: 'member', label: 'Member', note: '+ memberId' },
      ],
      slots: [
        { id: 'parent', label: 'Shared superclass', answer: 'member' },
        { id: 'first', label: 'Submits assignments', answer: 'student' },
        { id: 'second', label: 'Gives feedback', answer: 'tutor' },
      ],
    },
  }],
  'database-models-and-schemas': [
    blanks('interactive-db-keys', 'Complete the schema’s key types.', [
      { label: 'Student.id uniquely identifies a student', accepted: ['primary key', 'primary', 'pk'] },
      { label: 'Booking.student_id refers to Student.id', accepted: ['foreign key', 'foreign', 'fk'] },
    ], 'The primary key identifies a row in its own table. The foreign key references a key in another table.'),
  ],
  'sql-practice': [
    code('interactive-sql-totals', 'Total reserved nights by room', 'Return two columns, room and total nights, for rooms with at least four nights in total. Sort by room name.',
      'sql', 'SELECT room, nights\nFROM reservations;',
      [['Lab A', 5], ['Lab B', 4]], 'SELECT room, SUM(nights) AS total_nights\nFROM reservations\nGROUP BY room\nHAVING SUM(nights) >= 4\nORDER BY room;',
      'GROUP BY produces one row per room. HAVING filters those grouped totals, so Lab C is excluded and Lab B is included at the boundary.', sqlSeed),
  ],
  'networks-and-java-sockets': [
    trueFalse('interactive-tcp-stream', 'A TCP receiver is guaranteed to receive one complete application message per read call.', false,
      'TCP provides a byte stream. The application must define how to detect message boundaries, for example with a length prefix.'),
  ],
  'access-control-and-security': [
    text('interactive-access-minimum', 'What principle grants a user only the permissions needed for their task?',
      'Security principle', ['least privilege', 'principle of least privilege', 'minimum privilege'],
      'Least privilege limits what an account can access or change to the minimum needed for its role.'),
  ],
  'it-service-management': [
    trueFalse('interactive-incident-service', 'Restoring an interrupted service quickly is a goal of incident management.', true,
      'Incident management focuses on restoring service. Investigating a recurring underlying cause is part of problem management.'),
  ],
  'technical-communication': [
    text('interactive-chart-trend', 'Which chart is a good fit for showing a gradual trend in monthly response times?',
      'Chart type', ['line chart', 'line graph', 'line plot', 'a line chart'],
      'A line chart connects monthly observations in order so the reader can quickly see the direction of change.'),
  ],
  'project-management': [
    code('interactive-python-indices', 'Calculate two earned-value indices', 'Use the starter values to calculate CPI and SPI. Print CPI first, then SPI, to two decimal places.',
      'python', pythonStarter, '0.75\n0.90', pythonStarter.replace('cpi = 0\nspi = 0', 'cpi = earned / actual\nspi = earned / planned'),
      'CPI divides earned value by actual cost. SPI divides earned value by planned value.'),
  ],
  'backup-and-system-reliability': [
    blanks('interactive-backup-targets', 'Match each recovery target with its acronym.', [
      { label: 'Maximum acceptable data loss measured in time', accepted: ['RPO', 'recovery point objective'] },
      { label: 'Target time to restore service', accepted: ['RTO', 'recovery time objective'] },
    ], 'RPO determines how far back you can recover. RTO determines how quickly the service should return.'),
  ],
  'hotel-reservation-case': [{
    id: 'interactive-hotel-entities', type: 'diagram', prompt: 'Place the records in the hotel’s workflow',
    answer: 'The reservation holds a room category. The stay record assigns a physical room. The invoice holds the final charges.',
    board: {
      title: 'Hotel workflow',
      tiles: [
        { id: 'invoice', label: 'Invoice', note: '+ amount due' },
        { id: 'stay', label: 'Stay', note: '+ assigned room' },
        { id: 'reservation', label: 'Reservation', note: '+ requested room type' },
      ],
      slots: [
        { id: 'booking', label: 'Before check-in', answer: 'reservation' },
        { id: 'arrival', label: 'At check-in', answer: 'stay' },
        { id: 'departure', label: 'At checkout', answer: 'invoice' },
      ],
    },
  }],
  'grades-and-methods': [
    blanks('interactive-grade-basics', 'A learner passes when their grade is 75 or higher. Complete the boundary check.', [
      { label: 'Smallest whole-number grade that passes', accepted: ['75'] },
      { label: 'Largest whole-number grade that fails', accepted: ['74'] },
    ], 'The boundary includes 75. Checking 74 and 75 verifies the decision changes at exactly the right grade.'),
  ],
  'arrays-and-list-reasoning': [
    trueFalse('interactive-array-length', 'For a nonempty Java array named grades, grades.length is a valid index.', false,
      'The last valid index is grades.length − 1 because array indexes start at zero.'),
  ],
};

export function assessmentQuestions(lesson) {
  return [...lesson.questions, ...(additions[lesson.id] ?? [])];
}

const itemsById = new Map(Object.values(additions).flatMap((items) => items.map((item) => [item.id, item])));

export function assessmentItem(id) {
  return itemsById.get(id);
}
