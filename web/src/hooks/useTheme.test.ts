import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTheme } from './useTheme';

describe('useTheme', () => {
  const localStorageMock = {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
    length: 0,
    key: vi.fn(),
  };

  const matchMediaMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, 'localStorage', {
      value: localStorageMock,
      writable: true,
    });
    Object.defineProperty(window, 'matchMedia', {
      value: matchMediaMock,
      writable: true,
    });
    document.documentElement.classList.remove('dark', 'gradient');
  });

  afterEach(() => {
    document.documentElement.classList.remove('dark', 'gradient');
  });

  it('returns dark theme when stored in localStorage', () => {
    localStorageMock.getItem.mockReturnValue('dark');
    matchMediaMock.mockReturnValue({ matches: false });

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe('dark');
  });

  it('returns light theme when stored in localStorage', () => {
    localStorageMock.getItem.mockReturnValue('light');
    matchMediaMock.mockReturnValue({ matches: true });

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe('light');
  });

  it('uses system preference when no stored theme (prefers dark)', () => {
    localStorageMock.getItem.mockReturnValue(null);
    matchMediaMock.mockReturnValue({ matches: true });

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe('dark');
  });

  it('uses system preference when no stored theme (prefers light)', () => {
    localStorageMock.getItem.mockReturnValue(null);
    matchMediaMock.mockReturnValue({ matches: false });

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe('light');
  });

  it('setTheme updates theme and localStorage', () => {
    localStorageMock.getItem.mockReturnValue('dark');
    matchMediaMock.mockReturnValue({ matches: true });

    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.setTheme('light');
    });

    expect(result.current.theme).toBe('light');
    expect(localStorageMock.setItem).toHaveBeenCalledWith('theme', 'light');
  });

  it('toggle switches from dark to light', () => {
    localStorageMock.getItem.mockReturnValue('dark');
    matchMediaMock.mockReturnValue({ matches: true });

    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.toggle();
    });

    expect(result.current.theme).toBe('light');
  });

  it('toggle switches from light to gradient', () => {
    localStorageMock.getItem.mockReturnValue('light');
    matchMediaMock.mockReturnValue({ matches: false });

    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.toggle();
    });

    expect(result.current.theme).toBe('gradient');
  });

  it('toggle switches from gradient to dark', () => {
    localStorageMock.getItem.mockReturnValue('gradient');
    matchMediaMock.mockReturnValue({ matches: false });

    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.toggle();
    });

    expect(result.current.theme).toBe('dark');
  });

  it('adds dark class to document when theme is dark', () => {
    localStorageMock.getItem.mockReturnValue('dark');
    matchMediaMock.mockReturnValue({ matches: true });

    renderHook(() => useTheme());

    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('removes dark class from document when theme is light', () => {
    document.documentElement.classList.add('dark');
    localStorageMock.getItem.mockReturnValue('light');
    matchMediaMock.mockReturnValue({ matches: false });

    renderHook(() => useTheme());

    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('updates document class when theme changes', () => {
    localStorageMock.getItem.mockReturnValue('dark');
    matchMediaMock.mockReturnValue({ matches: true });

    const { result } = renderHook(() => useTheme());
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    act(() => {
      result.current.setTheme('light');
    });

    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('returns gradient theme when stored in localStorage', () => {
    localStorageMock.getItem.mockReturnValue('gradient');
    matchMediaMock.mockReturnValue({ matches: false });

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe('gradient');
  });

  it('adds gradient class to document when theme is gradient', () => {
    localStorageMock.getItem.mockReturnValue('gradient');
    matchMediaMock.mockReturnValue({ matches: false });

    renderHook(() => useTheme());

    expect(document.documentElement.classList.contains('gradient')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('removes gradient class when switching to dark', () => {
    localStorageMock.getItem.mockReturnValue('gradient');
    matchMediaMock.mockReturnValue({ matches: false });

    const { result } = renderHook(() => useTheme());
    expect(document.documentElement.classList.contains('gradient')).toBe(true);

    act(() => {
      result.current.setTheme('dark');
    });

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('gradient')).toBe(false);
  });

  it('ignores invalid stored theme values', () => {
    localStorageMock.getItem.mockReturnValue('invalid');
    matchMediaMock.mockReturnValue({ matches: true });

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe('dark');
  });
});
