import { createContext, useContext, type ReactNode } from 'react';

export interface BranchItem {
  id: string;
  name: string;
  city?: string | null;
}

interface BranchContextValue {
  branches: BranchItem[];
  selectedBranch: BranchItem | null;
  selectedBranchId: string | null;
  branchesEnabled: boolean;
  setSelectedBranch: (b: BranchItem | null) => void;
}

const BranchContext = createContext<BranchContextValue>({
  branches: [],
  selectedBranch: null,
  selectedBranchId: null,
  branchesEnabled: false,
  setSelectedBranch: () => {},
});

export function BranchProvider({ children }: { children: ReactNode }) {
  return (
    <BranchContext.Provider
      value={{
        branches: [],
        selectedBranch: null,
        selectedBranchId: null,
        branchesEnabled: false,
        setSelectedBranch: () => {},
      }}
    >
      {children}
    </BranchContext.Provider>
  );
}

export function useBranch() {
  return useContext(BranchContext);
}
