import React from 'react';
import clsx from 'clsx';

interface BentoCardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  colSpan?: number;
  rowSpan?: number;
  step?: string;
}

export const BentoCard: React.FC<BentoCardProps> = ({
  children,
  className,
  title,
  colSpan = 3,
  rowSpan = 1,
  step
}) => {
  // Helper to determine if we should apply inline styles (legacy support)
  // If the user passes fully responsive classes like 'col-span-12', we might want to skip the inline style to avoid conflicts.
  // However, inline styles override classes. We need to make these optional.
  const style: React.CSSProperties = {};
  if (colSpan) style.gridColumn = `span ${colSpan}`;
  if (rowSpan) style.gridRow = `span ${rowSpan}`;

  // If specific responsive classes are detected in className, we suppress the inline grid styles
  // This is a naive but effective way to allow "lg:col-span-3" to win over "span 3" inline
  const hasResponsiveCol = className?.includes('col-span-');
  const hasResponsiveRow = className?.includes('row-span-');

  if (hasResponsiveCol) delete style.gridColumn;
  if (hasResponsiveRow) delete style.gridRow;

  return (
    <div
      className={clsx(
        'glass-panel p-6 flex flex-col relative overflow-hidden transition-all duration-300 hover:shadow-[0_4px_12px_rgba(0,0,0,0.5)]',
        className
      )}
      style={style}
    >
      <div className="flex items-center gap-3 mb-4">
        {step && (
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[#ffdbcf] border border-[#ff6d00] text-[#391e00] font-bold font-mono shrink-0">
            {step}
          </div>
        )}
        {title && (
          <h3 className="text-lg font-semibold text-[#ff6d00] uppercase tracking-wider flex items-center gap-2 flex-grow min-w-0">
            <span className="truncate">{title}</span>
            <div className="h-[1px] flex-grow bg-gradient-to-r from-[#ff6d00] to-transparent" />
          </h3>
        )}
      </div>
      <div className="flex-grow flex flex-col min-h-0">
        {children}
      </div>
    </div>
  );
};
