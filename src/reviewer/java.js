import { compileFromSource } from 'java-slang/dist/compiler/index.js';

const intOps = {
  0x60: (a, b) => a + b,
  0x64: (a, b) => a - b,
  0x68: (a, b) => Math.imul(a, b),
  0x6c: (a, b) => divide(a, b),
  0x70: (a, b) => a - divide(a, b) * b,
  0x7e: (a, b) => a & b,
  0x80: (a, b) => a | b,
  0x82: (a, b) => a ^ b,
};
const comparisons = [
  (a, b) => a === b, (a, b) => a !== b, (a, b) => a < b,
  (a, b) => a >= b, (a, b) => a > b, (a, b) => a <= b,
];
const consoleOut = Symbol('System.out');

function divide(a, b) {
  if (b === 0) throw new Error('ArithmeticException: division by zero.');
  return Math.trunc(a / b);
}

function requireIndex(array, index) {
  if (!array || !Number.isInteger(index) || index < 0 || index >= array.length) {
    throw new Error('ArrayIndexOutOfBoundsException: ' + index);
  }
}

export function runJava(source, write) {
  let compiled;
  try {
    compiled = compileFromSource(source);
  } catch (error) {
    throw new Error(error?.explain?.() ?? error?.message ?? 'The Java source could not be compiled.');
  }
  const entry = (index) => compiled.constantPool[index - 1];
  const value = (index) => entry(index)?.value;
  function reference(index) {
    const ref = entry(index);
    const signature = entry(ref.nameAndTypeIndex);
    return [value(entry(ref.classIndex).nameIndex), value(signature.nameIndex), value(signature.descriptorIndex)];
  }

  const main = compiled.methods.find((method) => (method.accessFlags & 8) !== 0
    && value(method.nameIndex) === 'main' && value(method.descriptorIndex) === '([Ljava/lang/String;)V');
  const body = main?.attributes.find((attribute) => value(attribute.attributeNameIndex) === 'Code');
  if (!body) throw new Error('Add static void main(String[] args) to run this program.');

  const { code } = body;
  const locals = Array(body.maxLocals).fill(0);
  locals[0] = [];
  const stack = [];
  let pc = 0;
  const byte = () => code.getUint8(pc++);
  const signed = () => code.getInt8(pc++);
  const word = () => { const operand = code.getUint16(pc); pc += 2; return operand; };
  const offset = () => { const operand = code.getInt16(pc); pc += 2; return operand; };

  // Execute compiler-produced bytecode for the console exercises, with no JVM host calls beyond printing.
  for (let step = 0; step < 50000 && pc < code.byteLength; step += 1) {
    const start = pc;
    const op = byte();
    if (op >= 0x02 && op <= 0x08) { stack.push(op - 3); continue; }
    if (op >= 0x1a && op <= 0x1d) { stack.push(locals[op - 0x1a]); continue; }
    if (op >= 0x2a && op <= 0x2d) { stack.push(locals[op - 0x2a]); continue; }
    if (op >= 0x3b && op <= 0x3e) { locals[op - 0x3b] = stack.pop(); continue; }
    if (op >= 0x4b && op <= 0x4e) { locals[op - 0x4b] = stack.pop(); continue; }
    if (intOps[op]) { const b = stack.pop(); stack.push(intOps[op](stack.pop(), b) | 0); continue; }
    if (op >= 0x99 && op <= 0xa4) {
      const distance = offset();
      const right = op >= 0x9f ? stack.pop() : 0;
      if (comparisons[op >= 0x9f ? op - 0x9f : op - 0x99](stack.pop(), right)) pc = start + distance;
      continue;
    }
    switch (op) {
      case 0x00: break;
      case 0x01: stack.push(null); break;
      case 0x10: stack.push(signed()); break;
      case 0x11: stack.push(offset()); break;
      case 0x12:
      case 0x13: {
        const constant = entry(op === 0x12 ? byte() : word());
        stack.push(constant.tag === 8 ? value(constant.stringIndex) : constant.value);
        break;
      }
      case 0x15:
      case 0x19: stack.push(locals[byte()]); break;
      case 0x36:
      case 0x3a: locals[byte()] = stack.pop(); break;
      case 0x57: stack.pop(); break;
      case 0x59: stack.push(stack.at(-1)); break;
      case 0x74: stack.push(-stack.pop() | 0); break;
      case 0x84: { const index = byte(); locals[index] = (locals[index] + signed()) | 0; break; }
      case 0xa7: pc = start + offset(); break;
      case 0xb1: return;
      case 0xb2: {
        const [owner, member] = reference(word());
        if (owner !== 'java/lang/System' || member !== 'out') throw new Error('The lab supports System.out as its console.');
        stack.push(consoleOut);
        break;
      }
      case 0xb6: {
        const [owner, member, signature] = reference(word());
        if (owner !== 'java/io/PrintStream' || !['print', 'println'].includes(member)
          || !/^\((?:I|Z|C|Ljava\/lang\/String;)?\)V$/.test(signature)) {
          throw new Error('Print an integer, boolean, character, or string in this lab.');
        }
        let argument = signature === '()V' ? '' : stack.pop();
        if (stack.pop() !== consoleOut) throw new Error('Use System.out to print.');
        if (signature === '(Z)V') argument = Boolean(argument);
        if (signature === '(C)V') argument = String.fromCharCode(argument);
        write(String(argument) + (member === 'println' ? '\n' : ''));
        break;
      }
      case 0xbc: {
        if (byte() !== 10) throw new Error('This lab supports int arrays.');
        const size = stack.pop();
        if (size < 0 || size > 32768) throw new Error('Choose a smaller nonnegative array size.');
        stack.push(new Int32Array(size));
        break;
      }
      case 0xbe: {
        const array = stack.pop();
        if (!array) throw new Error('NullPointerException: array is null.');
        stack.push(array.length);
        break;
      }
      case 0x2e: {
        const index = stack.pop(), array = stack.pop();
        requireIndex(array, index);
        stack.push(array[index]);
        break;
      }
      case 0x4f: {
        const item = stack.pop(), index = stack.pop(), array = stack.pop();
        requireIndex(array, index);
        array[index] = item;
        break;
      }
      default: throw new Error('This Java lab supports integer arithmetic, conditions, loops, int arrays, and console output.');
    }
  }
  throw new Error('The program exceeded the lab’s step limit.');
}
