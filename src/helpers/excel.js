import * as XLSX from "xlsx";

/**
 * Converts Excel file to array of rows (each row is array of strings)
 * @param {File} file - Excel file (.xlsx)
 * @returns {Promise<string[][]>}
 */
export const excelToRowStrings = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: "array" });

        const sheet = workbook.Sheets[workbook.SheetNames[0]];

        // raw rows, no headers, no conversion
        const rows = XLSX.utils.sheet_to_json(sheet, {
          header: 1,   // array of arrays
          raw: false,  // everything as string
          defval: "",  // empty cells = ""
        });

        // Ensure everything is string
        const stringRows = rows.map((row) =>
          row.map((cell) => String(cell).trim())
        );

        resolve(stringRows);
      } catch (err) {
        reject(err);
      }
    };

    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
};


/**
 * Converts JSON to Excel and downloads it
 * @param {Object[]} jsonData - Properly formatted JSON
 * @param {string} fileName - Output Excel file name
 */
export const jsonToExcel = (jsonData, fileName = "output.xlsx") => {
  const worksheet = XLSX.utils.json_to_sheet(jsonData);
  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(workbook, worksheet, "Data");

  XLSX.writeFile(workbook, fileName);
};
