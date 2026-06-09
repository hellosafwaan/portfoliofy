import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GlobalSidebar } from './GlobalSidebar';
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';

export function ClientLayoutWrapper({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        if (e.shiftKey) {
          setIsOpen(true);
          window.dispatchEvent(new CustomEvent('toggleExploreMode'));
        } else {
          setIsOpen((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (window.innerWidth < 768) setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.documentElement.style.setProperty('--sidebar-offset', isOpen ? '260px' : '0px');
  }, [isOpen]);

  return (
    <TooltipProvider delayDuration={0}>
      <div className="relative flex min-h-screen w-full overflow-x-hidden bg-surface-1 font-sans">
        {/* Sliding Sidebar */}
        <motion.div
          className="fixed left-0 top-0 z-40 h-full w-[330px] print:hidden"
          initial={{ x: -330 }}
          animate={{ x: isOpen ? 0 : -330 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        >
          <GlobalSidebar />
        </motion.div>

        <motion.div
          animate={{ x: isOpen ? 260 : 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className={`relative z-10 flex min-h-screen flex-1 flex-col bg-surface-1 print:!transform-none print:shadow-none ${isOpen ? 'shadow-[-20px_0_40px_-10px_rgba(0,0,0,0.05)]' : ''}`}
        >
          {children}
        </motion.div>

        <motion.div
          className="fixed bottom-6 left-6 z-50 flex items-center gap-3 print:hidden"
          animate={{ x: isOpen ? 260 : 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        >
          <Tooltip>
            <TooltipTrigger asChild>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsOpen(!isOpen)}
                className="flex size-[48px] flex-col items-center justify-center gap-1 rounded-full border border-border-subtle bg-surface-1 shadow-sm outline-none transition-colors"
              >
                <div className="flex flex-col gap-[5px]">
                  <div className="h-[1.5px] w-[18px] rounded-full bg-content-primary" />
                  <div className="h-[1.5px] w-[18px] rounded-full bg-content-primary" />
                  <div className="h-[1.5px] w-[12px] rounded-full bg-content-primary" />
                </div>
              </motion.button>
            </TooltipTrigger>
            <TooltipContent
              side="top"
              sideOffset={12}
              className="flex items-center gap-1.5 rounded-lg border-none bg-[#111] px-3 py-1.5 text-[13px] font-medium text-white shadow-md"
            >
              <span>Menu</span>
              <span className="text-[11px] tracking-tighter opacity-60">⌘E</span>
            </TooltipContent>
          </Tooltip>
        </motion.div>
      </div>
    </TooltipProvider>
  );
}
