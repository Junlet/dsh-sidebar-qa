//#region node_modules/.pnpm/@deepseek-ai+cosmokit@1.8.6/node_modules/@deepseek-ai/cosmokit/lib/index.js
/** Return true when a value is `null` or `undefined`. */
function isNullable(value) {
	return value === null || value === void 0;
}
/** Return true for non-array object values. */
function isPlainObject$1(data) {
	return data && typeof data === "object" && !Array.isArray(data);
}
/** Filter object entries and return a new object. */
function filterKeys(object, filter) {
	return Object.fromEntries(Object.entries(object).filter(([key, value]) => filter(key, value)));
}
/** Map object values while preserving the original key set. */
function mapValues(object, transform) {
	return Object.fromEntries(Object.entries(object).map(([key, value]) => [key, transform(value, key)]));
}
/** Pick selected keys from an object, optionally including `undefined` values. */
function pick(source, keys, forced) {
	if (!keys) return { ...source };
	const result = {};
	for (const key of keys) if (forced || source[key] !== void 0) result[key] = source[key];
	return result;
}
/** Shared config references used by schema validators and plugin runtimes. */
const write = Symbol.for("cosmokit.volatile.write");
function snapshot(value, ancestors = /* @__PURE__ */ new Set()) {
	if (typeof value === "function") throw new TypeError("volatile config cannot contain functions");
	if (value === null || typeof value !== "object") return value;
	if (ancestors.has(value)) throw new TypeError("volatile config cannot contain cycles");
	ancestors.add(value);
	try {
		if (Array.isArray(value)) return Object.freeze(value.map((item) => snapshot(item, ancestors)));
		if (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null) throw new TypeError("volatile config objects must be plain objects or arrays");
		return Object.freeze(Object.fromEntries(Object.entries(value).map(([key, item]) => [key, snapshot(item, ancestors)])));
	} finally {
		ancestors.delete(value);
	}
}
/**
* Create a detached reference containing an immutable copy of the supplied data.
* @param value - validated config data; class instances and functions are unsupported.
* @returns a reference whose value is updated only by its owning runtime.
*/
function createVolatile(value) {
	let current = snapshot(value);
	return Object.freeze({
		get: () => current,
		[write]: (value) => {
			current = value;
		}
	});
}
/**
* Identify references across ESM/CJS copies of the shared library.
* @param value - a parsed config value.
* @returns whether the value implements the shared reference protocol.
*/
function isVolatile(value) {
	return typeof value === "object" && value !== null && write in value;
}
/** Test values using `instanceof` with a `toStringTag` fallback. */
function is(type, value) {
	if (arguments.length === 1) return (value) => is(type, value);
	return type in globalThis && value instanceof globalThis[type] || Object.prototype.toString.call(value).slice(8, -1) === type;
}
function isArrayBufferLike(value) {
	return is("ArrayBuffer", value) || is("SharedArrayBuffer", value);
}
function isArrayBufferSource(value) {
	return isArrayBufferLike(value) || ArrayBuffer.isView(value);
}
/** Binary source detection and base64/hex conversion helpers. */
var Binary;
(function(Binary) {
	Binary.is = isArrayBufferLike;
	Binary.isSource = isArrayBufferSource;
	function fromSource(source) {
		if (ArrayBuffer.isView(source)) return source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength);
		else return source;
	}
	Binary.fromSource = fromSource;
	function toBase64(source) {
		source = fromSource(source);
		if (typeof Buffer !== "undefined") return Buffer.from(source).toString("base64");
		let binary = "";
		const bytes = new Uint8Array(source);
		for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
		return btoa(binary);
	}
	Binary.toBase64 = toBase64;
	function fromBase64(source) {
		if (typeof Buffer !== "undefined") return fromSource(Buffer.from(source, "base64"));
		return Uint8Array.from(atob(source), (c) => c.charCodeAt(0));
	}
	Binary.fromBase64 = fromBase64;
	function toHex(source) {
		source = fromSource(source);
		if (typeof Buffer !== "undefined") return Buffer.from(source).toString("hex");
		return Array.from(new Uint8Array(source), (byte) => byte.toString(16).padStart(2, "0")).join("");
	}
	Binary.toHex = toHex;
	function fromHex(source) {
		if (typeof Buffer !== "undefined") return fromSource(Buffer.from(source, "hex"));
		const hex = source.length % 2 === 0 ? source : source.slice(0, source.length - 1);
		const buffer = [];
		for (let i = 0; i < hex.length; i += 2) buffer.push(parseInt(`${hex[i]}${hex[i + 1]}`, 16));
		return Uint8Array.from(buffer).buffer;
	}
	Binary.fromHex = fromHex;
})(Binary || (Binary = {}));
Binary.fromBase64;
Binary.toBase64;
Binary.fromHex;
Binary.toHex;
/** Deep-clone common JavaScript values while preserving prototypes and cycles. */
function clone(source, refs = /* @__PURE__ */ new Map()) {
	if (!source || typeof source !== "object") return source;
	if (is("Date", source)) return new Date(source.valueOf());
	if (is("RegExp", source)) return new RegExp(source.source, source.flags);
	if (isArrayBufferLike(source)) return source.slice(0);
	if (ArrayBuffer.isView(source)) return source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength);
	const cached = refs.get(source);
	if (cached) return cached;
	if (Array.isArray(source)) {
		const result = [];
		refs.set(source, result);
		source.forEach((value, index) => {
			result[index] = Reflect.apply(clone, null, [value, refs]);
		});
		return result;
	}
	const result = Object.create(Object.getPrototypeOf(source));
	refs.set(source, result);
	for (const key of Reflect.ownKeys(source)) {
		const descriptor = { ...Reflect.getOwnPropertyDescriptor(source, key) };
		if ("value" in descriptor) descriptor.value = Reflect.apply(clone, null, [descriptor.value, refs]);
		Reflect.defineProperty(result, key, descriptor);
	}
	return result;
}
/**
* Compare values recursively, treating two volatile references as equal regardless of value.
* Strict comparison distinguishes null/undefined, treats opaque objects by identity,
* compares URLs by normalized href, treats array holes as undefined, and considers distinct cyclic structures unequal.
* @param a - first value.
* @param b - second value.
* @param strict - whether to require strict data equality outside volatile references.
* @returns whether the values compare equal.
*/
function deepEqual(a, b, strict) {
	const ancestors = /* @__PURE__ */ new Set();
	function compare(a, b) {
		if (a === b) return true;
		if (isVolatile(a) || isVolatile(b)) return isVolatile(a) && isVolatile(b);
		if (!strict && isNullable(a) && isNullable(b)) return true;
		if (typeof a !== typeof b || typeof a !== "object" || !a || !b) return false;
		if (ancestors.has(a)) return false;
		function check(test, then) {
			return test(a) ? test(b) ? then(a, b) : false : test(b) ? false : void 0;
		}
		ancestors.add(a);
		try {
			return check(Array.isArray, (a, b) => {
				if (a.length !== b.length) return false;
				for (let index = 0; index < a.length; index++) if (!compare(a[index], b[index])) return false;
				return true;
			}) ?? check(is("Date"), (a, b) => a.valueOf() === b.valueOf()) ?? check(is("URL"), (a, b) => a.href === b.href) ?? check(is("RegExp"), (a, b) => a.source === b.source && a.flags === b.flags) ?? check(isArrayBufferLike, (a, b) => {
				if (a.byteLength !== b.byteLength) return false;
				const viewA = new Uint8Array(a);
				const viewB = new Uint8Array(b);
				for (let i = 0; i < viewA.length; i++) if (viewA[i] !== viewB[i]) return false;
				return true;
			}) ?? ((!strict || [a, b].every((value) => Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)) && Object.keys({
				...a,
				...b
			}).every((key) => compare(a[key], b[key])));
		} finally {
			ancestors.delete(a);
		}
	}
	return compare(a, b);
}
/** Time constants plus parsing and formatting helpers. */
var Time;
(function(Time) {
	Time.millisecond = 1;
	Time.second = 1e3;
	Time.minute = Time.second * 60;
	Time.hour = Time.minute * 60;
	Time.day = Time.hour * 24;
	Time.week = Time.day * 7;
	let timezoneOffset = (/* @__PURE__ */ new Date()).getTimezoneOffset();
	function setTimezoneOffset(offset) {
		timezoneOffset = offset;
	}
	Time.setTimezoneOffset = setTimezoneOffset;
	function getTimezoneOffset() {
		return timezoneOffset;
	}
	Time.getTimezoneOffset = getTimezoneOffset;
	function getDateNumber(date = /* @__PURE__ */ new Date(), offset) {
		if (typeof date === "number") date = new Date(date);
		if (offset === void 0) offset = timezoneOffset;
		return Math.floor((date.valueOf() / Time.minute - offset) / 1440);
	}
	Time.getDateNumber = getDateNumber;
	function fromDateNumber(value, offset) {
		const date = new Date(value * Time.day);
		if (offset === void 0) offset = timezoneOffset;
		return new Date(+date + offset * Time.minute);
	}
	Time.fromDateNumber = fromDateNumber;
	const numeric = /\d+(?:\.\d+)?/.source;
	const timeRegExp = new RegExp(`^${[
		"w(?:eek(?:s)?)?",
		"d(?:ay(?:s)?)?",
		"h(?:our(?:s)?)?",
		"m(?:in(?:ute)?(?:s)?)?",
		"s(?:ec(?:ond)?(?:s)?)?"
	].map((unit) => `(${numeric}${unit})?`).join("")}$`);
	function parseTime(source) {
		const capture = timeRegExp.exec(source);
		if (!capture) return 0;
		return (parseFloat(capture[1]) * Time.week || 0) + (parseFloat(capture[2]) * Time.day || 0) + (parseFloat(capture[3]) * Time.hour || 0) + (parseFloat(capture[4]) * Time.minute || 0) + (parseFloat(capture[5]) * Time.second || 0);
	}
	Time.parseTime = parseTime;
	function parseDate(date) {
		const parsed = parseTime(date);
		if (parsed) date = Date.now() + parsed;
		else if (/^\d{1,2}(:\d{1,2}){1,2}$/.test(date)) date = `${(/* @__PURE__ */ new Date()).toLocaleDateString()}-${date}`;
		else if (/^\d{1,2}-\d{1,2}-\d{1,2}(:\d{1,2}){1,2}$/.test(date)) date = `${(/* @__PURE__ */ new Date()).getFullYear()}-${date}`;
		return date ? new Date(date) : /* @__PURE__ */ new Date();
	}
	Time.parseDate = parseDate;
	function format(ms) {
		const abs = Math.abs(ms);
		if (abs >= Time.day - Time.hour / 2) return Math.round(ms / Time.day) + "d";
		else if (abs >= Time.hour - Time.minute / 2) return Math.round(ms / Time.hour) + "h";
		else if (abs >= Time.minute - Time.second / 2) return Math.round(ms / Time.minute) + "m";
		else if (abs >= Time.second) return Math.round(ms / Time.second) + "s";
		return ms + "ms";
	}
	Time.format = format;
	function toDigits(source, length = 2) {
		return source.toString().padStart(length, "0");
	}
	Time.toDigits = toDigits;
	function template(template, time = /* @__PURE__ */ new Date()) {
		return template.replace("yyyy", time.getFullYear().toString()).replace("yy", time.getFullYear().toString().slice(2)).replace("MM", toDigits(time.getMonth() + 1)).replace("dd", toDigits(time.getDate())).replace("hh", toDigits(time.getHours())).replace("mm", toDigits(time.getMinutes())).replace("ss", toDigits(time.getSeconds())).replace("SSS", toDigits(time.getMilliseconds(), 3));
	}
	Time.template = template;
})(Time || (Time = {}));
//#endregion
//#region node_modules/.pnpm/@deepseek-ai+schemastery@3.18.5/node_modules/@deepseek-ai/schemastery/lib/index.mjs
const kSchema = Symbol.for("schemastery");
const kValidationError = Symbol.for("ValidationError");
globalThis.__schemastery_index__ ??= 0;
globalThis.__schemastery_refs__ = void 0;
var ValidationError = class extends TypeError {
	options;
	name = "ValidationError";
	constructor(message, options) {
		let prefix = "$";
		for (const segment of options.path || []) if (typeof segment === "string") prefix += "." + segment;
		else if (typeof segment === "number") prefix += "[" + segment + "]";
		else if (typeof segment === "symbol") prefix += `[Symbol(${segment.toString()})]`;
		if (prefix.startsWith(".")) prefix = prefix.slice(1);
		super((prefix === "$" ? "" : `${prefix} `) + message);
		this.options = options;
	}
	static is(error) {
		return !!error?.[kValidationError];
	}
};
Object.defineProperty(ValidationError.prototype, kValidationError, { value: true });
const Schema = function(options) {
	const schema = function(data, options = {}) {
		return Schema.resolve(data, schema, options)[0];
	};
	if (options.refs) {
		const refs = mapValues(options.refs, (options) => new Schema(options));
		const getRef = (uid) => refs[uid];
		for (const key in refs) {
			const options = refs[key];
			options.sKey = getRef(options.sKey);
			options.inner = getRef(options.inner);
			options.list = options.list && options.list.map(getRef);
			options.dict = options.dict && mapValues(options.dict, getRef);
		}
		return refs[options.uid];
	}
	Object.assign(schema, options);
	if (typeof schema.callback === "string") try {
		schema.callback = new Function("return " + schema.callback)();
	} catch {}
	Object.defineProperty(schema, "uid", { value: globalThis.__schemastery_index__++ });
	Object.setPrototypeOf(schema, Schema.prototype);
	schema.meta ||= {};
	schema.toString = schema.toString.bind(schema);
	return schema;
};
Schema.prototype = Object.create(Function.prototype);
Schema.prototype[kSchema] = true;
Object.defineProperty(Schema.prototype, "~standard", { get() {
	return {
		version: 1,
		vendor: "schemastery",
		validate: (value) => {
			try {
				return { value: Schema.resolve(value, this, {})[0] };
			} catch (error) {
				if (ValidationError.is(error)) return { issues: [{
					message: error.message,
					path: error.options.path
				}] };
				throw error;
			}
		}
	};
} });
Schema.ValidationError = ValidationError;
Schema.prototype.toJSON = function toJSON() {
	if (globalThis.__schemastery_refs__) {
		globalThis.__schemastery_refs__[this.uid] ??= JSON.parse(JSON.stringify({ ...this }));
		return this.uid;
	}
	globalThis.__schemastery_refs__ = { [this.uid]: { ...this } };
	globalThis.__schemastery_refs__[this.uid] = JSON.parse(JSON.stringify({ ...this }));
	const result = {
		uid: this.uid,
		refs: globalThis.__schemastery_refs__
	};
	globalThis.__schemastery_refs__ = void 0;
	return result;
};
Schema.prototype.set = function set(key, value) {
	this.dict[key] = value;
	return this;
};
Schema.prototype.push = function push(value) {
	this.list.push(value);
	return this;
};
function mergeDesc(original, messages) {
	const result = typeof original === "string" ? { "": original } : { ...original };
	for (const locale in messages) {
		const value = messages[locale];
		if (value?.$description || value?.$desc) result[locale] = value.$description || value.$desc;
		else if (typeof value === "string") result[locale] = value;
	}
	return result;
}
function getInner(value) {
	return value?.$value ?? value?.$inner;
}
function extractKeys(data) {
	return filterKeys(data ?? {}, (key) => !key.startsWith("$"));
}
Schema.prototype.i18n = function i18n(messages) {
	const schema = Schema(this);
	const desc = mergeDesc(schema.meta.description, messages);
	if (Object.keys(desc).length) schema.meta.description = desc;
	if (schema.dict) schema.dict = mapValues(schema.dict, (inner, key) => {
		return inner.i18n(mapValues(messages, (data) => getInner(data)?.[key] ?? data?.[key]));
	});
	if (schema.list) schema.list = schema.list.map((inner, index) => {
		return inner.i18n(mapValues(messages, (data = {}) => {
			if (Array.isArray(getInner(data))) return getInner(data)[index];
			if (Array.isArray(data)) return data[index];
			return extractKeys(data);
		}));
	});
	if (schema.inner) schema.inner = schema.inner.i18n(mapValues(messages, (data) => {
		if (getInner(data)) return getInner(data);
		return extractKeys(data);
	}));
	if (schema.sKey) schema.sKey = schema.sKey.i18n(mapValues(messages, (data) => data?.$key));
	return schema;
};
Schema.prototype.extra = function extra(key, value) {
	const schema = Schema(this);
	schema.meta = {
		...schema.meta,
		[key]: value
	};
	return schema;
};
for (const key of [
	"required",
	"disabled",
	"collapse",
	"hidden",
	"loose"
]) Object.assign(Schema.prototype, { [key](value = true) {
	const schema = Schema(this);
	schema.meta = {
		...schema.meta,
		[key]: value
	};
	return schema;
} });
Schema.prototype.deprecated = function deprecated() {
	const schema = Schema(this);
	schema.meta.badges ||= [];
	schema.meta.badges.push({
		text: "deprecated",
		type: "danger"
	});
	return schema;
};
Schema.prototype.experimental = function experimental() {
	const schema = Schema(this);
	schema.meta.badges ||= [];
	schema.meta.badges.push({
		text: "experimental",
		type: "warning"
	});
	return schema;
};
Schema.prototype.pattern = function pattern(regexp) {
	const schema = Schema(this);
	const pattern = pick(regexp, ["source", "flags"]);
	schema.meta = {
		...schema.meta,
		pattern
	};
	return schema;
};
Schema.prototype.simplify = function simplify(value) {
	if (isVolatile(value)) value = value.get();
	if (deepEqual(value, this.meta.default, this.type === "dict")) return null;
	if (isNullable(value)) return value;
	if (this.type === "object" || this.type === "dict") {
		const result = {};
		for (const key in value) {
			const item = (this.type === "object" ? this.dict[key] : this.inner)?.simplify(value[key]);
			if (this.type === "dict" || !isNullable(item)) result[key] = item;
		}
		if (deepEqual(result, this.meta.default, this.type === "dict")) return null;
		return result;
	} else if (this.type === "array" || this.type === "tuple") {
		const result = [];
		value.forEach((value, index) => {
			const schema = this.type === "array" ? this.inner : this.list[index];
			const item = schema ? schema.simplify(value) : value;
			result.push(item);
		});
		return result;
	} else if (this.type === "intersect") {
		const result = {};
		for (const item of this.list) Object.assign(result, item.simplify(value));
		return result;
	} else if (this.type === "union") for (const schema of this.list) try {
		Schema.resolve(value, schema, {});
		return schema.simplify(value);
	} catch {}
	return value;
};
Schema.prototype.toString = function toString(inline) {
	return formatters[this.type]?.(this, inline) ?? `Schema<${this.type}>`;
};
Schema.prototype.role = function role(role, extra) {
	const schema = Schema(this);
	schema.meta = {
		...schema.meta,
		role,
		extra
	};
	return schema;
};
for (const key of [
	"default",
	"link",
	"comment",
	"description",
	"max",
	"min",
	"step"
]) Object.assign(Schema.prototype, { [key](value) {
	const schema = Schema(this);
	schema.meta = {
		...schema.meta,
		[key]: value
	};
	return schema;
} });
Schema.prototype.volatile = function volatile() {
	if (this.meta.volatile) throw new TypeError("volatile schema is already wrapped");
	return this.extra("volatile", true);
};
const resolvers = {};
const checkedVolatile = Symbol("checked-volatile-schema");
function validateVolatileSchema(schema, path = [], blocked = false, seen = /* @__PURE__ */ new Map()) {
	const states = seen.get(schema) ?? /* @__PURE__ */ new Set();
	if (states.has(blocked)) return;
	states.add(blocked);
	seen.set(schema, states);
	if (schema.meta?.volatile && blocked) throw new ValidationError("volatile fields require a fixed object path without an enclosing volatile field", { path });
	const nested = blocked || !!schema.meta?.volatile;
	if (schema.dict) for (const [key, child] of Object.entries(schema.dict)) validateVolatileSchema(child, [...path, key], nested, seen);
	if (schema.sKey) validateVolatileSchema(schema.sKey, [...path, "<key>"], true, seen);
	if (schema.inner && (schema.type !== "lazy" || schema.inner[kSchema])) validateVolatileSchema(schema.inner, [...path, "*"], true, seen);
	if (schema.list) for (let index = 0; index < schema.list.length; index++) validateVolatileSchema(schema.list[index], [...path, String(index)], true, seen);
}
Schema.extend = function extend(type, resolve) {
	resolvers[type] = resolve;
};
Schema.resolve = function resolve(data, schema, options = {}, strict = false) {
	if (!schema) return [data];
	if (!options[checkedVolatile]) {
		validateVolatileSchema(schema, options.path);
		options = {
			...options,
			[checkedVolatile]: true
		};
	}
	if (schema.meta?.volatile) {
		const inner = Schema(schema);
		inner.meta = {
			...schema.meta,
			volatile: false
		};
		const [value, adapted] = Schema.resolve(data, inner, options, strict);
		try {
			return [createVolatile(value), adapted];
		} catch (error) {
			throw new ValidationError(error instanceof Error ? error.message : String(error), options);
		}
	}
	if (options.ignore?.(data, schema)) return [data];
	if (isNullable(data) && schema.type !== "lazy") {
		if (schema.meta.required) throw new ValidationError(`missing required value`, options);
		let current = schema;
		let fallback = schema.meta.default;
		while (current?.type === "intersect" && isNullable(fallback)) {
			current = current.list[0];
			fallback = current?.meta.default;
		}
		if (isNullable(fallback)) return [data];
		data = clone(fallback);
	}
	const callback = resolvers[schema.type];
	if (!callback) throw new ValidationError(`unsupported type "${schema.type}"`, options);
	try {
		return callback(data, schema, options, strict);
	} catch (error) {
		if (!schema.meta.loose) throw error;
		return [schema.meta.default];
	}
};
Schema.from = function from(source) {
	if (isNullable(source)) return Schema.any();
	else if ([
		"string",
		"number",
		"boolean"
	].includes(typeof source)) return Schema.const(source).required();
	else if (source[kSchema]) return source;
	else if (typeof source === "function") switch (source) {
		case String: return Schema.string().required();
		case Number: return Schema.number().required();
		case Boolean: return Schema.boolean().required();
		case Function: return Schema.function().required();
		default: return Schema.is(source).required();
	}
	else throw new TypeError(`cannot infer schema from ${source}`);
};
Schema.lazy = function lazy(builder) {
	const toJSON = () => {
		if (!schema.inner[kSchema]) {
			schema.inner = schema.builder();
			schema.inner.meta = {
				...schema.meta,
				...schema.inner.meta
			};
		}
		return schema.inner.toJSON();
	};
	const schema = new Schema({
		type: "lazy",
		builder,
		inner: { toJSON }
	});
	return schema;
};
Schema.natural = function natural() {
	return Schema.number().step(1).min(0);
};
Schema.percent = function percent() {
	return Schema.number().step(.01).min(0).max(1).role("slider");
};
Schema.date = function date() {
	return Schema.union([Schema.is(Date), Schema.transform(Schema.string().role("datetime"), (value, options) => {
		const date = new Date(value);
		if (isNaN(+date)) throw new ValidationError(`invalid date "${value}"`, options);
		return date;
	}, true)]);
};
Schema.regExp = function regExp(flag = "") {
	return Schema.union([Schema.is(RegExp), Schema.transform(Schema.string().role("regexp", { flag }), (value, options) => {
		try {
			return new RegExp(value, flag);
		} catch (e) {
			throw new ValidationError(e.message, options);
		}
	}, true)]);
};
Schema.arrayBuffer = function arrayBuffer(encoding) {
	return Schema.union([
		Schema.is(ArrayBuffer),
		Schema.is(SharedArrayBuffer),
		Schema.transform(Schema.any(), (value, options) => {
			if (Binary.isSource(value)) return Binary.fromSource(value);
			throw new ValidationError(`expected ArrayBufferSource but got ${value}`, options);
		}, true),
		...encoding ? [Schema.transform(Schema.string(), (value, options) => {
			try {
				return encoding === "base64" ? Binary.fromBase64(value) : Binary.fromHex(value);
			} catch (e) {
				throw new ValidationError(e.message, options);
			}
		}, true)] : []
	]);
};
Schema.extend("lazy", (data, schema, options, strict) => {
	if (!schema.inner[kSchema]) {
		schema.inner = schema.builder();
		schema.inner.meta = {
			...schema.meta,
			...schema.inner.meta
		};
		validateVolatileSchema(schema.inner, options.path, true);
	}
	return Schema.resolve(data, schema.inner, options, strict);
});
Schema.extend("any", (data) => {
	return [data];
});
Schema.extend("never", (data, _, options) => {
	throw new ValidationError(`expected nullable but got ${data}`, options);
});
Schema.extend("const", (data, { value }, options) => {
	if (deepEqual(data, value)) return [value];
	throw new ValidationError(`expected ${value} but got ${data}`, options);
});
function checkWithinRange(data, meta, description, options, skipMin = false) {
	const { max = Infinity, min = -Infinity } = meta;
	if (data > max) throw new ValidationError(`expected ${description} <= ${max} but got ${data}`, options);
	if (data < min && !skipMin) throw new ValidationError(`expected ${description} >= ${min} but got ${data}`, options);
}
Schema.extend("string", (data, { meta }, options) => {
	if (typeof data !== "string") throw new ValidationError(`expected string but got ${data}`, options);
	if (meta.pattern) {
		const regexp = new RegExp(meta.pattern.source, meta.pattern.flags);
		if (!regexp.test(data)) throw new ValidationError(`expect string to match regexp ${regexp}`, options);
	}
	checkWithinRange(data.length, meta, "string length", options);
	return [data];
});
function decimalShift(data, digits) {
	const str = data.toString();
	if (str.includes("e")) return data * Math.pow(10, digits);
	const index = str.indexOf(".");
	if (index === -1) return data * Math.pow(10, digits);
	const frac = str.slice(index + 1);
	const integer = str.slice(0, index);
	if (frac.length <= digits) return +(integer + frac.padEnd(digits, "0"));
	return +(integer + frac.slice(0, digits) + "." + frac.slice(digits));
}
function isMultipleOf(data, min, step) {
	step = Math.abs(step);
	if (!/^\d+\.\d+$/.test(step.toString())) return (data - min) % step === 0;
	const index = step.toString().indexOf(".");
	const digits = step.toString().slice(index + 1).length;
	return Math.abs(decimalShift(data, digits) - decimalShift(min, digits)) % decimalShift(step, digits) === 0;
}
Schema.extend("number", (data, { meta }, options) => {
	if (typeof data !== "number") throw new ValidationError(`expected number but got ${data}`, options);
	checkWithinRange(data, meta, "number", options);
	const { step } = meta;
	if (step && !isMultipleOf(data, meta.min ?? 0, step)) throw new ValidationError(`expected number multiple of ${step} but got ${data}`, options);
	return [data];
});
Schema.extend("boolean", (data, _, options) => {
	if (typeof data === "boolean") return [data];
	throw new ValidationError(`expected boolean but got ${data}`, options);
});
Schema.extend("bitset", (data, { bits, meta }, options) => {
	let value = 0, keys = [];
	if (typeof data === "number") {
		value = data;
		for (const key in bits) if (data & bits[key]) keys.push(key);
	} else if (Array.isArray(data)) {
		keys = data;
		for (const key of keys) {
			if (typeof key !== "string") throw new ValidationError(`expected string but got ${key}`, options);
			if (key in bits) value |= bits[key];
		}
	} else throw new ValidationError(`expected number or array but got ${data}`, options);
	if (value === meta.default) return [value];
	return [value, keys];
});
Schema.extend("function", (data, _, options) => {
	if (typeof data === "function") return [data];
	throw new ValidationError(`expected function but got ${data}`, options);
});
Schema.extend("is", (data, { constructor }, options) => {
	if (typeof constructor === "function") {
		if (data instanceof constructor) return [data];
		throw new ValidationError(`expected ${constructor.name} but got ${data}`, options);
	} else {
		if (isNullable(data)) throw new ValidationError(`expected ${constructor} but got ${data}`, options);
		let prototype = Object.getPrototypeOf(data);
		while (prototype) {
			if (prototype.constructor?.name === constructor) return [data];
			prototype = Object.getPrototypeOf(prototype);
		}
		throw new ValidationError(`expected ${constructor} but got ${data}`, options);
	}
});
function property(data, key, schema, options) {
	try {
		const [value, adapted] = Schema.resolve(data[key], schema, {
			...options,
			path: [...options.path || [], key]
		});
		if (adapted !== void 0) data[key] = adapted;
		return value;
	} catch (e) {
		if (!options?.autofix) throw e;
		delete data[key];
		return schema.meta.volatile ? createVolatile(schema.meta.default) : schema.meta.default;
	}
}
Schema.extend("array", (data, { inner, meta }, options) => {
	if (!Array.isArray(data)) throw new ValidationError(`expected array but got ${data}`, options);
	checkWithinRange(data.length, meta, "array length", options, !isNullable(inner.meta.default));
	return [data.map((_, index) => property(data, index, inner, options))];
});
Schema.extend("dict", (data, { inner, sKey }, options, strict) => {
	if (!isPlainObject$1(data)) throw new ValidationError(`expected object but got ${data}`, options);
	const result = {};
	for (const key in data) {
		let rKey;
		try {
			rKey = Schema.resolve(key, sKey, options)[0];
		} catch (error) {
			if (strict) continue;
			throw error;
		}
		result[rKey] = property(data, key, inner, options);
		data[rKey] = data[key];
		if (key !== rKey) delete data[key];
	}
	return [result];
});
Schema.extend("tuple", (data, { list }, options, strict) => {
	if (!Array.isArray(data)) throw new ValidationError(`expected array but got ${data}`, options);
	const result = list.map((inner, index) => property(data, index, inner, options));
	if (strict) return [result];
	result.push(...data.slice(list.length));
	return [result];
});
function merge(result, data) {
	for (const key in data) {
		if (key in result) continue;
		result[key] = data[key];
	}
}
Schema.extend("object", (data, { dict }, options, strict) => {
	if (!isPlainObject$1(data)) throw new ValidationError(`expected object but got ${data}`, options);
	const result = {};
	for (const key in dict) {
		const value = property(data, key, dict[key], options);
		if (!isNullable(value) || key in data) result[key] = value;
	}
	if (!strict) merge(result, data);
	return [result];
});
Schema.extend("union", (data, { list, toString }, options, strict) => {
	const messages = [];
	for (const inner of list) try {
		return Schema.resolve(data, inner, options, strict);
	} catch (error) {
		messages.push(error);
	}
	throw new ValidationError(`expected ${toString()} but got ${JSON.stringify(data)}`, options);
});
Schema.extend("intersect", (data, { list, toString }, options, strict) => {
	if (!list.length) return [data];
	let result;
	for (const inner of list) {
		const value = Schema.resolve(data, inner, options, true)[0];
		if (isNullable(value)) continue;
		if (isNullable(result)) result = value;
		else if (typeof result !== typeof value) throw new ValidationError(`expected ${toString()} but got ${JSON.stringify(data)}`, options);
		else if (typeof value === "object") merge(result ??= {}, value);
		else if (result !== value) throw new ValidationError(`expected ${toString()} but got ${JSON.stringify(data)}`, options);
	}
	if (!strict && isPlainObject$1(data)) merge(result, data);
	return [result];
});
Schema.extend("transform", (data, { inner, callback, preserve }, options) => {
	const [result, adapted = data] = Schema.resolve(data, inner, options, true);
	if (preserve) return [callback(result)];
	else return [callback(result), callback(adapted)];
});
const formatters = {};
function defineMethod(name, keys, format) {
	formatters[name] = format;
	Object.assign(Schema, { [name](...args) {
		const schema = new Schema({ type: name });
		keys.forEach((key, index) => {
			switch (key) {
				case "sKey":
					schema.sKey = args[index] ?? Schema.string();
					break;
				case "inner":
					schema.inner = Schema.from(args[index]);
					break;
				case "list":
					schema.list = args[index].map(Schema.from);
					break;
				case "dict":
					schema.dict = mapValues(args[index], Schema.from);
					break;
				case "bits":
					schema.bits = {};
					for (const key in args[index]) {
						if (typeof args[index][key] !== "number") continue;
						schema.bits[key] = args[index][key];
					}
					break;
				case "callback": {
					const callback = schema.callback = args[index];
					callback["toJSON"] ||= () => callback.toString();
					break;
				}
				case "constructor": {
					const constructor = schema.constructor = args[index];
					if (typeof constructor === "function") constructor["toJSON"] ||= () => constructor["name"];
					break;
				}
				default: schema[key] = args[index];
			}
		});
		if (name === "object" || name === "dict") schema.meta.default = {};
		else if (name === "array" || name === "tuple") schema.meta.default = [];
		else if (name === "bitset") schema.meta.default = 0;
		return schema;
	} });
}
defineMethod("is", ["constructor"], ({ constructor }) => {
	if (typeof constructor === "function") return constructor.name;
	else return constructor;
});
defineMethod("any", [], () => "any");
defineMethod("never", [], () => "never");
defineMethod("const", ["value"], ({ value }) => typeof value === "string" ? JSON.stringify(value) : value);
defineMethod("string", [], () => "string");
defineMethod("number", [], () => "number");
defineMethod("boolean", [], () => "boolean");
defineMethod("bitset", ["bits"], () => "bitset");
defineMethod("function", [], () => "function");
defineMethod("array", ["inner"], ({ inner }) => `${inner.toString(true)}[]`);
defineMethod("dict", ["inner", "sKey"], ({ inner, sKey }) => `{ [key: ${sKey.toString()}]: ${inner.toString()} }`);
defineMethod("tuple", ["list"], ({ list }) => `[${list.map((inner) => inner.toString()).join(", ")}]`);
defineMethod("object", ["dict"], ({ dict }) => {
	if (Object.keys(dict).length === 0) return "{}";
	return `{ ${Object.entries(dict).map(([key, inner]) => {
		return `${key}${inner.meta.required ? "" : "?"}: ${inner.toString()}`;
	}).join(", ")} }`;
});
defineMethod("union", ["list"], ({ list }, inline) => {
	const result = list.map(({ toString: format }) => format()).join(" | ");
	return inline ? `(${result})` : result;
});
defineMethod("intersect", ["list"], ({ list }) => {
	return `${list.map((inner) => inner.toString(true)).join(" & ")}`;
});
defineMethod("transform", [
	"inner",
	"callback",
	"preserve"
], ({ inner }, isInner) => inner.toString(isInner));
//#endregion
//#region src/config.ts
/**
* Configuration for the host summarize service and the side-session answer
* model.
*
* The user-facing knobs are declared ONCE, as the plugin's own cordis `Config`
* schema ({@link SidebarqaPrefsSchema}, re-exported as `Config` by
* `src/index.ts`) — that is the shape DSH ≥ `0.1.7-alpha.1` derives its
* editable form from, addresses by PROFILE ENTRY ID, and writes into the
* profile patch. Every field is `volatile()`, so the running plugin reads the
* value the last write committed through the refs the runtime hands `apply`
* (see `src/live-config.ts`) instead of being remounted per edit.
*
* On a host that still offers runtime namespace registration
* (`dsh-settings` ≤ `0.1.6`, i.e. below this package's declared floor) the SAME
* schema is registered under {@link SIDEBARQA_SETTINGS_NS} and the plugin reads
* that namespace instead. Deployments with no settings service at all — and
* every failure of either seam — fall back to {@link SIDEBARQA_DEFAULTS}.
*
* Schemastery comes from `@deepseek-ai/schemastery`: `volatile()` exists only in
* that fork (the npm `schemastery` line stops at `3.18.0`), and the host reads
* nothing but the schema's `meta` / `dict` / `toJSON()` output, so the copy is
* bundled into `lib/index.js` (`tsdown.config.ts`) and can never drift.
*/
/** Settings namespace id. */
const SIDEBARQA_SETTINGS_NS = "sidebarqa";
/** Schema-backed defaults (also used when the settings service is absent). */
const SIDEBARQA_DEFAULTS = {
	historyStrategy: "compressed",
	trimWindowMessages: 10,
	summarizeProvider: "",
	summarizeModel: "deepseek-v4-flash",
	summarizeReasoningEffort: "off",
	summarizeBudgetTokens: 160,
	recentWindowMessages: 2,
	backgroundWindowMessages: 12,
	answerProvider: "deepseek-official",
	answerModel: "deepseek-v4-flash",
	answerReasoningEffort: "off",
	titleBudgetTokens: 64
};
/**
* The plugin's `Config` schema: every knob declared ONCE, volatile.
*
* `volatile()` per field (not on the root object) is the documented shape
* (`docs/cookbook/adding-a-settings-card.md`): the runtime hands `apply` one
* stable ref per field, updates those refs in place when a write lands, and
* the host's `volatileForm` projection exposes exactly these fields.
*
* Fields keep their `default(...)`, so an entry with no config — a fresh
* install, or the bundle patch's bare `insert` row — resolves to
* {@link SIDEBARQA_DEFAULTS} without the plugin doing any merging of its own.
*/
const SidebarqaPrefsSchema = Schema.object({
	historyStrategy: Schema.union([
		"inherit",
		"compressed",
		"trim"
	]).default(SIDEBARQA_DEFAULTS.historyStrategy).volatile(),
	trimWindowMessages: Schema.number().step(1).min(1).max(256).default(SIDEBARQA_DEFAULTS.trimWindowMessages).volatile(),
	summarizeProvider: Schema.string().default(SIDEBARQA_DEFAULTS.summarizeProvider).volatile(),
	summarizeModel: Schema.string().default(SIDEBARQA_DEFAULTS.summarizeModel).volatile(),
	summarizeReasoningEffort: Schema.union([
		"off",
		"high",
		"max"
	]).default(SIDEBARQA_DEFAULTS.summarizeReasoningEffort).volatile(),
	summarizeBudgetTokens: Schema.number().step(1).min(64).max(8192).default(SIDEBARQA_DEFAULTS.summarizeBudgetTokens).volatile(),
	recentWindowMessages: Schema.number().step(1).min(1).max(64).default(SIDEBARQA_DEFAULTS.recentWindowMessages).volatile(),
	backgroundWindowMessages: Schema.number().step(1).min(1).max(256).default(SIDEBARQA_DEFAULTS.backgroundWindowMessages).volatile(),
	answerProvider: Schema.string().default(SIDEBARQA_DEFAULTS.answerProvider).volatile(),
	answerModel: Schema.string().default(SIDEBARQA_DEFAULTS.answerModel).volatile(),
	answerReasoningEffort: Schema.union([
		"off",
		"high",
		"max"
	]).default(SIDEBARQA_DEFAULTS.answerReasoningEffort).volatile(),
	titleBudgetTokens: Schema.number().step(1).min(16).max(256).default(SIDEBARQA_DEFAULTS.titleBudgetTokens).volatile()
});
//#endregion
//#region src/prompt-locale.ts
/**
* Normalize a wire value to a prompt locale.
*
* ABSENT → `'zh'`: this is the back-compat contract with clients that predate
* the `locale` field. Any unknown language falls to `'en'`; never throws.
* @param raw - the payload's `locale` field, unvalidated.
*/
function promptLocaleOf(raw) {
	if (typeof raw !== "string" || raw === "") return "zh";
	return raw.toLowerCase().startsWith("zh") ? "zh" : "en";
}
/**
* Every question marker this plugin has EVER emitted.
*
* APPEND-ONLY: never reorder, never remove. These messages are persisted in the
* DSH session log and re-parsed on every panel render, so a marker dropped here
* would make historical follow-ups display a bare `问题：` prefix forever.
* `tests/prompt-locale.spec.ts` pins that every bundle's `questionLabel` is a
* member of this list, so a new language cannot be added without teaching the
* parser about it.
*/
const QUESTION_LABELS = ["问题：", "Question: "];
/** The model-facing text, per language. */
const PROMPTS = {
	zh: {
		backgroundSystem: [
			"你是对话上下文压缩助手。下面是主对话【较早部分】的原文，按时间从新到旧排列（第一条是最新状态，每条以「用户：」或「助手：」开头）。",
			"请用最多 3 句话概括，依次是：会话目标（在做什么）、当前进度（最新状态/最近完成了什么）、未决事项（没有就省略这一句）。",
			"要求：极简、只陈述事实、禁止列清单、禁止复述指令、禁止编造；早期指令若已被后续执行，视为已完成，不要当作未决事项。"
		].join("\n"),
		roleUser: "用户：",
		roleAssistant: "助手：",
		sectionBackground: "【背景】",
		sectionRecent: "【近期对话】",
		titleSystem: [
			"你是会话标题生成助手：根据下面的「问题 + 回答」提炼一个极简标题。",
			"严格只输出标题本身，遵守：",
			"1. 纯文本单行，禁止引号、Markdown、XML、解释、前后缀、换行或终端控制码；",
			"2. 使用问题与回答的语言；",
			"3. 不超过 15 个汉字（非中文语言约 6 个词以内）；",
			"4. 直接给主题短语，不要开场白、自我陈述或任务复述。"
		].join("\n"),
		titleQuestionLabel: "问题：",
		titleAnswerLabel: "回答：",
		followUpIntro: [
			"这是一次「侧边栏追问」：用户对主对话里划选的一段文本提问。",
			"请识别用户意图，只围绕这段划选文本的主题直接、简明地回答（必要时先做概念澄清），不要复述上下文、也不要过度联系主对话的整体主题。",
			"输出要求：第一句就进入回答正文，禁止任何开场白、自我陈述或任务复述（如\"我来回答…\"\"这个问题是关于…\"\"直接介绍即可\"之类的话一律不写）。",
			"用与「用户的问题」相同的语言作答；问题的语言不明确时，跟随划选文本的语言。",
			"下面依次是参考上下文：",
			"1. 主对话整体主题",
			"2. 主对话最近几轮对话",
			"3. 用户划选的文本（见 <quoted_context> 块）",
			"4. 用户的问题"
		].join("\n"),
		contextHeading: "【主对话上下文】",
		questionLabel: "问题：",
		quoteLabelUser: "用户消息",
		quoteLabelAgent: "Agent 回复",
		fallbackTopic: "追问"
	},
	en: {
		backgroundSystem: [
			"You compress conversation context. Below is the verbatim EARLIER part of a main conversation, ordered newest first (the first entry is the latest state; each entry starts with \"User:\" or \"Assistant:\").",
			"Summarize it in at most 3 sentences, in this order: the goal of the session (what is being done), the current progress (latest state / what was just finished), and open items (omit this sentence if there are none).",
			"Requirements: be minimal, state facts only, no bullet lists, no restating instructions, no invention; an early instruction that later work already carried out counts as done and must not be reported as an open item."
		].join("\n"),
		roleUser: "User: ",
		roleAssistant: "Assistant: ",
		sectionBackground: "[Background]",
		sectionRecent: "[Recent]",
		titleSystem: [
			"You generate session titles: distill one minimal title from the \"question + answer\" below.",
			"Output the title and nothing else, obeying:",
			"1. plain text, single line — no quotes, Markdown, XML, explanation, prefix, suffix, newline or terminal control codes;",
			"2. use the language of the question and the answer;",
			"3. at most 6 words (about 15 characters for CJK);",
			"4. give the topic phrase directly — no preamble, self-description or task restatement."
		].join("\n"),
		titleQuestionLabel: "Question: ",
		titleAnswerLabel: "Answer: ",
		followUpIntro: [
			"This is a \"sidebar follow-up\": the user is asking about a passage they selected in the main conversation.",
			"Identify their intent and answer the topic of that selected passage directly and concisely (clarify the concept first when that is needed). Do not restate the context, and do not over-connect the answer to the main conversation's overall theme.",
			"Output: begin with the answer itself in the first sentence. No opening remarks, self-description or task restatement (never write things like \"Let me answer…\", \"This question is about…\", \"Here is an introduction\").",
			"Answer in the same language as the user's question; if that language is ambiguous, follow the language of the quoted text.",
			"The reference context follows, in order:",
			"1. the overall topic of the main conversation",
			"2. the most recent turns of the main conversation",
			"3. the passage the user selected (see the <quoted_context> block)",
			"4. the user's question"
		].join("\n"),
		contextHeading: "[Main conversation context]",
		questionLabel: "Question: ",
		quoteLabelUser: "user message",
		quoteLabelAgent: "agent reply",
		fallbackTopic: "Follow-up"
	}
};
/**
* One language's model-facing text.
* @param locale - the resolved prompt locale (defaults to the pre-i18n zh).
*/
function promptsOf(locale = "zh") {
	return PROMPTS[locale];
}
//#endregion
//#region src/summarize.ts
/** Per-segment char cap for the `trim` strategy's verbatim tail. */
const TRIM_SEGMENT_MAX = 1e3;
/** Bound a string to `max` characters (Unicode-safe slice + ellipsis). */
function bound$1(input, max) {
	if (input.length <= max) return input;
	return `${input.slice(0, max)}…`;
}
/** Join the text blocks of one content array, skipping reasoning/tool noise. */
function textOfBlocks(blocks) {
	if (!Array.isArray(blocks)) return "";
	const parts = [];
	for (const block of blocks) {
		if (block === null || typeof block !== "object") continue;
		const record = block;
		if (record.type === "text" && typeof record.text === "string" && record.text !== "") parts.push(record.text);
	}
	return parts.join("\n");
}
/** Extract the semantic text of one surface event ('' when non-text). */
function textOfEvent(event) {
	switch (event.type) {
		case "user/message": {
			const data = event.data;
			const kind = data.source?.kind;
			if (kind !== void 0 && kind !== "user") return "";
			return textOfBlocks(data.content);
		}
		case "assistant/message": {
			const data = event.data;
			return textOfBlocks(data.message?.content);
		}
		default: return "";
	}
}
/** The role of one surface event ('assistant' for anything non-user). */
function roleOfEvent(event) {
	return event.type === "user/message" ? "user" : "assistant";
}
/**
* Fold the surface into ordered user/assistant segments (newest-last).
* @param events - current surface events in model-history order.
*/
function extractSegments(events) {
	const segments = [];
	for (const event of events) {
		const text = textOfEvent(event);
		if (text !== "") segments.push({
			role: roleOfEvent(event),
			text
		});
	}
	return segments;
}
/** Split segments into the EARLIER background and the RECENT verbatim window. */
function splitRecent(segments, recentCount) {
	const count = Math.max(0, recentCount);
	const recent = segments.slice(Math.max(0, segments.length - count));
	return {
		earlier: segments.slice(0, Math.max(0, segments.length - count)),
		recent
	};
}
/**
* Render segments as role-labeled, turn-separated text (the model input for
* the background, or the verbatim recent window).
*/
function formatSegments(segments, maxPerSegment, locale = "zh") {
	const prompts = promptsOf(locale);
	return segments.map((segment) => `${segment.role === "user" ? prompts.roleUser : prompts.roleAssistant}${bound$1(segment.text, maxPerSegment)}`).join("\n\n");
}
/**
* The `trim` strategy's injected context: the last `count` segments VERBATIM
* (role-labeled, per-segment bounded) — deterministic, zero LLM cost. A count
* of 0 or negative yields an empty string; a count ≥ the segment count keeps
* the whole tail.
*/
function buildTrimContext(segments, count, maxPerSegment = TRIM_SEGMENT_MAX, locale = "zh") {
	const take = Math.max(0, count);
	return formatSegments(segments.slice(Math.max(0, segments.length - take)), maxPerSegment, locale);
}
/**
* Render the EARLIER background window for the model, NEWEST-FIRST. We want
* the current progress (the tail of the earlier window — the messages just
* before the verbatim recent band) to land at the model's strongest attention
* position, instead of a flat chronological wall that ends with the opening
* topic. The newest `count` of `earlier` are taken and reversed.
*/
function formatBackground(earlier, count, maxPerSegment, locale = "zh") {
	const take = Math.max(0, count);
	return formatSegments(earlier.slice(Math.max(0, earlier.length - take)).reverse(), maxPerSegment, locale);
}
/**
* Compose the final injected context: the model-compressed background plus the
* verbatim recent window. Either part may be absent.
*/
function composeSummary(background, recent, locale = "zh") {
	const prompts = promptsOf(locale);
	const parts = [];
	if (background.trim() !== "") parts.push(`${prompts.sectionBackground}\n${background}`);
	if (recent.trim() !== "") parts.push(`${prompts.sectionRecent}\n${recent}`);
	return parts.join("\n\n");
}
/**
* Accumulate the text deltas of one model stream until the terminal finish.
* @param chunks - the `ctx.llm.stream` chunk iterable.
* @returns the assembled text and whether the call errored or was aborted.
*/
async function assembleText(chunks) {
	let text = "";
	let failed = false;
	for await (const chunk of chunks) if (chunk.type === "text-delta") text += chunk.text;
	else if (chunk.type === "finish") {
		const kind = chunk.reason.kind;
		if (kind === "error" || kind === "aborted") failed = true;
	}
	return {
		text,
		failed
	};
}
/**
* The system prompt for the background compression. It only ever sees the
* EARLIER part; the recent state is handled verbatim elsewhere. The prompt
* forces a done/current/pending split so an early instruction already carried
* out (e.g. "生成计划" before the plan was actually produced) is never
* reported as a pending task.
*
* The input is handed NEWEST-FIRST (see the background helper in index.ts), so
* the current progress sits at the model's strongest attention position. The
* prompt mirrors that ordering and tells the model to anchor on the newest
* state first, not on the opening topic.
*/
function backgroundSystem(locale = "zh") {
	return promptsOf(locale).backgroundSystem;
}
/** The zh system prompt — the pre-i18n constant, kept for callers and tests
*  that predate the locale parameter. */
const BACKGROUND_SYSTEM = backgroundSystem("zh");
//#endregion
//#region src/live-config.ts
/**
* Reading the LIVE plugin config — the volatile refs the runtime parses the
* profile entry's config into (issue #21).
*
* DSH ≥ `0.1.7-alpha.1` no longer has a plugin-declared settings namespace: a
* plugin's editable fields are derived from its own `Config` schema, every
* field is `volatile()`, and the runtime hands `apply` one ref per field whose
* value is updated in place when a write commits. So the summarize/title routes
* read `ref.get()` instead of a namespace scope — no remount, no stale copy.
*
* Nothing here throws: a ref that is missing, of the wrong shape, or whose
* `get()` fails degrades to {@link SIDEBARQA_DEFAULTS} for that field only, so
* a partially resolved config can never take down a route that used to work on
* defaults.
*/
/** The config keys this plugin reads (the defaults object is the single list). */
const CONFIG_KEYS = Object.keys(SIDEBARQA_DEFAULTS);
/** Whether a value is a plain data object (not an array, `null`, or a class instance). */
function isPlainObject(value) {
	if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
	const proto = Object.getPrototypeOf(value);
	return proto === Object.prototype || proto === null;
}
/**
* Whether a value is a live config reference. Structural, never by class: the
* refs are created by the schemastery copy bundled into this plugin, but a host
* that re-parses the config through its own copy produces refs of the same
* shape (`{ get() }`), and a plain config object must not be mistaken for one.
* @param value - any config node.
* @returns whether `value` carries a `get()` method.
*/
function isConfigRef(value) {
	return value !== null && typeof value === "object" && typeof value.get === "function";
}
/**
* Deeply replace live refs with the values they currently hold.
*
* Used at the two boundaries where a config value becomes DATA: the internal
* reader here, and the settings face's descriptor views
* (`src/settings-face.ts`). It is idempotent — plain values pass through
* unchanged — so it is safe on a host that resolved the config without
* volatility at all (a namespaced settings store older than the `volatile`
* projection).
* @param value - a config value, ref, or nested container.
* @returns the same shape with every ref unwrapped.
*/
function unwrapVolatile(value) {
	if (isConfigRef(value)) return unwrapVolatile(value.get());
	if (Array.isArray(value)) return value.map(unwrapVolatile);
	if (isPlainObject(value)) return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, unwrapVolatile(child)]));
	return value;
}
/**
* Detect the live config the runtime passes to `apply`.
*
* EVERY declared key must be a ref: this plugin's schema marks all of them
* volatile, so a config object with a plain field is some other shape (an
* older loader handing back the raw row config, or a host that dropped the
* field) and must not be read as live — half-live reads would silently pin the
* plugin to defaults for the missing fields.
* @param config - the second argument the runtime handed `apply`.
* @returns the live config, or `undefined` when it is not the volatile shape.
*/
function liveConfigOf(config) {
	if (config === null || typeof config !== "object") return void 0;
	const record = config;
	for (const key of CONFIG_KEYS) if (!isConfigRef(record[key])) return void 0;
	return config;
}
/**
* Build the reader for one live config: every call returns a fresh plain
* object, defaults filling any field whose ref is unreadable or `undefined`.
* @param refs - the volatile config captured at apply time.
* @returns a reader that never throws.
*/
function liveConfigReader(refs) {
	return () => {
		const out = { ...SIDEBARQA_DEFAULTS };
		const record = refs;
		for (const key of CONFIG_KEYS) {
			const ref = record[key];
			if (!isConfigRef(ref)) continue;
			let value;
			try {
				value = unwrapVolatile(ref.get());
			} catch {
				continue;
			}
			if (value !== void 0) out[key] = value;
		}
		return out;
	};
}
//#endregion
//#region src/settings-face.ts
/**
* The user-facing refusal for a settings seam that could not open.
*
* Kept next to the reason vocabulary so a new reason cannot be added without
* deciding what the panel says about it. The text is deliberately specific:
* an operator reading it on a 503 should be able to tell whether the host is
* too old, or whether THIS plugin's row is the odd one out.
* @param reason - the seam's refusal reason.
* @returns one English sentence for the `/sidebarqa/api` error envelope.
*/
function settingsRefusalMessage(reason) {
	switch (reason) {
		case "service-missing": return "this host exposes no settings service";
		case "no-entry": return "this host edits plugin configuration by profile entry id, but this plugin could not resolve its own profile row";
		case "register-failed": return "this host refused the sidebarqa settings namespace registration";
		case "no-form": return "this host exposes no editable settings form for this plugin (no namespace registration, and no profile-entry form)";
	}
}
/**
* Build the read/write face over an already-registered namespace.
*
* `describe` / `update` are probed separately: a host that registers namespaces
* may still drop either one, and every call site here must degrade instead of
* throwing an opaque `… is not a function` from inside a route handler. The same
* face serves both shapes — only the key differs (a declared namespace, or the
* plugin's own profile entry id).
* @param service - the (structurally probed) settings service.
* @param ns - the namespace OR profile entry id this face reads and writes.
* @returns the revision-guarded face.
*/
function faceOf(service, ns) {
	const describe = typeof service.describe === "function" ? service.describe.bind(service) : void 0;
	const update = typeof service.update === "function" ? service.update.bind(service) : void 0;
	const empty = {
		value: void 0,
		revision: void 0
	};
	const viewOf = () => {
		if (describe === void 0) return empty;
		const listed = describe({ redactSecrets: true });
		if (!Array.isArray(listed)) return empty;
		const descriptor = listed.find((candidate) => candidate.ns === ns);
		return descriptor === void 0 ? empty : {
			value: unwrapVolatile(descriptor.value),
			revision: descriptor.revision
		};
	};
	return {
		get: viewOf,
		update: async (patch, expectedRevision) => {
			if (update === void 0) throw new Error("this host exposes no settings.update for a registered namespace");
			await update(ns, patch, expectedRevision);
			return viewOf();
		}
	};
}
/**
* Probe the settings service and, when it can carry this plugin's config, open
* the matching face.
*
* Capability precedence:
* - a host with the instance form policy API: entry-addressed forms, even
*   if it also exposes legacy registration.
* - otherwise a host with namespace registration: the legacy
*   `register(ns, schema)` path, which also yields the read scope.
* - a host without registration: the SAME `describe`/`update`
*   face addressed by the plugin's profile ENTRY ID (`entryId`). The caller owns
*   the read source in that mode — the live `Config` refs, not a namespace — so
*   no scope is returned.
*
* Every branch returns a typed value; only the legacy path can throw, and that
* throw is caught and reported. `service-missing` cannot really happen from the
* caller's `inject` callback, and it is reported rather than assumed away.
* @param service - `ctx.settings`, read structurally (never trusted by type).
* @param ns - the namespace to register (`sidebarqa`).
* @param schema - the plugin's Config schema (schemastery, all fields volatile).
* @param entryId - this plugin's profile row id, when the caller can name it.
* @returns the opened seam, or a typed refusal that never throws.
*/
function openSettingsSeam(service, ns, schema, entryId) {
	if (service === null || service === void 0) return {
		ok: false,
		reason: "service-missing"
	};
	const probe = service;
	if (typeof probe.describe === "function" && typeof probe.update === "function" && typeof probe.configure === "function") {
		if (entryId === void 0 || entryId === "") return {
			ok: false,
			reason: "no-entry"
		};
		return {
			ok: true,
			kind: "entry",
			face: faceOf(probe, entryId)
		};
	}
	if (typeof probe.register === "function") try {
		return {
			ok: true,
			kind: "namespace",
			scope: probe.register(ns, schema),
			face: faceOf(probe, ns)
		};
	} catch (error) {
		return {
			ok: false,
			reason: "register-failed",
			error
		};
	}
	if (typeof probe.describe !== "function" || typeof probe.update !== "function") return {
		ok: false,
		reason: "no-form"
	};
	if (entryId === void 0 || entryId === "") return {
		ok: false,
		reason: "no-entry"
	};
	return {
		ok: true,
		kind: "entry",
		face: faceOf(probe, entryId)
	};
}
//#endregion
//#region src/trust-fence.ts
function header(headers, name) {
	const value = headers[name];
	return typeof value === "string" ? value : void 0;
}
/**
* Normalized URL of a bare authority (hostname lowercased, default port
* stripped, IPv6 bracketed), or undefined when unparsable.
* @param authority - `host` or `host:port` text.
* @param scheme - special scheme to parse under; its default port is stripped.
*/
function parseAuthority(authority, scheme = "http:") {
	try {
		return new URL(`${scheme}//${authority}`);
	} catch {
		return;
	}
}
/**
* Canonical authority form: `hostname` when no port was written, else
* `hostname:port`. The port is judged from URL parses under both special
* schemes (their default ports differ, so `:80` and `:443` still count as
* explicit), never from the raw string.
*/
function canonicalAuthority(entry, entryUrl) {
	const port = entryUrl.port !== "" ? entryUrl.port : new URL(`${entryUrl.protocol === "http:" ? "https:" : "http:"}//${entry}`).port;
	return port === "" ? entryUrl.hostname : `${entryUrl.hostname}:${port}`;
}
/**
* Whether the request authority matches a trustedHosts entry. An entry with an
* explicit port matches that exact authority; a port-less entry matches the
* hostname on any port. Both sides compare through WHATWG normalization, so
* case and a redundant scheme-default port never decide trust.
*/
function isTrustedAuthority(hostUrl, trustedHosts, protocol) {
	return trustedHosts.some((entry) => {
		const entryUrl = parseAuthority(entry, protocol);
		if (entryUrl === void 0) return false;
		return canonicalAuthority(entry, entryUrl) === entryUrl.hostname ? entryUrl.hostname === hostUrl.hostname : entryUrl.host === hostUrl.host;
	});
}
/**
* Whether a normalized URL hostname names the local loopback authority.
* @param hostname - WHATWG URL hostname (IPv6 literals retain brackets).
*/
function isLoopbackHostname(hostname) {
	if (hostname === "localhost" || hostname === "[::1]") return true;
	const parts = hostname.split(".");
	return parts.length === 4 && parts[0] === "127" && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}
/**
* Whether the request authority names the deployment's own bind address. A
* browser dialing that literal sends it as Host, and accepting it grants
* nothing further: the literal is no rebinding target, the Origin and
* cross-site checks still apply, and it stays outside `trustedHosts`. Matching
* ignores the port, like a port-less entry, and any `%zone` id (an interface
* selector, not address text).
*/
function isBindAddressAuthority(hostUrl, bindHost) {
	if (bindHost === void 0 || bindHost === "") return false;
	const zoneAt = bindHost.indexOf("%");
	const address = zoneAt === -1 ? bindHost : bindHost.slice(0, zoneAt);
	const bindUrl = parseAuthority(address.includes(":") ? `[${address}]` : address);
	return bindUrl !== void 0 && bindUrl.hostname === hostUrl.hostname;
}
/**
* Compare Host under the Origin's HTTP(S) scheme so default ports normalize
* consistently. The transport may remain HTTP behind an HTTPS proxy.
* @param origin - verbatim Origin header value.
* @param host - verbatim Host header value already accepted by the Host fence.
* @returns true only when the Origin is this listener's own `http(s)` authority.
*/
function isSameAuthorityOrigin(origin, host) {
	let originUrl;
	try {
		originUrl = new URL(origin);
	} catch {
		return false;
	}
	const scheme = originUrl.protocol === "https:" ? "https:" : originUrl.protocol === "http:" ? "http:" : void 0;
	if (scheme === void 0) return false;
	const hostUrl = parseAuthority(host, scheme);
	return hostUrl !== void 0 && originUrl.host === hostUrl.host;
}
/**
* Decide whether one request may reach the plugin routes.
* @param request - node HTTP request facts (headers).
* @param trustedHosts - non-loopback authorities this deployment serves: exact
*   `host:port`, or port-less `host` matching any port.
* @param bindHost - the listener's own bind IP literal, accepted on any port
*   independently of `trustedHosts` (absent on older hosts / when unreadable).
* @param protocol - the listener's protocol, for default-port normalization.
* @returns true when the Host is loopback, the bind address, or a trusted
*   authority, and browser markers are same-origin.
*/
function isTrustedApiRequest(request, trustedHosts, bindHost, protocol = "http:") {
	const host = header(request.headers, "host");
	if (host === void 0) return false;
	const hostUrl = parseAuthority(host, protocol);
	if (hostUrl === void 0) return false;
	if (!isLoopbackHostname(hostUrl.hostname) && !isTrustedAuthority(hostUrl, trustedHosts, protocol) && !isBindAddressAuthority(hostUrl, bindHost)) return false;
	if (header(request.headers, "sec-fetch-site") === "cross-site") return false;
	const origin = header(request.headers, "origin");
	if (origin === void 0) return true;
	return isSameAuthorityOrigin(origin, host);
}
//#endregion
//#region src/wire.ts
/** One API failure with its wire code and HTTP status. */
var SidebarqaError = class extends Error {
	code;
	status;
	constructor(code, message, status = 400) {
		super(message);
		this.code = code;
		this.status = status;
	}
};
/** Body size bound of one JSON request (defense against unbounded reads). */
const MAX_BODY_BYTES = 1 << 20;
/** Read and parse the JSON request body (bounded; malformed → bad-request). */
async function readJsonBody(req) {
	const chunks = [];
	let total = 0;
	for await (const chunk of req) {
		const buffer = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
		total += buffer.length;
		if (total > MAX_BODY_BYTES) throw new SidebarqaError("bad-request", "request body too large");
		chunks.push(buffer);
	}
	const text = Buffer.concat(chunks).toString("utf8");
	if (text.trim() === "") return {};
	try {
		return JSON.parse(text);
	} catch {
		throw new SidebarqaError("bad-request", "request body is not valid JSON");
	}
}
/** Write a JSON response with the given status. */
function writeJson(res, status, body) {
	const payload = JSON.stringify(body);
	res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
	res.end(payload);
}
/** Write the success envelope. */
function writeOk(res, value) {
	writeJson(res, 200, {
		ok: true,
		value
	});
}
/** Write the failure envelope for any thrown value (unknown → internal 500). */
function writeError(res, error) {
	if (error instanceof SidebarqaError) {
		writeJson(res, error.status, {
			ok: false,
			error: {
				code: error.code,
				message: error.message
			}
		});
		return;
	}
	writeJson(res, 500, {
		ok: false,
		error: {
			code: "internal",
			message: error instanceof Error ? error.message : String(error)
		}
	});
}
/** Narrow an unknown payload value to a string, else throw bad-request. */
function requireString(payload, key) {
	const value = payload?.[key];
	if (typeof value !== "string" || value === "") throw new SidebarqaError("bad-request", `missing or invalid "${key}"`);
	return value;
}
//#endregion
//#region src/title.ts
/**
* Pure helpers for the post-answer retitle flow: the strict "title-only"
* system prompt, the Q+A input framing with a truncation budget, and
* UTF-8-safe title normalization. The normalization rules mirror DSH's
* session-title package (control-sequence stripping + UTF-8 byte truncation
* that never splits a code point), copied here so a third-party plugin
* resolves outside the DSH monorepo without a runtime value import. Kept
* dependency-free (TextEncoder only) for unit testing and shared by both the
* host title route and the client input builder.
*
* The prompt text itself lives in `prompt-locale.ts`; the locale enters as a
* trailing parameter defaulting to `'zh'`, so pre-i18n callers are unaffected.
*/
/**
* System prompt: emit ONLY the title, plain single line, with a dual budget
* (≤15 CJK chars / ≤6 words). It tells the model to use the language of the
* question and answer — the title follows the CONTENT, not the UI language.
* @param locale - which language the instruction itself is written in.
*/
function titleSystem(locale = "zh") {
	return promptsOf(locale).titleSystem;
}
/** The zh system prompt — the pre-i18n constant, kept for callers and tests
*  that predate the locale parameter. */
const TITLE_SYSTEM = titleSystem("zh");
/** Max chars of the answer part admitted into the title input. */
const TITLE_ANSWER_MAX = 1200;
/** Defensive cap on the whole input the host hands to the model. */
const TITLE_INPUT_MAX = 4e3;
/** Operating-system-command escape sequences, including unterminated tails. */
const OSC_SEQUENCE = /(?:\u001B\]|\u009D)(?:(?!\u0007|\u001B\\)[\s\S])*(?:\u0007|\u001B\\|$)/gu;
/** Control-sequence-introducer escapes such as SGR color codes. */
const CSI_SEQUENCE = /(?:\u001B\[|\u009B)[0-?]*[ -/]*[@-~]/gu;
/** Remaining two-byte ESC control sequences. */
const ESC_SEQUENCE = /\u001B[@-_]/gu;
/** Non-whitespace C0/C1 control characters. */
const CONTROL_CHARACTER = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/gu;
/** Directional and invisible controls that can make a displayed title deceptive. */
const DIRECTIONAL_CONTROL = /[\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF]/gu;
/** UTF-8 byte length of a string (TextEncoder is global in Node and browsers). */
function utf8Length(input) {
	return new TextEncoder().encode(input).length;
}
/** Bound a string to `max` characters with an ellipsis (Unicode-safe slice). */
function bound(input, max) {
	if (input.length <= max) return input;
	return `${input.slice(0, max)}…`;
}
/**
* Truncate a string to a UTF-8 byte budget without splitting a Unicode code
* point.
*/
function truncateTitleUtf8(input, maxBytes) {
	if (utf8Length(input) <= maxBytes) return input;
	let used = 0;
	let output = "";
	for (const character of input) {
		const bytes = utf8Length(character);
		if (used + bytes > maxBytes) break;
		output += character;
		used += bytes;
	}
	return output;
}
/**
* Normalize one model-produced title: strip terminal/control/invisible
* sequences, collapse whitespace to a single trimmed line, and enforce the
* UTF-8 byte budget.
*/
function normalizeTitle(input, maxBytes) {
	return truncateTitleUtf8(input.replace(OSC_SEQUENCE, "").replace(CSI_SEQUENCE, "").replace(ESC_SEQUENCE, "").replace(CONTROL_CHARACTER, "").replace(DIRECTIONAL_CONTROL, "").replace(/\s+/gu, " ").trim(), maxBytes).trimEnd();
}
/**
* Build the labeled `question / answer` input for the title model, each part
* bounded. The labels are the ones `titleSystem` refers to, so both come from
* the same bundle.
*/
function buildTitleInput(question, answer, locale = "zh") {
	const prompts = promptsOf(locale);
	const parts = [];
	if (question.trim() !== "") parts.push(`${prompts.titleQuestionLabel}${bound(question, 400)}`);
	if (answer.trim() !== "") parts.push(`${prompts.titleAnswerLabel}${bound(answer, TITLE_ANSWER_MAX)}`);
	return parts.join("\n");
}
/** Defensive whole-input cap for the host route (idempotent with the framing). */
function boundTitleInput(input) {
	return bound(input, TITLE_INPUT_MAX);
}
//#endregion
//#region src/model-compat.ts
/** Resolve the two published Flash catalog names without guessing other models.
* Upstream: packages/llm/llm-deepseek/src/models.ts (deepseek-flash in rc.3;
* deepseek-v4-flash in older hosts). Never rewrite an existing catalog entry,
* a custom model, or a model when discovery failed/returned no useful rows.
*/
function catalogModelId(model, models) {
	if (models.some((row) => row.id === model)) return model;
	const alternate = model === "deepseek-v4-flash" ? "deepseek-flash" : model === "deepseek-flash" ? "deepseek-v4-flash" : void 0;
	return alternate !== void 0 && models.some((row) => row.id === alternate) ? alternate : model;
}
//#endregion
//#region src/index.ts
/**
* The plugin's OWN cordis config schema, i.e. every user-facing knob
* ({@link SidebarqaPrefsSchema}, whose fields are all `volatile`).
*
* DSH ≥ `0.1.7-alpha.1` derives the editable form from this export and stores
* the values in the plugin's profile row; the runtime then hands `apply` one
* live ref per field. Exported under the name cordis reads (`Config`) — the
* same object doubles as the legacy `sidebarqa` namespace schema on hosts that
* still accept runtime namespace registration (`src/settings-face.ts`).
*/
const Config = SidebarqaPrefsSchema;
/** Plugin identity for cordis.yml rows. */
const name = "dsh-sidebar-qa";
/** Services required before mounting: the webserver routes, the session query engine, the llm runtime, and the loader's connection row (trust fence). */
const inject = [
	"webServer",
	"sessionQuery",
	"llm",
	"loader"
];
/** How long a summarize call may run before degrading. */
const SUMMARIZE_TIMEOUT_MS = 8e3;
/** How long a title call may run before degrading. */
const TITLE_TIMEOUT_MS = 8e3;
/** Generate a unique message id for a hand-built llm message. */
function randomId() {
	const cryptoLike = globalThis.crypto;
	if (cryptoLike?.randomUUID) return cryptoLike.randomUUID();
	return `sq-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
/** Build a user-role message carrying the surface text. */
function userMessage(text) {
	return {
		id: randomId(),
		role: "user",
		content: [{
			type: "text",
			text
		}],
		source: {
			kind: "plugin",
			plugin: "dsh-sidebar-qa"
		}
	};
}
/**
* The non-loopback authorities this deployment serves, for the /api trust fence.
*
* The value is read from whichever runtime face the host exposes, in this order:
*
* 1. `webStartup.trustedHosts` — DSH ≥ `0.2.1-alpha.1`. `webRuntime` was removed
*    in that release (`packages/bundle/web-app/cordis.patch.yml` mounts only
*    `webStartup`, provided by `packages/bundle/web-app/src/startup.ts`), and
*    this face carries the already-evaluated invocation authorities. Reading only
*    `webRuntime` here made the fence fall through to the loader row below.
* 2. `webRuntime.trustedHosts` — the 0.1.7–0.2.0 face, kept as a fallback while
*    this package still declares `engines.dsh: >=0.1.7-alpha.1`.
* 3. The loader's `connection` row config literal — for a deployment whose patch
*    layer replaced the shipped `!!js` expression with a plain list. The row's
*    own shipped config is an UNEVALUATED `!!js` node (`{ __jsExpr: … }`), which
*    is why this is a fallback and why EVERY source is array-checked: a non-array
*    reaching `isTrustedAuthority`'s `.some()` would throw, and the fence runs
*    outside the route's try/catch, so the request would HANG rather than answer.
*
* The row is matched on `id`, not `name`: the web-app bundle mounts it as
* `id: connection` with `name: '@deepseek-ai/dsh-client-connection'`.
* @param ctx - the host plugin context.
* @returns the trusted authorities; `[]` means loopback-only.
*/
function trustedHostsOf(ctx) {
	const strings = (value) => Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
	const startup = ctx.get("webStartup");
	if (startup !== void 0) return strings(startup.trustedHosts);
	const runtime = ctx.get("webRuntime");
	if (runtime !== void 0) return strings(runtime.trustedHosts);
	for (const entry of ctx.loader.entries()) {
		if (entry.options.id !== "connection") continue;
		return strings(entry.options.config?.trustedHosts);
	}
	return [];
}
/**
* The listener's own bind IP literal (the Host a browser dialing this machine
* sends), or undefined when the host's webserver face does not expose it.
*
* DSH ≥ `0.2.1-alpha.1` accepts the bind address in the /api fence independently
* of `trustedHosts` (`packages/client/connection/src/api-request-trust.ts:105-151`),
* because `dsh web --host 10.0.0.7` is dialed by that literal and appears in no
* trusted-host list.
* @param ctx - the host plugin context.
* @returns the bind host, or undefined when unreadable.
*/
function bindHostOf(ctx) {
	try {
		return ctx.webServer.host;
	} catch {
		return;
	}
}
/**
* The listener's protocol, for default-port normalization in the fence.
* @param ctx - the host plugin context.
* @returns `https:` behind TLS, else `http:` (also the fence's default).
*/
function bindProtocolOf(ctx) {
	try {
		return ctx.webServer.protocol === "https:" ? "https:" : "http:";
	} catch {
		return "http:";
	}
}
/**
* Build the API method table bound to the plugin context and its cache.
* @param ctx - the host plugin context.
* @param getConfig - the live config reader (see `apply`).
* @param cache - the per-session summary cache.
* @param getConfigFace - the opened settings face, when the host offers one.
* @param getRefusal - why it does not, when that is known.
*/
function buildApi(ctx, getConfig, cache, getConfigFace, getRefusal) {
	const modelId = async (provider, model) => {
		if (model !== "deepseek-v4-flash" && model !== "deepseek-flash") return model;
		try {
			return catalogModelId(model, await ctx.llm.listModels(provider));
		} catch {
			return model;
		}
	};
	return {
		config: async () => {
			const config = getConfig();
			return {
				...config,
				answerModel: await modelId(config.answerProvider, config.answerModel)
			};
		},
		catalog: async () => {
			const providers = ctx.llm.listProviders().map(async (provider) => {
				let models = [];
				try {
					models = await ctx.llm.listModels(provider.id);
				} catch {}
				return {
					provider: provider.id,
					displayName: provider.name,
					models
				};
			});
			return { providers: await Promise.all(providers) };
		},
		"config.get": () => {
			const view = getConfigFace()?.get();
			return {
				value: view?.value ?? getConfig(),
				revision: view?.revision
			};
		},
		"config.update": async (payload) => {
			const face = getConfigFace();
			if (face === void 0) throw new SidebarqaError("settings-rejected", settingsRefusalMessage(getRefusal() ?? "no-form"), 503);
			const record = payload;
			const patch = record?.patch;
			if (patch === null || typeof patch !== "object" || Array.isArray(patch)) throw new SidebarqaError("bad-request", "patch must be a plain object");
			const expectedRevision = typeof record?.expectedRevision === "number" ? record.expectedRevision : void 0;
			try {
				return await face.update(patch, expectedRevision);
			} catch (error) {
				if (error.code === "SETTINGS_CONFLICT") throw new SidebarqaError("settings-conflict", error instanceof Error ? error.message : String(error), 409);
				throw new SidebarqaError("settings-rejected", error instanceof Error ? error.message : String(error), 400);
			}
		},
		context: async (payload) => {
			const mainSessionId = requireString(payload, "mainSessionId");
			const record = payload;
			const locale = promptLocaleOf(record.locale);
			const config = getConfig();
			const strategy = record.strategy === "inherit" || record.strategy === "trim" ? record.strategy : "compressed";
			if (strategy === "inherit") return {
				degraded: false,
				text: null,
				sourceSeq: -1
			};
			const provider = typeof record.provider === "string" && record.provider !== "" ? record.provider : config.summarizeProvider;
			const model = typeof record.model === "string" && record.model !== "" ? record.model : config.summarizeModel;
			const budgetTokens = typeof record.budgetTokens === "number" && Number.isInteger(record.budgetTokens) && record.budgetTokens > 0 ? record.budgetTokens : config.summarizeBudgetTokens;
			const surface = await ctx.sessionQuery.readSurface(mainSessionId);
			const sourceSeq = surface.capturedThroughSeq ?? -1;
			if (strategy === "trim") {
				const text = buildTrimContext(extractSegments(surface.events), config.trimWindowMessages, void 0, locale);
				if (text === "") return {
					degraded: true,
					text: null,
					sourceSeq,
					reason: "empty-surface"
				};
				return {
					degraded: false,
					text,
					sourceSeq
				};
			}
			const cacheKey = `${strategy}:${locale}:${mainSessionId}`;
			const cached = cache.get(cacheKey);
			if (cached !== void 0 && cached.sourceSeq === sourceSeq) return {
				degraded: false,
				text: cached.summary,
				sourceSeq
			};
			const { earlier, recent } = splitRecent(extractSegments(surface.events), config.recentWindowMessages);
			const recentText = formatSegments(recent, 400, locale);
			const earlierText = formatBackground(earlier, config.backgroundWindowMessages, 400, locale);
			let background = "";
			if (earlierText.trim() !== "" && provider !== "") try {
				const assembled = await assembleText(ctx.llm.stream({
					provider,
					model: await modelId(provider, model),
					messages: [userMessage(earlierText)],
					system: backgroundSystem(locale),
					maxTokens: budgetTokens,
					reasoningEffort: config.summarizeReasoningEffort,
					signal: AbortSignal.timeout(SUMMARIZE_TIMEOUT_MS)
				}));
				if (!assembled.failed) background = assembled.text.trim();
			} catch {}
			const text = composeSummary(background, recentText, locale);
			if (text.trim() === "") return {
				degraded: true,
				text: null,
				sourceSeq,
				reason: "empty-surface"
			};
			cache.set(cacheKey, {
				sourceSeq,
				summary: text
			});
			return {
				degraded: false,
				text,
				sourceSeq
			};
		},
		title: async (payload) => {
			const text = requireString(payload, "text");
			const record = payload;
			const locale = promptLocaleOf(record.locale);
			const config = getConfig();
			const provider = typeof record.provider === "string" && record.provider !== "" ? record.provider : config.summarizeProvider;
			const model = typeof record.model === "string" && record.model !== "" ? record.model : config.summarizeModel;
			const budgetTokens = typeof record.budgetTokens === "number" && Number.isInteger(record.budgetTokens) && record.budgetTokens > 0 ? record.budgetTokens : config.titleBudgetTokens;
			if (provider === "") return {
				degraded: true,
				title: null,
				reason: "no-provider"
			};
			try {
				const assembled = await assembleText(ctx.llm.stream({
					provider,
					model: await modelId(provider, model),
					messages: [userMessage(boundTitleInput(text))],
					system: titleSystem(locale),
					maxTokens: budgetTokens,
					reasoningEffort: config.summarizeReasoningEffort,
					signal: AbortSignal.timeout(TITLE_TIMEOUT_MS)
				}));
				if (assembled.failed || assembled.text.trim() === "") return {
					degraded: true,
					title: null,
					reason: assembled.failed ? "stream" : "empty"
				};
				const title = normalizeTitle(assembled.text, 60);
				if (title === "") return {
					degraded: true,
					title: null,
					reason: "empty-title"
				};
				return {
					degraded: false,
					title
				};
			} catch {
				return {
					degraded: true,
					title: null,
					reason: "error"
				};
			}
		}
	};
}
/**
* Read one legacy settings namespace as a plain config.
*
* `unwrapVolatile` is not decoration: the schema handed to `register` is the
* volatile one, and a provider that resolves it itself would hand back refs —
* `writeJson` would serialize those as `{}` and the panel would come up empty.
* Defaults fill anything the namespace does not carry.
* @param scope - the registered namespace scope.
* @returns a reader that always answers a full config object.
*/
function scopeReader(scope) {
	return () => {
		const value = unwrapVolatile(scope.get());
		if (value === null || typeof value !== "object" || Array.isArray(value)) return SIDEBARQA_DEFAULTS;
		return {
			...SIDEBARQA_DEFAULTS,
			...value
		};
	};
}
/**
* This plugin's own profile row id — the key DSH ≥ `0.1.7-alpha.1` addresses a
* configuration form by.
*
* `entry.options.id` (NOT `entry.id`, which is prefixed with the owning tree's
* path): the settings service looks its entry up as
* `configEditor.entries().find(row => row.options.id === ns)`
* (`packages/settings/settings/src/index.ts`). Read lazily and defensively —
* below a bare `plugin()` call there is no row at all, which is a refusal, not
* a crash.
* @param ctx - the plugin context (its fiber is the loader row's root fiber).
* @returns the row id, or `undefined` when this mount has no addressable row.
*/
function profileEntryIdOf(ctx) {
	const id = ctx.fiber?.entry?.options?.id;
	return typeof id === "string" && id !== "" ? id : void 0;
}
/**
* Tell the host that this plugin renders its OWN settings card, so the
* auto-generated form for the entry stays out of the way.
*
* This plugin registers a whole page into `settings.section`
* (`src/client/settings-section.tsx`), with catalog-driven provider/model
* pickers and localized copy; the schema-derived form would be a second,
* poorer surface for the same values (the same reason DSH's own
* `ui-settings` calls this). The method exists only on 0.1.7+, so it is probed
* by structure, and the returned disposer is registered as an effect to die
* with the plugin.
* @param child - the settings-fiber context (owns the effect).
* @param owner - the plugin's own fiber (the policy is per plugin instance).
*/
function claimOwnSettingsCard(child, owner) {
	const service = child.settings;
	const configure = typeof service?.configure === "function" ? service.configure.bind(service) : void 0;
	if (configure === void 0) return;
	child.effect(() => {
		try {
			return configure({ auto: false }, owner);
		} catch (error) {
			console.warn("[dsh-sidebar-qa] could not claim the plugin settings card:", error);
			return;
		}
	}, "dsh-sidebar-qa: own settings card");
}
/**
* Plugin body: mount the fenced route and the configuration seam.
* @param ctx - host plugin context (webServer, sessionQuery, llm, loader).
* @param config - the LIVE plugin config: one volatile ref per field, updated
*   in place whenever a settings write commits (absent below a bare
*   `plugin()` call, where defaults apply).
*/
function apply(ctx, config) {
	const fence = (req) => {
		try {
			return isTrustedApiRequest(req, trustedHostsOf(ctx), bindHostOf(ctx), bindProtocolOf(ctx));
		} catch (error) {
			console.warn("[dsh-sidebar-qa] the /api trust fence failed; refusing the request:", error);
			return false;
		}
	};
	const live = liveConfigOf(config);
	const readLive = live === void 0 ? void 0 : liveConfigReader(live);
	let readConfig = readLive ?? (() => SIDEBARQA_DEFAULTS);
	let configFace;
	let settingsRefusal;
	ctx.inject(["settings"], (sctx) => {
		const seam = openSettingsSeam(sctx.settings, SIDEBARQA_SETTINGS_NS, SidebarqaPrefsSchema, profileEntryIdOf(ctx));
		if (!seam.ok) {
			settingsRefusal = seam.reason;
			if (seam.reason === "register-failed") console.warn("[dsh-sidebar-qa] settings registration failed; using defaults:", seam.error);
			else if (seam.reason !== "service-missing") console.info(`[dsh-sidebar-qa] ${settingsRefusalMessage(seam.reason)}; the config panel is read-only here`);
			return;
		}
		configFace = seam.face;
		if (seam.kind === "namespace") {
			const scope = seam.scope;
			readConfig = scopeReader(scope);
		} else {
			claimOwnSettingsCard(sctx, ctx.fiber);
			if (readLive === void 0) console.warn("[dsh-sidebar-qa] the runtime handed no volatile config; reads fall back to the schema defaults");
		}
	});
	const getConfig = () => {
		try {
			return readConfig();
		} catch (error) {
			console.warn("[dsh-sidebar-qa] reading the sidebarqa config failed; using defaults:", error);
			return SIDEBARQA_DEFAULTS;
		}
	};
	const api = buildApi(ctx, getConfig, /* @__PURE__ */ new Map(), () => configFace, () => settingsRefusal);
	ctx.effect(() => ctx.webServer.register({
		kind: "prefix",
		path: "/sidebarqa/api",
		handler: async (req, res) => {
			if (!fence(req)) {
				writeJson(res, 403, {
					ok: false,
					error: {
						code: "forbidden",
						message: "forbidden"
					}
				});
				return;
			}
			if (req.method !== "POST") {
				writeJson(res, 405, {
					ok: false,
					error: {
						code: "method-error",
						message: "method not allowed"
					}
				});
				return;
			}
			const pathname = new URL(req.url ?? "/", "http://dsh.internal").pathname;
			const method = pathname.startsWith("/sidebarqa/api/") ? pathname.slice(15) : void 0;
			if (method === void 0 || method.includes("/")) {
				writeError(res, new SidebarqaError("not-found", "unknown sidebarqa API method", 404));
				return;
			}
			try {
				const payload = await readJsonBody(req);
				const handler = api[method];
				if (handler === void 0) throw new SidebarqaError("not-found", `unknown sidebarqa API method "${method}"`, 404);
				writeOk(res, await handler(payload));
			} catch (error) {
				writeError(res, error);
			}
		}
	}), "dsh-sidebar-qa: /sidebarqa/api routes");
}
//#endregion
export { BACKGROUND_SYSTEM, Config, PROMPTS, QUESTION_LABELS, SIDEBARQA_DEFAULTS, SIDEBARQA_SETTINGS_NS, TITLE_SYSTEM, apply, assembleText, backgroundSystem, boundTitleInput, buildTitleInput, buildTrimContext, composeSummary, extractSegments, formatBackground, formatSegments, inject, name, normalizeTitle, promptLocaleOf, promptsOf, splitRecent, textOfEvent, titleSystem, truncateTitleUtf8 };
