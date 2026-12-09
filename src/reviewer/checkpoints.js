export const labs = {
  'grading-boundary': {
    language: 'java',
    title: 'Test the exact passing grade',
    task: 'Fix the passing condition so the checkpoint prints **Failed**, **Passed**, and **Passed**, one per line.',
    note: 'Java learning runtime. The loop checks grades 74, 75, and 76.',
    code: `class Main {
  public static void main(String[] args) {
    for (int grade = 74; grade <= 76; grade++) {
      if (grade > 75) {
        System.out.println("Passed");
      } else {
        System.out.println("Failed");
      }
    }
  }
}`,
    expected: 'Failed\nPassed\nPassed',
  },
  java: {
    language: 'java',
    title: 'Fix a Java loop',
    task: 'Sum 1 through 4. Run the example, then change the loop condition so 5 is excluded. The expected output is `10`.',
    note: 'Java learning runtime. Use one Main class and System.out.println for output.',
    code: `class Main {
  public static void main(String[] args) {
    int total = 0;
    for (int i = 1; i <= 5; i++) {
      total = total + i;
    }
    System.out.println(total);
  }
}`,
    expected: '10',
  },
  sql: {
    language: 'sql',
    title: 'Keep the student with no booking',
    task: 'Change the join so all three students appear. Sam has no booking, so the booking result for Sam should be `NULL`.',
    note: 'SQLite. A fresh students and bookings dataset is loaded each run.',
    code: `SELECT s.name, b.room
FROM students AS s
INNER JOIN bookings AS b ON b.student_id = s.id
ORDER BY s.id;`,
    expected: [['Alex', 'Lab A'], ['Mo', 'Lab B'], ['Sam', null]],
    seed: `CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT);
INSERT INTO students VALUES (1, 'Alex'), (2, 'Mo'), (3, 'Sam');
CREATE TABLE bookings (student_id INTEGER, room TEXT);
INSERT INTO bookings VALUES (1, 'Lab A'), (2, 'Lab B');`,
  },
  python: {
    language: 'python',
    title: 'Convert the read timeout',
    task: 'A socket API takes milliseconds. Use the program to convert 60 seconds and print `60000`.',
    note: 'Python 3 basics. Run a small console program.',
    code: 'seconds = 60\n# Convert seconds to milliseconds before printing.\nprint(seconds)',
    expected: '60000',
  },
  metrics: {
    language: 'python',
    title: 'Calculate the project indices',
    task: 'Fill in the CPI and SPI formulas. For the sample values, print `0.64` and `0.80` on separate lines.',
    note: 'Python 3 basics. Change the sample values to test a different project.',
    code: 'ev, ac, pv = 80, 125, 100\ncpi = 0\nspi = 0\nprint("%.2f" % cpi)\nprint("%.2f" % spi)',
    expected: '0.64\n0.80',
  },
};

export const boards = {
  software: {
    title: 'Build the campus equipment UML',
    prompt: 'Place the three types in the generalization diagram. The hollow arrow points to the shared type.',
    tiles: [
      { id: 'laptop', label: 'Laptop', note: '+ batteryLevel()' },
      { id: 'equipment', label: 'Equipment', note: '+ assetTag' },
      { id: 'camera', label: 'Camera', note: '+ capture()' },
    ],
    slots: [
      { id: 'parent', label: 'Shared superclass', answer: 'equipment' },
      { id: 'first', label: 'Subclass · takes pictures', answer: 'camera' },
      { id: 'second', label: 'Subclass · portable computer', answer: 'laptop' },
    ],
    explanation: 'Equipment owns the shared identity. Camera and Laptop each specialize it.',
  },
  hotel: {
    title: 'Build the hotel class model',
    prompt: 'Place the three UML classes in the booking flow. The links show how one state leads to the next.',
    tiles: [
      { id: 'bill', label: 'Billing', note: '+ totalAmount' },
      { id: 'reservation', label: 'Reservation', note: '+ roomType' },
      { id: 'check-in', label: 'Registration', note: '+ roomId' },
    ],
    slots: [
      { id: 'original', label: 'Promises a room type', answer: 'reservation' },
      { id: 'arrival', label: 'Assigns a physical room', answer: 'check-in' },
      { id: 'charge', label: 'Records the amount owed', answer: 'bill' },
    ],
    explanation: 'A reservation can lead to a registration at check-in, and a registration can be billed for the stay.',
  },
};
