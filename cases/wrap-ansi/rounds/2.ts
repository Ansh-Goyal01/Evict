/** Wrap text at 48 columns, on word boundaries, trimming each row. */
export default function wrap(text: string): string {
  return text.normalize().replace(/\r\n/g, '\n').split('\n').map((line) => {
    if (line.trim() === '') return '';
    const rows: string[] = [''];
    for (const word of line.split(' ')) {
      let row = (rows[rows.length - 1] = rows[rows.length - 1].trimStart());
      if (row.length >= 48) { rows.push(''); row = ''; }
      if (row.length > 0) row = rows[rows.length - 1] += ' ';
      if (row.length + word.length > 48 && row.length > 0 && word.length > 0) rows.push('');
      rows[rows.length - 1] += word;
    }
    return rows.map((r) => r.trimEnd()).join('\n');
  }).join('\n');
}
