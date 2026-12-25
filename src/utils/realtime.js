export const createRealtimeBus = (channelName, onMessage) => {
  if (typeof window === 'undefined') {
    return { post: () => {}, close: () => {} };
  }

  let channel = null;
  if ('BroadcastChannel' in window) {
    try {
      channel = new BroadcastChannel(channelName);
      channel.onmessage = (event) => {
        if (event?.data) onMessage(event.data);
      };
    } catch {
      channel = null;
    }
  }

  const handleStorage = (event) => {
    if (!event.newValue || !event.key) return;
    if (event.key === 'internvia_delivery_v1') {
      try {
        onMessage({ type: 'SYNC_STORAGE', payload: JSON.parse(event.newValue) });
      } catch {
        // Ignore malformed cross-tab payloads.
      }
    }
  };

  window.addEventListener('storage', handleStorage);

  return {
    post: (message) => {
      if (channel) {
        try {
          channel.postMessage(message);
        } catch {
          // Channel may already be closed.
        }
      }
    },
    close: () => {
      window.removeEventListener('storage', handleStorage);
      if (channel) {
        try {
          channel.close();
        } catch {
          // Safe close.
        }
      }
    },
  };
};
