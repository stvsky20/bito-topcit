import { question } from './question.js';

const socketSetup = `Socket socket = new Socket();
// A: prepare socketAddress
socket.connect(socketAddress, 1000 * 60);
// B: configure the read timeout
BufferedReader reader = new BufferedReader(
    new InputStreamReader(socket.getInputStream()));
String message = reader.readLine();`;

export const systemsQuizzes = [
  {
    id: 'networks-and-java-sockets',
    title: 'Networks & Java sockets',
    topic: 'Protocols and clients',
    questions: [
      question('17', 'Transport protocols', 'Which transport protocol uses a four-message handshake and supports multiple network paths?', [
        'SIP, Session Initiation Protocol',
        'UDP, User Datagram Protocol',
        'TCP, Transmission Control Protocol',
        'SCTP, Stream Control Transmission Protocol',
      ], 3, 'SCTP starts an association with INIT, INIT ACK, COOKIE ECHO, and COOKIE ACK. Its multihoming support lets an endpoint reach a peer through an alternate path when available.', {
        figure: 'redundant-paths',
        illustration: 'network',
      }),
      question('19.1', 'Java endpoint configuration', 'Which statement constructs the server address in line A?', [
        'socketAddress = new InetSocketAddress("192.0.2.56", 9090);',
        'socketAddress = new InetSocketAddress("192.0.2.56", 90);',
        'socket.setSoTimeout(9090);',
        'socketAddress = new InetSocketAddress(9090);',
      ], 0, 'InetSocketAddress takes the destination host and port. The next line passes that address to connect. The example IP is reserved for documentation.', {
        scenario: 'A Java TCP client needs to connect to the example host 192.0.2.56 on port 9090.',
        code: { title: 'Java client excerpt', text: socketSetup },
      }),
      question('19.2', 'Java read timeout', 'How should line B set a 60-second wait for a blocking socket read?', [
        'socket.setSoTimeout(60);',
        'socket.setSoTimeout(6_000);',
        'socket.setSoTimeout(60_000);',
        'socket.setSoTimeout(600_000);',
      ], 2, 'setSoTimeout takes milliseconds. Multiply 60 seconds by 1,000 to get 60,000 ms. This applies to blocking reads, while the second argument to connect is the connection timeout.', {
        code: { title: 'Java client excerpt', text: socketSetup },
      }),
      question('19.3', 'Java resource cleanup', 'Which call releases the client socket and its associated streams?', [
        'socket.isClosed();',
        'socket.close();',
        'socket.setSoTimeout(0);',
        'socket.shutdownOutput();',
      ], 1, 'Call socket.close() with appropriate cleanup handling, such as try-with-resources. isClosed() only checks state, and shutdownOutput() closes just the outgoing half of the connection.'),
      question('20', 'OSI model', 'What are the seven OSI layers from layer 1 to layer 7?', [
        'Physical, Data Link, Transport, Network, Session, Presentation, Application',
        'Application, Presentation, Session, Transport, Network, Data Link, Physical',
        'Physical, Network, Data Link, Transport, Application, Presentation, Session',
        'Physical, Data Link, Network, Transport, Session, Presentation, Application',
      ], 3, 'From bottom to top the layers are Physical, Data Link, Network, Transport, Session, Presentation, and Application. Network is layer 3 and Transport is layer 4.'),
    ],
  },
  {
    id: 'access-control-and-security',
    title: 'Access control & security',
    topic: 'Permissions and protection',
    questions: [
      question('18.1', 'Mandatory access control', 'Which model fits a classified space-research program with centrally enforced labels and clearances?', [
        'Mandatory access control (MAC)',
        'Discretionary access control (DAC)',
        'Role-based access control (RBAC)',
        'Open access',
      ], 0, 'MAC enforces centrally defined policies, often comparing data labels with user clearances. Individual resource owners cannot override policy or delegate permissions at their own discretion.'),
      question('18.2', 'Role-based access control', 'Which model lets a reorganizing company update access by changing people’s job-role assignments?', [
        'Mandatory access control (MAC)',
        'Discretionary access control (DAC)',
        'Role-based access control (RBAC)',
        'Individual permissions managed separately for each user',
      ], 2, 'With RBAC, permissions are assigned to roles and people receive permissions by being assigned those roles. Access can follow a role change without editing each individual permission.'),
      question('21', 'Hashing and salting', 'How does a salt help protect stored password hashes?', [
        'It encrypts a password so the server can decrypt it later.',
        'It adds a unique random value before hashing, so two users with the same password can have different stored hashes.',
        'It makes every password use the same stored hash.',
        'It replaces the need for a password-hashing function.',
      ], 1, 'A hash is one-way. A random salt is combined with each password by a password-hashing function and stored alongside the hash. Unique salts make precomputed hashes less useful across accounts.'),
      question('22', 'Active reconnaissance', 'What is the term for gathering information by interacting directly with a target network?', [
        'Active reconnaissance',
        'Passive reconnaissance',
        'Data retention',
        'Accounting',
      ], 0, 'Active reconnaissance involves direct interaction with the system. Passive reconnaissance relies on information gathered without that direct interaction.'),
      question('23', 'Authentication, authorization, and accounting', 'Which mapping correctly describes authentication, authorization, and accounting?', [
        'Authentication records activity; authorization verifies identity; accounting grants permissions.',
        'Authentication grants permissions; authorization records activity; accounting verifies identity.',
        'Authentication and authorization both mean logging network use.',
        'Authentication verifies identity; authorization determines permitted actions; accounting records activity.',
      ], 3, 'Authentication answers who you are. Authorization answers what you are allowed to do. Accounting records activity for monitoring, auditing, or billing.'),
      question('24a', 'Data confidentiality', 'Which security goal is threatened if an unauthorized party reads a private message?', [
        'Availability',
        'Confidentiality',
        'Integrity',
        'Non-repudiation',
      ], 1, 'Confidentiality means data is disclosed only to authorized parties. Unauthorized interception or stolen credentials can expose private data even when its contents remain unchanged.'),
      question('24b', 'Data integrity', 'Which security goal is threatened if someone silently changes the amount in a message during transit?', [
        'Availability',
        'Non-repudiation',
        'Integrity',
        'Confidentiality',
      ], 2, 'Integrity means data remains accurate and protected from unauthorized alteration. Tampering with a transaction in transit violates integrity.'),
      question('24c', 'Non-repudiation', 'Which security goal is supported when a valid digital signature provides evidence that a sender signed a message?', [
        'Non-repudiation',
        'Confidentiality',
        'Availability',
        'Compression',
      ], 0, 'Non-repudiation provides evidence that a party performed an action, such as signing a message. Strong key and identity management helps make that evidence trustworthy.'),
    ],
  },
];

export const reliabilityQuizzes = [
  {
    id: 'backup-and-system-reliability',
    title: 'Backup & system reliability',
    topic: 'Integrated case studies',
    questions: [
      question('37.1', 'Backup policy diagnosis', 'What is the main recovery risk in this backup policy?', [
        'A full backup cannot serve as a recovery baseline.',
        'Multiple backups make the most recent file impossible to identify.',
        'A backup policy automatically improves availability to 100%.',
        'Transactions since the last full backup may be lost, and the system lacks point-in-time recovery.',
      ], 3, 'Infrequent copies leave a long gap of data that can be lost. Without retained transaction logs, recovery is limited to available backup points.', {
        scenario: 'A customer database takes infrequent full backups and keeps neither differential backups nor archived transaction logs.',
      }),
      question('37.2', 'Backup restore order', 'Which restore sequence combines full, differential, and log backups correctly?', [
        'Latest full → latest differential based on that full → required later transaction logs',
        'Latest log → earliest differential → latest full',
        'Restore the latest differential by itself',
        'Apply every full backup in reverse order, then stop',
      ], 0, 'The full backup is the baseline. The matching differential contains changes since that baseline. Apply the necessary transaction logs in order from that recovery point to the target time.', {
        solutionFigure: 'backup-restore',
      }),
      question('39.1', 'MVC architecture', 'Which pattern separates request coordination, business logic and data, and the user interface?', [
        'Observer',
        'Repository',
        'Model–View–Controller (MVC)',
        'Pipes and Filters',
      ], 2, 'In the example MVC flow, the controller handles a user request and coordinates with the model. The model handles data and business logic. The view presents the result.', {
        scenario: 'A next-generation system should let the team change presentation and business rules independently.',
        solutionFigure: 'mvc-flow',
      }),
      question('39.2', 'Transaction rate and latency', 'At a steady target of 60 TPS, how often should the test send a transaction?', [
        'Every 0.6 ms',
        'About every 16.67 ms',
        'Every 60 ms',
        'Every 3 seconds',
      ], 1, '1 ÷ 60 seconds is about 16.67 ms between scheduled arrivals. The interval measures incoming load. Response time measures how long a request takes to complete. Test both latency and CPU at the target load.', {
        scenario: 'The system should support 60 transactions per second with responses within 3 seconds and CPU under 70%.',
      }),
      question('39.3', 'Disaster recovery and availability', 'Which architecture and availability estimate best fit the case?', [
        'A cold backup site and 90% availability',
        'A warm standby with daily replication and 99% availability',
        'No secondary site and 100% availability',
        'A synchronized active-active mirror and approximately 99.999% availability',
      ], 3, 'Availability is 100,000 ÷ (100,000 + 1) × 100 ≈ 99.999%. A synchronized active-active mirror is the candidate for near-zero recovery time and point objectives. Validate actual failover time and data loss separately.', {
        scenario: 'The continuity plan targets zero downtime and zero data loss. MTBF is 100,000 hours and MTTR is 1 hour.',
      }),
    ],
  },
];
