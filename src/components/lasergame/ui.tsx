'use client';
import { motion, type HTMLMotionProps, type Variants } from 'framer-motion';
import type { ReactNode } from 'react';
import Icon, { type IconName } from './Icon';

export const screenVariants: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 220, damping: 22, staggerChildren: 0.06 } },
  exit: { opacity: 0, y: -24, scale: 1.03, transition: { duration: 0.18 } },
};

export const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 },
};

export type Tone = 'cyan' | 'pink' | 'gold' | 'green' | 'red' | 'violet';

type Props = Omit<HTMLMotionProps<'button'>, 'children'> & { icon?: IconName; tone?: Tone; children?: ReactNode };

export function Button({ className = 'btn', icon, tone = 'cyan', children, ...props }: Props) {
  return (
    <motion.button
      type="button"
      className={`${className} tone-${tone}`}
      whileHover={{ y: -3, scale: 1.04 }}
      whileTap={{ y: 2, scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 420, damping: 18 }}
      {...props}
    >
      {icon && <span className="ico"><Icon name={icon} /></span>}
      {children}
    </motion.button>
  );
}
