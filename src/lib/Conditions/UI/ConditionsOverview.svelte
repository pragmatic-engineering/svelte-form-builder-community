<script lang="ts">
	import {
		doActions,
		getDefaultConditionAction,
		termToFriendlyNames
	} from '#lib/Conditions/UI/ConditionUITypes';
	import { DefinitionManager } from '#lib/lib/DefinitionManager';
	import DropdownMenu from '#lib/Utils/MiscComponents/DropdownMenu.svelte';
	import Icon from '#lib/Utils/MiscComponents/Icon.svelte';
	import { conditionManager, opts } from '#lib/Utils/store';
	import {
		ConditionActionOption,
		ConditionMatchOn,
		TargetOption,
		TermOperator,
		type Condition,
		type ConditionAction,
		type ConditionTerm
	} from '#lib/Utils/types';
	import merge from 'lodash.merge';
	import { nanoid } from 'nanoid';

	export let singleCondition: Condition;
	export let showSingleCondition: boolean;
	export let getNextPriority: () => number;

	function newCondition() {
		let term: ConditionTerm = {
			id: nanoid(8),
			fieldName: '',
			value: '',
			targetFieldName: '',
			termOperator: TermOperator.Equals,
			valueType: TargetOption.Value
		};

		let action: ConditionAction = {
			id: nanoid(8),
			action: getDefaultConditionAction($opts.disabledConditionActions)
		};

		singleCondition = {
			terms: [],
			actions: [],
			matchOn: ConditionMatchOn.Any,
			id: nanoid(8)
		} as unknown as Condition;

		singleCondition.terms.push(term);
		singleCondition.actions.push(action);

		showSingleCondition = true;
	}
</script>

{#if !showSingleCondition}
	<div class="header">
		<Icon type="Random" size={'30px'} />
		<h1>Conditions</h1>
		<small>Add conditional logic to the form</small>
	</div>
	<div class="sub-header">
		<button class="tool-button" on:click={newCondition}>Add Condition</button>
	</div>

	<div>
		{#each $conditionManager.conditions as condition}
			<div
				class="condition-wrapper"
				style:border-color={$opts.styling?.header?.css?.background}
				style:background-color={condition.disabled ? '#eee' : ''}
			>
				<div
					class="condition-header-wrapper"
					style:background-color={$opts.styling?.header?.css?.background}
				>
					<div>
						{condition.priority}
					</div>
					<DropdownMenu>
						<div style="display:flex;flex-direction:column;gap:15px">
							<Icon
								type="Delete"
								title="Delete"
								on:click={() => {
									$conditionManager.conditions = $conditionManager.conditions.filter(
										(x) => x.id != condition.id
									);
								}}
								enableAlternate={true}
								alternateFill="red"
								size="20px"
							/>

							<Icon
								type="Eye"
								title={condition.disabled ? 'Enable' : 'Disable'}
								on:click={() => {
									condition.disabled = !condition.disabled;
								}}
								enableAlternate={true}
								alternateFill="blue"
								size="20px"
							/>

							<Icon
								type="Copy"
								title="Copy"
								on:click={() => {
									let copiedCondition = merge({}, condition);
									copiedCondition.id = nanoid(8);
									copiedCondition.priority = getNextPriority();
									$conditionManager.conditions = [...$conditionManager.conditions, copiedCondition];
								}}
								enableAlternate={true}
								alternateFill="blue"
								size="20px"
							/>
						</div>
					</DropdownMenu>
				</div>
				<div
					on:click={() => {
						singleCondition = merge({}, condition);
						showSingleCondition = true;
					}}
					style="cursor:zoom-in"
					title="Edit Condition"
				>
					{#each condition.terms as term, index}
						<p>
							<span class="highlight">IF</span>
							{term.field?.labelAttributes?.label}
							<span class="highlight">{termToFriendlyNames[term.termOperator]}</span>
							{#if term.value}
								"{term.value}"
							{/if}

							{#if term.targetFieldName}
								{term.targetFieldName}
							{/if}
						</p>
					{/each}

					<span
						>▶ IF <span class="highlight"
							>{condition.matchOn == ConditionMatchOn.All ? 'ALL' : 'ANY'}</span
						> rules are matched</span
					>

					{#each condition.actions as action, index}
						<p>
							{@html doActions.find((x) => x.value == action.action)?.text ?? ''}

							{#if action.action == ConditionActionOption.ShowTab || action.action == ConditionActionOption.HideTab || action.action == ConditionActionOption.ActivateTab}
								TAB {action.objectNames}
							{:else if action.action == ConditionActionOption.ShowMessage}
								{action.message?.text}
							{:else if action.action == ConditionActionOption.ShowResult}
								{action.message?.title || action.message?.text}
							{:else if action.action == ConditionActionOption.CustomFunction}
								{action.callbackName}
							{:else if action.action == ConditionActionOption.Redirect || action.action == ConditionActionOption.Webhook}
								{action.url}
							{:else if action.action == ConditionActionOption.Calculation}
								for {action.targetObjectName}
							{:else if action.action == ConditionActionOption.Copy}
								to {action.targetObjectName}
							{:else if action.objectNames?.length}
								{#each action.objectNames as fieldName}
									{@const targetField = DefinitionManager.getFieldInfo({ name: fieldName })}
									<span class="action-item"
										>{targetField && targetField.field.labelAttributes?.label}</span
									>
								{/each}
							{/if}
						</p>
					{/each}
				</div>
			</div>
			<div class="divider" />
		{/each}
	</div>
{/if}

<style>
	.header {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
	}

	.sub-header {
		display: flex;
		margin-left: 20px;
		justify-content: center;
	}

	.highlight {
		color: #007bff;
		font-weight: bold;
	}

	.action-item {
		background-color: #eee;
		margin-left: 3px;
		margin-right: 3px;
		padding: 5px;
		border: 1px solid rgb(189, 184, 184);
	}

	.divider {
		height: 10px;
	}

	.condition-wrapper {
		border: 2px solid;
		border-radius: 3px;
		padding: 5px;
		/* max-height: 100px;
		overflow-y: clip; */
	}

	.condition-header-wrapper {
		display: flex;
		padding: 2px;
		padding-left: 20px;
		padding-right: 10%;
		color: white;
		font-weight: bold;
		border-radius: 3px;
		justify-content: space-between;
	}
</style>
