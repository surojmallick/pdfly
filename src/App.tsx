import React, { useState } from 'react';
import { motion } from 'motion/react';
import { cn } from './lib/utils';
import { Layout } from './components/Layout';
import { ToolGroupCard } from './components/ToolGroupCard';
import { ToolView } from './components/ToolView';
import { 
  Merge, 
  Split, 
  Image as ImageIcon, 
  FileImage, 
  RotateCw, 
  Trash2, 
  Maximize, 
  Layers,
  Zap,
  ShieldCheck,
  Globe,
  Type,
  Lock,
  Scan,
  Minimize2,
  Unlock,
  Stamp,
  Hash,
  Wrench,
  Info,
  ArrowUpDown,
  ExternalLink,
  FileText,
  Search,
  Sparkles
} from 'lucide-react';

const TOOLS = [
  {
    id: 'merge',
    title: 'Merge PDF',
    description: 'Combine multiple PDF files into one document in seconds.',
    icon: Merge,
    color: 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-600'
  },
  {
    id: 'split',
    title: 'Split PDF',
    description: 'Extract pages from your PDF or save each page as a separate PDF.',
    icon: Split,
    color: 'bg-purple-500/10 hover:bg-purple-500/20 text-purple-600'
  },
  {
    id: 'jpg-to-pdf',
    title: 'JPG to PDF',
    description: 'Convert JPG, PNG, and other images to PDF documents.',
    icon: ImageIcon,
    color: 'bg-orange-500/10 hover:bg-orange-500/20 text-orange-600'
  },
  {
    id: 'pdf-to-jpg',
    title: 'PDF to JPG',
    description: 'Extract images from your PDF or convert each page to a JPG.',
    icon: FileImage,
    color: 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600'
  },
  {
    id: 'text-to-pdf',
    title: 'Text to PDF',
    description: 'Create PDF documents from plain text (English & Bengali).',
    icon: Type,
    color: 'bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600'
  },
  {
    id: 'compress',
    title: 'Compress PDF',
    description: 'Reduce the file size of your PDF while maintaining quality.',
    icon: Minimize2,
    color: 'bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-600'
  },
  {
    id: 'ocr',
    title: 'PDF OCR',
    description: 'Extract text from scanned PDFs using optical character recognition.',
    icon: Scan,
    color: 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-600'
  },
  {
    id: 'pdf-to-text',
    title: 'PDF to Text',
    description: 'Extract searchable text from your PDF documents instantly.',
    icon: Type,
    color: 'bg-teal-500/10 hover:bg-teal-500/20 text-teal-600'
  },
  {
    id: 'protect',
    title: 'Protect PDF',
    description: 'Secure your PDF with a password and restrict permissions.',
    icon: Lock,
    color: 'bg-slate-500/10 hover:bg-slate-500/20 text-slate-600'
  },
  {
    id: 'unlock',
    title: 'Unlock PDF',
    description: 'Remove password protection from your PDF files.',
    icon: Unlock,
    color: 'bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-600'
  },
  {
    id: 'rotate',
    title: 'Rotate PDF',
    description: 'Rotate your PDF pages and save them permanently.',
    icon: RotateCw,
    color: 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-600'
  },
  {
    id: 'delete-pages',
    title: 'Delete Pages',
    description: 'Remove unwanted pages from your PDF document.',
    icon: Trash2,
    color: 'bg-red-500/10 hover:bg-red-500/20 text-red-600'
  },
  {
    id: 'grayscale',
    title: 'Grayscale PDF',
    description: 'Convert your color PDF to black and white for easier printing.',
    icon: Layers,
    color: 'bg-gray-500/10 hover:bg-gray-500/20 text-gray-600'
  },
  {
    id: 'watermark',
    title: 'Add Watermark',
    description: 'Add a text watermark to all pages of your PDF.',
    icon: Stamp,
    color: 'bg-yellow-600/10 hover:bg-yellow-600/20 text-yellow-700'
  },
  {
    id: 'page-numbers',
    title: 'Page Numbers',
    description: 'Add page numbers to your PDF document automatically.',
    icon: Hash,
    color: 'bg-sky-500/10 hover:bg-sky-500/20 text-sky-600'
  },
  {
    id: 'repair',
    title: 'Repair PDF',
    description: 'Fix corrupted or broken PDF files with our repair tool.',
    icon: Wrench,
    color: 'bg-amber-600/10 hover:bg-amber-600/20 text-amber-700'
  },
  {
    id: 'metadata',
    title: 'Edit Metadata',
    description: 'Change the title, author, and subject of your PDF.',
    icon: Info,
    color: 'bg-violet-500/10 hover:bg-violet-500/20 text-violet-600'
  },
  {
    id: 'reorder',
    title: 'Reorder Pages',
    description: 'Drag and drop to rearrange the pages of your PDF.',
    icon: ArrowUpDown,
    color: 'bg-lime-500/10 hover:bg-lime-500/20 text-lime-600'
  },
  {
    id: 'extract',
    title: 'Extract Pages',
    description: 'Save specific pages as a new PDF document.',
    icon: ExternalLink,
    color: 'bg-fuchsia-500/10 hover:bg-fuchsia-500/20 text-fuchsia-600'
  },
  {
    id: 'add-text',
    title: 'Add Text',
    description: 'Add custom text to the first page of your PDF.',
    icon: Type,
    color: 'bg-blue-600/10 hover:bg-blue-600/20 text-blue-700'
  },
  {
    id: 'add-signature',
    title: 'Add Signature',
    description: 'Add a signature image to your PDF document.',
    icon: Stamp,
    color: 'bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-700'
  },
  {
    id: 'redact',
    title: 'Redact PDF',
    description: 'Black out sensitive information permanently.',
    icon: ShieldCheck,
    color: 'bg-red-900/10 hover:bg-red-900/20 text-red-900'
  },
  {
    id: 'compare',
    title: 'Compare PDFs',
    description: 'Compare the text content of two PDF documents.',
    icon: Layers,
    color: 'bg-zinc-500/10 hover:bg-zinc-500/20 text-zinc-600'
  },
  {
    id: 'pdf-to-word',
    title: 'PDF to Word',
    description: 'Convert PDF to editable Word document (Text only).',
    icon: FileText,
    color: 'bg-blue-400/10 hover:bg-blue-400/20 text-blue-500'
  }
];

export default function App() {
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredTools = TOOLS.filter(t => 
    t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const currentTool = TOOLS.find(t => t.id === activeTool);

  return (
    <Layout onHome={() => setActiveTool(null)}>
      {!activeTool ? (
        <div className="space-y-12">
          {/* Hero Section */}
          <section className="text-center max-w-3xl mx-auto py-16">
            <div className="inline-flex items-center space-x-2 px-3 py-1 bg-black/5 rounded-full mb-6">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span className="text-xs font-bold uppercase tracking-wider">All-in-one PDF Powerhouse</span>
            </div>
            <h1 className="text-6xl md:text-8xl font-black tracking-tighter text-gray-900 mb-8 leading-[0.9]">
              Master your <span className="text-blue-600">PDFs.</span>
            </h1>
            
            <div className="relative max-w-xl mx-auto group">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-black transition-colors" />
              <input 
                type="text"
                placeholder="Search for a tool (e.g., merge, compress, ocr...)"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-14 pr-6 py-5 bg-white border-2 border-gray-100 rounded-3xl shadow-xl focus:border-black focus:ring-0 outline-none transition-all text-lg"
              />
            </div>
          </section>

          {/* Tools Grid */}
          <section className="px-4">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-3xl font-black text-gray-900 tracking-tight">
                {searchTerm ? `Results for "${searchTerm}"` : 'All Tools'}
              </h2>
              <span className="text-sm font-bold text-gray-400 uppercase tracking-widest">{filteredTools.length} Tools Available</span>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {Array.from({ length: Math.ceil(filteredTools.length / 2) }, (_, i) => {
                const tool1 = filteredTools[i * 2];
                const tool2 = filteredTools[i * 2 + 1];
                
                if (!tool2) {
                  return (
                    <div key={tool1.id} className="bg-white rounded-[3rem] p-4 shadow-xl border-2 border-gray-50">
                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setActiveTool(tool1.id)}
                        className={cn(
                          "p-8 rounded-[2.5rem] cursor-pointer transition-all flex flex-col items-center text-center",
                          tool1.color
                        )}
                      >
                        <div className="p-4 bg-white rounded-2xl shadow-sm mb-6">
                          <tool1.icon className="w-8 h-8" />
                        </div>
                        <h3 className="text-xl font-black tracking-tight mb-2 leading-none">{tool1.title}</h3>
                        <p className="text-xs font-bold opacity-60 uppercase tracking-widest">{tool1.id.replace(/-/g, ' ')}</p>
                      </motion.div>
                    </div>
                  );
                }
                
                return (
                  <ToolGroupCard 
                    key={`${tool1.id}-${tool2.id}`}
                    tool1={tool1}
                    tool2={tool2}
                    onToolClick={setActiveTool}
                  />
                );
              })}
            </div>
            
            {filteredTools.length === 0 && (
              <div className="text-center py-20 bg-gray-50 rounded-[3rem] border-2 border-dashed border-gray-200">
                <p className="text-xl text-gray-400 font-medium">No tools found matching your search.</p>
                <button 
                  onClick={() => setSearchTerm('')}
                  className="mt-4 text-black font-bold underline"
                >
                  Clear search
                </button>
              </div>
            )}
          </section>

        </div>
      ) : (
        <ToolView
          toolId={currentTool!.id}
          title={currentTool!.title}
          description={currentTool!.description}
          onBack={() => setActiveTool(null)}
        />
      )}
    </Layout>
  );
}
