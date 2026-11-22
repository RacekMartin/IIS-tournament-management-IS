// Date and time formatting functions used by tournament creation form

// Inserts preceeding zeros before single number time values
// <input type="datetime-local"> reuires such format
function timeFormatPad(number: number): string {
  return String(number).padStart(2, "0");
}

// Builds string representing local time
export function toDateTimeLocal(date: Date): string {
  return (
    date.getFullYear() + "-" + timeFormatPad(date.getMonth() + 1) + "-" + timeFormatPad(date.getDate()) +
    "T" + timeFormatPad(date.getHours()) + ":" + timeFormatPad(date.getMinutes())
  );
}

// Rounds up the current time to the next whole hour and
// returns datetime-local format string
export function getDefaultStartAt(): string {
  const date = new Date();
  date.setHours(date.getHours() + 1, 0, 0, 0);
  return toDateTimeLocal(date);
}
