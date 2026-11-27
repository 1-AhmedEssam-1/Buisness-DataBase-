function invalid(message) {
  const error = new Error(message);
  error.status = 400;
  throw error;
}
function integer(value, optional = false) {
  if (optional && (value === '' || value == null)) return null;
  if (!/^\d+$/.test(String(value))) invalid('Choose a valid record.');
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1 || number > 2147483647) invalid('Invalid record number.');
  return number;
}
function text(value, maximum, optional = false) {
  if (optional && (value == null || value === '')) return null;
  if (typeof value !== 'string' || !value.trim() || value.length > maximum) invalid(`Enter text of up to ${maximum} characters.`);
  return value.trim();
}
function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) invalid('Enter a valid date.');
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== value) invalid('Enter a valid date.');
  return value;
}
function money(value) {
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(String(value))) invalid('Enter a non-negative amount with at most two decimal places.');
  return String(value);
}
function choice(value, choices) {
  if (!choices.includes(value)) invalid('Choose a valid option.');
  return value;
}
module.exports = { invalid, integer, text, date, money, choice };
