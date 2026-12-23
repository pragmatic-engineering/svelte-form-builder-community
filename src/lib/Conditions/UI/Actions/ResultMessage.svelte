<script lang="ts">
	import type { ConditionActionMessageInfo } from '#lib/Utils/types';

	export let message: ConditionActionMessageInfo = { text: '', type: 'success' };
</script>

<b>RESULT TITLE</b>
<input type="text" class="input" bind:value={message.title} />

<b>RESULT TEXT</b>
<input type="text" class="input" bind:value={message.text} />
