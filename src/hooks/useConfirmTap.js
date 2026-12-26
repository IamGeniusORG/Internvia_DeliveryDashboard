import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Two-tap confirmation guard for destructive actions (e.g., Skip order, Reset Demo).
 * First tap arms the control for `timeoutMs` (default 3s); second tap executes.
 */
export const useConfirmTap = (onConfirm, timeoutMs = 3000) => {
  const [armed, setArmed] = useState(false);
  const timerRef = useRef(null);

  const reset = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setArmed(false);
  }, []);

  useEffect(() => reset, [reset]);

  const trigger = useCallback(
    (...args) => {
      if (armed) {
        reset();
        onConfirm?.(...args);
        return true;
      }
      setArmed(true);
      timerRef.current = window.setTimeout(() => {
        setArmed(false);
        timerRef.current = null;
      }, timeoutMs);
      return false;
    },
    [armed, onConfirm, reset, timeoutMs]
  );

  return { armed, trigger, reset };
};
