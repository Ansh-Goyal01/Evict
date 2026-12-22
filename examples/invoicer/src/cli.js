import { Command } from 'commander';
import { describeDelay, dueAt } from './terms.js';
import { fileNameFor } from './files.js';
import { note } from './print.js';

const program = new Command('invoicer');
program.command('new <client>').option('-t, --terms <terms>', 'payment terms', '30d').option('-n, --note <note>', 'note', 'Thank you for your business.')
  .action((client, o) => {
    const issued = Date.now(), due = dueAt(issued, o.terms);
    console.log(`File   ${fileNameFor(client)}\nDue    ${new Date(due).toISOString().slice(0, 10)} (${describeDelay(due - issued)})\n\n${note(o.note)}`);
  });
program.parse();
