<script lang="ts">
	type Option = { label?: string; value?: string };

	export let options: Option[] = [];
	export let value: any = null;
	export let multiple = false;
	export let creatable: boolean | undefined = undefined;
	export let name: string | undefined = undefined;
	export let disabled: boolean | undefined = undefined;
	export let required: boolean | undefined = undefined;
	export let max: number | undefined = undefined;
	export let inputId: string | undefined = undefined;
	export let labelField = 'label';
	export let valueField = 'value';
	export let onChange: (() => void) | undefined = undefined;

	$: selectedValues = multiple
		? Array.isArray(value)
			? value.map(String)
			: value
				? [String(value)]
				: []
		: [];
	$: selectedValue = multiple ? '' : String(value ?? '');

	function handleChange(event: Event) {
		const select = event.currentTarget as HTMLSelectElement;
		const values = Array.from(select.selectedOptions).map((option) => option.value);
		value = multiple ? values : (values[0] ?? '');
		onChange?.();
	}
</script>

{#if multiple}
	<select
		{name}
		{disabled}
		{required}
		id={inputId}
		multiple
		data-svelecte="true"
		data-creatable={String(creatable ?? '')}
		data-max={max ?? ''}
		data-label-field={labelField}
		data-value-field={valueField}
		on:change={handleChange}
	>
		{#each options as option}
			<option value={option.value} selected={selectedValues.includes(String(option.value))}
				>{option.label}</option
			>
		{/each}
	</select>
{:else}
	<select
		{name}
		{disabled}
		{required}
		id={inputId}
		data-svelecte="true"
		data-creatable={String(creatable ?? '')}
		data-max={max ?? ''}
		data-label-field={labelField}
		data-value-field={valueField}
		on:change={handleChange}
	>
		{#each options as option}
			<option value={option.value} selected={selectedValue === String(option.value)}
				>{option.label}</option
			>
		{/each}
	</select>
{/if}
