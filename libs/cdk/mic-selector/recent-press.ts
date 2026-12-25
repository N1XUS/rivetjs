// Browser globals live in `.ts` modules: `index.tsx` is also compiled for the server (RV2001).

/** Someone just pressed or typed on the page. True where the browser does not say. */
export const hasRecentPress = (): boolean => navigator.userActivation?.isActive !== false;
