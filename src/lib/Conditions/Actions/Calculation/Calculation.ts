import { Action } from '#lib/Conditions/Actions/Action';
import { GetAllAcceptableMappings } from '#lib/Conditions/Actions/Calculation/CalculationUtils';
import { RenderManager } from '#lib/lib/RenderManager';
import { allFields, conditionManager } from '#lib/Utils/store';
import type { Field } from '#lib/Utils/types';
import { get } from 'svelte/store';

export class Calculation extends Action {
	async Evaluate(): Promise<void> {
		let cachedEquation = this.bundle.action?.equation as string;

		cachedEquation = this.FunctionEvaluation(cachedEquation, this.bundle.action?.decimalPlaces);
		cachedEquation = this.TextEvaluation(cachedEquation);
		cachedEquation = this.NumberEvaluation(cachedEquation);
		cachedEquation = this.ToDecimalPlacesEvaluation(cachedEquation);

		//Bring in the custom functions into global scope
		try {
			//Create dynamic Function to evaluate safely
			const func = new Function(
				'imports',
				`
				
				let output = ${cachedEquation};
				
				if(!isNaN(output) && output){
					output = Number(Number.parseFloat(output).toFixed(${this.bundle.action?.decimalPlaces}))
				}

				return output;
				
				`
			);

			const equationResult = func(await import('./CalculationCustomFunctions'));

			//Set the data
			const targetField = get(allFields).find(
				(x) => x.htmlAttributes.name == this.bundle.action?.targetObjectName
			) as Field;
			if (targetField) {
				RenderManager.setFieldUserData(targetField, equationResult);

				//Force trigger change
				await get(conditionManager)?.EvaluateFieldValue?.(undefined, targetField);
			}
		} catch (ex) {
			console.error(ex);
		}
	}

	private TextEvaluation(equation: string) {
		const textRegex = /\(?\]{\S*?}\[/g;
		const matchesText = this.bundle.action?.equation?.match(textRegex);

		if (matchesText) {
			for (let match of matchesText) {
				//Replace all { } and [ ] with space
				let normalizedMatchName = match
					.replace('{', '')
					.replace('}', '')
					.replace('[', '')
					.replace(']', '');

				//If the field is wrapped inside a standard or custom function (i.e  imports.Count({field1}) => (field1 then remove the beginning ( to end up with the fieldname of field1
				const isInFunction = normalizedMatchName.startsWith('(');
				if (isInFunction) {
					normalizedMatchName = normalizedMatchName.replace('(', '');
					match = match.replace('(', '');
				}

				const equationField = get(allFields).find(
					(x) => x.htmlAttributes.name == normalizedMatchName
				) as Field;
				if (equationField) {
					let userData = RenderManager.getFieldUserData(equationField);
					if (!userData) {
						userData = '';
					}

					if (Array.isArray(userData)) {
						let valuesJoin = '';
						for (const [i, v] of userData.entries()) {
							valuesJoin = valuesJoin + `'${userData[i]}`;

							if (i != userData.length - 1) {
								//If is i a function, pass in as args otherwise concat
								valuesJoin = isInFunction ? valuesJoin + ',' : valuesJoin + ' + ';
							}
						}

						userData = valuesJoin;
					} else {
						userData = `'${userData}'`;
					}

					//Replace the part of the equation (i.e ]{field1}[ ) with the data (i.e 'test')
					equation = equation.replace(match, userData);
				}
			}
		}

		return equation;
	}

	private NumberEvaluation(equation: string) {
		const numberRegex = /{\S*?}/g;
		const matchesNumbers = this.bundle.action?.equation?.match(numberRegex);

		if (matchesNumbers) {
			for (const match of matchesNumbers) {
				const normalizedMatchName = match.replace('{', '').replace('}', '');

				const equationField = get(allFields).find(
					(x) => x.htmlAttributes.name == normalizedMatchName
				) as Field;
				if (equationField) {
					let userData = RenderManager.getFieldUserData(equationField);

					if (Array.isArray(userData)) {
						let localNumber = 0;
						for (const [i, v] of userData.entries()) {
							localNumber = localNumber + Number(v);
						}

						userData = localNumber;
					}

					const inputVal = userData ? userData : 0;

					//Replace the part of the equation (i.e ]{field2}[ ) with the data (i.e '4')
					equation = equation.replace(match, inputVal);
				}
			}
		}

		return equation;
	}

	private FunctionEvaluation(equation: string, decimalPlaces = 2) {
		const specialFunctions = GetAllAcceptableMappings();

		for (const specFunc in specialFunctions) {
			let regexString = `${specFunc}\\((.*?)\\)`;
			let regex = new RegExp(regexString, 'g');
			let output = regex.exec(equation);
			if (output) {
				equation = equation.replace(
					regex,
					`Number(Number.parseFloat(${specialFunctions[specFunc]}(${output[1]})).toFixed(${decimalPlaces}))`
				);
			} else {
				regexString = `${specFunc}`;
				regex = new RegExp(regexString, 'g');
				output = regex.exec(equation);
				if (output) {
					equation = equation.replace(
						regex,
						`Number(Number.parseFloat(${specialFunctions[specFunc]}).toFixed(${decimalPlaces}))`
					);
				}
			}
		}

		return equation;
	}

	private ToDecimalPlacesEvaluation(equation: string) {
		const toDecimalPlacesRegex = /imports\.ToDecimalPlaces\((.*?)\)/g;
		const matches = equation.match(toDecimalPlacesRegex);

		if (matches) {
			for (const match of matches) {
				const groups = toDecimalPlacesRegex.exec(match);
				if (groups && groups.length > 1) {
					equation = equation.replace(
						groups[0],
						`imports.ToDecimalPlaces(${groups[1]}, ${this.bundle.action?.decimalPlaces})`
					);
				}
			}
		}

		return equation;
	}

	Undo(): void {
		//Undo not applicable
	}
}

export async function ValidateEquation(childVal: string): Promise<boolean> {
	try {
		let childValString = childVal as string;
		childValString = childValString.replace(/\]{\S*?}\[/g, "'test'");
		childValString = childValString.replace(/{\S*?}/g, '1');
		const newString = ReplaceSpecialFunctions(childValString);
		const error = ValidateFunctions(childValString);
		if (error.length) {
			return false;
		}
		const func = new Function('imports', `return ${newString}`);
		func(await import('./CalculationCustomFunctions'));
	} catch (ex) {
		console.log(ex);
		return false;
	}

	return true;
}

function ValidateFunctions(inputString: string) {
	const regex = /(\S*?)\((\S*?)\)/g;
	const specialFunctions = GetAllAcceptableMappings();
	const acceptableFunctions = Object.keys(specialFunctions);
	const errors: string[] = [];

	const outputs = inputString.match(regex);
	if (outputs) {
		for (const output of outputs) {
			const functionName = output.replace(/\(\S*?\)/g, '');
			if (!acceptableFunctions.includes(functionName)) {
				errors.push(`${functionName} is not an allowed function`);
			}
		}
	}
	return errors.join(' ');
}

function ReplaceSpecialFunctions(inputString: string, decimalPlaces = 2) {
	const specialFunctions = GetAllAcceptableMappings();
	for (const specFunc in specialFunctions) {
		let regexString = `${specFunc}\\((.*?)\\)`;
		let regex = new RegExp(regexString, 'g');
		let output = regex.exec(inputString);
		if (output) {
			inputString = inputString.replace(
				regex,
				`Number(Number.parseFloat(${specialFunctions[specFunc]}(${output[1]})).toFixed(${decimalPlaces}))`
			);
		} else {
			regexString = `${specFunc}`;
			regex = new RegExp(regexString, 'g');
			output = regex.exec(inputString);
			if (output) {
				inputString = inputString.replace(
					regex,
					`Number(Number.parseFloat(${specialFunctions[specFunc]}).toFixed(${decimalPlaces}))`
				);
			}
		}
	}

	return inputString;
}
