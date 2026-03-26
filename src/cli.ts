import path from "path";
import { INPUT_DEFAULT, OUTPUT_DEFAULT, FOLDERS } from "./config";
import { processExcelFile } from "./excel";

/** CLI: [input.xlsx] [output.xlsx] */
const inFile = process.argv[2] ?? path.resolve(process.cwd(), INPUT_DEFAULT);
const outFile = process.argv[3] ?? path.resolve(process.cwd(), OUTPUT_DEFAULT);

processExcelFile(inFile, outFile, FOLDERS);
console.log(`완료: ${outFile}`);
