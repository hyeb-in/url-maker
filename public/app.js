// ── 경로(폴더) 설정 ────────────────────────────────────────
const folderList = document.getElementById("folderList");
const addFolderBtn = document.getElementById("addFolderBtn");
const pathPreview = document.getElementById("pathPreview");

let baseUrl = "";
let folders = [];

function renderFolders() {
  folderList.innerHTML = "";
  folders.forEach((folder, i) => {
    const item = document.createElement("div");
    item.className = "folder-item";

    const input = document.createElement("input");
    input.type = "text";
    input.value = folder;
    input.placeholder = `폴더 ${i + 1}`;
    input.addEventListener("input", () => {
      folders[i] = input.value;
      updatePathPreview();
    });

    const removeBtn = document.createElement("button");
    removeBtn.className = "remove-btn";
    removeBtn.textContent = "✕";
    removeBtn.title = "삭제";
    removeBtn.addEventListener("click", () => {
      folders.splice(i, 1);
      renderFolders();
      updatePathPreview();
    });

    item.appendChild(input);
    item.appendChild(removeBtn);
    folderList.appendChild(item);
  });
  updatePathPreview();
}

function updatePathPreview() {
  const parts = folders.filter((f) => f.trim());
  pathPreview.textContent = baseUrl + parts.join("/") + "/[파일명]";
}

addFolderBtn.addEventListener("click", () => {
  folders.push("");
  renderFolders();
  // 새로 추가된 input에 포커스
  const inputs = folderList.querySelectorAll("input");
  inputs[inputs.length - 1]?.focus();
});

// 서버에서 설정값 로드 후 초기화 (BASE_URL, FOLDERS를 코드에 하드코딩하지 않음)
fetch("/api/config")
  .then((r) => r.json())
  .then(({ baseUrl: url, folders: f }) => {
    baseUrl = url;
    folders = f;
    renderFolders();
  });

// ── 단일 URL 생성 ──────────────────────────────────────────
const filenameInput = document.getElementById("filenameInput");
const generateBtn = document.getElementById("generateBtn");
const urlResult = document.getElementById("urlResult");
const urlText = document.getElementById("urlText");
const copyBtn = document.getElementById("copyBtn");

async function generateUrl() {
  const filename = filenameInput.value.trim();
  if (!filename) return;

  generateBtn.disabled = true;
  try {
    const params = new URLSearchParams({
      filename,
      folders: JSON.stringify(folders.filter((f) => f.trim())),
    });
    const res = await fetch(`/api/url?${params}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    urlText.textContent = data.url;
    urlResult.classList.remove("hidden");
  } catch (err) {
    alert("오류: " + err.message);
  } finally {
    generateBtn.disabled = false;
  }
}

generateBtn.addEventListener("click", generateUrl);
filenameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") generateUrl();
});

copyBtn.addEventListener("click", () => {
  navigator.clipboard.writeText(urlText.textContent).then(() => {
    copyBtn.textContent = "복사됨!";
    setTimeout(() => (copyBtn.textContent = "복사"), 1500);
  });
});

// ── 엑셀 일괄 처리 ────────────────────────────────────────
const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const fileInfo = document.getElementById("fileInfo");
const fileNameEl = document.getElementById("fileName");
const removeFileBtn = document.getElementById("removeFileBtn");
const processBtn = document.getElementById("processBtn");
const excelError = document.getElementById("excelError");

let selectedFile = null;

function setFile(file) {
  if (!file || !file.name.endsWith(".xlsx")) {
    showExcelError(".xlsx 파일만 지원합니다.");
    return;
  }
  selectedFile = file;
  fileNameEl.textContent = file.name;
  fileInfo.classList.remove("hidden");
  dropZone.classList.add("hidden");
  processBtn.disabled = false;
  excelError.classList.add("hidden");
}

function clearFile() {
  selectedFile = null;
  fileInput.value = "";
  fileInfo.classList.add("hidden");
  dropZone.classList.remove("hidden");
  processBtn.disabled = true;
}

function showExcelError(msg) {
  excelError.textContent = msg;
  excelError.classList.remove("hidden");
}

dropZone.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => setFile(fileInput.files[0]));
removeFileBtn.addEventListener("click", clearFile);

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("drag-over");
});
dropZone.addEventListener("dragleave", () =>
  dropZone.classList.remove("drag-over"),
);
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("drag-over");
  setFile(e.dataTransfer.files[0]);
});

processBtn.addEventListener("click", async () => {
  if (!selectedFile) return;

  processBtn.disabled = true;
  processBtn.textContent = "처리 중…";
  excelError.classList.add("hidden");

  try {
    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("folders", JSON.stringify(folders.filter((f) => f.trim())));

    const res = await fetch("/api/excel", { method: "POST", body: formData });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error);
    }

    // 파일 다운로드 트리거
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "output.xlsx";
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    showExcelError("오류: " + err.message);
  } finally {
    processBtn.disabled = false;
    processBtn.textContent = "처리 후 다운로드";
  }
});
