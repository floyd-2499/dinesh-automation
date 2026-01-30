/**
 * Splits raw Excel rows into customer sets based on rows containing
 * "Customer Number and Name" in a single cell
 * @param {string[][]} rows - raw Excel rows
 * @returns {Array<{rows: string[][]}>} - array of customer sets
 */
export const splitCustomerSets = (rows) => {
  if (!rows?.length) return [];

  // Remove fully empty rows
  const nonEmptyRows = rows.filter((row) =>
    row.some((cell) => cell && cell.trim() !== "")
  );

  // Helper: detect start row
  const isCustomerStartRow = (row) =>
    row.some(
      (cell) =>
        typeof cell === "string" &&
        cell.trim().toLowerCase() === "customer number and name"
    );

  const sets = [];
  let currentSet = { rows: [] }; // start with initial empty set

  nonEmptyRows.forEach((row) => {
    if (isCustomerStartRow(row)) {
      // New set starts
      if (currentSet.rows.length) {
        sets.push(currentSet);
      }
      currentSet = { rows: [row] }; // start new set
    } else {
      currentSet.rows.push(row);
    }
  });

  // push last set
  if (currentSet.rows.length) sets.push(currentSet);

  return sets;
};
