<script lang="ts">
	import Svelecte from 'svelecte';
	import type { ConditionActionMessageInfo, GroupItem } from '#lib/Utils/types';

	export let message: ConditionActionMessageInfo = {} as ConditionActionMessageInfo;

	let messageTypes: GroupItem[] = [
		{
			text: 'success',
			value: 'success'
		},
		{
			text: 'error',
			value: 'error'
		},
		{
			text: 'info',
			value: 'info'
		},
		{
			text: 'warning',
			value: 'warning'
		}
	];
</script>

<b>MESSAGE TEXT</b>
<input type="text" class="input" bind:value={message.text} />

<b>DURATION</b>
<input type="number" class="input" bind:value={message.duration} />

<b>COLOR</b>
<input type="text" class="input" bind:value={message.color} />

<b>BACKGROUND COLOR</b>
<input type="text" class="input" bind:value={message.backgroundColor} />

<b>TYPE</b>
<Svelecte
	options={messageTypes}
	bind:value={message.type}
	labelField="text"
	valueField="value"
/>
