import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/svelte';

vi.mock('#lib/Utils/Misc/flavor', () => ({
	flavor: 'community',
	DynamicImportMap: {}
}));

if (!window.matchMedia) {
	window.matchMedia = vi.fn().mockImplementation((query: string) => ({
		matches: false,
		media: query,
		onchange: null,
		addListener: vi.fn(),
		removeListener: vi.fn(),
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
		dispatchEvent: vi.fn()
	}));
}

if (!globalThis.ResizeObserver) {
	globalThis.ResizeObserver = class ResizeObserver {
		observe() {}
		unobserve() {}
		disconnect() {}
	};
}

if (!Element.prototype.scrollIntoView) {
	Element.prototype.scrollIntoView = vi.fn();
}

if (!Element.prototype.getAnimations) {
	Element.prototype.getAnimations = () => [];
}

if (!Element.prototype.animate) {
	Element.prototype.animate = vi.fn().mockReturnValue({
		finished: Promise.resolve(),
		cancel: vi.fn(),
		finish: vi.fn(),
		pause: vi.fn(),
		play: vi.fn()
	} as unknown as Animation);
}

afterEach(() => {
	cleanup();
	vi.useRealTimers();
});
