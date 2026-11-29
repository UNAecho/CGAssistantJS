const api = {};

const escapedCharacters = {
	'\\': '%5C',
	'/': '%2F',
	':': '%3A',
	'*': '%2A',
	'?': '%3F',
	'"': '%22',
	'<': '%3C',
	'>': '%3E',
	'|': '%7C',
};

api.FileNameEscape = (str) => {
	return str.replace(/[\\/:*?"<>|]/g, (character) => escapedCharacters[character]);
};

api.FileNameUnescape = (str) => {
	return str.replace(/%(5C|2F|3A|2A|3F|22|3C|3E|7C)/g, (code) => decodeURIComponent(code));
};

module.exports = api;
