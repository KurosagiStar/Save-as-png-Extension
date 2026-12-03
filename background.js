function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function getPngFilename(url) {
  const raw = url.split("/").pop().split("?")[0] || "image";
  const base = raw.replace(/\.[^/.]+$/, "");
  return `${base}.png`;
}

async function convertAndDownload(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const blob = await response.blob();
  const bitmap = await createImageBitmap(blob);

  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const pngBlob = await canvas.convertToBlob({ type: "image/png" });
  const buffer = await pngBlob.arrayBuffer();
  const dataUrl = `data:image/png;base64,${arrayBufferToBase64(buffer)}`;

  await chrome.downloads.download({
    url: dataUrl,
    filename: getPngFilename(url),
    saveAs: true,
    conflictAction: "uniquify"
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "save-as-png",
    title: "Guardar como PNG",
    contexts: ["image"]
  });
});

chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId !== "save-as-png" || !info.srcUrl) return;
  try {
    await convertAndDownload(info.srcUrl);
  } catch (err) {
    console.error("Save as PNG error:", err);
  }
});
