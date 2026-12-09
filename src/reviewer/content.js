export const reviewers = {
  'software-development': {
    intro: 'Trace the code, follow the links, and choose the model that matches the software you actually need to build.',
    sections: [
      {
        title: 'Read code like a compiler, then like a debugger',
        art: 'terminal',
        paragraphs: [
          "When you see a Java snippet, **read declarations first**.",
          { list: 'points', items: [
            "An array has a type such as `int[]`, and a literal initializer for it uses braces.",
            "An `int` variable cannot receive a `double` literal without conversion.",
            "Array elements use square brackets. `==` compares values, while `=` assigns a value.",
          ] },
          "Then **simulate execution**. An array of length 5 has indexes `0` through `4`. An index loop with `i <= values.length` will attempt one extra access. Keep the loop guard at `i < values.length`, and test an empty array and a one-element array as well as the happy path.",
          "*Try this trace on paper.* For `[2, 5, 8]`, write the index, value, and running sum on each iteration. The accumulator changes on 2 and 8, so the answer is 10. If the loop initializes the accumulator inside its body, notice which earlier contribution gets lost.",
        ],
      },
      {
        title: 'Change the links in the right order',
        art: 'diagram',
        figure: 'camp-circle',
        paragraphs: [
          "Picture a **circular doubly linked list** as people seated around a table.",
          "*To remove a person*",
          { list: 'steps', items: [
            "Keep their left and right neighbors.",
            "Join those neighbors in both directions.",
            "Release the original node.",
          ] },
          "*To insert one*, save the old right neighbor before changing either link.",
          "A **linked stack** needs fewer updates. Set the new node’s `next` link to the current `top` before you make the new node the `top`. Reversing those assignments can point the node back to itself. The same rule handles an empty stack because its previous `top` is `null`.",
        ],
      },
      {
        title: 'Pick the model that answers the question',
        art: 'diagram',
        figure: 'beverages',
        paragraphs: [
          "A **class diagram** shows types, attributes, and relationships. Read multiplicity from the opposite end. A `*` beside Beverage means one Person can be linked to zero or more beverages. A hollow triangle points toward the parent class. A **use-case diagram** shows who uses the system and what they do.",
          { list: 'steps', items: [
            "**Requirements analysis.** Capture the need.",
            "**Design.** Decide how the system will meet it.",
            "**Maintenance.** Handle fixes and improvements after release.",
          ] },
          "For UX questions, separate **accessibility** (who can use it), **findability** (whether they can locate something), and **reliability** (whether it keeps working). The reviewer also distinguishes perceived value, ease and efficiency of use, and whether the task succeeds.",
        ],
      },
    ],
    checkpoints: [
      { lab: 'java', after: 0 },
      { uml: 'software', after: 2 },
      {
        after: 1,
        prompt: 'A stack is empty when you push the first node. What should its next pointer contain?',
        choices: ['Itself', 'null', 'The node’s ID'], answer: 1,
        explanation: 'The old top is null. Copy it to next before updating top.',
      },
    ],
  },
  'data-management': {
    intro: 'Follow the keys and the resulting rows. That habit solves most schema and SQL questions faster than memorizing query templates.',
    sections: [
      {
        title: 'Separate views, logical structure, and storage',
        art: 'database',
        figure: 'database-schemas',
        paragraphs: [
          { list: 'points', items: [
            "**External.** What a user or application sees, such as *a view of their own grades*.",
            "**Conceptual.** The shared logical model and its constraints.",
            "**Internal.** Storage structures and access methods, such as files and indexes.",
          ] },
          "A **DBMS** manages data. Pick the type that matches the structure described in the question.",
          { list: 'points', items: [
            "**Relational.** Organizes data as relations that queries commonly expose as tables.",
            "**Hierarchical.** Follows a tree.",
            "**Network.** Connects records in a graph.",
            "**Object-oriented.** Stores objects directly.",
          ] },
        ],
      },
      {
        title: 'Use the key to say what a row represents',
        art: 'diagram',
        figure: 'student-specialization',
        paragraphs: [
          "A **primary key** uniquely identifies a row. A **foreign key** connects it to another table. A subtype can share the parent’s identity while storing its own fields. *For example*, an `Undergraduate` row has undergraduate-specific data and can retrieve the student’s shared fields through the `Student` key.",
          "Before writing a query, ask **what one result row stands for**. Joining a student to two matching addresses can add a second result row. If the question wants one row per student, define how to select or combine the multiple matches before trusting the output.",
        ],
      },
      {
        title: 'Choose the join before you choose the filter',
        art: 'terminal',
        paragraphs: [
          { list: 'points', items: [
            "`LEFT JOIN` preserves each row from the left input and fills missing right-side columns with `NULL`.",
            "`INNER JOIN` keeps only matches.",
            "`WHERE` can filter out rows with missing right-side values. Place a condition in `ON` when it should affect the match and still preserve the left row.",
          ] },
          "For **duplicate IDs**, identify what stays before deleting anything. If the smallest ID represents the retained row, select the rows a deletion would affect first.",
          "For summaries, `WHERE` filters individual rows before grouping. `HAVING` filters the groups after you calculate the totals.",
        ],
      },
    ],
    checkpoints: [
      { lab: 'sql', after: 2 },
      {
        after: 2,
        prompt: 'Where does a condition such as `SUM(amount) > 1000` belong when filtering grouped totals?',
        choices: ['WHERE', 'HAVING', 'ORDER BY'], answer: 1,
        explanation: 'HAVING filters groups after SUM has been calculated.',
      },
    ],
  },
  'systems-architecture': {
    intro: 'Follow a request from the wire to the application, then ask which part of the system is responsible for protecting it.',
    sections: [
      {
        title: 'Find the layer where the problem lives',
        art: 'signal',
        figure: 'redundant-paths',
        paragraphs: [
          "Read the **OSI stack** from physical, data link, and network up through transport, session, presentation, and application. **IP routing** belongs to the network layer. **TCP and UDP** sit above it at the transport layer. Start with the most specific evidence in the question before assigning a layer.",
          { list: 'points', items: [
            "**TCP** establishes a reliable byte stream with a three-way handshake.",
            "**UDP** sends datagrams without connection setup.",
            "**SCTP** uses a four-message association handshake and can support alternative paths through multihoming.",
          ] },
          "Separate the reliability of delivery from the route used to get there.",
          "In Java, construct the host and port with `InetSocketAddress`, then handle **connection and read timeouts** separately. `setSoTimeout` takes milliseconds, so 60 seconds is 60,000. Silently swapping seconds and milliseconds is the kind of error a reviewer question may test.",
        ],
      },
      {
        title: 'Ask who decides what a user can do',
        art: 'key',
        paragraphs: [
          { list: 'points', items: [
            "**Authentication** verifies identity.",
            "**Authorization** determines which actions an identity can perform.",
            "**Accounting** records activity for review.",
          ] },
          "For access models, a centrally enforced clearance policy is a sign of **MAC**. Permissions grouped by job responsibility indicate **RBAC**. An owner who can delegate access is a sign of **DAC**.",
          "Apply the security goal to the exact failure.",
          { list: 'points', items: [
            "**Confidentiality.** An unauthorized person reads data.",
            "**Integrity.** Someone changes the data.",
            "**Non-repudiation.** You need to prove the sender or action. A well-managed digital signature can provide evidence of who signed.",
          ] },
          "**Active reconnaissance** involves interacting with a target, while **passive reconnaissance** relies on sources that do not require direct contact.",
        ],
      },
      {
        title: 'Know what the salt adds',
        art: 'key',
        paragraphs: [
          "A **hash** represents input with a one-way digest. A **password salt** gives each record a distinct input even when users choose the same password. The system can store the salt beside the password hash and use it again during verification.",
          "A salt on its own leaves a fast hash unsuitable for password storage. **Purpose-built password-hashing functions** add a work cost. When a scenario mentions checking whether content changed, ordinary hashing and password storage are two separate design problems.",
        ],
      },
    ],
    checkpoints: [
      { lab: 'python', after: 0 },
      {
        after: 1,
        prompt: 'A new teaching assistant inherits the same permissions as every other teaching assistant. Which access model fits?',
        choices: ['MAC', 'DAC', 'RBAC'], answer: 2,
        explanation: 'The permissions belong to a role, and the person inherits that role’s permissions.',
      },
    ],
  },
  'it-business': {
    intro: 'Connect a technical choice to the service it helps deliver. The everyday work of running a system is part of the exam.',
    sections: [
      {
        title: 'Think in services people depend on',
        art: 'brief',
        paragraphs: [
          "A student portal is a collection of applications and infrastructure. *From the student’s perspective*, the **service** is being able to register for a class on time. A useful service objective tracks whether students can actually complete that task, especially during enrollment traffic.",
          "**IT service management** organizes the people and practices that keep a service useful and reliable. **ITIL** originated with the UK government’s CCTA. For historical questions on ITIL v3, remember the five lifecycle stages in order. They are strategy, design, transition, operation, and continual service improvement.",
          "Use the lifecycle to classify an example.",
          { list: 'points', items: [
            "**Design.** Define the service levels.",
            "**Transition.** Prepare a rollout.",
            "**Operation.** Restore availability during an incident.",
          ] },
          "Exam questions often describe the actual work before naming the stage.",
        ],
      },
      {
        title: 'Match the platform to the workload',
        art: 'database',
        diagram: 'distributed-data',
        paragraphs: [
          "**Apache Hadoop** supports large jobs that can be spread across machines. **HDFS** distributes file storage across a cluster, and processing moves toward the stored data when practical. Parallel work helps when a large job breaks into independent pieces, such as *processing event logs for many dates*.",
          "Compare the platform with a different workload.",
          { list: 'points', items: [
            "**Transactional workload.** Saving one new enrollment and checking the seat count calls for quick responses and strong transaction rules.",
            "**Batch job.** Summarizing months of logs for a report can run as a separate job.",
          ] },
          "The volume, latency, and consistency requirements matter more than a platform’s popularity.",
        ],
      },
      {
        title: 'State an outcome before proposing a fix',
        art: 'brief',
        paragraphs: [
          "A technical metric can help diagnose a problem, but a business decision needs a **measurable service outcome**. During registration, watch the proportion of students who finish enrollment and how long it takes. Pair those numbers with diagnostic data from the infrastructure.",
          "If you compare two proposals, name the **user impact**, the **effort involved**, and **how you will verify the improvement**. That reasoning makes it easier to choose between answers that all sound technically plausible.",
        ],
      },
    ],
    checkpoints: [
      {
        after: 1,
        prompt: 'Which job best fits a distributed batch platform?',
        choices: ['Approve a single payment during checkout', 'Process a year of clickstream logs overnight', 'Update one seat count during registration'],
        answer: 1, explanation: 'An overnight log job can partition a large dataset and process many parts in parallel.',
      },
      {
        after: 0,
        prompt: 'In ITIL v3 terms, where would you put the work of rolling out a new portal version into production?',
        choices: ['Service Strategy', 'Service Transition', 'Continual Service Improvement'],
        answer: 1, explanation: 'Transition covers moving changes into the live service.',
      },
    ],
  },
  'technical-communication': {
    intro: 'A chart, user story, or incident update succeeds when the reader can make the decision they came for.',
    sections: [
      {
        title: 'Write for the next decision',
        art: 'brief',
        paragraphs: [
          "Start a **scientific introduction** with the problem, what is already known, and the question your work tackles.",
          { list: 'points', items: [
            "**Present tense** works for accepted facts.",
            "**Past or present perfect** fits previous studies, depending on how you relate them to the current work.",
            "**Future tense** fits work that is genuinely planned.",
          ] },
          "A **user story** uses a role, a goal, and a benefit. Instead of “Build a dashboard,” try *“As a lab assistant, I want to see open reservations so I can allocate spare computers.”* The role and benefit tell the team what the feature needs to accomplish.",
          "**Test a draft** by asking someone to point to its purpose in the first paragraph. If they name a tool rather than the problem or decision, rewrite the opening around what the audience needs to understand.",
        ],
      },
      {
        title: 'Choose a chart that supports the claim',
        art: 'chart',
        figure: 'chart-types',
        paragraphs: [
          { list: 'points', items: [
            "**Line chart.** Shows changes in an ordered sequence such as weeks.",
            "**Pie chart.** Shows parts of a meaningful whole.",
            "**Histogram.** Groups a numeric distribution into bins.",
            "**Radar chart.** Compares a profile on several axes. Its scale choices can change the visual impression.",
          ] },
          "*Suppose first-year students report longer portal wait times.* A chart can show the distribution or the change over time. Establishing the **cause** needs a separate test or explanation. Start by naming what the chart can support.",
        ],
      },
      {
        title: 'Send the incident update the reader can use',
        art: 'signal',
        figure: 'communication-networks',
        paragraphs: [
          { list: 'points', items: [
            "**Leadership update.** Lead with user impact, the current recovery step, and when to expect another update.",
            "**Engineering handoff.** Lead with affected systems, observed evidence, mitigation, and ownership.",
          ] },
          { list: 'points', items: [
            "**Chain.** Information usually travels through immediate neighbors.",
            "**Wheel.** A central person routes it.",
            "**All-channel.** Members can contact each other directly.",
          ] },
          "In the reviewer’s simplified model, centralization and satisfaction can shift even if two patterns both work quickly on a simple problem.",
        ],
      },
    ],
    checkpoints: [
      {
        after: 1,
        prompt: 'You want readers to see how ticket wait times are distributed across 5-minute intervals. Which chart fits?',
        choices: ['Pie chart', 'Radar chart', 'Histogram'], answer: 2,
        explanation: 'A histogram shows how many observations fall into each numeric interval.',
      },
      {
        after: 2,
        prompt: 'Which opening helps a dean decide whether to warn students about an ongoing outage?',
        choices: ['List the last three stack traces', 'Say which students are affected and when you will update them', 'Explain how to restart the database'],
        answer: 1, explanation: 'The dean needs impact and a timeline to decide what to communicate. Diagnostic and recovery instructions belong in the engineering handoff.',
      },
    ],
  },
  'project-management': {
    intro: 'Learn to separate what the project planned, what it spent, and what it actually delivered.',
    sections: [
      {
        title: 'Let dependencies tell you when the project can finish',
        art: 'milestone',
        figure: 'critical-path',
        paragraphs: [
          "A **work breakdown structure** splits deliverables into manageable work packages. A **schedule** adds task durations and dependencies. Use the network to see which tasks can happen in parallel and which must wait for earlier work.",
          "The **critical path** is the longest valid route through the schedule, measured in total duration. If another route finishes early, its tasks can have some **float**. A critical task has zero schedule slack in a basic network with a single required finish date.",
          "*Try tracing the diagram.*",
          { list: 'steps', items: [
            "Trace one complete route from start to end.",
            "Add the duration of each reachable activity on that route. Count parallel work on its own route.",
            "Trace a different route and compare the totals.",
          ] },
        ],
      },
      {
        title: 'Read schedule and cost separately',
        art: 'chart',
        diagram: 'earned-value',
        paragraphs: [
          { list: 'points', items: [
            "**Planned value (PV).** The budgeted value of work you expected to complete by the checkpoint.",
            "**Earned value (EV).** The budgeted value of work actually completed.",
            "**Actual cost (AC).** What you spent.",
          ] },
          { list: 'points', items: [
            "**CPI = EV ÷ AC.** Below 1 means you spent more than the budgeted value you delivered.",
            "**SPI = EV ÷ PV.** Below 1 means you delivered less than planned for that point.",
          ] },
          "**Variances** are differences. **Indices** are ratios.",
        ],
      },
      {
        title: 'Find the cost before and after the defect',
        art: 'brief',
        paragraphs: [
          { list: 'points', items: [
            "**Prevention.** Stop a defect from occurring, as with training or a better process.",
            "**Appraisal.** Detect defects through review or inspection.",
            "**Failure.** Handle problems that already happened.",
          ] },
          "Classify failure costs by when the defect reaches the customer. *Rework before release* is **internal failure**. *A refund or a fix after release* is **external failure**. If two answers both mention testing, ask whether the activity prevents a specific defect, looks for it, or repairs it.",
        ],
      },
    ],
    checkpoints: [
      { lab: 'metrics', after: 1 },
      {
        after: 2,
        prompt: 'Your team spends two days reworking a broken feature before release. Which quality cost is this?',
        choices: ['Prevention', 'Appraisal', 'Internal failure'], answer: 2,
        explanation: 'The defect already happened and was found before delivery.',
      },
    ],
  },
  'integrated-field': {
    intro: 'Think across the whole system. Follow a transaction, assign responsibility, and plan for the moment a service fails.',
    sections: [
      {
        title: 'Model the transaction from the person who starts it',
        art: 'diagram',
        figure: 'hotel-flow',
        paragraphs: [
          { list: 'points', items: [
            "**Reservation.** Promises a room type.",
            "**Registration.** Assigns a specific room when someone arrives.",
            "**Billing and payments.** Billing represents what is owed. Payments represent how it is settled.",
          ] },
          "Keeping those ideas separate makes room changes and split payments easier to model.",
          "**Start diagrams with the story.** Identify actors, handoffs, and each decision that changes state. Then design the tables. A completed check-in can produce a registration linked to the reservation, while payments belong to billing. Name keys by what they identify and use foreign keys to show the relationship.",
          "For a monthly room revenue report, **filter the correct event date**. When the question specifies check-in, include dates at or after the start of the month and before the next month. Group by room before applying a threshold to the total.",
        ],
      },
      {
        title: 'Choose how the system responds under load',
        art: 'signal',
        figure: 'mvc-flow',
        paragraphs: [
          { list: 'points', items: [
            "**Controller.** Routes the request.",
            "**Model.** Owns the state and business rules.",
            "**View.** Presents the result.",
          ] },
          "*For the hotel example*, a request to check in goes through the controller, and the model determines whether a specific room can be assigned.",
          "A target of **60 requests each second** means dispatching a request roughly every 16.67 milliseconds when arrivals are evenly spaced. **Response time** is how long one request takes. A system may accept new requests while earlier ones are still in flight, so those values need not match.",
        ],
      },
      {
        title: 'Restore to the intended point in time',
        art: 'database',
        figure: 'backup-restore',
        paragraphs: [
          { list: 'steps', items: [
            "Restore a **full backup**.",
            "Apply a **compatible differential** that captures changes since that same full backup.",
            "Apply the **transaction logs** up to the intended recovery point.",
          ] },
          "A missing log can stop you from reaching the target moment.",
          { list: 'points', items: [
            "**RTO.** The acceptable time to restore service.",
            "**RPO.** The acceptable data loss measured in time.",
          ] },
          "If a question gives MTBF and MTTR, approximate **steady-state availability** with MTBF divided by the sum of MTBF and MTTR. Choose the architecture using the recovery target as well as the availability number.",
        ],
      },
    ],
    checkpoints: [
      { uml: 'hotel', after: 0 },
      {
        after: 2,
        prompt: 'You restored Monday’s full backup and Wednesday’s differential. What gets you to Thursday at 10 AM?',
        choices: ['Restore Monday’s full backup again', 'Apply the necessary transaction logs through Thursday at 10 AM', 'Replace Wednesday’s differential with the oldest saved copy'],
        answer: 1, explanation: 'A compatible differential gets you to its backup point. Transaction logs take the database forward from there.',
      },
    ],
  },
  'critical-thinking': {
    intro: 'Trace a small example before you trust a grading rule, an index, or a loop.',
    sections: [
      { title: 'Keep the two totals separate', art: 'terminal', paragraphs: [
        'The General Weighted Average (GWA) uses two sums. Add `units * grade` to the **weighted total** and add `units` to the **unit total**. Skip invalid unit counts in both sums.',
        { list: 'steps', items: [
          'For 2 units at 100, add **200** to the weighted total and **2** to the unit total.',
          'For 1 unit at 80, add **80** and **1**.',
          'Divide `280` by `3` to get about **93.33**. In Java, cast one operand before dividing so it keeps the fractional part.',
        ] },
        'Check the **denominator** before dividing. If the total units are zero, there are no eligible subjects and the method can return `0.0`.',
      ] },
      { title: 'Test the boundary and return the result', art: 'brief', paragraphs: [
        '“75 or higher” includes **75**. Try `74`, `75`, and `76` to see whether the condition includes the exact threshold while rejecting the value just below it.',
        'A method such as `int sum(int a, int b)` transfers a value back to the calling code with `return a + b;`. Console output lets a person read the result while the returned value lets the rest of the program use it.',
      ] },
      { title: 'Match the operation to the collection', art: 'terminal', paragraphs: [
        'A Java array has a fixed length and uses zero-based indexes. Think of the first index as **zero steps from the start**, so the third value is at index `2`.',
        'An `ArrayList` can grow. Use `add(value)` to append to it, and use `get(index)` to read an element at a position.',
      ] },
      { title: 'Track the best value seen so far', art: 'chart', paragraphs: [
        'For a **nonempty** array, begin with the first element as the current maximum, then compare each remaining element with that value. A starting value of `0` can give the wrong result for an all-negative array.',
        'Trace `[-8, -3, -6]` on paper. The current maximum starts at `-8`, changes to `-3`, and stays at `-3` when the loop sees `-6`.',
      ] },
    ],
    checkpoints: [
      { after: 0, prompt: 'Both values are integers. Which expression keeps the fraction in `280 / 3` in Java?',
        choices: ['280 / 3', '(double) 280 / 3', '(double) (280 / 3)'], answer: 1,
        explanation: 'Casting an operand before division makes the operation use floating-point arithmetic.' },
      { lab: 'grading-boundary', after: 1 },
      { after: 3, prompt: 'For [-8, -3, -6], what is the first and the final value of highest?',
        choices: ['0, 0', '-8, -6', '-8, -3'], answer: 2,
        explanation: 'Begin with the first element. Update at -3 and keep it because -6 is smaller.' },
    ],
  },
};
