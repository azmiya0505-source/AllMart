import type { ElementType, ReactNode } from 'react';
import { cn } from '../../lib/cn';

export interface ContainerProps {
  as?: ElementType;
  className?: string;
  children: ReactNode;
}

/**
 * Shared fluid page-width container: spans full viewport width with clamped side gutters
 * (~16px on mobile, ~24px on tablet, capped at 32px on desktop).
 */
export function Container({ as: Component = 'div', className, children }: ContainerProps) {
  return (
    <Component className={cn('mx-auto w-full max-w-none px-[clamp(16px,2vw,32px)]', className)}>
      {children}
    </Component>
  );
}
