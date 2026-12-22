export function Average(...args: number[]) {
	const sum = args.reduce((prev, curr) => {
		return prev + curr;
	});
	return sum / args.length;
}

export function AverageNoZero(...args: number[]) {
	args = args.filter((x) => x != 0);
	return Average(...args);
}

export function Count(...args: string[] | number[]) {
	return args.length;
}

export function ToDecimalPlaces(result: number, decimalPlaces = 2) {
	return Number.parseFloat(result.toString()).toFixed(decimalPlaces);
}

export function StringSplit(input: string, delimiter: string, index: number) {
	const splitString = input.split(delimiter);
	let returnString = '';
	if (splitString.length > index) {
		returnString = splitString[index];
	}
	return returnString;
}
