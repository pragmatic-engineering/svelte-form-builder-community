import { describe, expect, it } from 'vitest';
import {
	capitalizeFirstLetter,
	convertDataAttributes,
	CScope,
	RemoveAlphaNumeric,
	LibraryPrefix
} from '#lib/Utils/Utils';
import { ThemeMap, Theme } from '#lib/Utils/Misc/Theme';
import { flavor } from '#lib/Utils/Misc/flavor';
import { FormComponents, ProComponents } from '#lib/Utils/types';

describe('utility helpers', () => {
	it('capitalizes the first letter', () => {
		expect(capitalizeFirstLetter('hello')).toBe('Hello');
		expect(capitalizeFirstLetter('a')).toBe('A');
	});

	it('removes non alphanumeric characters', () => {
		expect(RemoveAlphaNumeric('first_name-test')).toBe('first name test');
		expect(RemoveAlphaNumeric('')).toBe('');
		expect(RemoveAlphaNumeric(undefined)).toBe('');
	});

	it('builds scoped class names', () => {
		expect(CScope('root')).toBe(`${LibraryPrefix}-root`);
		expect(CScope('row')).toBe('svelte-fb-row');
	});

	it('converts data attributes to DOM-compatible values', () => {
		expect(
			convertDataAttributes([
				{ label: 'Flag', name: 'flag', value: true },
				{ label: 'Count', name: 'count', value: 3 },
				{ label: 'Label', name: 'label', value: 'hello' },
				{ label: 'Object', name: 'config', value: { a: 1 } },
				{ label: 'Hidden object', name: 'nothing', value: null }
			])
		).toEqual({
			'data-flag': true,
			'data-count': 3,
			'data-label': 'hello',
			'data-config': '{"a":1}',
			'data-nothing': 'null'
		});
		expect(convertDataAttributes(undefined)).toEqual({});
	});

	it('exposes a default and dark theme with neutral colors', () => {
		expect(Theme).toEqual(['Default', 'Dark']);
		expect(ThemeMap.Default.form?.emptyFormTextColor).toBeTruthy();
		expect(ThemeMap.Default.tab?.activeTabColor).toBeTruthy();
		expect(ThemeMap.Dark.root?.css?.background).toBe('#0f172a');
		expect(ThemeMap.Dark.form?.dragNDropHoverBackgroundColor).toBeTruthy();
	});

	it('keeps community flavor separate from pro components', () => {
		expect(flavor).toBe('community');
		expect(FormComponents).toContain('Text');
		expect(ProComponents).toContain('Matrix');
	});
});
