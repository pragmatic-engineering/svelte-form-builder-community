export const acceptableMathOperations = ['+', '-', '*', '/'];

export const acceptableMathMappings = {
	abs: 'Math.abs',
	acos: 'Math.acos',
	acosh: 'Math.acosh',
	asin: 'Math.asin',
	asinh: 'Math.asinh',
	atan: 'Math.atan',
	atan2: 'Math.atan2',
	atanh: 'Math.atanh',
	cbrt: 'Math.cbrt',
	ceil: 'Math.ceil',
	clz32: 'Math.clz32',
	cos: 'Math.cos',
	cosh: 'Math.cosh',
	exp: 'Math.exp',
	expm1: 'Math.expm1',
	floor: 'Math.floor',
	fround: 'Math.fround',
	hypot: 'Math.hypot',
	imul: 'Math.imul',
	log: 'Math.log',
	log10: 'Math.log10',
	log1p: 'Math.log1p',
	log2: 'Math.log2',
	max: 'Math.max',
	min: 'Math.min',
	pow: 'Math.pow',
	random: 'Math.random()',
	round: 'Math.round',
	sign: 'Math.sign',
	sin: 'Math.sin',
	sinh: 'Math.sinh',
	sqrt: 'Math.sqrt',
	tan: 'Math.tan',
	tanh: 'Math.tanh',
	trunc: 'Math.trunc',
	E: 'Math.E',
	LN2: 'Math.LN2',
	LN10: 'Math.LN10',
	LOG2E: 'Math.LOG2E',
	LOG10E: 'Math.LOG10E',
	PI: 'Math.PI',
	SQRT1_2: 'Math.SQRT1_2',
	SQRT2: 'Math.SQRT2'
};

export const dropdownFunctions = {
	abs: 'Math.abs',
	acos: 'Math.acos',
	asin: 'Math.asin',
	atan: 'Math.atan',
	ceil: 'Math.ceil',
	cos: 'Math.cos',
	exp: 'Math.exp',
	floor: 'Math.floor',
	log: 'Math.log',
	max: 'Math.max',
	min: 'Math.min',
	round: 'Math.round',
	sin: 'Math.sin',
	sqrt: 'Math.sqrt',
	tan: 'Math.tan'
};

export function GetAllAcceptableMappings() {
	let allAcceptableMappings = Object.assign({}, dropdownFunctions) as { [id: string]: string };
	for (const key in acceptableMathMappings) {
		allAcceptableMappings[key] = (acceptableMathMappings as { [id: string]: string })[key];
	}

	allAcceptableMappings = Object.assign(allAcceptableMappings, Custom_Functions);
	return allAcceptableMappings;
}

export const Math_Descriptions = {
	abs: 'Returns the absolute value of a number',
	acos: 'Returns the arccosine (in radians) of a number',
	asin: 'Returns the arcsine (in radians) of a number',
	atan: 'Returns the arctangent (in radians)',
	ceil: 'Rounds a number up',
	cos: 'Returns the cosine of the specified angle, which must be specified in radians',
	exp: 'Calculates exponent',
	floor: 'Rounds a number down',
	log: 'Returns the natural logarithm',
	max: 'Returns the largest value or NaN if any value cannot be converted to a number',
	min: 'Returns the lowest value or NaN if any value cannot be converted to a number',
	round: 'Returns the value of a number rounded to the nearest integer',
	sin: 'Returns the sine of a number',
	sqrt: 'Returns the square root of a number',
	tan: 'Returns the tangent of a number',
	E: "Euler's number",
	LN2: 'Natural logarithm of 2',
	LN10: 'Natural logarithm of 10',
	LOG2E: 'Base-2 logarithm of E',
	LOG10E: 'Base-10 logarithm of E',
	PI: 'Approximately 3.14159',
	SQRT1_2: 'Represents the square root of 1/2',
	SQRT2: 'Represents the square root of 2',
	avg: 'Takes the average of all the input numbers',
	avgNoZero:
		'Takes the average of all the input numbers. Does not include zeros in the calculation',
	count: 'Counts how many selections are selected in a multiselect',
	toDecimalPlaces: 'Rounds the result to the decimal places set in the decimal places input',
	stringSplit: 'Splits a string by a delimiter'
};

export const Custom_Functions = {
	avg: 'imports.Average',
	avgNoZero: 'imports.AverageNoZero',
	count: 'imports.Count',
	toDecimalPlaces: 'imports.ToDecimalPlaces',
	stringSplit: 'imports.StringSplit'
};

export const Math_Constants = {
	E: 'Math.E',
	LN2: 'Math.LN2',
	LN10: 'Math.LN10',
	LOG2E: 'Math.LOG2E',
	LOG10E: 'Math.LOG10E',
	PI: 'Math.PI',
	SQRT1_2: 'Math.SQRT1_2',
	SQRT2: 'Math.SQRT2'
};
