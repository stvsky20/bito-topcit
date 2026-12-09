export function createLabRun({ language, seed }, source) {
  const worker = new Worker(new URL('./lab-worker.js', import.meta.url), { type: 'module' });
  let cancel;
  const result = new Promise((resolve, reject) => {
    function finish(callback, value) {
      clearTimeout(timeout);
      worker.terminate();
      callback(value);
    }
    const timeout = setTimeout(() => finish(resolve, { error: 'The run timed out. Check the loop and try again.' }), 15000);
    cancel = () => finish(reject, new DOMException('Run stopped.', 'AbortError'));
    worker.addEventListener('message', ({ data }) => finish(resolve, data), { once: true });
    worker.addEventListener('error', () => finish(reject, new Error('The runtime could not load. Try again.')), { once: true });
    worker.postMessage({ language, seed, source });
  });
  return { result, cancel };
}

export function matchesLabOutput(lab, result) {
  if (result.error) return false;
  return Array.isArray(lab.expected)
    ? JSON.stringify(result.results?.at(-1)?.rows) === JSON.stringify(lab.expected)
    : result.output?.trim().replaceAll('\r\n', '\n') === lab.expected;
}
