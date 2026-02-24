import { useState, useEffect, useRef, useCallback } from 'react';
import type { IssueStatus } from '../types/issue';

const SEARCH_DEBOUNCE_MS = 300;

interface UseIssueFilterResult {
  searchQuery: string;
  debouncedSearch: string;
  selectedStatus: IssueStatus | null;
  searchRef: React.RefObject<string>;
  statusRef: React.RefObject<IssueStatus | null>;
  setSearchQuery: (query: string) => void;
  setSelectedStatus: (status: IssueStatus | null) => void;
}

export function useIssueFilter(): UseIssueFilterResult {
  const [searchQuery, setSearchQueryState] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedStatus, setSelectedStatusState] = useState<IssueStatus | null>(null);

  const searchRef = useRef(debouncedSearch);
  const statusRef = useRef(selectedStatus);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      searchRef.current = searchQuery;
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    statusRef.current = selectedStatus;
  }, [selectedStatus]);

  const setSearchQuery = useCallback((query: string) => {
    setSearchQueryState(query);
  }, []);

  const setSelectedStatus = useCallback((status: IssueStatus | null) => {
    setSelectedStatusState(status);
  }, []);

  return {
    searchQuery,
    debouncedSearch,
    selectedStatus,
    searchRef,
    statusRef,
    setSearchQuery,
    setSelectedStatus,
  };
}
