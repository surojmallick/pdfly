import React from 'react';
import { FileText, Github, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LayoutProps {
  children: React.ReactNode;
  onHome: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, onHome }) => {
  return (
    <div className="min-h-screen bg-[#F9FAFB] text-gray-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/70 backdrop-blur-xl border-b border-gray-100/50">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10">
          <div className="flex justify-between items-center h-20">
            <div 
              className="flex items-center space-x-3 cursor-pointer group"
              onClick={onHome}
            >
              <div className="p-2.5 bg-blue-600 rounded-2xl group-hover:rotate-12 transition-all shadow-lg shadow-blue-500/20">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-black tracking-tighter">PDFly</span>
            </div>
            
            <div className="hidden md:flex items-center space-x-10">
              <a href="#" className="text-sm font-bold text-gray-500 hover:text-blue-600 transition-colors uppercase tracking-widest">Tools</a>
              <a href="#" className="text-sm font-bold text-gray-500 hover:text-blue-600 transition-colors uppercase tracking-widest">Privacy</a>
              <button className="px-6 py-3 bg-black text-white text-sm font-black rounded-2xl hover:bg-blue-600 transition-all shadow-xl hover:shadow-blue-500/20 uppercase tracking-widest">
                Support
              </button>
            </div>

            <div className="md:hidden p-2 bg-gray-100 rounded-xl">
              <Menu className="w-6 h-6 text-gray-900" />
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <AnimatePresence mode="wait">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-100 py-12 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center space-x-2 mb-4">
                <FileText className="w-6 h-6 text-black" />
                <span className="text-xl font-bold">PDFly</span>
              </div>
              <p className="text-gray-500 text-sm max-w-xs leading-relaxed">
                The ultimate client-side PDF utility. Your files never leave your browser, ensuring maximum privacy and security.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-900 mb-4 uppercase tracking-wider">Product</h4>
              <ul className="space-y-2">
                <li><a href="#" className="text-sm text-gray-500 hover:text-black">All Tools</a></li>
                <li><a href="#" className="text-sm text-gray-500 hover:text-black">Compress PDF</a></li>
                <li><a href="#" className="text-sm text-gray-500 hover:text-black">Merge PDF</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-900 mb-4 uppercase tracking-wider">Legal</h4>
              <ul className="space-y-2">
                <li><a href="#" className="text-sm text-gray-500 hover:text-black">Privacy Policy</a></li>
                <li><a href="#" className="text-sm text-gray-500 hover:text-black">Terms of Service</a></li>
                <li><a href="#" className="text-sm text-gray-500 hover:text-black">Cookie Policy</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-100 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-gray-400">© 2024 PDFly. All rights reserved.</p>
            <div className="flex space-x-6 mt-4 md:mt-0">
              <Github className="w-5 h-5 text-gray-400 hover:text-black cursor-pointer" />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
