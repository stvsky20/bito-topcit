import { reviewers } from './content.js';

function selectSections(moduleId, intro, indexes, extraSections = [], extraChecks = []) {
  const review = reviewers[moduleId];
  return {
    intro,
    sections: [...indexes.map((index) => review.sections[index]), ...extraSections],
    checkpoints: [...review.checkpoints.filter(({ after }) => indexes.includes(after))
      .map((check) => ({ ...check, after: indexes.indexOf(check.after) })), ...extraChecks],
  };
}

const topicReviewers = {
  'java-and-data-structures': selectSections('software-development', 'Trace Java arrays and pointer updates one operation at a time.', [0, 1]),
  'ux-and-software-lifecycle': {
    intro: 'Turn a student’s experience into a requirement, then place the work in the software lifecycle.',
    sections: [
      { title: 'Name the usability problem', art: 'brief', paragraphs: [
        'A portal can be **functional** and still be hard to use. If a student cannot locate the registration link, the problem is **findability**. If they can find it but cannot activate it with a keyboard, the problem is **accessibility**. If the link works intermittently, investigate **reliability**.',
        { list: 'points', items: ['**Effectiveness** asks whether the student achieves their goal.', '**Efficiency** asks how much time or effort it takes.', '**Perceived value** asks whether the experience is worth using.'] },
        'Write a requirement that names the need and makes success observable. For a course registration form, try *a student can select and submit a section using only the keyboard*.',
      ] },
      { title: 'Put each task in the lifecycle', art: 'milestone', paragraphs: [
        { list: 'steps', items: ['**Requirements analysis.** Find out what students and staff need.', '**Design.** Choose the workflow and how the parts fit together.', '**Implementation and testing.** Build it and check that it meets the requirement.', '**Maintenance.** Fix and improve the live service after release.'] },
        'Classify the task by its **purpose**. Drawing a new enrollment flow is design. Observing students to find out what the flow must support is requirements analysis.',
      ] },
    ],
    checkpoints: [{ after: 0, prompt: 'A student can find a form but cannot submit it using a keyboard. Which concern does this illustrate?',
      choices: ['Reliability', 'Accessibility', 'Findability'], answer: 1, explanation: 'Accessibility covers whether students with different needs and input methods can use the form.' }],
  },
  'uml-and-use-cases': {
    intro: 'Use classes to explain structure and use cases to explain what an actor does.',
    sections: [
      { title: 'Read relationships from both ends', art: 'diagram', figure: 'beverages', paragraphs: [
        'A **class diagram** shows types, attributes, and relationships. A multiplicity beside a class tells you how many instances of that class may be linked to one instance at the opposite end. `1` means exactly one, `0..1` means optional, and `*` means zero or more.',
        'For **generalization**, the hollow triangle points toward the parent. A LoginEvent *is a* kind of AuditEvent. A Terminal *has a* card reader. Draw a relationship that expresses the actual distinction.',
      ] },
      { title: 'Describe what crosses the system boundary', art: 'diagram', figure: 'vending-roles', paragraphs: [
        'A **use case** describes a goal an external actor achieves with the system. A rider might use a ticket kiosk to **buy a ticket** and a technician might **refill the printer**. Actions inside the kiosk, such as indexing a transaction, usually belong in a technical model of the implementation.',
        'Work from the actor’s goal, then decide which objects and relationships a **class diagram** would need to make that goal possible.',
      ] },
    ],
    checkpoints: [{ uml: 'software', after: 0 }],
  },
  'database-models-and-schemas': selectSections('data-management', 'Compare database models, then use schema levels and keys to explain where information belongs.', [0, 1], [], [
    { after: 0, prompt: 'An app shows students only their own grades through a database view. Which schema level does that view illustrate?',
      choices: ['External', 'Conceptual', 'Internal'], answer: 0, explanation: 'An external schema describes the slice of the database a particular user or application sees.' },
  ]),
  'sql-practice': selectSections('data-management', 'Predict which rows survive a join or duplicate cleanup before running the SQL.', [2], [
    { title: 'Trace a match and a duplicate', art: 'terminal', paragraphs: [
      'If your left input contains student IDs 1 and 2 and only ID 2 has a booking, a **left join** returns both IDs. The booking columns for ID 1 are `NULL`. An inner join returns only ID 2.',
      '**Before deleting duplicates**, match rows on the repeated field and compare their unique IDs. To keep the lowest ID, each row with a smaller matching ID is a candidate for deletion. Run a `SELECT` first to preview the candidate rows.',
    ] },
  ]),
  'networks-and-java-sockets': selectSections('systems-architecture', 'Identify the network layer, choose a transport protocol, and reason about Java socket settings.', [0], [
    { title: 'Handle socket timeouts and cleanup', art: 'terminal', paragraphs: [
      '`connect(endpoint, timeout)` limits how long connection setup can take. `setSoTimeout` limits a blocking read after the connection exists. Both take **milliseconds**.',
      'Avoid leaking a socket when an exception occurs. Java’s **try-with-resources** closes the socket when execution leaves the block, including when a read fails.',
    ] },
  ]),
  'access-control-and-security': selectSections('systems-architecture', 'Reason about identity, permissions, and the security property each control protects.', [1, 2]),
  'backup-and-system-reliability': selectSections('integrated-field', 'Separate architecture roles, throughput, and recovery so you can diagnose each kind of failure.', [1, 2]),
  'hotel-reservation-case': selectSections('integrated-field', 'Follow a reservation through check-in, billing, payments, and reporting.', [0], [
    { title: 'Turn handoffs into keys and totals', art: 'database', figure: 'hotel-erd', paragraphs: [
      'A **reservation** is enough to promise a room type. **Registration** connects the arrival to an actual room. An invoice can receive several payments, so the payment rows point to the invoice with a foreign key.',
      'For a room revenue summary, use `WHERE` for the time range, `GROUP BY` for one total per room, and `HAVING` for the minimum total. Compute the base charge per stay before adding it to the room total.',
    ] },
  ]),
  'grades-and-methods': selectSections('critical-thinking', 'Translate grading rules into Java conditions and calculations.', [0, 1]),
  'arrays-and-list-reasoning': selectSections('critical-thinking', 'Work out which element a program reads and how it updates its running maximum.', [2, 3]),
};

export function topicReviewer(module, lesson) {
  return topicReviewers[lesson?.id] ?? reviewers[module.id];
}
