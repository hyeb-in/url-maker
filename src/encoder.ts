import iconv from "iconv-lite";
import { BASE_URL } from "./config";

function escapeBareAmpersand(s: string): string {
  // & 다음에 (알파벳+;) 또는 (#숫자+;) 가 오면 이미 엔터티로 판단
  return s.replace(/&(?![a-zA-Z]+;|#\d+;)/g, "&amp;");
}

/**
 * 엔터티 사전 치환 규칙:
 * - …(U+2026)       -> &hellip;
 * - '(U+2018)       -> &lsquo;
 * - '(U+2019)       -> &rsquo;
 * - "(U+201C)       -> &ldquo;
 * - "(U+201D)       -> &rdquo;
 * - ·(U+00B7)       -> &middot;
 * - '(U+0027)       -> &#039;   // 숫자 엔터티 ( # 퍼센트 인코딩 대비 )
 * - ↑(U+2191)       -> &uarr;  // ★ 추가
 * - ↓(U+2193)       -> &darr;  // (옵션) 함께 대응
 * - ←(U+2190)       -> &larr;  // (옵션)
 * - →(U+2192)       -> &rarr;  // (옵션)
 */
function preprocessEntities(s: string): string {
  const converted = s
    .replace(/\u2026/g, "&hellip;")
    .replace(/\u2018/g, "&lsquo;")
    .replace(/\u2019/g, "&rsquo;")
    .replace(/\u201C/g, "&ldquo;")
    .replace(/\u201D/g, "&rdquo;")
    .replace(/\u00B7/g, "&middot;")
    .replace(/\u0027/g, "&#039;")
    .replace(/\u2191/g, "&uarr;") // ↑
    .replace(/\u2193/g, "&darr;") // ↓
    .replace(/\u2190/g, "&larr;") // ←
    .replace(/\u2192/g, "&rarr;"); // →
  return escapeBareAmpersand(converted);
}

/**
 * 카페24 경로 세그먼트 인코딩:
 * - 한글 등 비ASCII: EUC-KR → %XX
 * - ASCII(0x20~0x7E)와 공백: 그대로
 * - 쉼표(,): %2C   (서버 요구)
 * - 샵(#): %23     (숫자 엔터티에서 fragment 방지)
 * - 엔터티의 & / ; 는 플레이스홀더로 보존 후 최종 %26 / %3B
 */
export function encodeSegment(raw: string): string {
  const withEntities = preprocessEntities(raw);

  // 엔터티 경계문자 보존용 플레이스홀더 (ASCII 문자열 → EUC-KR에서도 그대로 유지됨)
  let ph = withEntities.replace(/&/g, "__AMP__").replace(/;/g, "__SEMI__");

  // EUC-KR 인코딩 → 비-ASCII는 %XX, ASCII(공백 포함)는 그대로
  const bytes = iconv.encode(ph, "euc-kr");
  let out = "";
  for (const b of bytes) {
    if (b >= 0x20 && b <= 0x7e) out += String.fromCharCode(b);
    else out += "%" + b.toString(16).toUpperCase().padStart(2, "0");
  }

  // 서버 동작 반영: 추가 ASCII 인코딩
  out = out.replace(/,/g, "%2C"); // 쉼표
  out = out.replace(/#/g, "%23"); // 샵 (예: &#039;)

  // 플레이스홀더를 최종 퍼센트 인코딩으로 복원
  out = out.replace(/__AMP__/g, "%26").replace(/__SEMI__/g, "%3B");
  return out;
}

export function buildUrl(fileName: string, folders: string[]): string {
  const encodedPath =
    folders.map(encodeSegment).join("/") + "/" + encodeSegment(fileName);
  return BASE_URL + encodedPath;
}
