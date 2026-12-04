/**
 * Custom Hook: useTicketFilters
 * Manages ticket search, status, priority, assignee, and sort filters.
 * - Persists active filters in the URL query string via useSearchParams (survives page refresh).
 * - Debounces keyword search input (~400ms) before updating the URL / triggering API calls.
 */
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

const FILTER_KEYS = ['search', 'status', 'priority', 'assignee', 'sort'];

export function useTicketFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Read active filter values directly from URL query string
  const status = searchParams.get('status') || '';
  const priority = searchParams.get('priority') || '';
  const assignee = searchParams.get('assignee') || '';
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'newest';

  // Local controlled input state for immediate typing responsiveness (debounced to URL)
  const [searchInput, setSearchInput] = useState(() => searchParams.get('search') || '');
  const debounceTimerRef = useRef(null);

  // Clean up debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  /**
   * Update a single filter key in URL query params
   */
  const updateUrlParam = useCallback(
    (key, value) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (!value || (key === 'sort' && value === 'newest')) {
            next.delete(key);
          } else {
            next.set(key, value);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  /**
   * Debounced search handler (~400ms) so the API is not called on every keystroke
   */
  const handleSearchChange = useCallback(
    (value) => {
      setSearchInput(value);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        updateUrlParam('search', value.trim());
      }, 400);
    },
    [updateUrlParam]
  );

  /**
   * Immediate filter update for dropdowns (status, priority, assignee, sort)
   */
  const setFilter = useCallback(
    (key, value) => {
      updateUrlParam(key, value);
    },
    [updateUrlParam]
  );

  /**
   * Clear all active filters and reset URL query string
   */
  const clearFilters = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setSearchInput('');
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        FILTER_KEYS.forEach((k) => next.delete(k));
        return next;
      },
      { replace: true }
    );
  }, [setSearchParams]);

  // Build normalized API query string
  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (priority) params.set('priority', priority);
    if (assignee) params.set('assignee', assignee);
    if (search) params.set('search', search);
    if (sort && sort !== 'newest') params.set('sort', sort);
    return params.toString();
  }, [status, priority, assignee, search, sort]);

  const activeFilterCount =
    (status ? 1 : 0) +
    (priority ? 1 : 0) +
    (assignee ? 1 : 0) +
    (search ? 1 : 0) +
    (sort !== 'newest' ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0 || Boolean(searchInput.trim());

  return {
    searchInput,
    search,
    status,
    priority,
    assignee,
    sort,
    queryString,
    activeFilterCount,
    hasActiveFilters,
    handleSearchChange,
    setFilter,
    clearFilters,
  };
}
