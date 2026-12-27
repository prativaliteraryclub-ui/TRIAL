import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/src/lib/utils';

export interface SlideTabItem {
  id: string;
  label: string;
}

interface SlideTabsProps {
  items: SlideTabItem[];
  activeId: string;
  onSelect: (id: string) => void;
  className?: string;
}

export function SlideTabs({ items, activeId, onSelect, className }: SlideTabsProps) {
  const [position, setPosition] = useState({ left: 0, width: 0, opacity: 0 });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const tabsRef = useRef<(HTMLLIElement | null)[]>([]);

  const snapToActive = () => {
    setHoveredId(null);
    const idx = items.findIndex((i) => i.id === activeId);
    const el = tabsRef.current[idx >= 0 ? idx : 0];
    if (el) {
      setPosition({
        left: el.offsetLeft,
        width: el.getBoundingClientRect().width,
        opacity: 1,
      });
    }
  };

  useEffect(() => {
    snapToActive();
    const onResize = () => snapToActive();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, items.length]);

  const highlightedId = hoveredId ?? activeId;

  return (
    <ul
      onMouseLeave={snapToActive}
      className={cn(
        'relative flex w-fit items-center rounded-full border border-[var(--sc-border)] bg-[var(--sc-bg)] p-1',
        className
      )}
    >
      {items.map((item, i) => {
        const isHighlighted = item.id === highlightedId;
        return (
          <li
            key={item.id}
            ref={(el) => {
              tabsRef.current[i] = el;
            }}
            onClick={() => onSelect(item.id)}
            onMouseEnter={(e) => {
              const el = e.currentTarget;
              setHoveredId(item.id);
              setPosition({
                left: el.offsetLeft,
                width: el.getBoundingClientRect().width,
                opacity: 1,
              });
            }}
            className={cn(
              'relative z-10 flex h-8 cursor-pointer items-center px-3.5 text-[12.5px] font-medium transition-colors whitespace-nowrap select-none',
              isHighlighted
                ? 'text-[var(--sc-primary-ink)]'
                : 'text-[var(--sc-text-subtle)] hover:text-[var(--sc-text)]'
            )}
          >
            {item.label}
          </li>
        );
      })}

      <motion.li
        aria-hidden="true"
        animate={position}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="absolute z-0 top-1 bottom-1 rounded-full bg-[var(--sc-primary)]"
      />
    </ul>
  );
}
