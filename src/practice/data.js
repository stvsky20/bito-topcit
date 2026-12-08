import { question } from './question.js';

const emailTable = {
  name: 'Person',
  columns: ['id', 'email'],
  rows: [[1, 'john@example.com'], [2, 'bob@example.com'], [3, 'john@example.com']],
};

const personTable = {
  name: 'Person',
  columns: ['personId', 'lastName', 'firstName'],
  rows: [[1, 'Wang', 'Allen'], [2, 'Alice', 'Bob']],
};

const addressTable = {
  name: 'Address',
  columns: ['addressId', 'personId', 'city', 'state'],
  rows: [[1, 2, 'New York City', 'New York'], [2, 3, 'Leetcode', 'California']],
};

const hotelContext = 'A customer reserves a room type. At check-in, the reservation department creates a registration and assigns a specific room. Accounting bills the stay and can record up to three payments.';

export const dataQuizzes = [
  {
    id: 'database-models-and-schemas',
    title: 'Database models & schemas',
    topic: 'Storage and modeling',
    questions: [
      question('10', 'Database model evolution', 'Which database models replace A and B?', [
        'Hierarchical and relational',
        'Network and object-relational',
        'Relational and object-oriented',
        'Object-oriented and relational',
      ], 2, 'A represents relational DBMSs, which organize data in tables and commonly use SQL. B represents object-oriented DBMSs, which store objects. The chart already shows object-relational DBMSs as a separate node.', {
        figure: 'database-models',
      }),
      question('11', 'ERD inheritance', 'Which attributes describe an undergraduate, including inherited attributes?', [
        'Class, Name, and Grade',
        'Grade only',
        'Class, Name, and Course name',
        'Grade, Course name, and Full-time status',
      ], 0, 'Undergraduate inherits Class and Name from Student, and adds Grade. In a separate subtype table, shared attributes can be reached through the Student key.', {
        figure: 'student-specialization',
      }),
      question('14', 'Three-schema architecture', 'From user-facing to storage-facing, what are the three DBMS schema levels?', [
        'Physical → External → Conceptual',
        'Conceptual → Internal → External',
        'External → Internal → Conceptual',
        'External → Conceptual → Internal',
      ], 3, 'External schemas define user-specific views, the conceptual schema defines the shared logical structure, and the internal schema describes storage and access details. The separation supports data independence.', {
        solutionFigure: 'database-schemas',
      }),
      question('15', 'DBMS and RDBMS', 'How does an RDBMS relate to a DBMS?', [
        'An RDBMS stores only unstructured files',
        'An RDBMS is a DBMS based on the relational model',
        'All DBMSs use the relational model by definition',
        'An RDBMS has tables but cannot use keys or enforce integrity',
      ], 1, 'DBMS is the broader term for systems that manage databases. An RDBMS uses relations represented as tables and typically supports keys and integrity constraints. Some nonrelational DBMSs also support relationships or constraints.'),
      question('16', 'Database types', 'Which list names four classic database models?', [
        'Hierarchical, network, relational, object-oriented',
        'Spreadsheet, flat file, image, archive',
        'SQL, HTML, JSON, CSS',
        'Desktop, mobile, cloud, local',
      ], 0, 'Hierarchical databases organize records in a tree. Network databases link records. Relational databases use relations, and object-oriented databases store objects.'),
    ],
  },
  {
    id: 'sql-practice',
    title: 'SQL practice',
    topic: 'Rows and joins',
    questions: [
      question('12', 'Duplicate email deletion', 'In a MySQL DELETE self-join on matching emails, which comparison deletes the duplicate rows and keeps the lowest id?', [
        'Delete p1 when p1.id < p2.id',
        'Delete p1 when p1.id = p2.id',
        'Delete p1 when p1.id > p2.id',
        'Delete every row where the email occurs more than once',
      ], 2, 'Delete any row with a matching email and a larger id than another row. In the example, id 3 is removed. The smallest id for each email survives.', {
        scenario: 'Person.id is the primary key. Keep exactly one row per email.',
        tables: [emailTable],
        solutionCode: { title: 'MySQL solution', text: 'DELETE p1\nFROM Person AS p1\nJOIN Person AS p2 ON p1.email = p2.email\nWHERE p1.id > p2.id;' },
      }),
      question('13', 'LEFT JOIN', 'Which join returns every person, with NULL for city and state if their address is missing?', [
        'Person INNER JOIN Address ON matching personId',
        'Person LEFT JOIN Address ON matching personId',
        'Person RIGHT JOIN Address ON matching personId',
        'Person CROSS JOIN Address',
      ], 1, 'Start with Person and LEFT JOIN Address by personId. Allen remains with NULL address fields, Bob matches New York City, and the address for personId 3 has no person to attach to.', {
        tables: [personTable, addressTable],
        solutionCode: { title: 'SQL solution', text: 'SELECT p.firstName, p.lastName, a.city, a.state\nFROM Person AS p\nLEFT JOIN Address AS a ON p.personId = a.personId;' },
        solutionTables: [{ name: 'Query result', columns: ['firstName', 'lastName', 'city', 'state'], rows: [['Allen', 'Wang', null, null], ['Bob', 'Alice', 'New York City', 'New York']] }],
      }),
    ],
  },
];

export const hotelQuizzes = [
  {
    id: 'hotel-reservation-case',
    title: 'Hotel reservation case',
    topic: 'Workflow, ERD, and SQL',
    questions: [
      question('38.1', 'Activity diagrams', 'Which sequence assigns the activities to the correct hotel roles?', [
        'Accounting assigns a room, then the customer creates the invoice',
        'Reservation bills first, then accounting confirms the room type',
        'The customer creates registration, then accounting assigns a room',
        'Customer reserves → Reservation confirms and assigns a room at check-in → Accounting bills after check-out',
      ], 3, 'The customer makes a reservation, checks in, and checks out. Reservation confirms availability and later creates the registration and allocates the room. Accounting calculates the bill and issues the invoice.', {
        scenario: hotelContext,
        solutionFigure: 'hotel-flow',
      }),
      question('38.2', 'Hotel reservation ERD', 'Which design preserves the hotel workflow and uses single-column primary keys?', [
        'Reservation, Registration, Billing, and Payment each have their own ID; their links use foreign keys.',
        'Registration uses ReservationID and RoomID together as a composite primary key.',
        'The original reservation always links directly to a specific RoomID, and a customer ID identifies every payment.',
        'Billing and Payment both use CustomerID as their primary key, so a customer can pay only once.',
      ], 0, 'Give Customer, Reservation, RoomType, Room, Registration, Billing, and Payment their own IDs. A reservation can have zero or one registration. Registration assigns the room, and billing can have multiple payments.', {
        scenario: hotelContext,
        solutionFigure: 'hotel-erd',
      }),
      question('38.3', 'SQL aggregation', 'Which query strategy finds rooms whose July 2014 base charges exceed 3,000,000 KRW?', [
        'Filter by check-out month, group by guest, and include additional charges.',
        'Filter July check-ins and keep individual stays that cost at least 3,000,000 KRW.',
        'Filter July check-ins, sum nightly rate × nights per room, then apply HAVING SUM(...) > 3000000.',
        'Count July reservations per room and include every room above three reservations.',
      ], 2, 'Filter check-in dates from July 1 through July 31. Group by room, sum the room type’s rate multiplied by nights stayed, and use HAVING to filter the aggregate. Leave out additional-person charges.', {
        solutionCode: {
          title: 'MySQL solution',
          text: `SELECT r.RoomID, r.RoomNumber,
       SUM(rt.RoomRate * DATEDIFF(g.CheckOutDate, g.CheckInDate)) AS TotalRate
FROM Registration AS g
JOIN Room AS r ON g.RoomID = r.RoomID
JOIN RoomType AS rt ON r.RoomTypeID = rt.RoomTypeID
WHERE g.CheckInDate >= '2014-07-01'
  AND g.CheckInDate < '2014-08-01'
GROUP BY r.RoomID, r.RoomNumber
HAVING SUM(rt.RoomRate * DATEDIFF(g.CheckOutDate, g.CheckInDate)) > 3000000;`,
        },
      }),
    ],
  },
];
