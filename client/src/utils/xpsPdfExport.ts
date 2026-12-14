import type { XpsDocumentModel, XpsPageRenderModel } from "@/types/xpsDocument";

/**
 * Converts an SVG string into a rasterized image data URL (JPEG) on an in-memory canvas.
 */
async function svgToDataUrl(
  svgString: string,
  width: number,
  height: number,
  scale = 2,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      reject(new Error("PDF export is only supported in browser environments."));
      return;
    }

    const canvas = window.document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Could not create 2D canvas rendering context."));
      return;
    }

    // Fill white background for pages that rely on default canvas background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();

    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      try {
        const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
        resolve(dataUrl);
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to rasterize document page for PDF conversion."));
    };

    img.src = url;
  });
}

/**
 * Requests and waits for a specific page render model from the XPS Web Worker.
 */
function fetchPageFromWorker(
  worker: Worker,
  pageIndex: number,
): Promise<XpsPageRenderModel> {
  return new Promise((resolve, reject) => {
    const reqId = Date.now() + Math.floor(Math.random() * 100000);
    const timer = setTimeout(() => {
      worker.removeEventListener("message", handler);
      reject(new Error(`Timeout rendering page ${pageIndex + 1} for export.`));
    }, 20000);

    const handler = (e: MessageEvent) => {
      if (
        e.data.type === "PAGE_RENDER_MODEL" &&
        e.data.model.pageIndex === pageIndex
      ) {
        clearTimeout(timer);
        worker.removeEventListener("message", handler);
        resolve(e.data.model);
      } else if (e.data.type === "ERROR" && e.data.requestId === reqId) {
        clearTimeout(timer);
        worker.removeEventListener("message", handler);
        reject(new Error(e.data.message || "Failed to render page from worker."));
      }
    };

    worker.addEventListener("message", handler);
    worker.postMessage({
      type: "GET_PAGE",
      requestId: reqId,
      pageIndex,
    });
  });
}

export interface XpsPdfExportOptions {
  doc: XpsDocumentModel;
  worker: Worker | null;
  pageCache?: Map<number, XpsPageRenderModel>;
  filename?: string;
  onProgress?: (current: number, total: number) => void;
}

/**
 * Exports an XPS or OXPS document into a downloadable PDF document.
 */
export async function exportXpsToPdf({
  doc,
  worker,
  pageCache,
  filename = "document.pdf",
  onProgress,
}: XpsPdfExportOptions): Promise<void> {
  const { jsPDF } = await import("jspdf");

  const total = doc.pageCount;
  if (total === 0) {
    throw new Error("The document contains no pages to export.");
  }

  const firstPage = doc.pages[0];
  const firstWidth = firstPage?.width || 816;
  const firstHeight = firstPage?.height || 1056;
  const firstOrientation = firstWidth > firstHeight ? "landscape" : "portrait";

  const pdf = new jsPDF({
    orientation: firstOrientation,
    unit: "pt",
    format: [firstWidth, firstHeight],
  });

  for (let i = 0; i < total; i++) {
    onProgress?.(i + 1, total);

    const pageMeta = doc.pages[i];
    const width = pageMeta?.width || 816;
    const height = pageMeta?.height || 1056;
    const orientation = width > height ? "landscape" : "portrait";

    let renderModel = pageCache?.get(i);
    if (!renderModel) {
      if (!worker) {
        throw new Error(`Worker is not active to render page ${i + 1}.`);
      }
      renderModel = await fetchPageFromWorker(worker, i);
      pageCache?.set(i, renderModel);
    }

    const imgData = await svgToDataUrl(renderModel.svg, width, height, 2);

    if (i > 0) {
      pdf.addPage([width, height], orientation);
    }

    pdf.addImage(imgData, "JPEG", 0, 0, width, height, undefined, "FAST");
  }

  const baseName = filename.replace(/\.(xps|oxps|pdf)$/i, "");
  const cleanFilename = `${baseName || "document"}.pdf`;
  pdf.save(cleanFilename);
}
