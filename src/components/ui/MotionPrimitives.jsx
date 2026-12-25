import { motion } from 'framer-motion';
import { EASE_SMOOTH, SPRING_SNAPPY } from '@/utils/motion';

export const PageTransition = ({ children, className = '' }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -10 }}
    transition={{ duration: 0.32, ease: EASE_SMOOTH }}
    className={className}
  >
    {children}
  </motion.div>
);

export const RevealBlock = ({
  children,
  delay = 0,
  className = '',
}) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.18 }}
    transition={{ duration: 0.5, delay, ease: EASE_SMOOTH }}
    className={className}
  >
    {children}
  </motion.div>
);

export const BackdropOverlay = ({ children, onClose, className = '' }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.2 }}
    onClick={(event) => {
      if (event.target === event.currentTarget && onClose) onClose();
    }}
    className={className}
  >
    {children}
  </motion.div>
);

export const SlideDrawer = ({ children, className = '' }) => (
  <motion.div
    initial={{ x: '100%' }}
    animate={{ x: 0 }}
    exit={{ x: '100%' }}
    transition={SPRING_SNAPPY}
    className={className}
  >
    {children}
  </motion.div>
);

export const PopModal = ({ children, className = '' }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.94, y: 16 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    exit={{ opacity: 0, scale: 0.96, y: 10 }}
    transition={SPRING_SNAPPY}
    className={className}
  >
    {children}
  </motion.div>
);
