export const escapeHtml = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

export function renderTable(table, showMatches) {
  const columns = table.columns.map((column) => `
    <th scope="col"${column === 'student_id' ? ' class="join-key"' : ''}><code>${escapeHtml(column)}</code></th>`).join('');
  const rows = table.rows.map((row, index) => {
    const unmatched = showMatches && table.unmatchedRow === index;
    const cells = row.map((value, column) => `
      <td${table.columns[column] === 'student_id' ? ' class="join-key"' : ''}>
        ${value === null ? '<code class="sql-null">NULL</code>' : escapeHtml(value)}
      </td>`).join('');
    return `<tr${unmatched ? ' class="unmatched-row"' : ''}>${cells}</tr>`;
  }).join('');

  return `
    <table class="lesson-table">
      <caption>${escapeHtml(table.name)}${table.role ? ` <span>${escapeHtml(table.role)}</span>` : ''}</caption>
      <thead><tr>${columns}</tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

export function renderJoinExample(example, { showResult = false } = {}) {
  return `
    <div class="join-example">
      <div class="join-tables">${example.sources.map((table) => renderTable(table, showResult)).join('')}</div>
      ${showResult
        ? renderTable(example.result, true)
        : `<div class="query-block"><p>SQL query</p><pre><code>${escapeHtml(example.sql)}</code></pre></div>`}
    </div>`;
}
