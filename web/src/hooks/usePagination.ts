import { useState, useRef, useCallback } from 'react';

const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_COOKIE_NAME = 'issueListPageSize';

function getPageSizeFromCookie(): number {
  const cookies = document.cookie.split(';');
  for (const cookie of cookies) {
    const [name, val] = cookie.trim().split('=');
    if (name === PAGE_SIZE_COOKIE_NAME) {
      const value = Number(val);
      if ([10, 25, 50].includes(value)) {
        return value;
      }
    }
  }
  return DEFAULT_PAGE_SIZE;
}

interface UsePaginationResult {
  page: number;
  pageSize: number;
  total: number;
  pageRef: React.RefObject<number>;
  pageSizeRef: React.RefObject<number>;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  setTotal: (total: number) => void;
  resetPage: () => void;
}

export function usePagination(): UsePaginationResult {
  const [page, setPageState] = useState(1);
  const [pageSize, setPageSizeState] = useState(getPageSizeFromCookie);
  const [total, setTotal] = useState(0);

  const pageRef = useRef(page);
  const pageSizeRef = useRef(pageSize);

  const setPage = useCallback((newPage: number) => {
    setPageState(newPage);
    pageRef.current = newPage;
  }, []);

  const setPageSize = useCallback((newSize: number) => {
    setPageSizeState(newSize);
    pageSizeRef.current = newSize;
  }, []);

  const resetPage = useCallback(() => {
    setPageState(1);
    pageRef.current = 1;
  }, []);

  return {
    page,
    pageSize,
    total,
    pageRef,
    pageSizeRef,
    setPage,
    setPageSize,
    setTotal,
    resetPage,
  };
}
