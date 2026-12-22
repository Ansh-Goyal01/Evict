import ms from 'ms';

/** "30d" -> due date in milliseconds */
export const dueAt = (issuedAt, terms) => issuedAt + ms(terms);

/** 172800000 -> "2 days" */
export const describeDelay = (delay) => ms(delay, { long: true });
