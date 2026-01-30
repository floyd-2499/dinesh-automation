// ================= Helper: Extract Order Info =================
const extractOrderInfo = (customerRows, requiredFields) => {
    const headerIndex = customerRows.findIndex((row) =>
        requiredFields.every((field) =>
            row.some(
                (cell) =>
                    typeof cell === "string" &&
                    cell.trim().toLowerCase() === field.toLowerCase()
            )
        )
    );

    if (headerIndex === -1 || !customerRows[headerIndex + 1]) return null;

    const headerRow = customerRows[headerIndex];
    const valueRow = customerRows[headerIndex + 1];

    const fieldToColIndex = {};
    requiredFields.forEach((field) => {
        const colIndex = headerRow.findIndex(
            (cell) =>
                typeof cell === "string" &&
                cell.trim().toLowerCase() === field.toLowerCase()
        );
        fieldToColIndex[field] = colIndex;
    });

    const orderData = {};
    for (const field of requiredFields) {
        const col = fieldToColIndex[field];
        orderData[field] = col !== -1 ? valueRow[col] : null;
    }

    return orderData;
};

// export const extractItemSetsWithScatteredHeaders = (customerRows) => {
//   const items = [];
//   let currentItemSet = null;

//   // Step 1: Split by "Item Number:"
//   customerRows.forEach((row, rowIndex) => {
//     const colIndex = row.findIndex(
//       (cell) =>
//         typeof cell === "string" &&
//         cell.trim().toLowerCase() === "item number:"
//     );

//     if (colIndex !== -1) {
//       if (currentItemSet) items.push(currentItemSet);

//       const combined = row.slice(colIndex + 1).find(
//         (cell) => cell && cell.trim() !== ""
//       );

//       let itemNumber = "", description = "";
//       if (combined) {
//         const parts = combined.trim().split(" ");
//         itemNumber = parts.shift();
//         description = parts.join(" ");
//       }

//       currentItemSet = {
//         itemNumber,
//         description,
//         startRowIndex: rowIndex,
//         dataRowIndex: rowIndex + 1, // row after "Item Number" contains values
//         rows: [row, customerRows[rowIndex + 1]], // keep both for reference
//       };
//     } else if (currentItemSet) {
//       currentItemSet.rows.push(row);
//     }
//   });

//   if (currentItemSet) items.push(currentItemSet);

//   // Step 2: Find header indexes individually
//   const headersToExtract = [
//     "Qty. Ordered/",
//     "Qty. Shipped/",
//     "Unit Price/",
//     "Source Currency",
//     "Functional Currency",
//   ];

//   const headerIndexes = {};
//   headersToExtract.forEach((header) => {
//     let found = false;
//     for (let r = 0; r < customerRows.length; r++) {
//       const idx = customerRows[r].findIndex(
//         (cell) => cell && cell.trim() === header
//       );
//       if (idx !== -1) {
//         headerIndexes[header] = { rowIndex: r, colIndex: idx };
//         found = true;
//         break;
//       }
//     }
//     if (!found) {
//       headerIndexes[header] = { rowIndex: -1, colIndex: -1 };
//     }
//   });

//   // Step 3: Extract values for each itemSet using dataRowIndex
//   return items.map((itemSet) => {
//     headersToExtract.forEach((header) => {
//       const { rowIndex, colIndex } = headerIndexes[header];
//       let value = null;

//       if (colIndex !== -1) {
//         const dataRow = customerRows[itemSet.dataRowIndex];
//         if (dataRow) value = dataRow[colIndex];
//       }

//       itemSet[header] = value;
//     });

//     return itemSet;
//   });
// };




// ================= Main Exported Parser =================

export const extractItemSetsWithScatteredHeaders = (customerRows) => {
  const items = [];
  let currentItemSet = null;

  customerRows.forEach((row, rowIndex) => {
    const colIndex = row.findIndex(
      (cell) =>
        typeof cell === "string" &&
        cell.trim().toLowerCase() === "item number:"
    );

    if (colIndex !== -1) {
      if (currentItemSet) items.push(currentItemSet);

      const combined = row.slice(colIndex + 1).find(
        (cell) => cell && cell.trim() !== ""
      );

      let itemNumber = "", description = "";
      if (combined) {
        const parts = combined.trim().split(" ");
        itemNumber = parts.shift();
        description = parts.join(" ");
      }

      // Find the row containing "STD" for actual values
      let dataRowIndex = rowIndex + 1;
      while (dataRowIndex < customerRows.length) {
        const nextRow = customerRows[dataRowIndex];
        const hasSTD = nextRow && nextRow.some(
          cell => typeof cell === "string" && cell.toUpperCase().includes("STD")
        );

        if (hasSTD) break;
        dataRowIndex += 1;
      }

      currentItemSet = {
        itemNumber,
        description,
        startRowIndex: rowIndex,
        dataRowIndex,
        rows: [row],
      };

    } else if (currentItemSet) {
      currentItemSet.rows.push(row);
    }
  });

  if (currentItemSet) items.push(currentItemSet);

  // Step 2 & 3 remain the same
  const headersToExtract = [
    "Qty. Ordered/",
    "Qty. Shipped/",
    "Unit Price/",
    "Source Currency",
    "Functional Currency",
  ];

  const headerIndexes = {};
  headersToExtract.forEach((header) => {
    let found = false;
    for (let r = 0; r < customerRows.length; r++) {
      const idx = customerRows[r].findIndex(
        (cell) => cell && cell.trim() === header
      );
      if (idx !== -1) {
        headerIndexes[header] = { rowIndex: r, colIndex: idx };
        found = true;
        break;
      }
    }
    if (!found) {
      headerIndexes[header] = { rowIndex: -1, colIndex: -1 };
    }
  });

  return items.map((itemSet) => {
    headersToExtract.forEach((header) => {
      const { colIndex } = headerIndexes[header];
      let value = null;
      if (colIndex !== -1) {
        const dataRow = customerRows[itemSet.dataRowIndex];
        if (dataRow) value = dataRow[colIndex];
      }
      itemSet[header] = value;
    });
    return itemSet;
  });
};


/**
 * Parses a customer set into structured order info and item sets
 * @param {string[][]} customerRows - all rows for a customer
 * @param {Object} config - configuration
 * @param {string[]} config.orderFields - fields to extract from order info
 * @param {boolean} config.extractItems - whether to extract item sets
 * @returns {Object} - { orderInfo, items }
 */
export const parseCustomerSet = (customerRows, config) => {
    const orderInfo = {};
    const items = [];

    // 1️⃣ Extract order fields
    config.orderFields.forEach((field) => {
        for (let r = 0; r < customerRows.length; r++) {
            const col = customerRows[r].findIndex(
                (cell) => cell && cell.trim() === field
            );
            if (col !== -1 && customerRows[r + 1]) {
                orderInfo[field] = customerRows[r + 1][col] || null;
                break;
            }
        }
    });

    // 2️⃣ Extract items if needed
    if (config.extractItems) {
        const itemSets = extractItemSetsWithScatteredHeaders(customerRows); // your function
        itemSets.forEach((itemSet) => {
            items.push({
                itemNumber: itemSet.itemNumber,
                description: itemSet.description,
                qtyOrdered: itemSet["Qty. Ordered/"],
                qtyShipped: itemSet["Qty. Shipped/"],
                unitPrice: itemSet["Unit Price/"],
                sourceCurrency: itemSet["Source Currency"],
                functionalCurrency: itemSet["Functional Currency"],
            });
        });
    }

    return { orderInfo, items };
};
