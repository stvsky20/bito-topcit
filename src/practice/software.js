import { question } from './question.js';

const javaUpdate = `class Example1 {
    public static void main(String args[]) // A
        int arrNum = {1, 2, 3, 4, 5, 6}; // B
        for (int nIndex[] = 0:
             nIndex < arrNum.length: nIndex++) { // C
            arrNum *= 10; // D
            System.out.println(arrNum[nIndex]);
        }
    }
}`;

const javaSum = `public class ArraySum {
    public static void main(String[] args) {
        int[] numbers = {10, 15, 20, 25, 30}; // A
        int total = 0.0; // B
        for (int i = 0; i <= numbers.length; i++) { // C
            if (numbers(i) % 2 = 0) { // D
                total += numbers[i];
            }
        }
        System.out.println("Total: " + total);
    }
}`;

const seatContext = 'Each student in a circle stores their left and right neighbors in llink and rlink.';
const vendingContext = 'A vending machine sells named, priced items using only prepaid smart cards. Customers buy items, maintenance staff restock the machine, and administrators configure it.';

export const softwareQuizzes = [
  {
    id: 'java-and-data-structures',
    title: 'Java & data structures',
    topic: 'Code reading',
    questions: [
      question('1', 'Java arrays', 'Which marked line is error-free as written?', [
        'Line A', 'Line B', 'Line C', 'Line D', 'None of the marked lines',
      ], 4, 'A needs an opening brace. B needs an array type such as int[]. C needs a scalar counter and semicolon separators. D must assign a value to an indexed element such as arrNum[nIndex].', {
        scenario: 'The code is meant to set every element of an array to 10.',
        code: { title: 'Java example', text: javaUpdate },
      }),
      question('4.1', 'Circular linked lists', 'After the student in seat x leaves, which updates repair both directions of the circle?', [
        'x.llink.rlink = x.rlink and x.rlink.llink = x.llink',
        'x.llink.llink = x.rlink and x.rlink.rlink = x.llink',
        'Update x’s own links and leave the neighbors alone',
        'Only set x.llink.rlink = x.rlink',
      ], 0, 'Point the left neighbor’s right link at the right neighbor. Point the right neighbor’s left link back to the left neighbor, then discard x with returnNode(x).', {
        scenario: seatContext,
        figure: 'camp-circle',
        solutionCode: { title: 'Deletion pseudocode', text: 'left = x.llink\nright = x.rlink\nleft.rlink = right\nright.llink = left\nreturnNode(x)' },
      }),
      question('4.2', 'Circular linked lists', 'How do you insert a late student immediately to the right of position?', [
        'Set only newNode.rlink and leave both neighbors unchanged',
        'Insert the node before position and change the seat numbers',
        'Save the old right neighbor, link the new node to both neighbors, then point both neighbors back to it',
        'Replace the old right neighbor and discard their record',
      ], 2, 'Save the original right neighbor before changing the links. The new node sits between position and that neighbor, with four pointers updated in total.', {
        scenario: seatContext,
        figure: 'camp-circle',
        solutionCode: { title: 'Insertion pseudocode', text: 'left = findNode(position)\nright = left.rlink\nnewNode = getNode()\nnewNode.data = name\nnewNode.llink = left\nnewNode.rlink = right\nleft.rlink = newNode\nright.llink = newNode' },
      }),
      question('5', 'Java syntax and bounds', 'Which marked line needs no change for the program to compile and sum the even values safely?', [
        'Line A', 'Line B', 'Line C', 'Line D',
      ], 0, 'A correctly initializes an int array. B assigns a double to an int. C compiles but must use i < numbers.length to avoid reading past the array. D needs numbers[i] and ==.', {
        code: { title: 'Java example', text: javaSum },
      }),
      question('8.1', 'Stack operations', 'How do you push a new pallet onto a singly linked stack?', [
        'Point top at the new node, then set its next link to top',
        'Point the new node’s next link at the current top, then update top',
        'Make the new pallet the bottom node',
        'Leave top unchanged and set the new node’s next link to null',
      ], 1, 'Set the new pallet’s ID and weight. Link its next pointer to the current top, then move top to the new node. An empty stack works the same way because the old top is null.', {
        scenario: 'Each pallet stores palletId, weight, and next. The most recently added pallet is at the top.',
        solutionCode: { title: 'Push pseudocode', text: 'p = getNode()\np.palletId = palletId\np.weight = weight\np.next = top\ntop = p' },
      }),
    ],
  },
  {
    id: 'ux-and-software-lifecycle',
    title: 'UX & software lifecycle',
    topic: 'Design and delivery',
    questions: [
      question('2', 'UX requirements', 'Which UX terms match A, B, and C in order?', [
        'Effect, Value, Usability',
        'Usability, Findability, Reliability',
        'Value, Usability, Effect',
        'Value, Accessibility, Findability',
      ], 2, 'A is Value, the satisfaction or benefit users receive. B is Usability, how efficiently they can use the product. C is Effect, whether they achieve their intended goal.', {
        scenario: 'A describes user satisfaction. B covers efficient use. C asks whether users can accomplish their intended task.',
      }),
      question('6', 'UX principles', 'Which UX qualities match A, B, and C in order?', [
        'Accessibility, Findability, Reliability',
        'Findability, Reliability, Accessibility',
        'Usability, Value, Effect',
        'Reliability, Accessibility, Findability',
      ], 0, 'Accessibility makes the interface usable by people with diverse abilities. Findability helps users locate content. Reliability means the system performs consistently.', {
        scenario: 'A supports users with disabilities. B helps users locate features. C covers consistent operation without crashes.',
      }),
      question('9', 'SDLC phases', 'Which phases match A, B, and C in order?', [
        'Deployment, Implementation, Feasibility',
        'Requirements Analysis, System Design, Maintenance',
        'System Design, Requirements Analysis, Deployment',
        'Feasibility, Implementation, System Design',
      ], 1, 'Requirements analysis captures stakeholder needs. System design specifies how the software will meet them. Maintenance keeps the live system stable and up to date.', {
        scenario: 'A gathers specifications, B turns them into a technical blueprint, and C handles fixes and updates after release.',
      }),
    ],
  },
  {
    id: 'uml-and-use-cases',
    title: 'UML & use cases',
    topic: 'Object modeling',
    questions: [
      question('3.1', 'UML multiplicity', 'What does the association between Person and Beverage allow?', [
        'A person has exactly one beverage, and a beverage can have many people',
        'Each person and beverage has exactly one counterpart',
        'A person can have zero or more beverages, and each beverage is associated with one person',
        'Every person and beverage must have multiple counterparts',
      ], 2, 'The asterisk at the Beverage end allows zero or more beverages per person. The 1 at the Person end means each beverage in this association has exactly one person.', {
        figure: 'beverages',
      }),
      question('3.2', 'UML generalization', 'How are Beverage, Tea, and Coffee related?', [
        'Beverage is a subclass of Tea and Coffee',
        'Tea and Coffee inherit from Beverage',
        'Tea and Coffee are two attributes of Beverage',
        'Tea inherits from Coffee, which contains Beverage',
      ], 1, 'The hollow triangle points to the superclass, Beverage. Tea and Coffee are subclasses that can inherit Beverage members such as its water attribute and addWater operation.', {
        figure: 'beverages',
      }),
      question('7.1', 'Vending machine class model', 'Which class design matches the vending machine requirements?', [
        'Item manages payments and restocking. The machine stores only item prices.',
        'The smart card reader defines prices and keeps all stock quantities.',
        'Customer is a subtype of Item, and the machine accepts cash.',
        'VendingMachine manages stock and sales, each Item has name, price, and quantity, and one reader handles smart cards.',
      ], 3, 'The machine manages sales, restocking, setup, and monitoring. Each item stores its name, price, and quantity. A single smart card reader validates cards and reads and updates balances.', {
        scenario: vendingContext,
        solutionFigure: 'vending-classes',
      }),
      question('7.2', 'Vending machine use cases', 'Which use cases belong to each actor?', [
        'Customer buys, maintenance checks and restocks, administrator configures items and prices',
        'Customer configures prices, maintenance buys, administrator restocks',
        'Customer restocks, maintenance configures prices, administrator buys',
        'Customer buys with cash, maintenance issues invoices, administrator restocks',
      ], 0, 'The customer initiates Buy, which includes choosing, paying for, and receiving an item. Maintenance checks and replenishes stock. The administrator sets up products and their prices.', {
        scenario: vendingContext,
        solutionFigure: 'vending-roles',
      }),
    ],
  },
];
