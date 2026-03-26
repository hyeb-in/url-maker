// # 파일명만 → CSV (엑셀이 바로 열 수 있음)
// Get-ChildItem -File | Select-Object @{n='파일명';e={$_.Name}} `
// | Export-Csv -Path .\input.csv -NoTypeInformation -Encoding UTF8

import "dotenv/config";

/** 환경변수 기반 설정 (.env 또는 Docker 환경변수) */
export const BASE_URL = process.env.BASE_URL;
export const FOLDERS: string[] = process.env.FOLDERS
  ? process.env.FOLDERS.split("/").map((f) => f.trim())
  : ["", ""];
export const INPUT_DEFAULT = "input.xlsx";
export const OUTPUT_DEFAULT = "output.xlsx";
export const PORT = Number(process.env.PORT ?? 8000);
