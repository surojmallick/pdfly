import React from 'react';
import { motion } from 'motion/react';
import { LucideIcon } from 'lucide-react';
import { cn } from '../lib/utils';

interface ToolCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  onClick: () => void;
  color?: string;
}

export const ToolCard: React.FC<ToolCardProps> = ({ title, description, icon: Icon, onClick, color = 'bg-white' }) => {
  return (
    <motion.div
      whileHover={{ scale: 1.02, translateY: -8 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={cn(
        "group cursor-pointer p-8 rounded-[2.5rem] border-2 border-transparent transition-all duration-300",
        "hover:shadow-[0_20px_50px_rgba(0,0,0,0.1)] hover:border-black/5",
        color
      )}
    >
      <div className="flex items-start justify-between mb-6">
        <div className="p-4 rounded-2xl bg-white shadow-sm group-hover:shadow-md transition-all">
          <Icon className="w-8 h-8" />
        </div>
      </div>
      <h3 className="text-2xl font-black text-gray-900 mb-2 tracking-tight leading-none">{title}</h3>
      <p className="text-sm font-medium opacity-70 leading-relaxed line-clamp-2">{description}</p>
    </motion.div>
  );
};
