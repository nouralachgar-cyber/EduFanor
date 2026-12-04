import { useEffect, useRef, useState } from 'react';

/**
 * TIFA State Hook
 * Manages TIFA's mood, state, and animation timing.
 * Connects to real student activity data where available.
 */
export function useTifaState({ reduceMotion = false } = {}) {
  const [state, setState] = useState('resting');
  const [level, setLevel] = useState(1);
  const [accessories, setAccessories] = useState([]);
  const clockRef = useRef(0);

  // Transition timer — auto-cycle through states based on activity
  useEffect(() => {
    let timeoutRef = null;

    const startTransition = () => {
      // Clear any existing timer
      if (timeoutRef) {
        clearTimeout(timeoutRef);
        timeoutRef = null;
      }

      // resting -> happy (quick welcome), then back to resting
      if (state === 'resting') {
        setState('happy');
        timeoutRef = setTimeout(() => {
          if (!timeoutRef) return; // guard if already cleared
          setState('resting');
          // Auto-advance level every 3 cycles
          setLevel((prev) => Math.min(prev + 1, 5));
        }, 3000);
      }
    };

    // Start the cycle
    startTransition();

    return () => {
      if (timeoutRef) clearTimeout(timeoutRef);
    };
  }, [state]);

  // Manual state setter for integration with real events
  const setStateByEvent = (newState, messageKey, messageAr, t) => {
    setState(newState);
    // Message is handled by the caller — this just changes the visual state
  };

  return {
    state,
    level,
    accessories,
    setState: setStateByEvent,
    clock: clockRef,
    reduceMotion,
  };
}
