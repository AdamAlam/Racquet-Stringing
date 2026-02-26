import "@testing-library/jest-dom";
import { vi } from "vitest";

// Radix UI uses pointer events not supported in jsdom
window.HTMLElement.prototype.hasPointerCapture = vi.fn() as unknown as typeof window.HTMLElement.prototype.hasPointerCapture;
window.HTMLElement.prototype.releasePointerCapture = vi.fn() as unknown as typeof window.HTMLElement.prototype.releasePointerCapture;
window.HTMLElement.prototype.scrollIntoView = vi.fn();

// Radix UI uses ResizeObserver
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};
