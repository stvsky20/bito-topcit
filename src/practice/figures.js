import { escapeHtml } from '../join-example.js';

// SVG coordinates preserve the assessed links and durations from the reviewer.
const figures = {
  beverages: {
    title: 'Beverage class diagram',
    description: 'Person is connected to Beverage by a drinks association, labeled 1 at Person and * at Beverage. Tea and Coffee connect to a hollow triangle pointing to Beverage.',
    size: [496, 206],
    nodes: [
      ['Person', 94, 51, 'name, age'],
      ['Beverage', 350, 51, 'water, addWater()'],
      ['Tea', 235, 158, 'teaBag, getTea()'],
      ['Coffee', 406, 158, 'milk, sugar, coffee'],
    ],
    edges: [['M170 51H274', 'line'], ['M235 130V104H406V130 M350 104V79', 'line']],
    marks: [[188, 42, '1'], [254, 42, '*'], [222, 71, 'drinks']],
    triangle: '350,79 341,94 359,94',
  },
  'camp-circle': {
    title: 'Circular seating links',
    description: 'Seat 1 is at the top, seat 2 on the left, seat 3 below, and seat 4 on the right. Every adjacent pair has a left and right link. The recorded left neighbor of seat 3 is seat 2 and its right neighbor is seat 4.',
    size: [430, 232],
    nodes: [['Seat 1', 215, 37, '', 96], ['Seat 2', 79, 110, '', 96], ['Seat 3', 215, 189, '', 96], ['Seat 4', 352, 110, '', 96]],
    edges: [
      ['M171 49L117 94', 'pair'], ['M118 132L174 168', 'pair'],
      ['M255 169L315 132', 'pair'], ['M315 93L259 49', 'pair'],
    ],
  },
  'vending-classes': {
    title: 'Vending machine class model',
    description: 'One vending machine contains one or more items and has one smart card reader. Items store a name, price, and quantity. The reader validates cards and reads and updates balances.',
    size: [490, 177],
    nodes: [
      ['VendingMachine', 245, 42, 'sell, restock, configure'],
      ['Item', 113, 128, 'name, price, quantity'],
      ['SmartCardReader', 378, 128, 'validate, read, update', 177],
    ],
    edges: [['M216 69V84H113V100', 'line'], ['M274 69V84H378V100', 'line']],
    marks: [[106, 81, '1…N'], [382, 81, '1']],
  },
  'vending-roles': {
    title: 'Vending machine use cases',
    description: 'Customer buys. Buying includes choosing, paying for, and receiving an item. Maintenance checks and restocks items. Administrator configures items and prices.',
    size: [500, 227],
    nodes: [
      ['Customer', 110, 43, '', 155], ['Buy item', 371, 43, 'choose, pay, receive', 211],
      ['Maintenance', 110, 110, '', 155], ['Restock', 371, 110, 'check and replenish', 211],
      ['Administrator', 110, 177, '', 155], ['Set up', 371, 177, 'define items and prices', 211],
    ],
    edges: [['M186 43H263', 'line'], ['M186 110H263', 'line'], ['M186 177H263', 'line']],
  },
  'database-models': {
    title: 'Database model evolution',
    description: 'Hierarchical points to Network. Network points to A and to Object-relational. A and Object-relational both point to B.',
    size: [470, 267],
    nodes: [
      ['Hierarchical DBMS', 350, 33, '', 190], ['Network DBMS', 350, 95, '', 190],
      ['A', 350, 157, '', 190], ['Object-relational DBMS', 123, 219, '', 210], ['B', 350, 219, '', 190],
    ],
    edges: [['M350 56V71'], ['M350 118V133'], ['M350 180V195'], ['M254 95H123V195'], ['M230 219H251']],
  },
  'student-specialization': {
    title: 'Student generalization',
    description: 'The Student supertype has Class and Name. Its subtypes are Undergraduate, with Grade, and Graduate, with Course name and Full-time status.',
    size: [474, 178],
    nodes: [
      ['Student', 237, 38, 'Class, Name'],
      ['Undergraduate', 117, 130, 'Grade', 198],
      ['Graduate', 357, 130, 'Course name, Full-time status', 202],
    ],
    edges: [['M117 102V81H357V102 M237 81V65', 'line']],
    triangle: '237,65 228,80 246,80',
  },
  'database-schemas': {
    title: 'Three-schema architecture',
    description: 'External user views connect to the shared Conceptual schema, which connects to the Internal storage schema.',
    size: [440, 229],
    nodes: [
      ['View 1', 82, 36, '', 108], ['View 2', 220, 36, '', 108], ['View 3', 358, 36, '', 108],
      ['Conceptual schema', 220, 112, 'logical structure', 242],
      ['Internal schema', 220, 188, 'physical storage', 242],
    ],
    edges: [['M82 60V72H358V60 M220 60V85', 'line'], ['M220 139V160']],
  },
  'hotel-flow': {
    title: 'Reservation and billing handoffs',
    description: 'The customer requests a room. Reservation checks availability and confirms. The customer checks in, and Reservation assigns a room. After the customer checks out, Accounting bills and issues an invoice.',
    size: [474, 239],
    nodes: [
      ['Customer', 121, 39, 'request reservation', 186], ['Reservation', 353, 39, 'confirm availability', 186],
      ['Reservation', 121, 112, 'register and assign room', 186], ['Customer', 353, 112, 'check in', 186],
      ['Customer', 121, 185, 'check out', 186], ['Accounting', 353, 185, 'bill and issue invoice', 186],
    ],
    edges: [['M217 39H256'], ['M353 67V82'], ['M257 112H217'], ['M121 140V155'], ['M217 185H256']],
  },
  'hotel-erd': {
    title: 'Hotel reservation entities',
    description: 'Customer has many reservations. RoomType has many rooms and reservations. A reservation has zero or one registration. A room has many registrations. Registration has one billing record, and billing has many payments. Each entity has its own single-column primary key.',
    size: [536, 315],
    nodes: [
      ['Customer', 105, 46, 'CustomerID (PK)', 148], ['RoomType', 430, 46, 'RoomTypeID (PK)', 148],
      ['Reservation', 105, 125, 'ReservationID (PK)', 148], ['Room', 430, 125, 'RoomID (PK)', 148],
      ['Registration', 269, 189, 'RegistrationID (PK)', 148],
      ['Billing', 259, 271, 'BillingID (PK)', 134], ['Payment', 434, 271, 'PaymentID (PK)', 134],
    ],
    edges: [
      ['M105 73V98 M430 73V98', 'line'], ['M353 46H254V125H183', 'line'],
      ['M105 154V189H191 M430 154V189H347', 'line'],
      ['M269 216V244 M327 271H365', 'line'],
    ],
    marks: [[78, 89, '1:N'], [456, 89, '1:N'], [267, 91, '1:N'], [135, 181, '1:0…1'], [397, 181, '1:N'], [292, 236, '1:1'], [346, 263, '1:N']],
  },
  'redundant-paths': {
    title: 'A client with two network paths',
    description: 'The same client reaches the same server over two separate paths. If one path stops working, the other can still be available.',
    size: [480, 167],
    nodes: [['Client', 60, 80, '', 100], ['Path A', 240, 38, '', 116], ['Path B', 240, 121, '', 116], ['Server', 420, 80, '', 100]],
    edges: [['M113 77L178 43'], ['M300 43L366 77'], ['M113 83L178 115'], ['M300 115L366 83']],
  },
  'backup-restore': {
    title: 'Recovery order',
    description: 'Restore the full backup, then the matching differential, then apply later logs in order.',
    size: [510, 88],
    nodes: [['Full backup', 81, 41, '', 132], ['Differential', 255, 41, '', 136], ['Transaction logs', 426, 41, '', 144]],
    edges: [['M148 41H184'], ['M324 41H352']],
  },
  'mvc-flow': {
    title: 'An MVC request',
    description: 'The user sends a request to the Controller, which exchanges data with the Model. The Controller sends the result to the View, which presents it to the user.',
    size: [488, 176],
    nodes: [['User', 65, 42, '', 104], ['Controller', 240, 42, '', 132], ['Model', 420, 42, '', 108], ['View', 240, 126, '', 132]],
    edges: [['M120 42H171'], ['M309 42H363', 'pair'], ['M240 66V101'], ['M170 126H64V68']],
  },
};

const criticalNodes = [
  ['A', 139, 44, '2'], ['B', 240, 44, '3'], ['C', 341, 44, '4'],
  ['D', 139, 120, '2'], ['E', 240, 120, '1'], ['F', 341, 120, '3'],
  ['G', 139, 196, '3'], ['H', 240, 196, '2'], ['I', 341, 196, '5'],
];

figures['critical-path'] = {
  title: 'Project activities and durations',
  description: 'Activities A through I take 2, 3, 4, 2, 1, 3, 3, 2, and 5 units respectively. Start goes to A, D, or G. A goes to B. B goes to C, E, or F. C goes to End. D goes to E or H. E goes to F. F goes to End. G goes to H. H goes to F or I. I goes to F or End.',
  size: [490, 241],
  nodes: [
    ['Start', 45, 120, '', 66], ['End', 445, 120, '', 66],
    ...criticalNodes.map(([label, x, y, duration]) => [label, x, y, duration, 45]),
  ],
  edges: [
    ['M78 107L115 58'], ['M79 120H113'], ['M78 134L115 181'],
    ['M165 44H214'], ['M266 44H315'], ['M365 49L410 101'],
    ['M240 72V91'], ['M265 59L315 103'],
    ['M165 120H214'], ['M165 137L214 178'], ['M266 120H315'], ['M367 120H410'],
    ['M165 196H214'], ['M266 196H315'], ['M266 179L315 139'],
    ['M341 167V149'], ['M366 196L414 141'],
  ],
};

const communicationNodes = [
  ['A', 75, 27], ['B', 75, 61], ['C', 75, 95], ['D', 75, 129], ['E', 75, 163],
  ['A', 250, 95], ['B', 250, 30], ['C', 309, 95], ['D', 250, 160], ['E', 191, 95],
  ['A', 350, 78], ['B', 410, 34], ['C', 468, 78], ['D', 448, 150], ['E', 372, 150],
];

figures['communication-networks'] = {
  title: 'Three patterns of group communication',
  description: 'The vertical chain links A to B, B to C, C to D, and D to E. In the wheel, A is the hub and connects to B, C, D, and E. In the all-channel network every pair is connected.',
  size: [500, 219],
  nodes: communicationNodes.map(([label, x, y]) => [label, x, y, '', 30]),
  compact: true,
  edges: [
    ['M75 27V163', 'line'], ['M250 30V160 M191 95H309', 'line'],
    ['M350 78L410 34L468 78L448 150H372L350 78H468L372 150L410 34L448 150L350 78 M468 78L448 150 M410 34L372 150', 'line'],
  ],
  marks: [[75, 203, 'Vertical chain'], [250, 203, 'Wheel'], [410, 203, 'All-channel']],
};

figures['chart-types'] = {
  title: 'Four ways to visualize data',
  description: 'A line chart shows several series across time, a pie chart separates a whole into slices, a histogram shows adjacent frequency bins, and a radar chart compares values along several axes.',
  size: [480, 270],
  charts: `
    <g transform="translate(18 10)">
      <path class="graph-grid" d="M0 14H195M0 36H195M0 58H195M0 80H195M0 102H195"/>
      <path class="graph-series" d="M0 81L39 61 78 76 117 35 156 21 195 59"/>
      <path class="graph-series alt" d="M0 94L39 82 78 49 117 62 156 46 195 30"/>
    </g>
    <g transform="translate(358 60)">
      <circle r="49" fill="var(--bito-lavender)" stroke="var(--bito-purple-edge)" stroke-width="2"/>
      <path d="M0 0V-49A49 49 0 0 1 43 24Z" fill="var(--bito-purple)"/>
      <path d="M0 0L43 24A49 49 0 0 1-39 29Z" fill="var(--bito-success-border)"/>
      <path d="M0 0L-39 29A49 49 0 0 1-43-24Z" fill="#ffc663"/>
    </g>
    <g transform="translate(20 146)">
      <path class="graph-grid" d="M0 10H195M0 32H195M0 54H195M0 76H195M0 98H195"/>
      <path d="M3 98V88H20V78H37V63H54V42H71V23H88V11H105V24H122V39H139V56H156V70H173V86H190V98Z" fill="var(--bito-purple)" opacity=".75"/>
      <path d="M20 78V98 M37 63V98 M54 42V98 M71 23V98 M88 11V98 M105 24V98 M122 39V98 M139 56V98 M156 70V98 M173 86V98" stroke="var(--bito-white)" opacity=".7"/>
    </g>
    <g transform="translate(358 195)">
      <path class="graph-grid" d="M0-49L47-15 29 41H-29L-47-15ZM0-34L33-11 20 29H-20L-33-11ZM0-17L16-5 10 14H-10L-16-5ZM0 0V-49M0 0L47-15M0 0L29 41M0 0L-29 41M0 0L-47-15"/>
      <path class="graph-series graph-polygon" d="M0-41L39-12 14 21-22 32-19-7Z"/>
    </g>`,
  marks: [[115, 128, 'A · Line'], [358, 128, 'B · Pie'], [115, 263, 'C · Histogram'], [358, 263, 'D · Radar']],
};

export function renderFigure(id) {
  const { title, description, size: [width, height], nodes = [], edges = [], marks = [], triangle, compact, charts = '' } = figures[id];
  const needsSpace = id === 'hotel-erd' || id === 'student-specialization' || id === 'vending-classes' || id === 'hotel-flow';
  const arrow = id + '-arrow';
  const start = id + '-start';
  return `
    <figure class="practice-figure"${needsSpace ? ' data-wide' : ''}>
      <figcaption>${escapeHtml(title)}</figcaption>
      ${needsSpace ? '<p class="diagram-scroll-note">Scroll to see all labels.</p>' : ''}
      <div class="practice-diagram" tabindex="0" role="group" aria-label="${escapeHtml(title)} graphic">
        <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(description)}">
          <defs>
            <marker id="${arrow}" viewBox="0 0 9 10" refX="8" refY="5" markerWidth="6" markerHeight="7" orient="auto">
              <path d="M0 0L9 5 0 10Z" class="graph-arrow"/>
            </marker>
            <marker id="${start}" viewBox="0 0 9 10" refX="1" refY="5" markerWidth="6" markerHeight="7" orient="auto">
              <path d="M9 0L0 5 9 10Z" class="graph-arrow"/>
            </marker>
          </defs>
          ${charts}
          ${edges.map(([path, direction]) => `<path class="graph-edge" d="${path}"${direction === 'line' ? '' : ` marker-end="url(#${arrow})"`}${direction === 'pair' ? ` marker-start="url(#${start})"` : ''}/>`).join('')}
          ${triangle ? `<polygon points="${triangle}" class="graph-triangle"/>` : ''}
          ${nodes.map(([label, x, y, detail, boxWidth = 150], index) => {
            const boxHeight = compact ? 28 : detail ? 53 : 43;
            return `<g transform="translate(${x - boxWidth / 2} ${y - boxHeight / 2})">
              <rect class="graph-node-edge" y="4" width="${boxWidth}" height="${boxHeight}" rx="12"/>
              <rect class="graph-node" data-tone="${index % 3}" width="${boxWidth}" height="${boxHeight}" rx="12"/>
              <text x="${boxWidth / 2}" y="${detail ? 20 : boxHeight / 2}" dominant-baseline="central">${escapeHtml(label)}</text>
              ${detail ? `<text class="graph-detail" x="${boxWidth / 2}" y="42">${escapeHtml(detail)}</text>` : ''}
            </g>`;
          }).join('')}
          ${marks.map(([x, y, label]) => `<text x="${x}" y="${y}" class="graph-mark">${escapeHtml(label)}</text>`).join('')}
        </svg>
      </div>
    </figure>`;
}
