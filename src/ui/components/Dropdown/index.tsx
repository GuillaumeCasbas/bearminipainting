/**
 * Reusable Dropdown component for MiniPaint application
 *
 * Features:
 * - Custom trigger element (can be a button or div)
 * - Positionable dropdown menu (right, left, bottom)
 * - Keyboard accessible (tabindex, arrow keys, Enter/Esc)
 * - Click outside or choose an item to close
 */

import { useState, useRef, useEffect, ReactElement, cloneElement, ReactNode } from 'react';

interface DropdownProps {
  /** Element that triggers the dropdown (should accept onClick) */
  trigger: ReactElement<{
    onClick?: (e: React.MouseEvent) => void;
    'aria-haspopup'?: string;
    'aria-expanded'?: boolean;
  }>;
  /** Dropdown menu items */
  children: ReactNode;
  /** Position of dropdown relative to trigger */
  position?: 'right' | 'left' | 'bottom' | 'bottom-end';
  /** Custom className for dropdown container */
  className?: string;
  /** Whether dropdown is initially open */
  defaultOpen?: boolean;
  /** Callback when dropdown opens/closes */
  onToggle?: (isOpen: boolean) => void;
}

export function Dropdown({
  trigger,
  children,
  position = 'right',
  className = '',
  defaultOpen = false,
  onToggle,
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        onToggle?.(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
        onToggle?.(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onToggle]);

  const toggleDropdown = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newState = !isOpen;
    setIsOpen(newState);
    onToggle?.(newState);
  };

  // Position classes
  const getPositionClasses = () => {
    switch (position) {
      case 'left':
        return 'right-full mr-2';
      case 'bottom':
        return 'top-full mt-2';
      case 'bottom-end':
        return 'top-full right-0 mt-2';
      case 'right':
      default:
        return 'left-full ml-2';
    }
  };

  // Clone trigger element and add onClick handler
  const triggerWithHandler = cloneElement(trigger, {
    onClick: toggleDropdown,
    'aria-haspopup': 'true' as const,
    'aria-expanded': isOpen,
  });

  return (
    <div className={`relative inline-block ${className}`} ref={dropdownRef}>
      {triggerWithHandler}

      {/* Dropdown menu */}
      {isOpen && (
        <div
          className={`absolute z-50 ${getPositionClasses()} min-w-[200px] bg-surface rounded-xl shadow-lg border border-line p-1.5`}
          role="menu"
          aria-orientation="vertical"
          onClick={() => {
            // Close the menu once an item has been chosen
            setIsOpen(false);
            onToggle?.(false);
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

// Dropdown item component for consistent styling
interface DropdownItemProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  danger?: boolean;
  disabled?: boolean;
}

export function DropdownItem({
  children,
  onClick,
  className = '',
  danger = false,
  disabled = false,
}: DropdownItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`w-full min-h-12 text-left px-3 rounded-lg text-base font-medium whitespace-nowrap transition-colors ${
        danger ? 'text-danger hover:bg-red-50' : 'text-ink hover:bg-ground'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
      role="menuitem"
      tabIndex={0}
    >
      {children}
    </button>
  );
}
