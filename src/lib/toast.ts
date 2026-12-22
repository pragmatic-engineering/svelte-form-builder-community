export type ToastType = 'default' | 'success' | 'error' | 'info' | 'warning';

export type ToastPosition =
	| 'top-right'
	| 'top-left'
	| 'top-center'
	| 'bottom-right'
	| 'bottom-left'
	| 'bottom-center';

export const DEFAULT_TOAST_DURATION = 4000;

export type ToastConfig = {
	/** Set to false to stop showing new toasts */
	enabled?: boolean;
	/** Auto-dismiss delay in milliseconds. Set to 0 to keep toasts open until dismissed */
	duration?: number;
	/** Show a close button on all toasts */
	closeButton?: boolean;
	/** Position of the toast container */
	position?: ToastPosition;
	/** Use a different color for each toast type */
	richColors?: boolean;
};

export type ToastOptions = {
	type?: ToastType;
	closeButton?: boolean;
	/** Auto-dismiss delay in milliseconds for this toast. Set to 0 to keep it open until dismissed */
	duration?: number;
	[key: string]: unknown;
};

type ToastItem = {
	id: number;
	message: string;
	type: ToastType;
	closeButton: boolean;
};

type ToastTimer = ReturnType<typeof setTimeout>;

type ToastRegistry = {
	nextId: number;
	items: ToastItem[];
	config: ToastConfig;
	timers: Record<number, ToastTimer>;
};

declare global {
	var __sfb_toasts__: Partial<ToastRegistry> | undefined;
}

const getRegistry = (): ToastRegistry => {
	const globalObject = globalThis as typeof globalThis & {
		__sfb_toasts__?: Partial<ToastRegistry>;
	};

	if (!globalObject.__sfb_toasts__) {
		globalObject.__sfb_toasts__ = {};
	}

	const registry = globalObject.__sfb_toasts__ as ToastRegistry;
	registry.nextId = registry.nextId ?? 0;
	registry.items = registry.items ?? [];
	registry.timers = registry.timers ?? {};
	registry.config = registry.config ?? {};
	registry.config.enabled = registry.config.enabled ?? true;
	registry.config.duration = registry.config.duration ?? DEFAULT_TOAST_DURATION;

	return registry;
};

const registry = getRegistry();

export function getToastRegistry() {
	return registry;
}

function clearToastTimer(id: number) {
	const timer = registry.timers[id];
	if (timer !== undefined) {
		clearTimeout(timer);
		delete registry.timers[id];
	}
}

function removeToast(toastId?: number | string) {
	if (toastId === undefined) {
		for (const key of Object.keys(registry.timers)) {
			clearToastTimer(Number(key));
		}
		registry.items = [];
		return;
	}

	const targetId = typeof toastId === 'string' ? Number(toastId) : toastId;
	clearToastTimer(targetId);
	registry.items = registry.items.filter((entry) => entry.id !== targetId);
}

const pushToast = (message: string, options: ToastOptions = {}): number => {
	if (registry.config.enabled === false) {
		return 0;
	}

	const nextId = ++registry.nextId;
	registry.items = [
		...registry.items,
		{
			id: nextId,
			message,
			type: options.type ?? 'default',
			closeButton: options.closeButton ?? false
		}
	];

	const duration = options.duration ?? registry.config.duration ?? DEFAULT_TOAST_DURATION;
	if (Number.isFinite(duration) && duration > 0 && typeof setTimeout === 'function') {
		registry.timers[nextId] = setTimeout(() => {
			delete registry.timers[nextId];
			removeToast(nextId);
		}, duration);
	}

	return nextId;
};

export const toast = Object.assign(
	(message: string, options: ToastOptions = {}) => pushToast(message, options),
	{
		push: (message: string, options: ToastOptions = {}) => pushToast(message, options),
		success: (message: string, options: ToastOptions = {}) =>
			pushToast(message, { ...options, type: 'success' }),
		error: (message: string, options: ToastOptions = {}) =>
			pushToast(message, { ...options, type: 'error' }),
		info: (message: string, options: ToastOptions = {}) =>
			pushToast(message, { ...options, type: 'info' }),
		warning: (message: string, options: ToastOptions = {}) =>
			pushToast(message, { ...options, type: 'warning' }),
		configure: (config: ToastConfig = {}) => {
			const nextConfig: ToastConfig = { ...registry.config };
			for (const key of Object.keys(config) as (keyof ToastConfig)[]) {
				const value = config[key];
				if (value !== undefined) {
					(nextConfig as Record<string, unknown>)[key] = value;
				}
			}
			registry.config = nextConfig;

			if (nextConfig.enabled === false) {
				removeToast();
			}

			return nextConfig;
		},
		dismiss: (toastId?: number | string) => {
			removeToast(toastId);
		}
	}
);

export { default as Toaster } from './Toaster.svelte';
