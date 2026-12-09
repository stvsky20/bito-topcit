import { softwareQuizzes } from './practice/software.js';
import { dataQuizzes, hotelQuizzes } from './practice/data.js';
import { reliabilityQuizzes, systemsQuizzes } from './practice/systems.js';
import { businessQuizzes, communicationQuizzes, projectQuizzes } from './practice/business.js';
import { criticalThinkingQuizzes } from './practice/critical-thinking.js';

const softwareLessons = [
  {
    id: 'edge-cases',
    title: 'Test the Edge Cases',
    topic: 'Boundary values',
    titleQuestion: 'Which inputs best test both limits?',
    scenario: 'A campus lab booking form accepts groups of 1 to 30 students.',
    hint: 'Try a value just inside and just outside each limit.',
    choices: [
      {
        label: '1 and 30',
        feedback: '1 and 30 are the valid endpoints. Include the first invalid value below 1 and the first invalid value above 30.',
      },
      {
        label: '2, 10, 20, and 29',
        feedback: 'These inputs are valid, but they miss the limits. Include each endpoint and its closest invalid neighbor.',
      },
      { label: '0, 1, 30, and 31', correct: true },
      {
        label: '0 and 31',
        feedback: '0 and 31 check rejection. Include 1 and 30 to check that the form also accepts both valid endpoints.',
      },
    ],
    explanation: '1 and 30 are valid. The form should reject 0 and 31, the closest values outside each limit.',
    cases: [
      { input: 0, accepted: false },
      { input: 1, accepted: true },
      { input: 30, accepted: true },
      { input: 31, accepted: false },
    ],
  },
  {
    id: 'regression-testing',
    title: 'Regression testing',
    topic: 'Retesting after a change',
    titleQuestion: 'Which inputs test the change and guard against the old bug?',
    scenario: 'The lab booking form now accepts groups of 1 to 40 students. A previous bug let students submit a booking for a group of 0.',
    hint: 'Keep the test for the old bug, and check both sides of the new limit.',
    choices: [
      {
        label: '40 and 41',
        feedback: '40 and 41 check the new upper limit. Include 0 to make sure the old bug has not returned.',
      },
      { label: '0, 1, 40, and 41', correct: true },
      {
        label: '1 and 40',
        feedback: 'These inputs test accepted bookings. Include 0 and 41 to check that the form rejects invalid group sizes.',
      },
      {
        label: '0 and 1',
        feedback: 'These inputs check the old bug and the lower limit. Add 40 and 41 to test the increased capacity.',
      },
    ],
    explanation: 'Rejecting 0 guards against the old bug. Accepting 1 confirms the lower limit still works. The new limit should accept 40 and reject 41.',
    cases: [
      { input: 0, accepted: false },
      { input: 1, accepted: true },
      { input: 40, accepted: true },
      { input: 41, accepted: false },
    ],
  },
];

const dataLessons = [
  {
    id: 'sql-joins',
    title: 'Keep the Unmatched Row',
    topic: 'SQL LEFT JOIN',
    titleQuestion: 'Which rows does this LEFT JOIN return?',
    scenario: 'The campus lab lists every student, but only some students have bookings. Use the tables and query to predict the result.',
    hint: 'Start with the table after FROM. A LEFT JOIN keeps every row from that table, even when the second table has no match.',
    choices: [
      { label: 'Maya and Nico only', feedback: 'That would fit an INNER JOIN. A LEFT JOIN also keeps Sam, who has no booking.' },
      { label: 'Maya, Nico, and Sam. Sam’s booking ID is NULL.', correct: true },
      { label: 'Maya, Nico, and Sam. Sam’s booking ID is 0.', feedback: 'Sam stays in the result, but SQL uses NULL for the missing booking ID. It does not fill it with 0.' },
      { label: 'Sam only', feedback: 'A LEFT JOIN keeps both matched and unmatched students. Sam appears alongside Maya and Nico.' },
    ],
    explanationTitle: 'What the LEFT JOIN keeps',
    explanation: 'Maya and Nico match booking rows on student_id. Sam still appears because students is the left table. Sam’s booking_id is NULL because there is no matching row.',
    join: {
      sql: [
        'SELECT s.name, b.booking_id',
        'FROM students AS s',
        'LEFT JOIN bookings AS b',
        '  ON s.student_id = b.student_id',
        'ORDER BY s.student_id;',
      ].join('\n'),
      sources: [
        {
          name: 'students',
          role: 'Left table',
          columns: ['student_id', 'name'],
          rows: [[101, 'Maya'], [102, 'Nico'], [103, 'Sam']],
          unmatchedRow: 2,
        },
        {
          name: 'bookings',
          role: 'Right table',
          columns: ['booking_id', 'student_id'],
          rows: [[501, 101], [502, 102]],
        },
      ],
      result: {
        name: 'Query result',
        columns: ['name', 'booking_id'],
        rows: [['Maya', 501], ['Nico', 502], ['Sam', null]],
        unmatchedRow: 2,
      },
    },
  },
];

export const modules = [
  {
    id: 'software-development',
    number: 1,
    title: 'Software Development',
    description: 'Code reading, data structures, UX, and UML.',
    intro: 'Read Java, trace data structures, and work through design and modeling scenarios.',
    cartridge: 'terminal',
    lessons: softwareQuizzes,
    legacyLessons: softwareLessons,
  },
  {
    id: 'data-management',
    number: 2,
    title: 'Database',
    description: 'Database models, schemas, and SQL.',
    intro: 'Study database models and use SQL and ERDs to reason about data.',
    cartridge: 'database',
    lessons: dataQuizzes,
    legacyLessons: dataLessons,
  },
  {
    id: 'systems-architecture',
    number: 3,
    title: 'Network & Security',
    description: 'Networks, access control, and data protection.',
    intro: 'Review network protocols, Java sockets, access control, and information security.',
    cartridge: 'architecture',
    lessons: systemsQuizzes,
  },
  {
    id: 'it-business',
    number: 4,
    title: 'IT Business',
    description: 'IT service management and distributed data platforms.',
    intro: 'Review IT service management and big data platforms.',
    cartridge: 'business',
    lessons: businessQuizzes,
  },
  {
    id: 'technical-communication',
    number: 5,
    title: 'Technical Communication',
    description: 'Technical writing, charts, and audience needs.',
    intro: 'Choose the right way to present technical information to different audiences.',
    cartridge: 'communication',
    lessons: communicationQuizzes,
  },
  {
    id: 'project-management',
    number: 6,
    title: 'Project Management',
    description: 'Critical paths, earned value, and quality costs.',
    intro: 'Practice scheduling, cost analysis, and scope planning.',
    cartridge: 'project',
    lessons: projectQuizzes,
  },
  {
    id: 'integrated-field',
    number: 7,
    title: 'Integrated Field',
    description: 'Backup, reservation systems, and system reliability.',
    intro: 'Apply database and architecture skills to the reviewer’s case studies.',
    cartridge: 'integrated',
    lessons: [...reliabilityQuizzes, ...hotelQuizzes],
  },
  {
    id: 'critical-thinking',
    number: 8,
    title: 'Critical Thinking',
    description: 'Weighted grades, boundaries, and code tracing.',
    intro: 'Turn grading rules into Java expressions, then trace arrays and lists to check your reasoning.',
    cartridge: 'critical-thinking',
    lessons: criticalThinkingQuizzes,
  },
];

export const subjects = modules;
