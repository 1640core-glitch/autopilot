import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAutoRefresh } from './useAutoRefresh';

describe('useAutoRefresh', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(document, 'cookie', {
      writable: true,
      value: '',
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns initial state with autoRefresh disabled', () => {
    const onRefresh = vi.fn();
    const { result } = renderHook(() => useAutoRefresh(onRefresh));

    expect(result.current.autoRefresh).toBe(false);
    expect(result.current.countdown).toBe(15);
    expect(result.current.refreshTrigger).toBe(0);
  });

  it('returns initial state with custom interval', () => {
    const onRefresh = vi.fn();
    const { result } = renderHook(() => useAutoRefresh(onRefresh, 30));

    expect(result.current.countdown).toBe(30);
  });

  it('reads autoRefresh from cookie', () => {
    document.cookie = 'autoRefresh=true';
    const onRefresh = vi.fn();
    const { result } = renderHook(() => useAutoRefresh(onRefresh));

    expect(result.current.autoRefresh).toBe(true);
  });

  it('toggleAutoRefresh enables auto refresh', () => {
    const onRefresh = vi.fn();
    const { result } = renderHook(() => useAutoRefresh(onRefresh));

    act(() => {
      result.current.toggleAutoRefresh();
    });

    expect(result.current.autoRefresh).toBe(true);
    expect(document.cookie).toContain('autoRefresh=true');
  });

  it('toggleAutoRefresh disables auto refresh', () => {
    document.cookie = 'autoRefresh=true';
    const onRefresh = vi.fn();
    const { result } = renderHook(() => useAutoRefresh(onRefresh));

    act(() => {
      result.current.toggleAutoRefresh();
    });

    expect(result.current.autoRefresh).toBe(false);
    expect(document.cookie).toContain('autoRefresh=false');
  });

  it('does not decrement countdown when autoRefresh is disabled', () => {
    const onRefresh = vi.fn();
    const { result } = renderHook(() => useAutoRefresh(onRefresh));

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(result.current.countdown).toBe(15);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it('decrements countdown when autoRefresh is enabled', () => {
    document.cookie = 'autoRefresh=true';
    const onRefresh = vi.fn();
    const { result } = renderHook(() => useAutoRefresh(onRefresh));

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.countdown).toBe(14);
  });

  it('calls onRefresh when countdown reaches zero', () => {
    document.cookie = 'autoRefresh=true';
    const onRefresh = vi.fn();
    renderHook(() => useAutoRefresh(onRefresh));

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('resets countdown after refresh', () => {
    document.cookie = 'autoRefresh=true';
    const onRefresh = vi.fn();
    const { result } = renderHook(() => useAutoRefresh(onRefresh));

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(result.current.countdown).toBe(15);
  });

  it('increments refreshTrigger after refresh', () => {
    document.cookie = 'autoRefresh=true';
    const onRefresh = vi.fn();
    const { result } = renderHook(() => useAutoRefresh(onRefresh));

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(result.current.refreshTrigger).toBe(1);
  });

  it('calls onRefresh multiple times', () => {
    document.cookie = 'autoRefresh=true';
    const onRefresh = vi.fn();
    const { result } = renderHook(() => useAutoRefresh(onRefresh));

    act(() => {
      vi.advanceTimersByTime(45000);
    });

    expect(onRefresh).toHaveBeenCalledTimes(3);
    expect(result.current.refreshTrigger).toBe(3);
  });

  it('resets countdown when autoRefresh is disabled', () => {
    document.cookie = 'autoRefresh=true';
    const onRefresh = vi.fn();
    const { result } = renderHook(() => useAutoRefresh(onRefresh, 30));

    act(() => {
      vi.advanceTimersByTime(10000);
    });

    expect(result.current.countdown).toBe(20);

    act(() => {
      result.current.toggleAutoRefresh();
    });

    expect(result.current.countdown).toBe(30);
  });

  it('uses custom interval for countdown', () => {
    document.cookie = 'autoRefresh=true';
    const onRefresh = vi.fn();
    const { result } = renderHook(() => useAutoRefresh(onRefresh, 5));

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(result.current.countdown).toBe(5);
  });

  it('clears interval on unmount', () => {
    document.cookie = 'autoRefresh=true';
    const onRefresh = vi.fn();
    const { unmount } = renderHook(() => useAutoRefresh(onRefresh));

    unmount();

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(onRefresh).not.toHaveBeenCalled();
  });

  it('handles cookie with multiple values', () => {
    document.cookie = 'other=value; autoRefresh=true; another=test';
    const onRefresh = vi.fn();
    const { result } = renderHook(() => useAutoRefresh(onRefresh));

    expect(result.current.autoRefresh).toBe(true);
  });

  it('defaults to false when cookie value is not true', () => {
    document.cookie = 'autoRefresh=false';
    const onRefresh = vi.fn();
    const { result } = renderHook(() => useAutoRefresh(onRefresh));

    expect(result.current.autoRefresh).toBe(false);
  });
});
