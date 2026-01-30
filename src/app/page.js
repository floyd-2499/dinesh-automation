"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import styles from "./styles.module.scss";
import { splitCustomerSets } from "@/helpers/splitters";
import { parseCustomerSet } from "@/helpers/orderinfo";

export default function Home() {
  const [rawRows, setRawRows] = useState([]);      // string[][]
  const [formattedData, setFormattedData] = useState([]); // proper JSON

  // 1️⃣ Excel → array of string rows
  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = (evt) => {
      const data = new Uint8Array(evt.target.result);
      const workbook = XLSX.read(data, { type: "array" });

      const sheet = workbook.Sheets[workbook.SheetNames[0]];

      const rows = XLSX.utils.sheet_to_json(sheet, {
        header: 1,   // array of arrays
        raw: false,
        defval: "",
      });

      const stringRows = rows.map((row) =>
        row.map((cell) => String(cell).trim())
      );

      setRawRows(stringRows);
    };

    reader.readAsArrayBuffer(file);
  };

  // 2️⃣ Format data (your logic lives here)
  const handleFormat = () => {
    if (!rawRows.length) return;

    const customerSets = splitCustomerSets(rawRows);

    const config = {
      orderFields: [
        "Order Number",
        "Order Date",
        "Order Total",
        "Invoice Number",
        "Invoice Date",
        "Invoice Total",
      ],
      extractItems: true,
    };

    const formatted = customerSets.map((set) => parseCustomerSet(set.rows, config));

    setFormattedData(formatted);
  };


const handleDownload = () => {
  if (!formattedData?.length) return;

  const excelRows = formattedData.flatMap(({ orderInfo, items }) =>
    items?.length
      ? items.map(item => ({
          ...orderInfo,
          "Item Number": item.itemNumber,
          Description: item.description,
          "Qty Ordered": item.qtyOrdered,
          "Qty Shipped": item.qtyShipped,
          "Unit Price": item.unitPrice,
          "Source Currency": item.sourceCurrency,
          "Functional Currency": item.functionalCurrency
        }))
      : [{ ...orderInfo }]
  );

  const ws = XLSX.utils.json_to_sheet(excelRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Orders");
  XLSX.writeFile(wb, "Orders.xlsx");
};



  return (
    <div className={styles.page}>
      <h2>Excel Automation</h2>

      {/* Upload */}
      <input type="file" accept=".xlsx,.xls" onChange={handleUpload} />

      <br /><br />

      {/* Process */}
      <button onClick={handleFormat} disabled={!rawRows.length}>
        Process / Format
      </button>

      <br /><br />

      {/* Download */}
      <button onClick={handleDownload} disabled={!formattedData.length}>
        Download Excel
      </button>

      <br /><br />

      {/* Debug logs */}
      <pre style={{ fontSize: "12px" }}>
        RAW ROWS COUNT: {rawRows.length}
        {"\n"}
        FORMATTED COUNT: {formattedData.length}
      </pre>
    </div>
  );
}
