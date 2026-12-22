import { describe, expect, it } from 'vitest';
import { capitalizeFirstLetter, RemoveAlphaNumeric, convertDataAttributes } from '#lib/Utils/Utils';
import { flavor } from '#lib/Utils/Misc/flavor';

describe('community migration smoke test', () => {
	it('keeps the community flavor', () => {
		expect(flavor).toBe('community');
	});

	it('runs shared utility helpers', () => {
		expect(capitalizeFirstLetter('hello')).toBe('Hello');
		expect(RemoveAlphaNumeric('first-name')).toBe('first name');
		expect(convertDataAttributes([{ label: 'x', name: 'flag', value: true }])).toEqual({
			'data-flag': true
		});
	});
});
