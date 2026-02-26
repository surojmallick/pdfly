import React, { useState } from 'react';
import { FileUploader } from './FileUploader';
import { motion } from 'motion/react';
import { ArrowLeft, Download, Loader2, Lock } from 'lucide-react';
import { downloadFile, cn } from '../lib/utils';
import * as pdfTools from '../lib/pdf-utils';

interface ToolViewProps {
  toolId: string;
  title: string;
  description: string;
  onBack: () => void;
}

export const ToolView: React.FC<ToolViewProps> = ({ toolId, title, description, onBack }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<any>(null);
  const [inputText, setInputText] = useState('');
  const [password, setPassword] = useState('');
  const [language, setLanguage] = useState<'en' | 'bn'>('en');
  const [quality, setQuality] = useState(50);
  const [error, setError] = useState<string | null>(null);
  const [pageRange, setPageRange] = useState('');
  const [metadata, setMetadata] = useState({ title: '', author: '', subject: '' });
  const [coords, setCoords] = useState({ x: 50, y: 50 });
  const [rect, setRect] = useState({ x: 50, y: 50, width: 100, height: 50 });
  const [signatureFile, setSignatureFile] = useState<File | null>(null);

  const handleProcess = async () => {
    if (files.length === 0 && toolId !== 'text-to-pdf') return;
    setIsProcessing(true);
    setProgress(0);
    setError(null);
    try {
      let output: any;
      switch (toolId) {
        case 'merge':
          output = await pdfTools.mergePDFs(files, setProgress);
          downloadFile(output, 'merged.pdf', 'application/pdf');
          break;
        case 'split':
          output = await pdfTools.splitPDF(files[0], setProgress);
          output.forEach((pdf: Uint8Array, i: number) => {
            downloadFile(pdf, `split_page_${i + 1}.pdf`, 'application/pdf');
          });
          break;
        case 'jpg-to-pdf':
          output = await pdfTools.imagesToPDF(files);
          downloadFile(output, 'converted.pdf', 'application/pdf');
          break;
        case 'pdf-to-jpg':
          output = await pdfTools.pdfToImages(files[0]);
          setResult(output);
          break;
        case 'rotate':
          output = await pdfTools.rotatePDF(files[0], 90);
          downloadFile(output, 'rotated.pdf', 'application/pdf');
          break;
        case 'delete-pages':
          const indicesToDelete = pageRange.split(',').map(n => parseInt(n.trim()) - 1).filter(n => !isNaN(n));
          output = await pdfTools.deletePages(files[0], indicesToDelete); 
          downloadFile(output, 'deleted_pages.pdf', 'application/pdf');
          break;
        case 'unlock':
          output = await pdfTools.unlockPDF(files[0], password);
          downloadFile(output, 'unlocked.pdf', 'application/pdf');
          break;
        case 'page-numbers':
          output = await pdfTools.addPageNumbers(files[0]);
          downloadFile(output, 'with_page_numbers.pdf', 'application/pdf');
          break;
        case 'repair':
          output = await pdfTools.repairPDF(files[0]);
          downloadFile(output, 'repaired.pdf', 'application/pdf');
          break;
        case 'metadata':
          output = await pdfTools.editMetadata(files[0], metadata);
          downloadFile(output, 'metadata_updated.pdf', 'application/pdf');
          break;
        case 'reorder':
          const newOrder = pageRange.split(',').map(n => parseInt(n.trim()) - 1).filter(n => !isNaN(n));
          output = await pdfTools.reorderPages(files[0], newOrder);
          downloadFile(output, 'reordered.pdf', 'application/pdf');
          break;
        case 'extract':
          const extractIndices = pageRange.split(',').map(n => parseInt(n.trim()) - 1).filter(n => !isNaN(n));
          output = await pdfTools.reorderPages(files[0], extractIndices);
          downloadFile(output, 'extracted_pages.pdf', 'application/pdf');
          break;
        case 'add-text':
          output = await pdfTools.addTextToPDF(files[0], inputText, coords.x, coords.y);
          downloadFile(output, 'text_added.pdf', 'application/pdf');
          break;
        case 'add-signature':
          if (!signatureFile) throw new Error("Please upload a signature image");
          output = await pdfTools.addSignatureToPDF(files[0], signatureFile, coords.x, coords.y);
          downloadFile(output, 'signed.pdf', 'application/pdf');
          break;
        case 'redact':
          output = await pdfTools.redactPDF(files[0], rect.x, rect.y, rect.width, rect.height);
          downloadFile(output, 'redacted.pdf', 'application/pdf');
          break;
        case 'compare':
          output = await pdfTools.comparePDFs(files[0], files[1]);
          setResult(output);
          break;
        case 'pdf-to-word':
          output = await pdfTools.pdfToText(files[0], setProgress);
          const wordBlob = new Blob([output], { type: 'application/msword' });
          downloadFile(wordBlob, 'converted.doc', 'application/msword');
          break;
        case 'grayscale':
          output = await pdfTools.grayscalePDF(files[0], setProgress);
          downloadFile(output, 'grayscaled.pdf', 'application/pdf');
          break;
        case 'text-to-pdf':
          output = await pdfTools.textToPDF(inputText, language);
          downloadFile(output, 'text.pdf', 'application/pdf');
          break;
        case 'compress':
          output = await pdfTools.compressPDF(files[0], quality / 100, setProgress);
          downloadFile(output, 'compressed.pdf', 'application/pdf');
          break;
        case 'protect':
          output = await pdfTools.setPDFPassword(files[0], password);
          downloadFile(output, 'protected.pdf', 'application/pdf');
          break;
        case 'ocr':
          output = await pdfTools.performOCR(files[0], setProgress);
          setResult(output);
          break;
        case 'pdf-to-text':
          output = await pdfTools.pdfToText(files[0], setProgress);
          setResult(output);
          break;
        case 'watermark':
          output = await pdfTools.addWatermark(files[0], inputText || 'WATERMARK');
          downloadFile(output, 'watermarked.pdf', 'application/pdf');
          break;
        default:
          console.error('Tool not implemented');
      }
      if (toolId !== 'pdf-to-jpg' && toolId !== 'ocr' && toolId !== 'pdf-to-text') {
        setResult(output);
      }
    } catch (err: any) {
      console.error('Error processing files:', err);
      setError(err.message || 'An error occurred while processing your files.');
    } finally {
      setIsProcessing(false);
      setProgress(100);
    }
  };

  const getAcceptType = () => {
    if (toolId === 'jpg-to-pdf') return '.jpg,.jpeg,.png';
    if (toolId === 'text-to-pdf') return '';
    return '.pdf';
  };

  return (
    <div className="max-w-3xl mx-auto">
      <button
        onClick={onBack}
        className="flex items-center text-sm font-medium text-gray-500 hover:text-black mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Tools
      </button>

      <div className="mb-12">
        <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-gray-900 mb-4 leading-none">{title}</h1>
        <p className="text-xl text-gray-500 font-medium max-w-2xl">{description}</p>
      </div>

      <div className="bg-white rounded-[3rem] border-2 border-gray-50 shadow-2xl p-8 md:p-12 space-y-10">
        {toolId === 'text-to-pdf' ? (
          <div className="space-y-4">
            <div className="flex space-x-4">
              <button 
                onClick={() => setLanguage('en')}
                className={cn("px-4 py-2 rounded-lg text-sm font-medium transition-colors", language === 'en' ? "bg-black text-white" : "bg-gray-100 text-gray-600")}
              >
                English
              </button>
              <button 
                onClick={() => setLanguage('bn')}
                className={cn("px-4 py-2 rounded-lg text-sm font-medium transition-colors", language === 'bn' ? "bg-black text-white" : "bg-gray-100 text-gray-600")}
              >
                Bengali
              </button>
            </div>
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Type or paste your text here..."
              className="w-full h-64 p-4 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-black focus:border-transparent outline-none resize-none"
            />
          </div>
        ) : (
          <div className="space-y-6">
            <FileUploader 
              onFilesSelected={setFiles} 
              accept={getAcceptType()}
              multiple={toolId === 'merge' || toolId === 'jpg-to-pdf' || toolId === 'compare'}
            />
            
            {toolId === 'watermark' && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Watermark Text</label>
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Enter watermark text (e.g., CONFIDENTIAL)"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none"
                />
              </div>
            )}

            {toolId === 'compress' && (
              <div className="space-y-4 p-6 bg-gray-50 rounded-2xl border border-gray-100">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-bold text-gray-700">Compression Quality</label>
                  <span className="text-sm font-mono bg-black text-white px-2 py-1 rounded">{quality}%</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={quality}
                  onChange={(e) => setQuality(parseInt(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-black"
                />
                <div className="flex justify-between text-[10px] text-gray-400 uppercase font-bold tracking-wider">
                  <span>Small File (Low Quality)</span>
                  <span>Large File (High Quality)</span>
                </div>
              </div>
            )}
          </div>
        )}

        {toolId === 'protect' && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Set Password</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password to protect PDF"
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none"
              />
            </div>
          </div>
        )}

        {toolId === 'unlock' && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Enter Password</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password to unlock PDF"
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none"
              />
            </div>
          </div>
        )}

        {(toolId === 'delete-pages' || toolId === 'extract' || toolId === 'reorder') && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              {toolId === 'delete-pages' ? 'Pages to Delete' : toolId === 'extract' ? 'Pages to Extract' : 'New Page Order'}
            </label>
            <input
              type="text"
              value={pageRange}
              onChange={(e) => setPageRange(e.target.value)}
              placeholder="e.g., 1, 2, 5 (comma separated)"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none"
            />
            <p className="text-xs text-gray-400">Enter page numbers separated by commas.</p>
          </div>
        )}

        {toolId === 'metadata' && (
          <div className="space-y-4 p-6 bg-gray-50 rounded-2xl border border-gray-100">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">Title</label>
              <input
                type="text"
                value={metadata.title}
                onChange={(e) => setMetadata({ ...metadata, title: e.target.value })}
                placeholder="Document Title"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">Author</label>
              <input
                type="text"
                value={metadata.author}
                onChange={(e) => setMetadata({ ...metadata, author: e.target.value })}
                placeholder="Author Name"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">Subject</label>
              <input
                type="text"
                value={metadata.subject}
                onChange={(e) => setMetadata({ ...metadata, subject: e.target.value })}
                placeholder="Document Subject"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none"
              />
            </div>
          </div>
        )}

        {toolId === 'add-text' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Text to Add</label>
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Enter text to add to PDF"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">X Position</label>
                <input
                  type="number"
                  value={coords.x}
                  onChange={(e) => setCoords({ ...coords, x: parseInt(e.target.value) })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Y Position</label>
                <input
                  type="number"
                  value={coords.y}
                  onChange={(e) => setCoords({ ...coords, y: parseInt(e.target.value) })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {toolId === 'add-signature' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Signature Image (PNG)</label>
              <input
                type="file"
                accept="image/png"
                onChange={(e) => setSignatureFile(e.target.files?.[0] || null)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">X Position</label>
                <input
                  type="number"
                  value={coords.x}
                  onChange={(e) => setCoords({ ...coords, x: parseInt(e.target.value) })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Y Position</label>
                <input
                  type="number"
                  value={coords.y}
                  onChange={(e) => setCoords({ ...coords, y: parseInt(e.target.value) })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {toolId === 'redact' && (
          <div className="space-y-4 p-6 bg-gray-50 rounded-2xl border border-gray-100">
            <p className="text-sm text-gray-500 mb-4">Draw a black box over sensitive data on the first page.</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">X Position</label>
                <input type="number" value={rect.x} onChange={(e) => setRect({ ...rect, x: parseInt(e.target.value) })} className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Y Position</label>
                <input type="number" value={rect.y} onChange={(e) => setRect({ ...rect, y: parseInt(e.target.value) })} className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Width</label>
                <input type="number" value={rect.width} onChange={(e) => setRect({ ...rect, width: parseInt(e.target.value) })} className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Height</label>
                <input type="number" value={rect.height} onChange={(e) => setRect({ ...rect, height: parseInt(e.target.value) })} className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none" />
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-sm font-medium">
            {error}
          </div>
        )}

        {isProcessing && (
          <div className="space-y-4 p-6 bg-gray-50 rounded-2xl border border-gray-100">
            <div className="flex justify-between items-center text-sm font-bold">
              <div className="flex items-center space-x-2">
                <Loader2 className="w-4 h-4 animate-spin text-black" />
                <span className="text-gray-600">
                  {toolId === 'ocr' ? 'Performing OCR...' : 
                   toolId === 'compress' ? 'Compressing PDF...' : 
                   toolId === 'grayscale' ? 'Converting to Grayscale...' : 
                   'Processing...'}
                </span>
              </div>
              <span className="text-black font-mono">{Math.round(progress)}%</span>
            </div>
            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-black"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ type: "spring", bounce: 0, duration: 0.5 }}
              />
            </div>
            <p className="text-[10px] text-gray-400 text-center uppercase tracking-widest font-bold">
              Please do not close this tab
            </p>
          </div>
        )}

        <div className="flex justify-center">
          <button
            onClick={handleProcess}
            disabled={
              (files.length === 0 && toolId !== 'text-to-pdf') || 
              isProcessing || 
              (toolId === 'text-to-pdf' && !inputText) ||
              (toolId === 'watermark' && !inputText) ||
              (toolId === 'protect' && !password) ||
              (toolId === 'unlock' && !password) ||
              ((toolId === 'delete-pages' || toolId === 'extract' || toolId === 'reorder') && !pageRange) ||
              (toolId === 'add-text' && !inputText) ||
              (toolId === 'add-signature' && !signatureFile) ||
              (toolId === 'compare' && files.length < 2)
            }
            className={
              "px-8 py-4 rounded-full font-semibold text-white transition-all flex items-center space-x-2 " +
              ((files.length === 0 && toolId !== 'text-to-pdf') || isProcessing || (toolId === 'text-to-pdf' && !inputText) || (toolId === 'watermark' && !inputText) || (toolId === 'protect' && !password) || (toolId === 'unlock' && !password) || ((toolId === 'delete-pages' || toolId === 'extract' || toolId === 'reorder') && !pageRange) || (toolId === 'add-text' && !inputText) || (toolId === 'add-signature' && !signatureFile) || (toolId === 'compare' && files.length < 2)
                ? "bg-gray-200 cursor-not-allowed" 
                : "bg-black hover:bg-gray-800 shadow-lg hover:shadow-xl active:scale-95")
            }
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <span>Process Files</span>
              </>
            )}
          </button>
        </div>
      </div>

      {toolId === 'pdf-to-jpg' && result && Array.isArray(result) && (
        <div className="mt-12 grid grid-cols-2 sm:grid-cols-3 gap-4">
          {(result as string[]).map((url, i) => (
            <div key={i} className="group relative aspect-[3/4] rounded-xl overflow-hidden border border-gray-100 shadow-sm">
              <img src={url} alt={`Page ${i+1}`} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <button 
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `page_${i+1}.jpg`;
                    link.click();
                  }}
                  className="p-2 bg-white rounded-full shadow-lg hover:scale-110 transition-transform"
                >
                  <Download className="w-5 h-5 text-black" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {(toolId === 'ocr' || toolId === 'pdf-to-text' || toolId === 'compare') && result && typeof result === 'string' && (
        <div className="mt-12 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold">{toolId === 'ocr' ? 'OCR Result' : 'Extracted Text'}</h3>
            <button 
              onClick={() => {
                const blob = new Blob([result], { type: 'text/plain' });
                downloadFile(blob, toolId === 'ocr' ? 'ocr_result.txt' : 'extracted_text.txt', 'text/plain');
              }}
              className="flex items-center text-sm font-medium text-black hover:underline"
            >
              <Download className="w-4 h-4 mr-1" />
              Download Text
            </button>
          </div>
          <div className="p-6 bg-white rounded-2xl border border-gray-100 shadow-sm font-mono text-sm whitespace-pre-wrap max-h-96 overflow-y-auto">
            {result}
          </div>
        </div>
      )}
    </div>
  );
};
