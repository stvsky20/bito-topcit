import { question } from './question.js';

const earnedValueScenario = 'At month 3 of an infrastructure upgrade, planned value is ₱1,000,000, actual cost is ₱1,100,000, and earned value is ₱880,000.';

export const businessQuizzes = [
  {
    id: 'it-service-management',
    title: 'IT service management',
    topic: 'Frameworks and platforms',
    questions: [
      question('25', 'ITIL history', 'Who originally developed ITIL and for what purpose?', [
        'A private data platform vendor, to standardize distributed storage',
        'The UK government’s CCTA, to standardize IT service management practices',
        'A telecom regulator, to define a transport-layer protocol',
        'A university, to design a software testing framework',
      ], 1, 'The UK government’s Central Computer and Telecommunications Agency originally developed ITIL as guidance for IT service management. The historical ITIL v3 lifecycle covers strategy, design, transition, operation, and continual service improvement.'),
      question('26', 'Distributed data platforms', 'Which Apache framework stores and processes large datasets across many machines with components such as HDFS?', [
        'Apache Tomcat',
        'Apache HTTP Server',
        'Apache Hadoop',
        'Apache Maven',
      ], 2, 'Apache Hadoop distributes storage with HDFS and supports processing across a cluster. It was designed to scale out to large datasets using multiple machines.'),
    ],
  },
];

export const communicationQuizzes = [
  {
    id: 'technical-communication',
    title: 'Technical communication',
    topic: 'Documents, charts, and audiences',
    questions: [
      question('27', 'Scientific introductions', 'Which statement gives incorrect advice for preparing a scientific document?', [
        'Narrow the topic after considering different angles.',
        'Start with a draft that you can revise.',
        'Review critically and give yourself time to edit.',
        'Use future tense for the research problem, background, and prior work throughout the introduction.',
      ], 3, 'Use present tense for established facts and current context and past or present perfect for previous research, as appropriate. Future tense suits genuinely planned work.', {
        flashPrompt: 'Which verb tenses suit established facts, previous research, and planned work in a scientific introduction?',
      }),
      question('28', 'Chart interpretation', 'Which claim about the four charts is incorrect?', [
        'A line graph can show how values change over time.',
        'A pie chart can establish what caused differences between categories.',
        'A histogram can show the frequency of values in numeric bins.',
        'A radar chart can compare results across several criteria.',
      ], 1, 'A pie chart shows parts of a whole. You need additional evidence to establish causation. The other charts show trends, distributions, or comparisons across criteria.', {
        figure: 'chart-types',
        flashPrompt: 'What can a pie chart show, and what can it tell you about causation?',
      }),
      question('29.1', 'Communication networks', 'Which sequence describes the three patterns shown?', [
        'Immediate neighbors → central hub → direct connections between every pair',
        'Central hub → immediate neighbors → one-way broadcasts',
        'Direct connections between every pair → one-way broadcasts → immediate neighbors',
        'One-way broadcasts → direct connections between every pair → central hub',
      ], 0, 'In a chain, members relay messages through adjacent positions. In a wheel, peripheral members communicate through one hub. In an all-channel network, everyone can communicate directly.', {
        figure: 'communication-networks',
      }),
      question('29.2', 'Power and satisfaction', 'Under the reviewer’s small-group model, how do the wheel and the all-channel network compare?', [
        'Wheel has low centralization and high satisfaction; all-channel has high centralization and low satisfaction.',
        'Both have high centralization and low satisfaction.',
        'Wheel has high centralization and low satisfaction; all-channel has low centralization and high satisfaction.',
        'All-channel has one decision-making hub and is always slower.',
      ], 2, 'In the model, both can solve simple problems quickly, but the wheel concentrates authority and tends to yield lower member satisfaction. All-channel networks distribute participation and tend to yield higher satisfaction. The chain is rated moderate on all three dimensions.', {
        figure: 'communication-networks',
      }),
      question('30', 'User stories', 'What is the name of the format “As a [role], I want [goal], so that [benefit]”?', [
        'Test case',
        'User story',
        'Sequence diagram',
        'Service-level agreement',
      ], 1, 'A user story describes desired functionality from the user’s perspective and states why it matters.'),
      question('31', 'Incident communication', 'How should a report on the same production database outage differ for the CEO and SRE team?', [
        'Give both groups only raw logs.',
        'Give the CEO configuration details and the SRE team only estimated revenue loss.',
        'Wait to communicate with either group until the root cause is proven.',
        'Give the CEO business impact and recovery outlook. Give SRE technical evidence and mitigation steps.',
      ], 3, 'Tell the CEO who is affected, the business risk, and the expected recovery or next update. Give SRE affected services, metrics and logs, working hypotheses, and mitigation or rollback details.'),
    ],
  },
];

export const projectQuizzes = [
  {
    id: 'project-management',
    title: 'Project management',
    topic: 'Schedules, cost, and quality',
    questions: [
      question('32', 'Critical path', 'Which route determines the earliest possible project finish?', [
        'A → B → E → F',
        'D → E → F',
        'D → H → I → F',
        'G → H → I → F',
      ], 3, 'G → H → I → F takes 3 + 2 + 5 + 3 = 13 time units, the longest valid route from Start to End. The other listed routes take 9, 6, and 12 units.', {
        scenario: 'Each activity badge shows its duration.',
        figure: 'critical-path',
      }),
      question('33', 'Cost Performance Index', 'Which formula measures the cost efficiency of completed work?', [
        'CPI = EV ÷ AC',
        'CPI = EV − PV',
        'CPI = EV − AC',
        'CPI = EV ÷ PV',
      ], 0, 'Cost Performance Index is earned value divided by actual cost. EV − PV is schedule variance, EV − AC is cost variance, and EV ÷ PV is the Schedule Performance Index.'),
      question('34', 'Cost of quality', 'Which cost covers stopping defects in advance, and which covers testing and inspection?', [
        'Appraisal cost, then external failure cost',
        'Internal failure cost, then prevention cost',
        'Prevention cost, then appraisal cost',
        'Prevention cost, then external failure cost',
      ], 2, 'Prevention costs include training and process design. Appraisal costs cover inspections and tests. Failure costs are incurred when defects are found before or after delivery.'),
      question('35.1', 'Earned value calculation', 'What are the Cost Performance Index (CPI) and Schedule Performance Index (SPI) to two decimals?', [
        'CPI 0.88 and SPI 0.80',
        'CPI 0.80 and SPI 0.88',
        'CPI 1.25 and SPI 1.14',
        'CPI 1.10 and SPI 0.88',
      ], 1, 'CPI = ₱880,000 ÷ ₱1,100,000 = 0.80. SPI = ₱880,000 ÷ ₱1,000,000 = 0.88.', {
        scenario: earnedValueScenario,
      }),
      question('35.2', 'Earned value interpretation', 'What do the two indices say about the budget and schedule?', [
        'Under budget and ahead of schedule',
        'Over budget and ahead of schedule',
        'Under budget and behind schedule',
        'Over budget and behind schedule',
      ], 3, 'CPI below 1 means the project earns less value than it spends. SPI below 1 means the value of completed work is below what was planned for this point.', {
        scenario: 'The project’s CPI is 0.80 and its SPI is 0.88.',
      }),
      question('36', 'Work Breakdown Structure', 'Which tool breaks total project scope into a hierarchy of deliverables and work packages?', [
        'Work Breakdown Structure (WBS)',
        'Risk register',
        'Critical path diagram',
        'Cost performance report',
      ], 0, 'A WBS decomposes project scope into increasingly specific deliverables. Work packages are the lowest level used to plan and manage the work.'),
    ],
  },
];
