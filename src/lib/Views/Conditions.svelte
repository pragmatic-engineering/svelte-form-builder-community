<script lang="ts">
	import ActionBuilder from '#lib/Conditions/UI/ActionBuilder.svelte';
	import ConditionsOverview from '#lib/Conditions/UI/ConditionsOverview.svelte';
	import MatchOn from '#lib/Conditions/UI/MatchOn.svelte';
	import TermBuilder from '#lib/Conditions/UI/TermBuilder.svelte';
	import Icon from '#lib/Utils/MiscComponents/Icon.svelte';
	import { conditionManager, opts } from '#lib/Utils/store';
	import merge from 'lodash.merge';
	import { nanoid } from 'nanoid';
	import { toast } from '#lib/toast';
	import { ValidateEquation } from '#lib/Conditions/Actions/Calculation/Calculation';
	import { getDefaultConditionAction } from '#lib/Conditions/UI/ConditionUITypes';
	import {
		ConditionActionOption,
		TargetOption,
		TermOperator,
		type Condition,
		type ConditionAction,
		type ConditionTerm
	} from '#lib/Utils/types';

	let showSingleCondition: boolean;
	let singleCondition: Condition;

	function newTerm(e: MouseEvent): void {
		singleCondition.terms = [
			...singleCondition.terms,
			{
				id: nanoid(8),
				fieldName: '',
				value: '',
				targetFieldName: '',
				termOperator: TermOperator.Equals,
				valueType: TargetOption.Value
			}
		];
	}

	function newAction(e: MouseEvent): void {
		singleCondition.actions = [
			...singleCondition.actions,
			{
				id: nanoid(8),
				action: getDefaultConditionAction($opts.disabledConditionActions)
			}
		];
	}

	function removeTerm(term: ConditionTerm): void {
		singleCondition.terms = singleCondition.terms.filter((x) => x != term);
	}

	function copyTerm(term: ConditionTerm): void {
		let copiedTerm = merge({}, term);
		copiedTerm.id = nanoid(8);

		singleCondition.terms = [...singleCondition.terms, copiedTerm];
	}

	function removeAction(action: ConditionAction): void {
		singleCondition.actions = singleCondition.actions.filter((x) => x != action);
	}

	function copyAction(action: ConditionAction): void {
		let copiedAction = merge({}, action);
		copiedAction.id = nanoid(8);

		singleCondition.actions = [...singleCondition.actions, copiedAction];
	}

	async function saveCondition() {
		const isValid = await validateCondition();
		if (!isValid) {
			return;
		}

		let existingRecord = $conditionManager.conditions.find((x) => x.id == singleCondition.id);
		if (!existingRecord) {
			singleCondition.priority = getNextPriority();
			$conditionManager.conditions.push(singleCondition);
		} else {
			$conditionManager.conditions[
				$conditionManager.conditions.findIndex((x) => x.id == singleCondition.id)
			] = singleCondition;
		}
		$conditionManager.conditions = $conditionManager.conditions;
		$opts.conditions = $conditionManager.conditions;

		showSingleCondition = false;
	}

	function getNextPriority() {
		let max = Math.max(...$conditionManager.conditions.map((x) => x.priority));
		return Number.isFinite(max) ? max + 1 : 1;
	}

	function isValueOperator(term: ConditionTerm) {
		return term.termOperator != TermOperator.IsFilled && term.termOperator != TermOperator.IsEmpty;
	}

	async function validateCondition(): Promise<boolean> {
		let isValid = true;

		let uniqueTermFields = new Set();

		for (const [i, term] of singleCondition.terms.entries()) {
			if (term.fieldName) {
				uniqueTermFields.add(term.fieldName);
			}

			if (isValueOperator(term) && !term.value) {
				isValid = false;
				showError(`Term ${i + 1} - Value is empty`);
			}

			if (term.valueType == TargetOption.OtherField && !term.targetFieldName) {
				isValid = false;
				showError(`Term ${i + 1} - Other Field is empty`);
			}

			if (
				term.termOperator != TermOperator.IsFilled &&
				term.termOperator != TermOperator.IsEmpty &&
				term.valueType == undefined
			) {
				isValid = false;
				showError(`Term ${i + 1} - Target is empty`);
			}
		}

		let uniqueActionTargets = new Set();

		for (const [i, action] of singleCondition.actions.entries()) {
			if (action.targetObjectName) {
				uniqueActionTargets.add(action.targetObjectName);
			}
			if (action.objectNames?.length) {
				for (const fieldName of action.objectNames) {
					uniqueActionTargets.add(fieldName);
				}
			}

			if (action.action == ConditionActionOption.Calculation) {
				if (!action.equation) {
					isValid = false;
					showError(`Action ${i + 1} - Equation is empty`);
				}

				if (!action.targetObjectName) {
					isValid = false;
					showError(`Action ${i + 1} - Target is empty`);
				}

				if (action.equation) {
					isValid = await ValidateEquation(action.equation);
					if (!isValid) {
						showError(`Action ${i + 1} - Equation is not valid`);
					}
				}

				return isValid;
			}

			if (action.action == ConditionActionOption.Copy && !action.targetObjectName) {
				isValid = false;
				showError(`Action ${i + 1} - Target is empty`);
				return isValid;
			}

			if (action.action == ConditionActionOption.ShowMessage && !action.message?.text) {
				isValid = false;
				showError(`Action ${i + 1} - Message Text is empty`);
				return isValid;
			}

			if (action.action != ConditionActionOption.ShowMessage && !action.objectNames?.length) {
				isValid = false;
				showError(`Action ${i + 1} - Field is empty`);
			}
		}

		//Another check to make sure the IF field isn't part of the DO actions for some actions
		for (const fieldName of uniqueTermFields) {
			if (uniqueActionTargets.has(fieldName)) {
				isValid = false;
				showError(`${fieldName} cannot be used in a Term AND Action Target`, 4000);
			}
		}

		return isValid;
	}

	function showError(text: string, duration = 2000) {
		toast.error(text, { duration });
	}
</script>

<div style="margin-left:20px;margin-right:20px;margin-bottom:50px">
	<!-- Overview of Conditions List -->
	<ConditionsOverview bind:singleCondition bind:showSingleCondition {getNextPriority} />

	{#if showSingleCondition}
		<div class="wrapper">
			<div class="sub-header">
				<p />
				<h2>Terms</h2>
				<div title="Add Term">
					<Icon type="SquarePlus" size={'24px'} on:click={newTerm} />
				</div>
			</div>

			<div class="group" style:background={$opts.styling?.propertyPanel?.propertyPanelBackground}>
				{#each singleCondition.terms as term, index}
					<div class="sub-group">
						<div class="sub-group-buttons">
							<Icon
								type="Delete"
								title="Delete"
								size={'22px'}
								fill="red"
								on:click={() => removeTerm(term)}
							/>
							<Icon type="Copy" title="Copy" size={'22px'} on:click={() => copyTerm(term)} />
						</div>
						<TermBuilder bind:term />
						<hr />
					</div>
				{/each}
			</div>

			<div class="match-on">
				<MatchOn bind:matchOn={singleCondition.matchOn} />
			</div>

			<div class="sub-header">
				<p />
				<h2>Actions</h2>
				<div title="Add Action">
					<Icon type="SquarePlus" size={'24px'} on:click={newAction} />
				</div>
			</div>
			<div class="group" style:background={$opts.styling?.propertyPanel?.propertyPanelBackground}>
				{#each singleCondition.actions as action, index}
					<div class="sub-group">
						<div class="sub-group-buttons">
							<Icon
								type="Delete"
								title="Delete"
								size={'22px'}
								fill="red"
								on:click={() => removeAction(action)}
							/>
							<Icon type="Copy" title="Copy" size={'22px'} on:click={() => copyAction(action)} />
						</div>
						<ActionBuilder bind:action />
						<hr />
					</div>
				{/each}
			</div>

			<div class="condition-tool-buttons">
				<button
					class="tool-button"
					type="button"
					style="border:2px solid black"
					on:click={() => {
						saveCondition();
					}}>Save</button
				>
				<button
					class="tool-button"
					type="button"
					on:click={() => {
						showSingleCondition = false;
					}}>Cancel</button
				>
			</div>
		</div>
	{/if}
</div>

<style>
	.sub-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.match-on {
		padding-top: 30px;
	}

	.condition-tool-buttons {
		display: flex;
		justify-content: center;
		gap: 20px;
		padding: 15px;
	}

	.wrapper {
		margin: 15px;
	}

	.group {
		border: 1px solid black;
		border-radius: 5px;
		padding: 5px;
	}

	.sub-group {
		margin-bottom: 15px;
		margin-top: 15px;
	}

	.sub-group-buttons {
		display: flex;
		justify-content: flex-end;
		margin: 10px;
		gap: 10px;
	}

	:global(input) {
		font-size: 16px;
		line-height: 2rem;
		max-width: 100%;
		width: 99.2%;
	}
</style>
