import React, { useState, useRef, useEffect } from 'react';
import '../../styles/components/layout.css';

export const SplitPanel: React.FC<{ left: React.ReactNode; right: React.ReactNode; initialLeftWidth?: number }> = ({ left, right, initialLeftWidth = 250 }) => {
  const [leftWidth, setLeftWidth] = useState(initialLeftWidth);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !containerRef.current) return;
      const containerRect = containerRef.current.getBoundingClientRect();
      const newWidth = e.clientX - containerRect.left;
      if (newWidth > 100 && newWidth < containerRect.width - 100) {
        setLeftWidth(newWidth);
      }
    };
    const handleMouseUp = () => setIsDragging(false);

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  return (
    <div className="split-panel" ref={containerRef}>
      <div style={{ width: leftWidth, overflow: 'auto' }}>{left}</div>
      <div className="split-panel-resizer" onMouseDown={() => setIsDragging(true)} />
      <div style={{ flex: 1, overflow: 'auto' }}>{right}</div>
    </div>
  );
};
