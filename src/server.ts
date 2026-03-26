import path from "path";
import express from "express";
import multer from "multer";
import { PORT, FOLDERS, BASE_URL } from "./config";
import { buildUrl } from "./encoder";
import { processExcelBuffer } from "./excel";

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

// 정적 파일 서빙 (public/)
app.use(express.static(path.join(__dirname, "../public")));

/** folders 쿼리/필드 파싱 헬퍼: JSON 배열 문자열 → string[], 실패 시 config 기본값 */
function parseFolders(raw: unknown): string[] {
  try {
    const parsed = JSON.parse(String(raw ?? ""));
    if (Array.isArray(parsed) && parsed.every((f) => typeof f === "string"))
      return parsed;
  } catch {
    // 파싱 실패 → 기본값 사용
  }
  return FOLDERS;
}

/** 초기 설정값 반환 (app.js가 하드코딩 없이 참조) */
app.get("/api/config", (_req, res) => {
  res.json({ baseUrl: BASE_URL, folders: FOLDERS });
});

/** 단일 파일명 → URL 생성 */
app.get("/api/url", (req, res) => {
  const filename = String(req.query.filename ?? "").trim();
  if (!filename) {
    res.status(400).json({ error: "filename 파라미터가 필요합니다." });
    return;
  }
  const folders = parseFolders(req.query.folders);
  res.json({ url: buildUrl(filename, folders) });
});

/** 엑셀 파일 업로드 → URL 추가된 엑셀 반환 */
app.post("/api/excel", upload.single("file") as any, (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "파일이 없습니다." });
    return;
  }
  try {
    const folders = parseFolders(req.body?.folders);
    const outBuffer = processExcelBuffer(req.file.buffer, folders);
    res.setHeader("Content-Disposition", 'attachment; filename="output.xlsx"');
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.send(outBuffer);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.listen(7474, () => {
  console.log(`서버 실행 중: http://localhost:${PORT}`);
});
