import { createContext, useContext } from 'react';

export const SuiteContext = createContext(null);

/** Everything a tab needs: token, repos, selection, batch runner, undo log, logging. */
export function useSuite() {
  const ctx = useContext(SuiteContext);
  if (!ctx) throw new Error('useSuite must be used inside <SuiteContext.Provider>');
  return ctx;
}
