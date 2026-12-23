import type { FieldPreset } from '#lib/Utils/types';

export const builtInFieldPresets: FieldPreset[] = [
	{
		id: 'contact-details',
		label: 'Contact Details',
		description: 'Name, email address, and phone number in one ready-made group.',
		icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm4 8c0 1-1 1-1 1H3s-1 0-1-1 1-4 6-4 6 3 6 4Zm-1-.004c-.001-.246-.154-.986-.832-1.664C11.516 10.68 10.289 10 8 10c-2.29 0-3.516.68-4.168 1.332-.678.678-.83 1.418-.832 1.664h10Z"/></svg>',
		keywords: ['contact', 'email', 'phone', 'person'],
		rows: [
			[
				{
					componentName: 'Text',
					labelAttributes: { label: 'Full Name' },
					htmlAttributes: { placeholder: 'Jane Doe', required: true, autocomplete: 'name' }
				}
			],
			[
				{
					componentName: 'Text',
					labelAttributes: { label: 'Email Address' },
					htmlAttributes: { placeholder: 'jane@example.com', required: true, autocomplete: 'email' }
				},
				{
					componentName: 'Text',
					labelAttributes: { label: 'Phone Number' },
					htmlAttributes: { placeholder: '+1 555 0100', autocomplete: 'tel' }
				}
			]
		]
	},
	{
		id: 'address',
		label: 'Address',
		description: 'Street, city, region, and postal code fields.',
		icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10Zm0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z"/></svg>',
		keywords: ['address', 'location', 'city', 'postal'],
		rows: [
			[
				{
					componentName: 'Text',
					labelAttributes: { label: 'Street Address' },
					htmlAttributes: { placeholder: '123 Main Street', required: true, autocomplete: 'street-address' }
				}
			],
			[
				{
					componentName: 'Text',
					labelAttributes: { label: 'City' },
					htmlAttributes: { placeholder: 'City', required: true, autocomplete: 'address-level2' }
				},
				{
					componentName: 'Text',
					labelAttributes: { label: 'State / Region' },
					htmlAttributes: { placeholder: 'State', autocomplete: 'address-level1' }
				},
				{
					componentName: 'Text',
					labelAttributes: { label: 'Postal Code' },
					htmlAttributes: { placeholder: '10001', required: true, autocomplete: 'postal-code' }
				}
			]
		]
	},
	{
		id: 'appointment',
		label: 'Appointment',
		description: 'Preferred date and time for a booking or meeting.',
		icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z"/></svg>',
		keywords: ['date', 'time', 'booking', 'schedule'],
		rows: [
			[
				{
					componentName: 'Date',
					labelAttributes: { label: 'Preferred Date' },
					htmlAttributes: { required: true }
				},
				{
					componentName: 'Time',
					labelAttributes: { label: 'Preferred Time' },
					htmlAttributes: { required: true }
				}
			]
		]
	}
];

export function getFieldPresets(customPresets: FieldPreset[] = []): FieldPreset[] {
	const customIds = new Set(customPresets.map((preset) => preset.id));
	return [...builtInFieldPresets.filter((preset) => !customIds.has(preset.id)), ...customPresets];
}
