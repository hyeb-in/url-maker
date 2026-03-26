import fs from "fs";
import xlsx from "xlsx";
import { buildUrl } from "./encoder";

/** 공통: rows 배열 → URL/링크 열이 추가된 워크시트 반환 */
function buildOutputWorksheet(rows: Record<string, unknown>[], folders: string[]): xlsx.WorkSheet {
  const outRows = rows.map((r) => {
    const fileName = String(r["파일명"] ?? "").trim();
    const url = fileName ? buildUrl(fileName, folders) : "";
    return { ...r, URL: url };
  });

  const outWs = xlsx.utils.json_to_sheet(outRows);

  // "URL" 옆에 "링크" 열을 만들고, 수식이 아닌 하이퍼링크 메타데이터(l)로 기록
  if (outWs["!ref"]) {
    const range = xlsx.utils.decode_range(outWs["!ref"]);
    const headerRow = 0;

    let urlColIdx = -1;
    for (let c = range.s.c; c <= range.e.c; c++) {
      const cell = outWs[xlsx.utils.encode_cell({ r: headerRow, c })];
      if (cell?.v === "URL") {
        urlColIdx = c;
        break;
      }
    }

    if (urlColIdx >= 0) {
      const linkColIdx = urlColIdx + 1;
      outWs[xlsx.utils.encode_cell({ r: headerRow, c: linkColIdx })] = {
        v: "링크",
      };

      for (let r = headerRow + 1; r <= range.e.r; r++) {
        const urlRef = xlsx.utils.encode_cell({ r, c: urlColIdx });
        const linkRef = xlsx.utils.encode_cell({ r, c: linkColIdx });
        const urlCell = outWs[urlRef];
        const url = urlCell?.v ? String(urlCell.v) : "";

        outWs[linkRef] = url
          ? ({ v: "열기", l: { Target: url } } as xlsx.CellObject)
          : ({ v: "" } as xlsx.CellObject);
      }

      outWs["!ref"] = xlsx.utils.encode_range({
        s: { r: range.s.r, c: range.s.c },
        e: { r: range.e.r, c: Math.max(range.e.c, linkColIdx) },
      });
    }
  }

  return outWs;
}

/** 엑셀 처리 - 파일 경로 버전 (CLI용) */
export function processExcelFile(inputPath: string, outputPath: string, folders: string[]): void {
  if (!fs.existsSync(inputPath))
    throw new Error(`입력 파일을 찾을 수 없습니다: ${inputPath}`);

  const wb = xlsx.readFile(inputPath);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows: Record<string, unknown>[] = xlsx.utils.sheet_to_json(ws, {
    defval: "",
  });

  const outWs = buildOutputWorksheet(rows, folders);
  const outWb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(outWb, outWs, "urls");
  xlsx.writeFile(outWb, outputPath);
}

/** 엑셀 처리 - 버퍼 버전 (웹 API용) */
export function processExcelBuffer(inputBuffer: Buffer, folders: string[]): Buffer {
  const wb = xlsx.read(inputBuffer, { type: "buffer" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows: Record<string, unknown>[] = xlsx.utils.sheet_to_json(ws, {
    defval: "",
  });

  const outWs = buildOutputWorksheet(rows, folders);
  const outWb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(outWb, outWs, "urls");
  return xlsx.write(outWb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}
