import React from 'react';
import { motion } from 'motion/react';
import { LucideIcon } from 'lucide-react';
import { cn } from '../lib/utils';

interface Tool {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
}

interface ToolGroupCardProps {
  tool1: Tool;
  tool2: Tool;
  onToolClick: (id: string) => void;
}

export const ToolGroupCard: React.FC<ToolGroupCardProps> = ({ tool1, tool2, onToolClick }) => {
  return (
    <div className="bg-white rounded-[3rem] p-4 shadow-xl border-2 border-gray-50 flex flex-col sm:flex-row gap-4">
      {[tool1, tool2].map((tool) => (
        <motion.div
          key={tool.id}
          whileHover={{ scale: 1.02, backgroundColor: 'rgba(0,0,0,0.02)' }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onToolClick(tool.id)}
          className={cn(
            "flex-1 p-8 rounded-[2.5rem] cursor-pointer transition-all flex flex-col items-center text-center",
            tool.color
          )}
        >
          <div className="p-4 bg-white rounded-2xl shadow-sm mb-6">
            <tool.icon className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-black tracking-tight mb-2 leading-none">{tool.title}</h3>
          <p className="text-xs font-bold opacity-60 uppercase tracking-widest">{tool.id.replace(/-/g, ' ')}</p>
        </motion.div>
      ))}
    </div>
  );
};
