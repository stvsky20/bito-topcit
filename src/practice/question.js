export function question(number, topic, prompt, choices, correct, answer, material = {}) {
  return { id: 'prepared-' + number, topic, prompt, choices, correct, answer, ...material };
}
