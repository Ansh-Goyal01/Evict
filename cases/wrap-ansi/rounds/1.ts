/** Wrap text at 48 columns, on word boundaries. */
export default function wrap(text: string): string {
  return text.split('\n').map((line) => {
    const rows: string[] = [''];
    for (const word of line.split(' ')) {
      const row = rows[rows.length - 1];
      if (row === '') rows[rows.length - 1] = word;
      else if (row.length + 1 + word.length <= 48) rows[rows.length - 1] = `${row} ${word}`;
      else rows.push(word);
    }
    return rows.join('\n');
  }).join('\n');
}
