import { question } from './question.js';

export const criticalThinkingQuizzes = [
  {
    id: 'grades-and-methods',
    title: 'Grades & methods',
    topic: 'Weighted averages, decisions, and return values',
    questions: [
      question('40', 'Weighted averages', 'Which expressions calculate a student’s General Weighted Average in Java?', [
        'Add grade to weighted, add 1 to totalUnits, then return (double) weighted / totalUnits.',
        'Add units × grade to weighted, add units to totalUnits, then return (double) weighted / totalUnits.',
        'Add units × grade to weighted, add units to totalUnits, then return (double) (weighted / totalUnits).',
        'Add units × grade to weighted, add grade to totalUnits, then return (double) weighted / totalUnits.',
      ], 1, 'Multiply each grade by its units and divide the sum by the total units. Cast weighted before dividing to keep the fractional part. Return 0.0 when there are no valid units.', {
        scenario: 'Ignore subjects with zero or negative units. The two running totals, weighted and totalUnits, are integers.',
        flashPrompt: 'How do you accumulate a weighted average in Java and keep the fractional part?',
        solutionCode: { title: 'Java solution', text: 'if (units > 0) {\n  weighted += units * grade;\n  totalUnits += units;\n}\n// After the loop\nreturn totalUnits == 0 ? 0.0 : (double) weighted / totalUnits;' },
      }),
      question('41', 'Conditional statements', 'A grade of 75 or higher passes. Which Java condition implements that rule?', [
        'grade < 75', 'grade == 75', 'grade >= 75', 'grade > 100',
      ], 2, 'The condition grade >= 75 accepts both 75 and all higher values. Try 74, 75, and 76 to distinguish the operators.'),
      question('43', 'Method return values', 'Which statement completes a Java method declared as int calculateSum(int a, int b)?', [
        'System.out.println(a + b);', 'return a + b;', 'return a * b;', 'int sum = a + b;',
      ], 1, 'The return statement passes the sum to the caller. Printing the sum or assigning it to a local variable leaves the method without a return value.'),
    ],
  },
  {
    id: 'arrays-and-list-reasoning',
    title: 'Arrays & list reasoning',
    topic: 'Collections, indexing, and tracing loops',
    questions: [
      question('42', 'ArrayList operations', 'Which statement appends a name to a Java ArrayList<String> named students?', [
        'students.insert("John Doe");', 'students.append("John Doe");', 'students.add("John Doe");', 'students.push("John Doe");',
      ], 2, 'Use add(value) to append to an ArrayList. The overloaded add(index, value) inserts at a position.'),
      question('44', 'Array indexing', 'If grades is {85, 90, 88, 95, 92}, which index retrieves the third grade?', [
        '1', '2', '3', '4',
      ], 1, 'Java array indexing starts at 0. The third grade is grades[2], which equals 88.'),
      question('45', 'Tracing a maximum', 'Which condition updates highest only when the current number is larger?', [
        'numbers[i] < highest', 'numbers[i] == highest', 'i > highest', 'numbers[i] > highest',
      ], 3, 'Compare the current value with the highest seen so far. Starting from the first value, the maximum for this array changes from 12 to 25, then to 30.', {
        code: { title: 'Java loop', text: 'int[] numbers = {12, 25, 8, 30, 15};\nint highest = numbers[0];\nfor (int i = 1; i < numbers.length; i++) {\n  if (/* condition */) highest = numbers[i];\n}' },
      }),
    ],
  },
];
