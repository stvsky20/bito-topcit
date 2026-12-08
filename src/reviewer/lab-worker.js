import sqlWasm from 'sql.js/dist/sql-wasm-browser.wasm?url';

const OUTPUT_LIMIT = 8000;

async function runSql(source, seed) {
  const { default: initSql } = await import('sql.js');
  const sqlite = await initSql({ locateFile: () => sqlWasm });
  const db = new sqlite.Database();
  try {
    db.run('PRAGMA hard_heap_limit=16777216;');
    db.run(seed);
    const results = [];
    for (const statement of db.iterateStatements(source)) {
      const columns = statement.getColumnNames();
      if (!columns.length) { statement.step(); continue; }
      const rows = [];
      let truncated = false;
      while (statement.step()) {
        if (rows.length >= 50) { truncated = true; break; }
        rows.push(statement.get().map((value) => value instanceof Uint8Array ? 'BLOB' :
          typeof value === 'string' ? value.slice(0, 160) : value));
      }
      results.push({ columns: columns.map((name) => name.slice(0, 80)), rows, truncated });
      if (results.length === 5) break;
    }
    return results;
  } finally {
    db.close();
  }
}

async function runPython(source, write) {
  const { default: Sk } = await import('skulpt');
  Sk.configure({
    __future__: Sk.python3,
    output: write,
    execLimit: 1800,
    read(path) {
      if (!/^src\/(?:builtin|lib)\/(?:sys|math|statistics|random|time)\.(?:js|py)$/.test(path)
        || !Object.hasOwn(Sk.builtinFiles.files, path)) throw new Error('Module unavailable in this lab: ' + path);
      return Sk.builtinFiles.files[path];
    },
    inputfun: () => { throw new Error('Use a variable for input in this lab.'); },
  });
  await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('bito', false, source, true));
}

self.addEventListener('message', async ({ data }) => {
  const { language, source, seed } = data;
  let output = '';
  const write = (part) => {
    if (output.length + part.length > OUTPUT_LIMIT) throw new Error('The program exceeded the output limit.');
    output += part;
  };
  try {
    if (typeof source !== 'string' || source.length > OUTPUT_LIMIT) throw new Error('Use a program under 8,000 characters.');
    if (language === 'sql') {
      self.postMessage({ results: await runSql(source, seed) });
      return;
    }
    if (language === 'python') await runPython(source, write);
    else if (language === 'java') {
      const { runJava } = await import('./java.js');
      runJava(source, write);
    } else throw new Error('This language is unavailable.');
    self.postMessage({ output });
  } catch (error) {
    self.postMessage({ error: String(error?.explain?.() ?? error?.message ?? error).slice(0, 600) });
  }
}, { once: true });
