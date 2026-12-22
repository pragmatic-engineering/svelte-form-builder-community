import type { StyleConfig } from '#lib/Utils/types';

export const Theme = ['Default', 'Dark'] as const;
export type ThemeType = (typeof Theme)[number];

export const ThemeMap: Record<ThemeType, StyleConfig> = {
	Default: {
		root: {
			css: {
				color: '#1f2937',
				background: '#ffffff',
				backgroundColor: '#ffffff'
			},
			cssDropDownMenu: {
				backgroundColor: '#ffffff'
			},
			checkboxColor: 'primary',
			toolButtonBackgroundColor: '#ffffff',
			toolButtonColor: '#1f2937',
			toolButtonHoverBackgroundColor: '#f1f5f9'
		},
		header: {
			css: {
				background: '#f8fafc',
				border: '1px solid #e2e8f0'
			}
		},
		propertyPanel: {
			propertyPanelHeaderBackground: '#f8fafc',
			propertyPanelBackground: '#ffffff'
		},
		form: {
			pointerOverComponentBorder: '1px solid #2563eb',
			dragNDropHoverBackgroundColor: '#dbeafe',
			emptyFormTextColor: '#64748b',
			emptyFormMinHeight: '40vh',
			cssDragNDropLeftRight: {
				border: '1px dashed #93c5fd',
				backgroundColor: '#eff6ff',
				borderRadius: '8px',
				height: '32px',
				margin: '8px',
				marginBottom: '8px'
			},
			cssDragNDropTopBottom: {
				border: '1px dashed #93c5fd',
				backgroundColor: '#f8fafc',
				borderRadius: '8px',
				height: '16px',
				margin: '8px'
			}
		},
		componentSelection: {
			css: {
				maxHeight: 'calc(100vh - 160px)',
				background: '#ffffff',
				border: '1px solid #d7dde5'
			},
			utilityMenuHoverColor: '#2563eb',
			componentItemHoverBackgroundColor: '#eff6ff',
			minimizedBorder: '1px solid #2563eb'
		},
		tab: {
			activeTabColor: '#1d4ed8',
			activeTabBackgroundColor: '#eff6ff'
		}
	},
	Dark: {
		root: {
			css: {
				color: '#f8fafc',
				background: '#0f172a',
				backgroundColor: '#0f172a'
			},
			cssDropDownMenu: {
				backgroundColor: '#1e293b'
			},
			checkboxColor: 'primary',
			toolButtonBackgroundColor: '#1e293b',
			toolButtonColor: '#f8fafc',
			toolButtonHoverBackgroundColor: '#334155'
		},
		header: {
			css: {
				background: '#111827',
				border: '1px solid #334155'
			}
		},
		propertyPanel: {
			propertyPanelHeaderBackground: '#1e293b',
			propertyPanelBackground: '#0f172a'
		},
		form: {
			pointerOverComponentBorder: '1px solid #93c5fd',
			dragNDropHoverBackgroundColor: '#1e3a8a',
			emptyFormTextColor: '#cbd5e1',
			emptyFormMinHeight: '40vh',
			cssDragNDropLeftRight: {
				border: '1px dashed #60a5fa',
				backgroundColor: '#172554',
				borderRadius: '8px',
				height: '32px',
				margin: '8px',
				marginBottom: '8px'
			},
			cssDragNDropTopBottom: {
				border: '1px dashed #60a5fa',
				backgroundColor: '#1e293b',
				borderRadius: '8px',
				height: '16px',
				margin: '8px'
			}
		},
		componentSelection: {
			css: {
				maxHeight: 'calc(100vh - 160px)',
				background: '#111827',
				border: '1px solid #475569'
			},
			utilityMenuHoverColor: '#93c5fd',
			componentItemHoverBackgroundColor: '#1e3a8a',
			minimizedBorder: '1px solid #60a5fa'
		},
		tab: {
			activeTabColor: '#dbeafe',
			activeTabBackgroundColor: '#1e3a8a'
		}
	}
};
