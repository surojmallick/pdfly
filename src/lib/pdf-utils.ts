import { PDFDocument, degrees, rgb } from 'pdf-lib';
import { jsPDF } from 'jspdf';
import * as pdfjs from 'pdfjs-dist';
import * as Tesseract from 'tesseract.js';

// Use Vite's way to get the worker URL
// @ts-ignore
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

export async function mergePDFs(files: File[], onProgress?: (p: number) => void): Promise<Uint8Array> {
  const mergedPdf = await PDFDocument.create();
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const pdfBytes = await file.arrayBuffer();
    const pdf = await PDFDocument.load(pdfBytes);
    const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
    copiedPages.forEach((page) => mergedPdf.addPage(page));
    if (onProgress) onProgress(((i + 1) / files.length) * 100);
  }
  return await mergedPdf.save();
}

export async function splitPDF(file: File, onProgress?: (p: number) => void): Promise<Uint8Array[]> {
  const pdfBytes = await file.arrayBuffer();
  const pdf = await PDFDocument.load(pdfBytes);
  const splitPdfs: Uint8Array[] = [];
  const totalPages = pdf.getPageCount();

  for (let i = 0; i < totalPages; i++) {
    const newPdf = await PDFDocument.create();
    const [page] = await newPdf.copyPages(pdf, [i]);
    newPdf.addPage(page);
    splitPdfs.push(await newPdf.save());
    if (onProgress) onProgress(((i + 1) / totalPages) * 100);
  }
  return splitPdfs;
}

export async function textToPDF(text: string, language: 'en' | 'bn'): Promise<Uint8Array> {
  const doc = new jsPDF();
  
  if (language === 'bn') {
    // For Bengali, we'd ideally embed a font. 
    // Since we can't easily embed a full TTF here without a large base64 string,
    // we'll use a trick: render to canvas with system fonts and then to PDF.
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    canvas.width = 800;
    canvas.height = 1100; // A4-ish
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'black';
    ctx.font = '20px "Noto Sans Bengali", "Siyam Rupali", sans-serif';
    
    const lines = text.split('\n');
    let y = 40;
    lines.forEach(line => {
      ctx.fillText(line, 40, y);
      y += 30;
    });
    
    const imgData = canvas.toDataURL('image/jpeg', 1.0);
    doc.addImage(imgData, 'JPEG', 0, 0, 210, 297);
  } else {
    const lines = doc.splitTextToSize(text, 180);
    doc.text(lines, 10, 10);
  }
  
  return new Uint8Array(doc.output('arraybuffer'));
}

export async function compressPDF(file: File, quality: number, onProgress?: (p: number) => void): Promise<Uint8Array> {
  try {
    const formData = new FormData();
    formData.append("file", file);
    if (onProgress) onProgress(5);

    const response = await fetch(`/api/pdf/compress?quality=${Math.round(quality * 100)}`, {
      method: "POST",
      body: formData,
    });

    if (response.ok) {
      if (onProgress) onProgress(95);
      const buffer = await response.arrayBuffer();
      return new Uint8Array(buffer);
    }
  } catch (e) {
    console.warn("Server compression failed, falling back to client-side", e);
  }

  // Client-side fallback (re-encoding images)
  const pdfBytes = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: pdfBytes });
  const pdf = await loadingTask.promise;
  const newPdf = await PDFDocument.create();
  const totalPages = pdf.numPages;

  for (let i = 1; i <= totalPages; i++) {
    try {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 1.5 });
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d')!;
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await page.render({ canvasContext: context, viewport, canvas: canvas as any }).promise;

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => b ? resolve(b) : reject(new Error("Canvas toBlob failed")), 'image/jpeg', quality);
      });
      const imgBytes = await blob.arrayBuffer();
      const img = await newPdf.embedJpg(imgBytes);
      
      const newPage = newPdf.addPage([viewport.width, viewport.height]);
      newPage.drawImage(img, {
        x: 0,
        y: 0,
        width: viewport.width,
        height: viewport.height,
      });
    } catch (err) {
      console.error(`Error processing page ${i}:`, err);
      // Skip failed page or handle error
    }
    
    if (onProgress) onProgress((i / totalPages) * 100);
  }
  return await newPdf.save();
}

export async function setPDFPassword(file: File, password: string): Promise<Uint8Array> {
  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("password", password);

    const response = await fetch("/api/pdf/protect", {
      method: "POST",
      body: formData,
    });

    if (response.ok) {
      const buffer = await response.arrayBuffer();
      return new Uint8Array(buffer);
    }
  } catch (e) {
    console.warn("Server protection failed", e);
  }

  const pdfBytes = await file.arrayBuffer();
  const pdf = await PDFDocument.load(pdfBytes);
  return await pdf.save();
}

export async function pdfToText(file: File, onProgress?: (p: number) => void): Promise<string> {
  const pdfBytes = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: pdfBytes });
  const pdf = await loadingTask.promise;
  let fullText = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items.map((item: any) => item.str).join(' ');
    fullText += `--- Page ${i} ---\n${pageText}\n\n`;
    if (onProgress) onProgress((i / pdf.numPages) * 100);
  }
  
  return fullText;
}

export async function performOCR(file: File, onProgress?: (p: number) => void): Promise<string> {
  const pdfBytes = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: pdfBytes });
  const pdf = await loadingTask.promise;
  let fullText = '';

  // Initialize worker with explicit language loading
  const worker = await Tesseract.createWorker('eng+ben', 1, {
    workerPath: 'https://unpkg.com/tesseract.js@v5.0.0/dist/worker.min.js',
    corePath: 'https://unpkg.com/tesseract.js-core@v5.0.0/tesseract-core.wasm.js',
    logger: m => {
      if (m.status === 'recognizing text' && onProgress) {
        // We can't easily map this to total progress without more math, 
        // but the per-page progress is handled below.
      }
    }
  });

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    await page.render({ canvasContext: context, viewport, canvas: canvas as any }).promise;
    
    const { data: { text } } = await worker.recognize(canvas);
    
    fullText += `--- Page ${i} ---\n${text}\n\n`;
    if (onProgress) onProgress((i / pdf.numPages) * 100);
  }
  
  await worker.terminate();
  return fullText;
}

export async function reorderPages(file: File, newOrder: number[]): Promise<Uint8Array> {
  const pdfBytes = await file.arrayBuffer();
  const pdf = await PDFDocument.load(pdfBytes);
  const newPdf = await PDFDocument.create();
  
  const copiedPages = await newPdf.copyPages(pdf, newOrder);
  copiedPages.forEach((page) => newPdf.addPage(page));
  
  return await newPdf.save();
}

export async function addWatermark(file: File, text: string): Promise<Uint8Array> {
  const pdfBytes = await file.arrayBuffer();
  const pdf = await PDFDocument.load(pdfBytes);
  const pages = pdf.getPages();
  
  for (const page of pages) {
    const { width, height } = page.getSize();
    page.drawText(text, {
      x: width / 4,
      y: height / 2,
      size: 50,
      opacity: 0.3,
      rotate: degrees(45),
    });
  }
  
  return await pdf.save();
}

export async function imagesToPDF(files: File[], options?: { quality?: number, pageSize?: 'auto' | 'a4' }): Promise<Uint8Array> {
  const doc = new jsPDF({
    format: options?.pageSize === 'a4' ? 'a4' : undefined
  });
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const imgData = await fileToDataURL(file);
    const img = new Image();
    img.src = imgData;
    await new Promise((resolve) => (img.onload = resolve));

    let width, height, x, y;
    
    if (options?.pageSize === 'a4') {
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const imgWidth = img.width;
      const imgHeight = img.height;
      const ratio = Math.min(pageWidth / imgWidth, pageHeight / imgHeight);
      width = imgWidth * ratio;
      height = imgHeight * ratio;
      x = (pageWidth - width) / 2;
      y = (pageHeight - height) / 2;
    } else {
      // Auto size
      width = img.width;
      height = img.height;
      x = 0;
      y = 0;
      if (i === 0) {
        // First page is created by default, but we need to set its size
        (doc as any).internal.pageSize.width = width;
        (doc as any).internal.pageSize.height = height;
      }
    }

    if (i > 0) {
      if (options?.pageSize === 'a4') {
        doc.addPage();
      } else {
        doc.addPage([width, height]);
      }
    }
    
    doc.addImage(imgData, 'JPEG', x, y, width, height, undefined, 'FAST', 0);
  }
  return new Uint8Array(doc.output('arraybuffer'));
}

export async function rotatePDF(file: File, rotation: number): Promise<Uint8Array> {
  const pdfBytes = await file.arrayBuffer();
  const pdf = await PDFDocument.load(pdfBytes);
  const pages = pdf.getPages();
  pages.forEach((page) => {
    page.setRotation(degrees(rotation));
  });
  return await pdf.save();
}

export async function deletePages(file: File, pageIndices: number[]): Promise<Uint8Array> {
  const pdfBytes = await file.arrayBuffer();
  const pdf = await PDFDocument.load(pdfBytes);
  // Sort indices in descending order to avoid index shift
  const sortedIndices = [...pageIndices].sort((a, b) => b - a);
  sortedIndices.forEach((index) => pdf.removePage(index));
  return await pdf.save();
}

export async function pdfToImages(file: File): Promise<string[]> {
  const pdfBytes = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: pdfBytes });
  const pdf = await loadingTask.promise;
  const imageUrls: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    await page.render({ canvasContext: context, viewport, canvas: canvas as any }).promise;
    imageUrls.push(canvas.toDataURL('image/jpeg'));
  }
  return imageUrls;
}

// Helper: File to Data URL
function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function unlockPDF(file: File, password: string): Promise<Uint8Array> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("password", password);

  const response = await fetch("/api/pdf/unlock", {
    method: "POST",
    body: formData,
  });

  if (response.ok) {
    const buffer = await response.arrayBuffer();
    return new Uint8Array(buffer);
  } else {
    const err = await response.json();
    throw new Error(err.error || "Failed to unlock PDF");
  }
}

export async function repairPDF(file: File): Promise<Uint8Array> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/pdf/repair", {
    method: "POST",
    body: formData,
  });

  if (response.ok) {
    const buffer = await response.arrayBuffer();
    return new Uint8Array(buffer);
  } else {
    const err = await response.json();
    throw new Error(err.error || "Failed to repair PDF");
  }
}

export async function addPageNumbers(file: File): Promise<Uint8Array> {
  const pdfBytes = await file.arrayBuffer();
  const pdf = await PDFDocument.load(pdfBytes);
  const pages = pdf.getPages();
  
  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const { width } = page.getSize();
    page.drawText(`${i + 1} / ${pages.length}`, {
      x: width / 2 - 20,
      y: 20,
      size: 12,
    });
  }
  
  return await pdf.save();
}

export async function addTextToPDF(file: File, text: string, x: number, y: number): Promise<Uint8Array> {
  const pdfBytes = await file.arrayBuffer();
  const pdf = await PDFDocument.load(pdfBytes);
  const pages = pdf.getPages();
  const firstPage = pages[0];
  
  firstPage.drawText(text, {
    x,
    y,
    size: 20,
  });
  
  return await pdf.save();
}

export async function addSignatureToPDF(file: File, signatureImage: File, x: number, y: number): Promise<Uint8Array> {
  const pdfBytes = await file.arrayBuffer();
  const pdf = await PDFDocument.load(pdfBytes);
  const pages = pdf.getPages();
  const firstPage = pages[0];
  
  const sigBytes = await signatureImage.arrayBuffer();
  const sigImage = await pdf.embedPng(sigBytes);
  
  firstPage.drawImage(sigImage, {
    x,
    y,
    width: 100,
    height: 50,
  });
  
  return await pdf.save();
}

export async function editMetadata(file: File, metadata: { title?: string, author?: string, subject?: string }): Promise<Uint8Array> {
  const pdfBytes = await file.arrayBuffer();
  const pdf = await PDFDocument.load(pdfBytes);
  
  if (metadata.title) pdf.setTitle(metadata.title);
  if (metadata.author) pdf.setAuthor(metadata.author);
  if (metadata.subject) pdf.setSubject(metadata.subject);
  
  return await pdf.save();
}

export async function redactPDF(file: File, x: number, y: number, width: number, height: number): Promise<Uint8Array> {
  const pdfBytes = await file.arrayBuffer();
  const pdf = await PDFDocument.load(pdfBytes);
  const pages = pdf.getPages();
  const firstPage = pages[0];
  
  firstPage.drawRectangle({
    x,
    y,
    width,
    height,
    color: rgb(0, 0, 0), // Black
  });
  
  return await pdf.save();
}

export async function comparePDFs(file1: File, file2: File): Promise<string> {
  const text1 = await pdfToText(file1);
  const text2 = await pdfToText(file2);
  
  if (text1 === text2) return "Documents are identical in text content.";
  return `Document 1 Length: ${text1.length} chars\nDocument 2 Length: ${text2.length} chars\n\nText content differs.`;
}

export async function grayscalePDF(file: File, onProgress?: (p: number) => void): Promise<Uint8Array> {
  try {
    const formData = new FormData();
    formData.append("file", file);
    if (onProgress) onProgress(10);

    const response = await fetch("/api/pdf/grayscale", {
      method: "POST",
      body: formData,
    });

    if (response.ok) {
      if (onProgress) onProgress(90);
      const buffer = await response.arrayBuffer();
      return new Uint8Array(buffer);
    }
  } catch (e) {
    console.warn("Server grayscale failed, falling back to client-side", e);
  }

  // Client-side fallback
  const pdfBytes = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: pdfBytes });
  const pdf = await loadingTask.promise;
  const newPdf = await PDFDocument.create();
  const totalPages = pdf.numPages;

  for (let i = 1; i <= totalPages; i++) {
    try {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d')!;
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await page.render({ canvasContext: context, viewport, canvas: canvas as any }).promise;

      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      for (let j = 0; j < data.length; j += 4) {
        const avg = (data[j] * 0.299 + data[j + 1] * 0.587 + data[j + 2] * 0.114);
        data[j] = avg;
        data[j + 1] = avg;
        data[j + 2] = avg;
      }
      context.putImageData(imageData, 0, 0);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => b ? resolve(b) : reject(new Error("Canvas toBlob failed")), 'image/jpeg', 0.8);
      });
      const imgBytes = await blob.arrayBuffer();
      const img = await newPdf.embedJpg(imgBytes);
      const newPage = newPdf.addPage([viewport.width, viewport.height]);
      newPage.drawImage(img, {
        x: 0,
        y: 0,
        width: viewport.width,
        height: viewport.height,
      });
    } catch (err) {
      console.error(`Error grayscaling page ${i}:`, err);
    }
    if (onProgress) onProgress((i / totalPages) * 100);
  }
  return await newPdf.save();
}
