/** What an agent has changed in a file. */
export const BEFORE = `export const rent = {
  deposit: 1,
  currency: "EUR",
  from: "1 March",
};`;

export const AFTER = `export const rent = {
  deposit: 2,
  includes: ["water"],
  currency: "EUR",
  from: "15 March",
};`;
