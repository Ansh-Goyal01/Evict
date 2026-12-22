import bcrypt from 'bcryptjs';

export const setPin = (pin) => bcrypt.hashSync(pin, 8);
export const checkPin = (pin, hash) => bcrypt.compareSync(pin, hash);
