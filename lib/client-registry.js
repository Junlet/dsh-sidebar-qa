window.__ModuleLoader__.load({
	id: "dsh-external/dsh-sidebar-qa",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		//#region \0rolldown/runtime.js
		var __create = Object.create;
		var __defProp = Object.defineProperty;
		var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
		var __getOwnPropNames = Object.getOwnPropertyNames;
		var __getProtoOf = Object.getPrototypeOf;
		var __hasOwnProp = Object.prototype.hasOwnProperty;
		var __copyProps = (to, from, except, desc) => {
			if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
				key = keys[i];
				if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
					get: ((k) => from[k]).bind(null, key),
					enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
				});
			}
			return to;
		};
		var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
			value: mod,
			enumerable: true
		}) : target, mod));
		//#endregion
		let react_dom_client = require("react-dom/client");
		let react = require("react");
		let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		_deepseek_ai_dsh_client_ui_primitives = __toESM(_deepseek_ai_dsh_client_ui_primitives, 1);
		let react_jsx_runtime = require("react/jsx-runtime");
		//#region src/client/answer.ts
		/** Extract the text blocks of an assistant/message event (reasoning excluded). */
		function textOfAssistantMessage(event) {
			if (event.type !== "assistant/message") return "";
			const data = event.data;
			return textOfContent(data.message?.content);
		}
		/** Extract the text blocks of a user/message event. */
		function textOfUserMessage(event) {
			if (event.type !== "user/message") return "";
			const data = event.data;
			const kind = data.source?.kind;
			if (kind !== void 0 && kind !== "user") return "";
			return textOfContent(data.content);
		}
		/** Text blocks of one content array (shared by user/assistant messages). */
		function textOfContent(content) {
			if (!Array.isArray(content)) return "";
			const parts = [];
			for (const block of content) {
				if (block === null || typeof block !== "object") continue;
				const record = block;
				if (record.type === "text" && typeof record.text === "string") parts.push(record.text);
			}
			return parts.join("\n");
		}
		/** Answer text carried by one live `StreamChunk` (only text deltas count). */
		function textOfStreamChunk(chunk) {
			if (chunk === null || typeof chunk !== "object") return "";
			const record = chunk;
			return record.type === "text-delta" && typeof record.text === "string" ? record.text : "";
		}
		/**
		* The human-readable failure carried by a terminal `finish` stream chunk, or
		* undefined when the attempt finished normally. Upstream's `FinishReason` is
		* `error` / `aborted` with an `LlmFailure { message, code? }`.
		*/
		function failureOfStreamChunk(chunk) {
			if (chunk === null || typeof chunk !== "object") return void 0;
			const record = chunk;
			if (record.type !== "finish" || record.reason === null || typeof record.reason !== "object") return void 0;
			const reason = record.reason;
			if (reason.kind !== "error" && reason.kind !== "aborted") return void 0;
			const failure = reason.failure;
			if (failure !== null && typeof failure === "object") {
				const facts = failure;
				if (typeof facts.message === "string" && facts.message !== "") return facts.message;
				if (typeof facts.code === "string" && facts.code !== "") return facts.code;
			}
			return reason.kind === "aborted" ? "aborted" : "error";
		}
		/**
		* Fold one compact assistant stream (`AssistantStreamRecord[]`) into visible
		* text + an optional failure. Records are the durable `assistant/attempt.stream`
		* shape: packed `text-chunks` runs, plus raw `chunk` records whose `finish`
		* carries the failure. Reasoning and tool-call records are deliberately ignored
		* here (the panel renders answer text; the whole turn is visible in the main
		* conversation).
		*/
		function foldAssistantStreamRecords(records) {
			if (!Array.isArray(records)) return { text: "" };
			let text = "";
			let failure;
			for (const record of records) {
				if (record === null || typeof record !== "object") continue;
				const item = record;
				if (item.type === "text-chunks" && Array.isArray(item.texts)) text += item.texts.filter((part) => typeof part === "string").join("");
				else if (item.type === "chunk") {
					text += textOfStreamChunk(item.chunk);
					failure ??= failureOfStreamChunk(item.chunk);
				}
			}
			return failure === void 0 ? { text } : {
				text,
				failure
			};
		}
		/**
		* Fold one durable `assistant/attempt` event into visible text + failure.
		* @param event - a session event (returns empty for any other type).
		*/
		function assistantAttemptOf(event) {
			if (event.type !== "assistant/attempt") return { text: "" };
			const data = event.data;
			return foldAssistantStreamRecords(data.stream);
		}
		/**
		* Locate the LAST `session/end-seed` event in a history page. A fork child's
		* log is `[seed…, session/end-seed, live…]`; the end-seed marks where the
		* inherited parent history ends and the child's own messages begin. Nested
		* forks can carry several markers, so the LAST one is the child's own
		* boundary (mirror of the core session contract's rule for stored history).
		* @returns the index of the last marker, or -1 when the page has none.
		*/
		function lastEndSeedIndex(events) {
			let index = -1;
			for (let i = 0; i < events.length; i++) if (events[i]?.event.type === "session/end-seed") index = i;
			return index;
		}
		/**
		* Fold one history page into an ordered message transcript. A failed/aborted
		* attempt becomes an assistant row carrying `failure`; old in-flight chunk
		* events past the last settled row append as a trailing assistant message.
		*/
		function transcriptOf(events) {
			return transcriptRowsOf(events).map(({ role, text, failure }) => failure === void 0 ? {
				role,
				text
			} : {
				role,
				text,
				failure
			});
		}
		/**
		* Like {@link transcriptOf}, but each row also carries the seq of its last
		* event: settled messages use their event seq, the legacy in-flight chunk
		* aggregate uses the last chunk's seq. The panel uses the seq to split inherited
		* (fork-seed) rows from the child's own rows and to anchor the initial view.
		*/
		function transcriptRowsOf(events) {
			const rows = [];
			let lastAssistantSeq = -1;
			for (const entry of events) {
				const event = entry.event;
				if (event.type === "user/message") {
					const text = textOfUserMessage(event);
					if (text !== "") rows.push({
						role: "user",
						text,
						seq: event.seq
					});
				} else if (event.type === "assistant/message") {
					const text = textOfAssistantMessage(event);
					lastAssistantSeq = event.seq;
					if (text !== "") rows.push({
						role: "assistant",
						text,
						seq: event.seq
					});
				} else if (event.type === "assistant/attempt") {
					const { text, failure } = assistantAttemptOf(event);
					lastAssistantSeq = event.seq;
					if (text !== "" || failure !== void 0) rows.push(failure === void 0 ? {
						role: "assistant",
						text,
						seq: event.seq
					} : {
						role: "assistant",
						text,
						seq: event.seq,
						failure
					});
				}
			}
			let inFlight = "";
			let inFlightSeq = -1;
			for (const entry of events) {
				const event = entry.event;
				if (event.type === "assistant/chunk" && event.seq > lastAssistantSeq) {
					inFlight += textOfStreamChunk(event.data.chunk);
					inFlightSeq = event.seq;
				}
			}
			if (inFlight !== "") rows.push({
				role: "assistant",
				text: inFlight,
				seq: inFlightSeq
			});
			return rows;
		}
		/**
		* Fold the live stream baseline a reconnect opening snapshot carries into the
		* in-flight row's initial text (empty when no attempt is running).
		* @param baseline - the snapshot's `assistantStream` (absent on older hosts).
		* @returns the live row state, or null when there is no active attempt.
		*/
		function liveStreamOf(baseline) {
			const attempt = baseline?.activeAttempt;
			if (attempt === void 0) return null;
			const folded = foldAssistantStreamRecords(attempt.stream);
			return folded.failure === void 0 ? {
				startedAfterSeq: attempt.startedAfterSeq,
				text: folded.text
			} : {
				startedAfterSeq: attempt.startedAfterSeq,
				text: folded.text,
				failure: folded.failure
			};
		}
		/**
		* Apply one live assistant frame to the in-flight row state.
		* @param state - the current row state (null before `start`).
		* @param frame - one `assistant-stream` frame.
		* @returns the next state (null after a terminal/abandoned frame).
		*/
		function applyAssistantStreamFrame(state, frame) {
			if (frame.type === "start") return {
				startedAfterSeq: frame.startedAfterSeq,
				text: ""
			};
			if (frame.type === "chunk") {
				if (state === null) return null;
				const text = state.text + textOfStreamChunk(frame.chunk);
				const failure = state.failure ?? failureOfStreamChunk(frame.chunk);
				return failure === void 0 ? {
					startedAfterSeq: state.startedAfterSeq,
					text
				} : {
					startedAfterSeq: state.startedAfterSeq,
					text,
					failure
				};
			}
			return frame.outcome.kind === "abandoned" ? null : state;
		}
		/** Whether the history feed contains a finished answering turn. */
		function hasTurnEnded(events) {
			return events.some((entry) => entry.event.type === "turn/end");
		}
		//#endregion
		//#region src/client/history-scope.ts
		/** The workspace owning a session (undefined when the session is ungrouped). */
		function workspaceOwningSession(workspaces, sessionId) {
			return workspaces.find((workspace) => workspace.sessionIds.includes(sessionId));
		}
		/**
		* Restrict a parent→children history tree to one workspace: keep only edges
		* whose parent AND child are in the allowed set. A parent outside the set is
		* dropped with its whole subtree (its follow-ups share its workspace); a
		* parent inside the set keeps only its in-workspace children (an empty
		* children list renders the parent as a leaf row).
		*/
		function filterHistoryToWorkspace(parentToChildren, allowedSessionIds) {
			const out = {};
			for (const [parentId, children] of Object.entries(parentToChildren)) {
				if (!allowedSessionIds.has(parentId)) continue;
				out[parentId] = children.filter((child) => allowedSessionIds.has(child));
			}
			return out;
		}
		/**
		* The tree roots: parents that are not themselves a child in the map. Recompute
		* this on the FILTERED map — a child whose parent was filtered out must not
		* resurface as a root (it belongs to another workspace's subtree).
		*/
		function rootsOf(parentToChildren) {
			const childSet = /* @__PURE__ */ new Set();
			for (const children of Object.values(parentToChildren)) for (const child of children) childSet.add(child);
			return Object.keys(parentToChildren).filter((id) => !childSet.has(id));
		}
		/**
		* The most recent activity (`updatedAt`) across a node and its whole subtree —
		* the "最近访问时间" of one conversation group. Returns undefined when no
		* session in the subtree has a timestamp yet (e.g. still hydrating). A visited
		* set guards against a corrupted map forming a cycle.
		*/
		function subtreeLatestUpdatedAt(id, parentToChildren, updatedAtOf) {
			const seen = /* @__PURE__ */ new Set();
			const visit = (sessionId) => {
				if (seen.has(sessionId)) return void 0;
				seen.add(sessionId);
				let latest = updatedAtOf(sessionId);
				for (const child of parentToChildren[sessionId] ?? []) {
					const childLatest = visit(child);
					if (childLatest !== void 0 && (latest === void 0 || childLatest > latest)) latest = childLatest;
				}
				return latest;
			};
			return visit(id);
		}
		/**
		* Classify one session id:
		* - `archived` — in the registry-global archive set (a DSH-side archive
		*   hides it from every workspace's `sessionIds`, but its mapping row here
		*   survives until pruned; check this FIRST so an archived id is never
		*   misread as deleted while the session feed still lists it);
		* - `gone` — absent from the session feed and not archived (deleted, or the
		*   feed has not hydrated it yet);
		* - `live` — present in the session feed and not archived.
		*/
		function sessionStatus(sessionId, byId, archivedSessionIds) {
			if (archivedSessionIds.has(sessionId)) return "archived";
			if (byId[sessionId] === void 0) return "gone";
			return "live";
		}
		/**
		* Classify one follow-up for the ask panel: archived (a definitive host fact —
		* the archive set is registry-global and arrives whole), live (listed),
		* deleted (absent from a READY feed), or unknown (absent while the feed is still
		* hydrating, which is not a verdict).
		* @param sessionId - the follow-up session id.
		* @param byId - the session feed's rows.
		* @param archivedSessionIds - the registry-global archive set.
		* @param feedReady - whether the session feed finished its first pull.
		* @returns the availability.
		*/
		function followUpAvailability(sessionId, byId, archivedSessionIds, feedReady) {
			if (archivedSessionIds.has(sessionId)) return "archived";
			if (byId[sessionId] !== void 0) return "live";
			return feedReady ? "deleted" : "unknown";
		}
		/**
		* Whether the panel may FOLLOW (read the transcript of, continue, retitle) a
		* follow-up in this state. Archived and deleted sessions cannot be read at all,
		* so selecting one would only ever show an empty conversation.
		* @param availability - the classification from {@link followUpAvailability}.
		* @returns whether the follow-up is followable.
		*/
		function isFollowable(availability) {
			return availability !== "archived" && availability !== "deleted";
		}
		/**
		* The follow-up the panel selects by default: the NEWEST one it can actually
		* follow, or null. Never the newest at any cost — defaulting onto an archived
		* session is how the panel used to open onto a conversation it could not read.
		* @param children - the session's follow-ups, in creation order.
		* @param byId - the session feed's rows.
		* @param archivedSessionIds - the registry-global archive set.
		* @param feedReady - whether the session feed finished its first pull.
		* @returns the id to select, or null when none is followable.
		*/
		function lastFollowableFollowUp(children, byId, archivedSessionIds, feedReady) {
			for (let index = children.length - 1; index >= 0; index -= 1) {
				const id = children[index];
				if (id !== void 0 && isFollowable(followUpAvailability(id, byId, archivedSessionIds, feedReady))) return id;
			}
			return null;
		}
		/**
		* The ids of one node plus its whole subtree (root included). Iterative DFS
		* with a visited set, so a corrupted map forming a cycle terminates.
		*/
		function subtreeIds(parentToChildren, rootId) {
			const out = [];
			const seen = /* @__PURE__ */ new Set();
			const stack = [rootId];
			while (stack.length > 0) {
				const current = stack.pop();
				if (seen.has(current)) continue;
				seen.add(current);
				out.push(current);
				for (const child of parentToChildren[current] ?? []) stack.push(child);
			}
			return out;
		}
		/**
		* A new parent→children map with one subtree removed:
		* - the subtree's own keys are deleted (its descendants must not resurface
		*   as roots once their ancestor row is pruned);
		* - every remaining parent's children list drops any id inside the subtree
		*   (covers both the removed root and dangling references to removed
		*   descendants from a corrupted map).
		* Unknown ids return the input map unchanged.
		*/
		function removeSubtree(parentToChildren, rootId) {
			const removed = new Set(subtreeIds(parentToChildren, rootId));
			const out = {};
			let changed = false;
			for (const [parentId, children] of Object.entries(parentToChildren)) {
				if (removed.has(parentId)) {
					changed = true;
					continue;
				}
				const kept = children.filter((child) => !removed.has(child));
				if (kept.length !== children.length) changed = true;
				out[parentId] = kept;
			}
			return changed ? out : parentToChildren;
		}
		//#endregion
		//#region src/prompt-locale.ts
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
		//#region src/client/injection.ts
		/**
		* Context-injection formatting for the side session's first message: the
		* context block, the `<quoted_context>` XML block (own parser contract,
		* XML-escaped and sanitized), and the question. Kept pure and dependency-free
		* (its one import, `prompt-locale.ts`, is itself dependency-free) for unit
		* testing.
		*
		* The model-facing wording lives in `../prompt-locale.ts`; every builder takes
		* the locale as a trailing parameter defaulting to `'zh'`, so a caller that
		* predates i18n produces byte-identical output.
		*/
		/** Maximum quoted-text length admitted into the XML block. */
		const QUOTE_MAX_LEN = 2e3;
		/** Escape the five XML special characters in a text node or attribute. */
		function escapeXml(input) {
			return input.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
		}
		/** Reverse of {@link escapeXml} (display the quoted body back unescaped). */
		function unescapeXml(input) {
			return input.replace(/&apos;/g, "'").replace(/&quot;/g, "\"").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
		}
		/** Strip control characters and NUL that would corrupt the XML/text block. */
		function sanitizeText(input) {
			return input.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "");
		}
		/** Bound a string to `max` characters with an ellipsis (Unicode-safe slice). */
		function boundText(input, max) {
			const text = sanitizeText(input);
			if (text.length <= max) return text;
			return `${text.slice(0, max)}…`;
		}
		/** One quoted_context attribute line (escaped value or omitted). */
		function attr(name, value) {
			return value === void 0 || value === "" ? "" : ` ${name}="${escapeXml(value)}"`;
		}
		/**
		* Build the `<quoted_context>` XML block for one captured selection.
		* Selection offsets are only meaningful when the message id is known; they are
		* omitted otherwise.
		*/
		function buildQuotedContext(quote, label) {
			const body = escapeXml(boundText(quote.text, QUOTE_MAX_LEN));
			const messageId = quote.messageId ?? "";
			const role = quote.role ?? "assistant";
			const turn = quote.turn ?? "";
			const hasOffsets = quote.selectionStart !== void 0 && quote.selectionEnd !== void 0 && quote.messageId !== void 0;
			const start = hasOffsets ? String(quote.selectionStart) : void 0;
			const end = hasOffsets ? String(quote.selectionEnd) : void 0;
			return `<quoted_context${[
				attr("source", "agent-history"),
				attr("label", label),
				attr("message_id", messageId),
				attr("role", role),
				attr("turn", turn),
				attr("selection_start", start),
				attr("selection_end", end)
			].join("")}>\n${body}\n</quoted_context>`;
		}
		/**
		* The governing instruction prepended to the side session's first message.
		* It sits at the very start of the input so the model reads it under the
		* highest attention weight, before the (heavier) context blocks: it sets the
		* frame that this is a sidebar follow-up anchored on a SELECTED snippet, that
		* the answer must stay on the snippet's topic instead of over-indexing on the
		* main conversation's theme, and that the ANSWER LANGUAGE follows the user's
		* question (not the UI language).
		* @param locale - which language the instruction itself is written in.
		*/
		function followUpIntro(locale = "zh") {
			return promptsOf(locale).followUpIntro;
		}
		followUpIntro("zh");
		/**
		* Build the side session's first user message: the governing intro, optional
		* summary block, quoted context block, then the question. Later follow-up
		* messages pass `summary` as null (only the first message carries the
		* compressed main context).
		*/
		function buildFirstMessage(summary, quote, question, label, locale = "zh") {
			const prompts = promptsOf(locale);
			const parts = [prompts.followUpIntro];
			if (summary !== null && summary !== "") parts.push(`${prompts.contextHeading}\n${boundText(summary, 12e3)}`);
			parts.push(buildQuotedContext(quote, label));
			parts.push(`${prompts.questionLabel}${sanitizeText(question)}`);
			return parts.join("\n\n");
		}
		/**
		* Derive the `❓<主题>` subject: the first non-blank line of the quote,
		* whitespace-collapsed, bounded to a script-aware budget; falls back to
		* `fallback` (the caller passes the locale's placeholder topic).
		*/
		function topicFromQuote(text, fallback = "追问") {
			const firstLine = sanitizeText(text).split(/\r?\n/).map((line) => line.trim()).find((line) => line !== "");
			if (firstLine === void 0 || firstLine === "") return fallback;
			return boundText(firstLine, /[\u3040-\u30ff\u4e00-\u9fff]/.test(firstLine) ? 12 : 24);
		}
		/**
		* Build the full side-session title from a subject. The emoji alone marks a
		* follow-up session, so the title carries no translatable word (and no locale
		* switch can ever leave a session list with mixed-language prefixes).
		*/
		function followUpTitle(subject) {
			return `❓${subject}`;
		}
		/**
		* Strip a leading question label, else return the trimmed text as-is.
		*
		* Tries EVERY marker the plugin has ever emitted ({@link QUESTION_LABELS}):
		* these messages live in the DSH session log forever, so a message written
		* under zh must still parse after the user switches to en.
		*/
		function stripQuestionLabel(text) {
			const trimmed = text.trim();
			for (const label of QUESTION_LABELS) if (trimmed.startsWith(label)) return trimmed.slice(label.length).trim();
			return trimmed;
		}
		/**
		* Parse a user message into its display parts. The governing intro and the
		* context summary blocks are stripped (they were consumed as model context,
		* not shown to the reader) — structurally, by slicing past the quote block, so
		* no localized heading is ever matched; the `<quoted_context>` body is
		* unescaped for display; the question is whatever follows the quote (first
		* message) or the whole message (plain follow-up).
		*/
		function parseUserMessage(text) {
			const match = /<quoted_context\s[^>]*>([\s\S]*?)<\/quoted_context>/.exec(text);
			return {
				quote: match === null ? null : unescapeXml(match[1].trim()),
				question: match === null ? stripQuestionLabel(text) : stripQuestionLabel(text.slice((match.index ?? 0) + match[0].length))
			};
		}
		//#endregion
		//#region src/client/api.ts
		/** One wire failure. */
		var SidebarqaApiError = class extends Error {
			code;
			constructor(code, message) {
				super(message);
				this.code = code;
			}
		};
		async function call(method, payload, signal) {
			let response;
			try {
				response = await fetch(`/sidebarqa/api/${method}`, {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify(payload),
					signal
				});
			} catch (error) {
				throw new SidebarqaApiError("network", error instanceof Error ? error.message : String(error));
			}
			const parsed = await response.json().catch(() => null);
			if (!response.ok || parsed === null || parsed.ok !== true || parsed.value === void 0) throw new SidebarqaApiError(parsed?.error?.code ?? "http", parsed?.error?.message ?? `HTTP ${response.status}`);
			return parsed.value;
		}
		/** The sidebarqa API surface (session scope-free; the route fences itself). */
		const sidebarqaApi = {
			context: (payload, signal) => call("context", payload, signal),
			title: (payload, signal) => call("title", payload, signal),
			config: (signal) => call("config", {}, signal),
			catalog: (signal) => call("catalog", {}, signal),
			configGet: (signal) => call("config.get", {}, signal),
			configUpdate: (patch, expectedRevision) => call("config.update", {
				patch,
				...expectedRevision !== void 0 ? { expectedRevision } : {}
			})
		};
		//#endregion
		//#region src/client/session-wire.ts
		/** Address one ordinary session on the journal RPCs. */
		function sessionAddress(sessionId) {
			return {
				kind: "session",
				sessionId
			};
		}
		/** Render one Remote failure as `code: message` (the panel's error strips). */
		function remoteErrorText(error) {
			return `${error.code}: ${error.message}`;
		}
		/**
		* Read a Remote result's value, or throw with the failure text.
		* @param result - the flat Remote envelope.
		* @param what - operation name used in the thrown message (`create session`).
		*/
		function unwrapRemote(result, what) {
			if (!result.ok) throw new Error(`${what} failed: ${remoteErrorText(result.error)}`);
			return result.value;
		}
		/**
		* A UUID v4 for one prompt's client-minted identity (`requestId`, now a
		* REQUIRED field of `session.prompt`). `crypto.getRandomValues` is used rather
		* than `crypto.randomUUID` because the latter needs a secure context and DSH
		* is routinely served over plain http on a LAN address.
		* @param bytes - injectable 16-byte source (tests); defaults to WebCrypto.
		*/
		function mintRequestId(bytes) {
			const value = Uint8Array.from(bytes ?? globalThis.crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16)));
			value[6] = (value[6] ?? 0) & 15 | 64;
			value[8] = (value[8] ?? 0) & 63 | 128;
			const hex = Array.from(value, (byte) => byte.toString(16).padStart(2, "0")).join("");
			return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
		}
		/**
		* Flatten one history page's wire records into the entries the transcript folder
		* consumes.
		*
		* A one-line map, because the wire carries nothing else: every record on a page is
		* a scalar event (`SessionHistoryRecord = SessionEventEntry`,
		* `api/session-controller/src/types.ts:421`).
		*/
		function eventsOfRecords(records) {
			return records.map((record) => ({ event: record.event }));
		}
		/**
		* Fold a freshly published window into the entries already on screen: unseen
		* seqs are added, seen ones are left alone, and the result stays seq-ordered.
		*
		* A follow republishes its complete opening window every time it is reopened
		* (tab hidden then shown, a dropped carrier reconnecting), while `loadedEvents`
		* may already hold pages loaded UPWARD past that window's start — so neither
		* side may simply replace the other. Session seqs are unique per log, which is
		* what makes the seq the whole identity here.
		*/
		function mergeEntries(prev, next) {
			if (prev.length === 0) return [...next];
			const seen = new Set(prev.map((entry) => entry.event.seq));
			const merged = [...prev];
			for (const entry of next) {
				if (seen.has(entry.event.seq)) continue;
				seen.add(entry.event.seq);
				merged.push(entry);
			}
			if (merged.length === prev.length) return prev;
			merged.sort((a, b) => a.event.seq - b.event.seq);
			return merged;
		}
		/**
		* The selection a session will actually run with, from its `modelSelection`
		* projection value: the selection pinned for the NEXT request, else the one
		* the last request used. Unknown or absent projections read null.
		*/
		function modelSelectionOfProjection(value) {
			if (value === null || typeof value !== "object") return null;
			const projection = value;
			for (const candidate of [projection.next, projection.lastUsed]) {
				if (candidate === null || typeof candidate !== "object") continue;
				const selection = candidate;
				if (typeof selection.provider !== "string" || typeof selection.model !== "string") continue;
				return {
					provider: selection.provider,
					model: selection.model,
					...typeof selection.reasoningEffort === "string" ? { reasoningEffort: selection.reasoningEffort } : {}
				};
			}
			return null;
		}
		/**
		* The identity-stable observable for one host-computed projection key of one
		* session — the read path every panel surface shares (the context meter's
		* occupancy, the model seat's current selection).
		*
		* The session is resolved through `sessions.scope → sessionOf`, so the value
		* arrives for a follow-up the plugin never opens: projections are published
		* Host-wide by the session control stream, not by the on-screen session's
		* event window.
		* @returns the key's face, or undefined when the session resolves no scope.
		*/
		function projectionFaceOf(ctx, sessionId, key) {
			try {
				const scoped = ctx.sessions.scope(sessionId);
				if (scoped === void 0) return void 0;
				return ctx.sessions.sessionOf(scoped)?.projections.faceOf(key);
			} catch {
				return;
			}
		}
		/** The selection one session will run with, read once (no subscription). */
		function currentModelOf(ctx, sessionId) {
			const face = projectionFaceOf(ctx, sessionId, "modelSelection");
			if (face === void 0) return void 0;
			try {
				return modelSelectionOfProjection(face.getSnapshot()) ?? void 0;
			} catch {
				return;
			}
		}
		/**
		* Follow one session's journal until the returned disposer is called: the
		* opening window lands on `snapshot`, every later event on `append`, and —
		* because this opts into `assistantStream: true` — the running answer's live
		* deltas on `assistantStream`.
		*
		* DSH 0.2.x stopped writing durable `assistant/chunk` events: a turn only lands
		* in the log when it settles (`assistant/message`, or `assistant/attempt` on a
		* failure/abort). Without the live frames the panel would show nothing until the
		* turn completes — and a failed turn would show nothing at all.
		*
		* Failures are swallowed (the panel keeps the transcript it has): a follow is
		* a view, never a step of the ask.
		* @returns the disposer (aborts the stream and silences late frames).
		*/
		function followSession(ctx, sessionId, sinks, maxMessages = 60) {
			const controller = new AbortController();
			let cancelled = false;
			(async () => {
				try {
					const frames = ctx.remote.session.follow({
						address: sessionAddress(sessionId),
						maxMessages,
						assistantStream: true
					}, controller.signal);
					for await (const frame of frames) {
						if (cancelled) return;
						if (frame.type === "snapshot") sinks.snapshot({
							entries: eventsOfRecords(frame.records),
							cursor: frame.cursor,
							hasMore: frame.hasMore,
							...frame.assistantStream === void 0 ? {} : { assistantStream: frame.assistantStream }
						});
						else if (frame.type === "event") sinks.append({ event: frame.event });
						else if (frame.type === "assistant-stream") sinks.assistantStream?.(frame.frame);
					}
				} catch {}
			})();
			return () => {
				cancelled = true;
				controller.abort();
			};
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
		titleSystem("zh");
		/** Max chars of the answer part admitted into the title input. */
		const TITLE_ANSWER_MAX = 1200;
		/** Bound a string to `max` characters with an ellipsis (Unicode-safe slice). */
		function bound(input, max) {
			if (input.length <= max) return input;
			return `${input.slice(0, max)}…`;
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
		//#endregion
		//#region src/client/locales.ts
		/**
		* The plugin's zh/en copy dictionary and the module-level `t()` it resolves
		* through. ZERO imports by design: every pure module and every component may
		* read copy from here without dragging a dependency (and without tripping the
		* client-bundle purity gate).
		*
		* The active language follows the DSH locale service (`ctx.locale`, attached by
		* the client `apply()`): the Host-backed preference (`locale.preference` in
		* settings.yaml) wins over the browser language, exactly like every first-party
		* DSH surface. Without the service — a build without the locale plugin, or a
		* unit test — `activeLocaleId()` degrades to `navigator.language`, then `'en'`.
		*
		* `zh` is the key-set source of truth; `en` is typed as `Record<CopyKey, string>`,
		* so a missing translation is a COMPILE error, and `tests/locales.spec.ts`
		* additionally pins key parity and rejects empty values at runtime.
		*
		* This dictionary holds UI copy only. Model-facing prompt text lives in
		* `src/prompt-locale.ts` — it is protocol (markers the prompts name and the
		* transcript parser reads back), not translatable chrome, and must never be
		* mixed in here.
		*/
		/** Namespace this plugin's dictionaries register under in the DSH locale
		*  registry. Not `sidebar`: DSH's own ui-sidebar already owns that one. */
		const LOCALE_NS = "sidebarQa";
		/** Chinese copy — the key-set source of truth. */
		const zh = {
			commonCancel: "取消",
			commonRetry: "重试",
			commonRemove: "移除",
			commonLoading: "加载中…",
			commonCopy: "复制",
			commonCopied: "已复制",
			commonDefault: "默认",
			/** Markdown chrome: the footnote-section heading (MarkdownText `labels.footnotes`). */
			mdFootnotes: "脚注",
			askTabTitle: "追问",
			askPopoverButton: "提问",
			askAddToConversation: "添加到对话",
			askNewAsk: "新追问",
			askQuoteHead: "引文",
			askNoQuoteHint: "未选择文本，可直接提问（仅不带引文）。",
			askEmptyHint: "划选对话文本后点击「提问」，或直接输入问题。",
			askPreparing: "准备追问会话…",
			askComposerPlaceholder: "继续追问…（Enter 发送，Shift+Enter 换行）",
			askSend: "发送",
			askGenerating: "生成中…",
			/** Native sidebar guide entry: what the 追问 capsule opens. */
			askGuideDesc: "在当前会话旁开一条独立追问，主对话不打断。",
			askSeedDivider: "↑ 上方为主对话历史",
			askSeedDividerMore: "↑ 上方为主对话历史，继续向上滚动加载",
			askDegradedToCompressed: "主对话正在回答中，已改用「压缩」模式，稍后可在主对话空闲时再试「全量继承」。",
			/** Switcher row whose DSH session was archived: shown, labelled, not clickable. */
			askStaleArchived: "这条追问已在 DSH 中归档，无法再读取或继续。可在 DSH 的「已归档会话」里恢复，或从这里移除。",
			askStaleDeleted: "这条追问的会话已不存在（已删除）。可从这里移除。",
			askStaleRemoveTitle: "从追问面板移除（不影响 DSH 侧会话）",
			askStaleComposer: "该追问已无法继续",
			histTabTitle: "追问记录",
			histEmptyAll: "还没有追问记录。在对话中划选文本并点击「提问」即可生成。",
			histEmptyWorkspace: "当前工作区暂无追问记录。在对话中划选文本并点击「提问」即可生成。",
			histWorkspace: "当前工作区：{name}",
			histArchived: "已归档",
			histDeleted: "已删除",
			histRemoveTitle: "从追问记录移除（不影响 DSH 侧会话）",
			histExpand: "展开追问",
			histCollapse: "折叠追问",
			/** Native sidebar guide entry: what the 追问记录 capsule opens. */
			histGuideDesc: "按会话分层查看全部（含嵌套）追问。",
			modelFallbackLabel: "模型",
			modelTrigger: "模型：{label}",
			modelMenuLabel: "模型选择",
			modelCellModel: "模型",
			modelCellEffort: "推理强度",
			modelProviderDefault: "跟随提供方默认",
			modelLoadFailed: "加载失败",
			modelFailureDetail: "{name}：{message}",
			modelEmpty: "未加载到可用模型",
			modelNoEfforts: "当前模型没有可选的推理强度",
			modelInheritSeatHint: "全量继承沿用主对话模型（保前缀缓存），如需换模型请改用压缩/裁切",
			strategyInherit: "全量继承",
			strategyCompressed: "压缩对话",
			strategyTrim: "机械裁切",
			strategyAria: "上下文策略：{label}",
			cfgNavLabel: "追问",
			cfgSectionTitle: "追问面板",
			cfgSectionDesc: "追问会话使用的模型、上下文压缩策略与预算，写入 sidebarqa 命名空间。",
			cfgLoading: "加载配置…",
			cfgCatalogInherit: "继承被追问会话",
			cfgHistoryStrategyLabel: "上下文策略",
			cfgHistoryStrategyDesc: "追问如何继承主对话上下文：全量（fork+缓存命中）/ 压缩 / 机械裁切",
			cfgTrimWindowLabel: "裁切保留条数",
			cfgTrimWindowDesc: "机械裁切模式保留的最近消息条数（1–256）",
			cfgAnswerProviderLabel: "回答模型渠道",
			cfgAnswerProviderDesc: "子对话回答模型的 provider（从已配置渠道中选择）",
			cfgAnswerModelLabel: "回答模型",
			cfgAnswerModelDesc: "子对话回答模型的 id（随所选渠道切换）",
			cfgAnswerEffortLabel: "回答思考模式",
			cfgSummarizeProviderLabel: "摘要模型渠道",
			cfgSummarizeProviderDesc: "快速无思考摘要/标题模型的 provider（空 = 继承被追问会话）",
			cfgSummarizeModelLabel: "摘要模型",
			cfgSummarizeModelDesc: "快速无思考模型的 id（随所选渠道切换）",
			cfgSummarizeEffortLabel: "摘要思考模式",
			cfgEffortDesc: "Off 关闭思考；High / Max 逐级增强推理",
			meterSystem: "系统提示词",
			meterTools: "工具",
			meterMessages: "对话消息",
			meterUsed: "上下文已用 {reading}",
			meterHeadline: "上下文已用",
			meterPanelLabel: "上下文占用",
			timeNow: "刚刚",
			timeMinutes: "{n}分钟",
			timeHours: "{n}小时",
			timeDays: "{n}天",
			timeMonths: "{n}个月",
			timeYears: "{n}年",
			errSaveFailed: "保存失败：{detail}",
			errSaveConflict: "保存失败：配置已在其他窗口被修改，请重试",
			errAskFailed: "追问失败：{detail}",
			/** One turn failed inside the transcript (the reason, not the whole panel). */
			askTurnFailed: "本轮回答失败：{detail}",
			errModelFailed: "模型加载失败：{detail}",
			/** Panel crash strip (`panel-boundary.tsx`) — contained, not fatal. */
			errPanelCrashed: "面板渲染出错：{detail}",
			panelCrashHint: "错误已就地隔离，标签页本身还在。可以重试，或切换一次会话再回来。"
		};
		/** English copy. The annotation makes a missing key a compile error. */
		const en = {
			commonCancel: "Cancel",
			commonRetry: "Retry",
			commonRemove: "Remove",
			commonLoading: "Loading…",
			commonCopy: "Copy",
			commonCopied: "Copied",
			commonDefault: "Default",
			mdFootnotes: "Footnotes",
			askTabTitle: "Follow-up",
			askPopoverButton: "Ask",
			askAddToConversation: "Add to chat",
			askNewAsk: "New follow-up",
			askQuoteHead: "Quote",
			askNoQuoteHint: "No text selected — you can still ask without a quote.",
			askEmptyHint: "Select text in the conversation and click \"Ask\", or just type a question.",
			askPreparing: "Preparing the follow-up session…",
			askComposerPlaceholder: "Ask a follow-up… (Enter to send, Shift+Enter for a new line)",
			askSend: "Send",
			askGenerating: "Generating…",
			askGuideDesc: "Ask a follow-up beside this conversation without interrupting it.",
			askSeedDivider: "↑ Inherited main-conversation history",
			askSeedDividerMore: "↑ Inherited main-conversation history — scroll up to load more",
			askDegradedToCompressed: "The main conversation is still answering, so \"Compressed\" was used instead. Try \"Inherit full history\" again once it is idle.",
			askStaleArchived: "This follow-up is archived in DSH, so it can no longer be read or continued. Restore it from DSH's archived sessions, or remove it here.",
			askStaleDeleted: "This follow-up session no longer exists (deleted). You can remove it here.",
			askStaleRemoveTitle: "Remove from the follow-up panel (the DSH session itself is untouched)",
			askStaleComposer: "This follow-up can no longer be continued",
			histTabTitle: "Follow-ups",
			histEmptyAll: "No follow-ups yet. Select text in a conversation and click \"Ask\" to create one.",
			histEmptyWorkspace: "No follow-ups in this workspace yet. Select text in a conversation and click \"Ask\" to create one.",
			histWorkspace: "Workspace: {name}",
			histArchived: "Archived",
			histDeleted: "Deleted",
			histRemoveTitle: "Remove from the follow-up records (the DSH session itself is untouched)",
			histExpand: "Expand follow-ups",
			histCollapse: "Collapse follow-ups",
			histGuideDesc: "Every follow-up (nested included), grouped by conversation.",
			modelFallbackLabel: "Model",
			modelTrigger: "Model: {label}",
			modelMenuLabel: "Model selection",
			modelCellModel: "Model",
			modelCellEffort: "Reasoning effort",
			modelProviderDefault: "Provider default",
			modelLoadFailed: "failed to load",
			modelFailureDetail: "{name}: {message}",
			modelEmpty: "No models available",
			modelNoEfforts: "This model has no selectable reasoning effort",
			modelInheritSeatHint: "Inherit keeps the main conversation’s model (that is what preserves the prefix cache); switch to Compressed or Trim to pick another model",
			strategyInherit: "Inherit full history",
			strategyCompressed: "Compressed",
			strategyTrim: "Trim",
			strategyAria: "Context strategy: {label}",
			cfgNavLabel: "Follow-up",
			cfgSectionTitle: "Follow-up panel",
			cfgSectionDesc: "The model, context strategy and budgets follow-up sessions use, stored in the sidebarqa namespace.",
			cfgLoading: "Loading settings…",
			cfgCatalogInherit: "Inherit from the asked session",
			cfgHistoryStrategyLabel: "Context strategy",
			cfgHistoryStrategyDesc: "How a follow-up inherits the main conversation: full history (fork + prefix-cache hit) / compressed / trimmed",
			cfgTrimWindowLabel: "Trim window",
			cfgTrimWindowDesc: "How many recent messages the trim strategy keeps verbatim (1–256)",
			cfgAnswerProviderLabel: "Answer channel",
			cfgAnswerProviderDesc: "Provider route for the follow-up’s answer model (pick a configured channel)",
			cfgAnswerModelLabel: "Answer model",
			cfgAnswerModelDesc: "Model id for the follow-up’s answers (follows the chosen channel)",
			cfgAnswerEffortLabel: "Answer thinking mode",
			cfgSummarizeProviderLabel: "Summary channel",
			cfgSummarizeProviderDesc: "Provider of the fast no-thinking summary/title model (empty = inherit the asked session)",
			cfgSummarizeModelLabel: "Summary model",
			cfgSummarizeModelDesc: "Model id of the fast no-thinking model (follows the chosen channel)",
			cfgSummarizeEffortLabel: "Summary thinking mode",
			cfgEffortDesc: "Off disables thinking; High / Max deepen reasoning step by step",
			meterSystem: "System prompt",
			meterTools: "Tools",
			meterMessages: "Messages",
			meterUsed: "Context used {reading}",
			meterHeadline: "Context used",
			meterPanelLabel: "Context usage",
			timeNow: "now",
			timeMinutes: "{n}m",
			timeHours: "{n}h",
			timeDays: "{n}d",
			timeMonths: "{n}mo",
			timeYears: "{n}y",
			errSaveFailed: "Save failed: {detail}",
			errSaveConflict: "Save failed: the settings were changed in another window — please retry",
			errAskFailed: "Ask failed: {detail}",
			askTurnFailed: "This turn failed: {detail}",
			errModelFailed: "Model load failed: {detail}",
			errPanelCrashed: "The panel failed to render: {detail}",
			panelCrashHint: "The failure was contained in place — the tab itself is intact. Retry, or switch sessions and come back."
		};
		/**
		* The attached DSH locale service, or undefined before `apply()` runs and after
		* disposal. This is the one deliberate module-level mutable in a package whose
		* rule is "no module-level singletons, use createXxx factories": `t()` is
		* called from 20+ modules and from pure functions that receive no context, so
		* the active language has to be ambient.
		*/
		let localeService;
		/**
		* Attach (or, with `undefined`, detach) the DSH locale service.
		* @param service - `ctx.locale`, or undefined to fall back to the browser language.
		*/
		function attachLocale(service) {
			localeService = service;
		}
		/**
		* The active locale id.
		*
		* MUST return a stable primitive: it backs `useSyncExternalStore` through
		* `useLocaleRevision`, and returning a fresh object per call (e.g. the whole
		* `getSnapshot()`) would make React re-render forever.
		*/
		function activeLocaleId() {
			const active = localeService?.getSnapshot().active;
			if (active !== void 0 && active !== "") return active;
			const browser = typeof navigator !== "undefined" ? navigator.language : void 0;
			return browser === void 0 || browser === "" ? "en" : browser;
		}
		/**
		* Subscribe to locale switches. Without an attached service the copy can never
		* change, so this is an inert disposer rather than an error.
		* @param fn - called after every locale change.
		* @returns the unsubscribe disposer.
		*/
		function subscribeLocale(fn) {
			return localeService?.subscribe(fn) ?? (() => {});
		}
		/** Whether the active locale is Chinese (the dictionary choice is binary). */
		function isZh() {
			return activeLocaleId().toLowerCase().startsWith("zh");
		}
		/**
		* The model-facing prompt locale for the active language — the wire value sent
		* to the host's context/title routes (see `src/prompt-locale.ts`).
		*/
		function promptLocale() {
			return isZh() ? "zh" : "en";
		}
		/**
		* Translate one copy key, interpolating `{name}` placeholders.
		* @param key - a key of the `zh` dictionary.
		* @param params - placeholder values, substituted by name.
		*/
		function t(key, params) {
			let text = (isZh() ? zh : en)[key];
			if (params !== void 0) for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value));
			return text;
		}
		//#endregion
		//#region src/client/orchestrate.ts
		/** Find the workspace id owning a session (undefined when ungrouped). */
		function resolveWorkspaceId(ctx, sessionId) {
			try {
				return workspaceOwningSession(ctx.workspaces.list.getSnapshot().items, sessionId)?.workspaceId;
			} catch {
				return;
			}
		}
		/** A session's cwd (fallback create target when it has no workspace). */
		function sessionCwd(ctx, sessionId) {
			try {
				return ctx.sessions.list.getSnapshot().byId[sessionId]?.cwd;
			} catch {
				return;
			}
		}
		/** Best-effort rename that never blocks the ask. */
		async function tryRename(ctx, sideSessionId, title) {
			try {
				const result = await ctx.remote.session.rename({
					sessionId: sideSessionId,
					title
				});
				if (!result.ok) console.warn("[dsh-sidebar-qa] rename failed:", result.error.message);
			} catch (error) {
				console.warn("[dsh-sidebar-qa] rename failed:", error);
			}
		}
		/** Best-effort model selection (default deepseek-v4-flash, thinking off; a
		*  panel-picked override wins when present). */
		async function trySelectModel(ctx, sideSessionId, config, override) {
			try {
				const result = await ctx.remote.session.selectModel({
					sessionId: sideSessionId,
					provider: override?.provider ?? config.answerProvider,
					model: override?.model ?? config.answerModel,
					...override === void 0 ? { reasoningEffort: config.answerReasoningEffort } : override.reasoningEffort === void 0 ? {} : { reasoningEffort: override.reasoningEffort }
				});
				if (!result.ok) console.warn("[dsh-sidebar-qa] selectModel failed:", result.error.message);
			} catch (error) {
				console.warn("[dsh-sidebar-qa] selectModel failed:", error);
			}
		}
		/** Read the resolved plugin config (fall back to safe defaults on failure). */
		async function loadConfig(ctx) {
			try {
				return await sidebarqaApi.config();
			} catch {
				return {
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
			}
		}
		/** Best-effort fork of the parent (the `inherit` strategy's session creation). */
		async function tryForkParent(ctx, parentSessionId) {
			return unwrapRemote(await ctx.remote.session.fork({ sessionId: parentSessionId }), "fork").sessionId;
		}
		/** Prompt a side session with the assembled first message (throws on failure). */
		async function tryPrompt(ctx, sideSessionId, text) {
			unwrapRemote(await ctx.remote.session.prompt({
				requestId: mintRequestId(),
				sessionId: sideSessionId,
				mode: "queue",
				content: [{
					type: "text",
					text
				}]
			}), "prompt");
		}
		/**
		* Run the full ask flow and return the created side session id.
		* @throws when create or prompt fails (the panel surfaces the error).
		*/
		async function askFollowUp(ctx, store, input, onPhase) {
			const { parentSessionId, quote, question } = input;
			onPhase?.("preparing");
			const currentModel = currentModelOf(ctx, parentSessionId);
			const config = await loadConfig(ctx);
			const workspaceId = resolveWorkspaceId(ctx, parentSessionId);
			const cwd = workspaceId === void 0 ? sessionCwd(ctx, parentSessionId) : void 0;
			const locale = promptLocale();
			const prompts = promptsOf(locale);
			const label = quote.role === "user" ? prompts.quoteLabelUser : prompts.quoteLabelAgent;
			let strategy = input.strategy ?? config.historyStrategy ?? "compressed";
			if (strategy === "inherit") {
				let forkedId;
				try {
					forkedId = await tryForkParent(ctx, parentSessionId);
				} catch (error) {
					console.warn("[dsh-sidebar-qa] inherit fork failed, degrading to compressed:", error);
					strategy = "compressed";
				}
				if (forkedId !== void 0) {
					const sideSessionId = forkedId;
					await tryRename(ctx, sideSessionId, followUpTitle(topicFromQuote(quote.text, prompts.fallbackTopic)));
					await tryPrompt(ctx, sideSessionId, buildFirstMessage(null, quote, question, label, locale));
					store.addChild(parentSessionId, sideSessionId);
					onPhase?.("answering");
					return {
						sideSessionId,
						parentSessionId,
						degraded: false,
						strategy
					};
				}
			}
			const contextPromise = sidebarqaApi.context({
				mainSessionId: parentSessionId,
				strategy,
				locale,
				...config.summarizeProvider !== "" ? { provider: config.summarizeProvider } : currentModel !== void 0 ? { provider: currentModel.provider } : {}
			}).catch(() => ({
				degraded: true,
				text: null,
				sourceSeq: -1,
				reason: "network"
			}));
			const sideSessionId = unwrapRemote(await ctx.remote.session.create(workspaceId !== void 0 ? { workspaceId } : cwd !== void 0 ? { cwd } : {}), "create session").sessionId;
			const context = await contextPromise;
			await tryRename(ctx, sideSessionId, followUpTitle(topicFromQuote(quote.text, prompts.fallbackTopic)));
			await trySelectModel(ctx, sideSessionId, config, input.modelOverride);
			await tryPrompt(ctx, sideSessionId, buildFirstMessage(context.text, quote, question, label, locale));
			store.addChild(parentSessionId, sideSessionId);
			onPhase?.("answering");
			return {
				sideSessionId,
				parentSessionId,
				degraded: context.degraded,
				strategy
			};
		}
		/**
		* Send a follow-up message inside an existing side session (no summary — only
		* the first message carries the compressed parent context, per PRD 6).
		*/
		async function sendFollowUp(ctx, sideSessionId, question) {
			await tryPrompt(ctx, sideSessionId, question);
		}
		/**
		* Fold one history page into the clean question + answer for the title model.
		* The question is recovered via {@link parseUserMessage} (summary + quote
		* stripped); the answer is every settled assistant message's text.
		*/
		function questionAndAnswerOf(events) {
			const transcript = transcriptOf(events);
			return {
				question: transcript.filter((message) => message.role === "user").map((message) => parseUserMessage(message.text).question).filter((text) => text.trim() !== "").join(" / "),
				answer: transcript.filter((message) => message.role === "assistant").map((message) => message.text).filter((text) => text.trim() !== "").join("\n")
			};
		}
		/**
		* One-shot post-answer retitle: after the side session's FIRST turn completes,
		* fold the question + answer into a compact input, ask the fast no-thinking
		* title model (the summarize route: fixed flash / thinking off) for a ≤15-char
		* subject, and overwrite the placeholder `❓<topicFromQuote>` title.
		* Fires at most once per side session (the store flag), never blocks the
		* panel, and degrades silently to the placeholder on any failure.
		*/
		async function titleSideSessionOnce(ctx, store, input) {
			const { sideSessionId, parentSessionId, events } = input;
			if (!hasTurnEnded(events)) return;
			if (store.isTitled(sideSessionId)) return;
			store.markTitled(sideSessionId);
			const locale = promptLocale();
			const { question, answer } = questionAndAnswerOf(events);
			const text = buildTitleInput(question, answer, locale);
			if (text.trim() === "") return;
			try {
				const parentModel = currentModelOf(ctx, parentSessionId);
				const config = await loadConfig(ctx);
				const provider = config.summarizeProvider !== "" ? config.summarizeProvider : parentModel?.provider ?? config.answerProvider;
				if (provider === "") return;
				const result = await sidebarqaApi.title({
					text,
					provider,
					model: config.summarizeModel,
					locale
				});
				if (result.degraded || result.title === null || result.title === "") return;
				await tryRename(ctx, sideSessionId, followUpTitle(result.title));
			} catch {}
		}
		//#endregion
		//#region src/client/model-seat.ts
		/**
		* The configured answer model as a selection, or null when it cannot be used.
		* An unusable config (still loading, or an empty provider/model) falls back to
		* showing the read session's own current model rather than a half-empty chip.
		*/
		function configSelection(config) {
			if (config === null) return null;
			if (config.answerProvider === "" || config.answerModel === "") return null;
			return {
				provider: config.answerProvider,
				model: config.answerModel,
				...config.answerReasoningEffort === "" ? {} : { reasoningEffort: config.answerReasoningEffort }
			};
		}
		/**
		* Resolve the seat binding for one panel state.
		* @param input - the panel facts (active follow-up, parent, strategy, draft, config).
		* @returns which session to read, how a pick lands, what to display, and the hint.
		*/
		function resolveModelSeat(input) {
			if (input.activeChildId !== null) return {
				sessionId: input.activeChildId,
				mode: "commit",
				value: null
			};
			if (input.strategy === "inherit") return {
				sessionId: input.parentSessionId,
				mode: "readonly",
				value: null,
				hintKey: "modelInheritSeatHint"
			};
			return {
				sessionId: input.parentSessionId,
				mode: "draft",
				value: input.pendingModel ?? configSelection(input.config)
			};
		}
		//#endregion
		//#region src/client/use-locale.ts
		/**
		* The React adapter over the locale holder in `locales.ts`.
		*
		* Every panel root calls `useLocaleRevision()` once. The module-level `t()`
		* reads the active language at CALL time, so a single re-render of a root
		* re-localizes its whole subtree — which is why no component below a root may
		* be wrapped in `React.memo`, and why no `useMemo` may cache already-translated
		* text (cache the copy KEY instead; see `model-seat.ts`). The one exception is
		* `markdownLabels` in `AskPanel` — MarkdownText's `labels` prop, renamed from the
		* retired `codeLabels` before DSH 0.1.2-alpha.2 — which must be identity-stable
		* per locale because `MarkdownText` caches its streaming render on it.
		*
		* The hook deliberately takes no `ctx`: `ConfigPanel` (rendered by the DSH
		* settings shell) and `SelectionPopover` (its own body root) never receive one,
		* and reading the module holder is what lets one hook serve every root —
		* including the right column's title seat, which renders outside all of them.
		*/
		/**
		* Re-render this component when the DSH locale switches.
		* @returns the active locale id — a stable primitive, as `useSyncExternalStore`
		*          requires (a fresh object per call would loop forever).
		*/
		function useLocaleRevision() {
			return (0, react.useSyncExternalStore)(subscribeLocale, activeLocaleId, activeLocaleId);
		}
		/** The three thinking modes shown as a dropdown. */
		const REASONING_EFFORT_OPTIONS = [
			{
				value: "off",
				label: "Off"
			},
			{
				value: "high",
				label: "High"
			},
			{
				value: "max",
				label: "Max"
			}
		];
		/** The three history strategies shown as a dropdown (mirror of the host union).
		*  A FUNCTION, not a const: a module-level table would freeze its labels at
		*  import time and never follow a locale switch. The `value`s are the persisted
		*  protocol keys and never change. */
		function historyStrategyOptions() {
			return [
				{
					value: "inherit",
					label: t("strategyInherit")
				},
				{
					value: "compressed",
					label: t("strategyCompressed")
				},
				{
					value: "trim",
					label: t("strategyTrim")
				}
			];
		}
		/** The config panel's editable rows, in display order. Only the knobs users
		*  plausibly tune are surfaced; the compression internals (summary budget,
		*  window sizes, title budget) keep their defaults and stay settable through
		*  the `sidebarqa` settings namespace in settings.yaml.
		*
		*  A FUNCTION for the same reason as {@link historyStrategyOptions}: the copy
		*  is resolved per call, so the panel re-localizes on a language switch. */
		function configFields() {
			return [
				{
					key: "historyStrategy",
					label: t("cfgHistoryStrategyLabel"),
					type: "select",
					options: historyStrategyOptions(),
					desc: t("cfgHistoryStrategyDesc")
				},
				{
					key: "trimWindowMessages",
					label: t("cfgTrimWindowLabel"),
					type: "number",
					min: 1,
					max: 256,
					desc: t("cfgTrimWindowDesc")
				},
				{
					key: "answerProvider",
					label: t("cfgAnswerProviderLabel"),
					type: "catalog",
					source: "answerProvider",
					desc: t("cfgAnswerProviderDesc")
				},
				{
					key: "answerModel",
					label: t("cfgAnswerModelLabel"),
					type: "catalog",
					source: "answerModel",
					desc: t("cfgAnswerModelDesc")
				},
				{
					key: "answerReasoningEffort",
					label: t("cfgAnswerEffortLabel"),
					type: "select",
					options: REASONING_EFFORT_OPTIONS,
					desc: t("cfgEffortDesc")
				},
				{
					key: "summarizeProvider",
					label: t("cfgSummarizeProviderLabel"),
					type: "catalog",
					source: "summarizeProvider",
					desc: t("cfgSummarizeProviderDesc")
				},
				{
					key: "summarizeModel",
					label: t("cfgSummarizeModelLabel"),
					type: "catalog",
					source: "summarizeModel",
					desc: t("cfgSummarizeModelDesc")
				},
				{
					key: "summarizeReasoningEffort",
					label: t("cfgSummarizeEffortLabel"),
					type: "select",
					options: REASONING_EFFORT_OPTIONS,
					desc: t("cfgEffortDesc")
				}
			];
		}
		/**
		* Parse + clamp one number row's raw input. A non-finite input returns null so
		* the row can revert to the stored value (mirror of the host rows' behavior).
		*/
		function coerceNumberField(raw, min, max) {
			if (raw.trim() === "") return null;
			const parsed = Number(raw);
			if (!Number.isFinite(parsed)) return null;
			let clamped = Math.round(parsed);
			if (min !== void 0 && clamped < min) clamped = min;
			if (max !== void 0 && clamped > max) clamped = max;
			return clamped;
		}
		/**
		* The provider catalog row's choices, in provider order. The summarize channel
		* prepends its "inherit the asked session" sentinel (empty value) so the
		* default `''` stays selectable from the dropdown.
		* @param catalog - the live model catalog.
		* @param source - the row's role; only `summarizeProvider` gets the inherit entry.
		*/
		function providerOptionsOf(catalog, source) {
			const rows = catalog.map((provider) => ({
				value: provider.provider,
				label: provider.displayName
			}));
			if (source === "summarizeProvider") return [{
				value: "",
				label: t("cfgCatalogInherit")
			}, ...rows];
			return rows;
		}
		/**
		* The model catalog row's choices for one provider route: that provider's
		* catalog models, or [] while the provider is unknown/unchosen.
		*/
		function modelOptionsOf(catalog, provider) {
			if (provider !== "") {
				const match = catalog.find((candidate) => candidate.provider === provider);
				if (match === void 0) return [];
				return match.models.map((model) => ({
					value: model.id,
					label: model.name
				}));
			}
			const seen = /* @__PURE__ */ new Set();
			const rows = [];
			for (const group of catalog) for (const model of group.models) {
				if (seen.has(model.id)) continue;
				seen.add(model.id);
				rows.push({
					value: model.id,
					label: model.name
				});
			}
			return rows;
		}
		//#endregion
		//#region src/client/primitives.ts
		/**
		* Name-tolerant access to the host's UI primitive set — the RULE half.
		*
		* This module is deliberately pure: it reads a namespace it is HANDED and never
		* touches the running host, so it loads (and is tested) in plain node.
		* `host-primitives.ts` is the other half — the one place the module table's
		* namespace is bound to {@link iconIn} — and it is the only file allowed to
		* value-import `@deepseek-ai/dsh-client-ui-primitives`.
		*
		* ## Why an icon cannot simply be imported
		*
		* DSH's icon set is artwork, and its names are not a contract. Up to
		* `0.1.6-alpha.2` every glyph carried its drawn size in its name
		* (`IconQuestionOutline14`, `IconCheckOutline16`); `feat(web): unify the client
		* visual language` (first shipped in `0.1.7-alpha.1`) renamed the WHOLE set by
		* stroke weight — `IconQuestionOutlineRegular` / `IconQuestionOutlineMedium` —
		* and deleted the old names outright (there is no alias in
		* `packages/client/ui-primitives/src/icons/index.tsx`).
		*
		* A named import of a deleted export is invisible to `tsc` in a bundled plugin:
		* the type stub the plugin builds against still declares the old names, and the
		* running host's module table hands over its own namespace — so the binding is
		* simply `undefined`, and the first render that draws it dies with React's
		* "Element type is invalid ... but got: undefined" (production error #130). That
		* is exactly what happened on a 0.1.7 host: the ask panel's composer row
		* (`ModelSelect` / `StrategySelect` chevrons, checks and warning glyph) threw
		* inside the containment boundary, so the whole panel was replaced by the crash
		* strip, and the tab chip — which draws its glyph OUTSIDE that boundary, in the
		* live-title seat — lost its title as well.
		*
		* ## The resolution rule
		*
		* Every icon is looked up by NAME, with a chain that covers both conventions:
		*
		* 1. `<base>Regular` — the current convention, and the weight the host's own
		*    chrome uses (`ui-sidebar-right/src/client/shell/SidebarRight.tsx:278`);
		* 2. `<base>Medium` — the same artwork at the emphasized weight;
		* 3. `<base><legacySize>` — the pre-0.1.7 size-suffixed name.
		*
		* A glyph the host does not have resolves to `undefined`, and {@link Glyph}
		* renders nothing for it: the panel keeps working with one missing piece of
		* chrome instead of failing whole. That is a deliberate downgrade — the artwork
		* is decoration, the panel is the feature.
		*
		* ## What is NOT resolved this way
		*
		* Components — `MarkdownText`, `Tooltip`, `Menu` — stay named imports. They are
		* API surfaces with typed props this plugin builds against, and the host keeps
		* them across releases; the icon set is the part the host renames freely.
		*/
		/**
		* Whether a module export can be rendered as a component.
		*
		* Functions are the ordinary case; an object with React's `$$typeof` tag covers
		* the wrapped element types (`memo`, `forwardRef`, `lazy`). Anything else — a
		* string, a number, a namespace — is not a component and must not be returned:
		* handing React a non-component produces the very error this module prevents.
		* @param value - the module export to inspect.
		* @returns whether `<value />` would render.
		*/
		function isComponentType(value) {
			if (typeof value === "function") return true;
			return typeof value === "object" && value !== null && "$$typeof" in value;
		}
		/**
		* The first name that resolves to a renderable component.
		*
		* Names are tried in the caller's order, so the chain doubles as a preference
		* rule. A name that is missing — or present but not a component — is skipped
		* rather than returned, because a half-working glyph is worse than a fallback.
		* @param module - the primitive namespace to read.
		* @param names - candidate export names, most preferred first.
		* @returns the component, or undefined when no name resolves.
		*/
		function pickExport(module, names) {
			for (const name of names) {
				const candidate = module[name];
				if (isComponentType(candidate)) return candidate;
			}
		}
		/**
		* Resolve one glyph of the host's icon set across both naming conventions.
		* @param module - the primitive namespace to read.
		* @param base - the glyph's base name, WITHOUT a weight or size suffix
		*   (`IconChevronDownOutline`).
		* @param legacySize - the drawn size the glyph carried before 0.1.7
		*   (`IconChevronDownOutline14`), used as the last fallback.
		* @returns the glyph, or undefined when this host has none of the three names.
		*/
		function iconIn(module, base, legacySize) {
			return pickExport(module, [
				`${base}Regular`,
				`${base}Medium`,
				`${base}${legacySize}`
			]);
		}
		/**
		* Draw a resolved glyph, or nothing when the host has no such name.
		*
		* The single place the "missing artwork is not a failure" policy lives: call
		* sites hand over whatever `iconOf` returned, including `undefined`.
		* @param props.icon - the resolved glyph, if any.
		* @param props.className - extra class for layout placement.
		* @returns the glyph element, or null.
		*/
		function Glyph({ icon, className }) {
			if (icon === void 0) return null;
			return (0, react.createElement)(icon, className === void 0 ? {} : { className });
		}
		//#endregion
		//#region src/client/host-primitives.ts
		/**
		* The RUNNING host's UI primitive namespace, bound to the lookup rule.
		*
		* `primitives.ts` owns the rule (and stays pure so it can be tested in node);
		* this module is the only file in the plugin that value-imports
		* `@deepseek-ai/dsh-client-ui-primitives`, and it exists for one reason: the
		* module table is the runtime's, so a glyph must be resolved against it rather
		* than imported by name (see `primitives.ts` for the rename that makes this
		* load-bearing, and for what an unresolved name costs).
		*
		* Nothing else may take this dependency: a second importer would be a second
		* place where a deleted export silently becomes `undefined`. The suite pins that
		* (`tests/primitives.spec.ts`).
		*
		* ## Why the namespace may be read at module scope
		*
		* Unlike a cordis service (which may be provided after this plugin's `apply` and
		* must therefore be probed at the call site), the platform module table is frozen
		* BEFORE any bundle factory runs (`packages/client/web/src/seed.ts`), so a name
		* absent now cannot appear later and a resolved glyph cannot go stale.
		*/
		/**
		* The running host's primitive namespace.
		*
		* The cast is the point: the installed type stub describes ONE generation of the
		* host (currently the pre-rename `0.1.6-alpha.2`), while this namespace is
		* whichever generation is actually deployed. Every read goes through
		* {@link iconIn}, which verifies the value is renderable instead of trusting a
		* name.
		*/
		const HOST_PRIMITIVES = _deepseek_ai_dsh_client_ui_primitives;
		/**
		* Resolve one of the host's glyphs by name.
		*
		* Called once per call site, at module scope: the module table is frozen at boot
		* (see the module doc), so the answer cannot change while the plugin lives.
		* @param base - the glyph's base name, without a weight or size suffix
		*   (`IconChevronDownOutline`).
		* @param legacySize - the drawn size the glyph carried before 0.1.7
		*   (`IconChevronDownOutline14`).
		* @returns the glyph, or undefined when this host has none of the three names —
		*   which `Glyph` renders as no glyph at all.
		*/
		function iconOf(base, legacySize) {
			return iconIn(HOST_PRIMITIVES, base, legacySize);
		}
		//#endregion
		//#region \0dsh-css:/home/runner/work/dsh-sidebar-qa/dsh-sidebar-qa/src/client/ask-panel.module.css.mjs
		const css$5 = ".ensI-a_root{height:100%;color:var(--dsw-alias-label-primary);flex-direction:column;font-size:13px;display:flex}.ensI-a_switcher{border-bottom:1px solid var(--dsw-alias-border-l2);flex-wrap:wrap;gap:6px;padding:8px 10px;display:flex}.ensI-a_switcherItem{appearance:none;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);cursor:pointer;text-overflow:ellipsis;white-space:nowrap;border-radius:999px;max-width:180px;padding:3px 8px;font-size:12px;overflow:hidden}.ensI-a_switcherActive{border-color:var(--dsw-alias-state-business-primary);color:#fff;background:var(--dsw-alias-button-info-fill)}.ensI-a_switcherStale{color:var(--dsw-alias-label-tertiary);cursor:not-allowed;border-style:dashed;text-decoration:line-through}.ensI-a_staleNotice{flex-direction:column;align-items:flex-start;gap:8px;display:flex}.ensI-a_staleRemove{appearance:none;border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border-radius:6px;padding:2px 8px;font-size:12px}.ensI-a_newAsk{appearance:none;border:1px dashed var(--dsw-alias-border-l3);color:var(--dsw-alias-label-tertiary);cursor:pointer;background:0 0;border-radius:999px;padding:3px 8px;font-size:12px}.ensI-a_body{flex:1;padding:12px 10px;overflow-y:auto}.ensI-a_transcript{flex-direction:column;gap:12px;display:flex}.ensI-a_seedDivider{text-align:center;color:var(--dsw-alias-label-tertiary);border-bottom:1px solid var(--dsw-alias-border-l2);margin-bottom:2px;padding:6px 0;font-size:12px;line-height:18px}.ensI-a_userRow{justify-content:flex-end;display:flex}.ensI-a_assistantRow{justify-content:flex-start;display:flex}.ensI-a_assistantColumn{flex-direction:column;gap:6px;max-width:100%;display:flex}.ensI-a_turnFailure{border-left:3px solid var(--dsw-alias-state-error-primary);max-width:100%;color:var(--dsw-alias-state-error-primary);white-space:pre-wrap;word-break:break-word;padding:2px 0 2px 10px;font-size:12px;line-height:1.5}.ensI-a_userContent{flex-direction:column;align-items:flex-end;gap:6px;max-width:88%;display:flex}.ensI-a_quoteBlock{border-left:3px solid var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-tertiary);white-space:pre-wrap;word-break:break-word;max-width:100%;margin:0;padding:2px 0 2px 10px;font-size:12px}.ensI-a_questionText{background:var(--dsw-alias-button-info-fill);color:#fff;white-space:pre-wrap;word-break:break-word;border-radius:12px 12px 2px;padding:8px 12px}.ensI-a_assistantMarkdown{max-width:100%;color:var(--dsw-alias-label-primary);word-break:break-word;font-size:13px;line-height:1.6}.ensI-a_startHint{flex-direction:column;gap:8px;display:flex}.ensI-a_quoteChip{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);border-radius:8px;overflow:hidden}.ensI-a_quoteChipHead{background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-tertiary);justify-content:space-between;align-items:center;padding:5px 10px;font-size:12px;display:flex}.ensI-a_quoteCancel{color:var(--dsw-alias-label-tertiary);cursor:pointer;background:0 0;border:none;padding:0;font-size:12px}.ensI-a_quoteCancel:hover{color:var(--dsw-alias-label-primary)}.ensI-a_quoteChipText{white-space:pre-wrap;word-break:break-word;max-height:160px;padding:8px 10px;overflow-y:auto}.ensI-a_emptyHint{color:var(--dsw-alias-label-dimmed)}.ensI-a_strategyNote,.ensI-a_busyHint{color:var(--dsw-alias-label-tertiary);margin:0 10px;padding:0 0 6px;font-size:12px}.ensI-a_card{box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2-darkmode-thin);background:var(--dsw-specific-input-major);box-shadow:var(--dsw-shadow-lv2);border-radius:22px;flex-direction:column;gap:12px;margin:0 10px 10px;padding-top:10px;font-size:16px;line-height:24px;display:flex}.ensI-a_input{box-sizing:border-box;resize:vertical;width:100%;min-height:40px;max-height:160px;color:var(--dsw-alias-label-primary);caret-color:var(--dsw-alias-state-business-primary);font:inherit;background:0 0;border:none;outline:none;padding:4px 12px 0 16px}.ensI-a_input::placeholder{color:var(--dsw-alias-label-caption)}.ensI-a_row{justify-content:space-between;align-items:center;gap:12px;min-width:0;padding:2px 8px 6px;display:flex}.ensI-a_tools,.ensI-a_trailing{align-items:center;min-width:0;display:flex}.ensI-a_tools{gap:16px}.ensI-a_trailing{flex:none;gap:12px}.ensI-a_chip{min-width:0;max-width:220px;height:28px;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:none;border-radius:24px;outline:none;align-items:center;gap:4px;padding:0 4px 0 8px;font-size:13px;font-weight:500;line-height:20px;display:inline-flex}.ensI-a_chip:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}.ensI-a_chip:focus-visible{box-shadow:0 0 0 2px var(--dsw-alias-border-l3)}.ensI-a_chip:disabled,.ensI-a_chip.ensI-a_chipReadonly{color:var(--dsw-alias-label-dimmed);cursor:default}.ensI-a_chip.ensI-a_chipReadonly:hover{background:0 0}.ensI-a_chipIcon{flex:none;display:inline-flex}.ensI-a_chipIcon svg{width:14px;height:14px}.ensI-a_chipLabel{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}.ensI-a_chipEffort{color:var(--dsw-alias-label-caption);flex:none}.ensI-a_chipChevron{color:var(--dsw-alias-label-caption);flex:none;transition:transform .12s;display:inline-flex}.ensI-a_chipChevronOpen{transform:rotate(180deg)}.ensI-a_primary{background:var(--dsw-alias-button-info-fill);color:#fff;cursor:pointer;border:none;border-radius:999px;flex:none;place-items:center;width:34px;height:34px;transition:background-color .1s;display:grid;transform:translateY(-2px)}.ensI-a_primary:hover:not(:disabled){background:var(--dsw-alias-button-info-hover)}.ensI-a_primary:disabled{opacity:.4;cursor:default}.ensI-a_modelRoot{min-width:0;position:relative}.ensI-a_modelMenu{z-index:20;border:1px solid var(--dsw-alias-border-inverted);background:var(--dsw-specific-menu);width:min(240px,100vw - 32px);max-height:min(360px,100vh - 96px);box-shadow:var(--dsw-shadow-lv3);color:var(--dsw-alias-label-primary);border-radius:12px;flex-direction:column;padding:4px;font-size:13px;line-height:20px;display:flex;position:absolute;bottom:calc(100% + 8px);right:0;overflow:hidden}.ensI-a_modelStatus{color:var(--dsw-alias-label-tertiary);padding:10px;font-size:13px;line-height:20px}.ensI-a_modelError,.ensI-a_modelWarn{background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);border-radius:8px;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:4px;padding:7px 8px;font-size:12px;line-height:18px;display:flex}.ensI-a_modelWarn{background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-state-warn-label)}.ensI-a_modelRetry{color:inherit;font:inherit;cursor:pointer;background:0 0;border:none;flex:none;padding:0;font-weight:600}.ensI-a_modelGroups{min-height:0;overflow-y:auto}.ensI-a_modelGroup+.ensI-a_modelGroup{margin-top:4px}.ensI-a_modelGroupTitle{z-index:1;background:var(--dsw-specific-menu);color:var(--dsw-alias-label-tertiary);padding:5px 8px 3px;font-size:12px;font-weight:500;line-height:18px;position:sticky;top:0}.ensI-a_modelOption{width:100%;min-height:38px;color:inherit;text-align:left;cursor:pointer;background:0 0;border:none;border-radius:10px;outline:none;align-items:center;gap:8px;padding:6px 8px;display:flex}.ensI-a_modelOption:hover:not(:disabled),.ensI-a_modelOption:focus-visible{background:var(--dsw-alias-interactive-bg-hover)}.ensI-a_modelOption:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}.ensI-a_modelOptionCopy{flex-direction:column;flex:1;min-width:0;display:flex}.ensI-a_modelName{color:inherit;text-overflow:ellipsis;white-space:nowrap;font-size:14px;font-weight:500;line-height:20px;overflow:hidden}.ensI-a_modelDesc{color:var(--dsw-alias-label-tertiary);text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:18px;overflow:hidden}.ensI-a_modelCheck{color:var(--dsw-alias-label-primary);flex:0 0 18px;place-items:center;display:grid}.ensI-a_modelCell{width:100%;height:40px;color:var(--dsw-alias-label-primary);cursor:pointer;text-align:left;background:0 0;border:none;border-radius:10px;align-items:center;gap:8px;padding:0 10px;font-size:14px;line-height:22px;display:flex}.ensI-a_modelCell:hover{background:var(--dsw-alias-interactive-bg-hover)}.ensI-a_modelCellLabel{text-overflow:ellipsis;white-space:nowrap;flex:auto;min-width:0;overflow:hidden}.ensI-a_modelCellValue{text-overflow:ellipsis;white-space:nowrap;min-width:0;color:var(--dsw-alias-label-tertiary);flex:0 auto;overflow:hidden}.ensI-a_modelCellChevron{color:var(--dsw-alias-label-tertiary);flex:none}.ensI-a_meterRoot{display:inline-flex;position:relative}.ensI-a_meterTrigger{width:28px;height:28px;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:none;border-radius:999px;flex:none;place-items:center;display:grid}.ensI-a_meterTrigger:hover{background:var(--dsw-alias-interactive-bg-hover)}.ensI-a_meterTrack{fill:none;stroke:var(--dsw-alias-border-l3);stroke-width:2px}.ensI-a_meterFill{fill:none;stroke:var(--dsw-alias-label-tertiary);stroke-width:2px;stroke-linecap:round}.ensI-a_meterPanel{z-index:100;box-sizing:border-box;border:1px solid var(--dsw-alias-border-inverted);background:var(--dsw-specific-menu);width:264px;box-shadow:var(--dsw-shadow-lv3);color:var(--dsw-alias-label-secondary);cursor:default;border-radius:12px;padding:12px;font-size:12px;line-height:20px;position:absolute;bottom:calc(100% + 8px);right:0}.ensI-a_meterHeader{align-items:center;gap:6px;display:flex}.ensI-a_meterFigures{font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary);margin-left:auto;font-weight:500}.ensI-a_meterPercent{color:var(--dsw-alias-label-primary);font-weight:500}.ensI-a_meterHeadline{color:var(--dsw-alias-label-tertiary)}.ensI-a_meterBar{background:var(--dsw-alias-interactive-bg-hover);border-radius:999px;gap:1px;height:4px;margin:10px 0 12px;display:flex;overflow:hidden}.ensI-a_meterSegment{background:var(--meter-tint,var(--dsw-alias-label-tertiary));border-radius:1px;flex:none;min-width:2px;height:100%}.ensI-a_meterSwatch{background:var(--meter-tint);vertical-align:baseline;border-radius:2px;width:8px;height:8px;margin-right:6px;display:inline-block}.ensI-a_meterColorSystem{--meter-tint:var(--dsw-static-neutral-bluish-400)}.ensI-a_meterColorTools{--meter-tint:#a78bfa}.ensI-a_meterColorMessages{--meter-tint:var(--dsw-static-blue-450)}.ensI-a_meterRows{margin:6px 0 0}.ensI-a_meterRow{justify-content:space-between;align-items:center;gap:12px;padding:2px 0;display:flex}.ensI-a_meterRow dt{color:var(--dsw-alias-label-secondary)}.ensI-a_meterRow dd{font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary);margin:0}.ensI-a_error{color:var(--dsw-alias-state-error-primary);white-space:pre-wrap;padding:0 10px 8px;font-size:12px}";
		const tagId$5 = "dsh-external/dsh-sidebar-qa/ask-panel.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$5) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-external/dsh-sidebar-qa";
			tag.dataset.pluginCss = tagId$5;
			tag.textContent = css$5;
			document.head.appendChild(tag);
		}
		var ask_panel_module_css_default = {
			"modelCellLabel": "ensI-a_modelCellLabel",
			"modelDesc": "ensI-a_modelDesc",
			"newAsk": "ensI-a_newAsk",
			"meterRoot": "ensI-a_meterRoot",
			"quoteBlock": "ensI-a_quoteBlock",
			"meterHeader": "ensI-a_meterHeader",
			"modelGroups": "ensI-a_modelGroups",
			"staleRemove": "ensI-a_staleRemove",
			"quoteChipText": "ensI-a_quoteChipText",
			"strategyNote": "ensI-a_strategyNote",
			"modelWarn": "ensI-a_modelWarn",
			"modelGroup": "ensI-a_modelGroup",
			"quoteChip": "ensI-a_quoteChip",
			"meterTrack": "ensI-a_meterTrack",
			"meterHeadline": "ensI-a_meterHeadline",
			"meterRow": "ensI-a_meterRow",
			"modelStatus": "ensI-a_modelStatus",
			"staleNotice": "ensI-a_staleNotice",
			"chipChevronOpen": "ensI-a_chipChevronOpen",
			"row": "ensI-a_row",
			"switcherActive": "ensI-a_switcherActive",
			"quoteCancel": "ensI-a_quoteCancel",
			"startHint": "ensI-a_startHint",
			"switcher": "ensI-a_switcher",
			"meterFigures": "ensI-a_meterFigures",
			"meterColorSystem": "ensI-a_meterColorSystem",
			"body": "ensI-a_body",
			"transcript": "ensI-a_transcript",
			"turnFailure": "ensI-a_turnFailure",
			"emptyHint": "ensI-a_emptyHint",
			"modelCellValue": "ensI-a_modelCellValue",
			"assistantColumn": "ensI-a_assistantColumn",
			"card": "ensI-a_card",
			"meterSegment": "ensI-a_meterSegment",
			"meterPanel": "ensI-a_meterPanel",
			"meterPercent": "ensI-a_meterPercent",
			"modelOptionCopy": "ensI-a_modelOptionCopy",
			"meterRows": "ensI-a_meterRows",
			"root": "ensI-a_root",
			"modelRoot": "ensI-a_modelRoot",
			"chip": "ensI-a_chip",
			"modelCellChevron": "ensI-a_modelCellChevron",
			"meterColorTools": "ensI-a_meterColorTools",
			"modelName": "ensI-a_modelName",
			"modelRetry": "ensI-a_modelRetry",
			"modelGroupTitle": "ensI-a_modelGroupTitle",
			"error": "ensI-a_error",
			"chipEffort": "ensI-a_chipEffort",
			"modelMenu": "ensI-a_modelMenu",
			"assistantMarkdown": "ensI-a_assistantMarkdown",
			"meterTrigger": "ensI-a_meterTrigger",
			"switcherStale": "ensI-a_switcherStale",
			"assistantRow": "ensI-a_assistantRow",
			"quoteChipHead": "ensI-a_quoteChipHead",
			"modelError": "ensI-a_modelError",
			"modelCheck": "ensI-a_modelCheck",
			"primary": "ensI-a_primary",
			"meterFill": "ensI-a_meterFill",
			"chipReadonly": "ensI-a_chipReadonly",
			"busyHint": "ensI-a_busyHint",
			"meterBar": "ensI-a_meterBar",
			"meterSwatch": "ensI-a_meterSwatch",
			"userContent": "ensI-a_userContent",
			"chipIcon": "ensI-a_chipIcon",
			"userRow": "ensI-a_userRow",
			"input": "ensI-a_input",
			"tools": "ensI-a_tools",
			"seedDivider": "ensI-a_seedDivider",
			"modelCell": "ensI-a_modelCell",
			"chipLabel": "ensI-a_chipLabel",
			"chipChevron": "ensI-a_chipChevron",
			"trailing": "ensI-a_trailing",
			"meterColorMessages": "ensI-a_meterColorMessages",
			"switcherItem": "ensI-a_switcherItem",
			"questionText": "ensI-a_questionText",
			"modelOption": "ensI-a_modelOption"
		};
		//#endregion
		//#region src/client/StrategySelect.tsx
		/**
		* The AskPanel's history-strategy selector: a chip trigger + anchored dropdown
		* in the exact chrome of the host composer's access-mode control
		* (PermissionSelect) — same trigger geometry, hover fill, chevron rotation and
		* menu material, driven by the primitives Menu. Replaces the plain <select>
		* so the composer row reads as one DSH-style control set.
		*/
		/**
		* The chip's chevron, resolved by name across the host's icon-set rename (0.1.7
		* dropped `IconChevronDownOutline14` for `...Regular`); `undefined` on a host that
		* has neither, which {@link Glyph} renders as no glyph rather than as a crash.
		*/
		const ChevronDown$1 = iconOf("IconChevronDownOutline", 14);
		/** Join truthy class names (no clsx dependency in this package). */
		function cx$1(...names) {
			return names.filter(Boolean).join(" ");
		}
		/** inherit: a fork — the side thread splits off the main lineage. */
		function InheritGlyph() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				width: "16",
				height: "16",
				viewBox: "0 0 16 16",
				fill: "none",
				"aria-hidden": true,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
						d: "M8 13.5V8.5",
						stroke: "currentColor",
						strokeWidth: "1.3",
						strokeLinecap: "round"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
						d: "M8 8.5C8 6 5.5 5.5 4 4.5",
						stroke: "currentColor",
						strokeWidth: "1.3",
						strokeLinecap: "round"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
						d: "M8 8.5C8 6 10.5 5.5 12 4.5",
						stroke: "currentColor",
						strokeWidth: "1.3",
						strokeLinecap: "round"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						cx: "8",
						cy: "13.5",
						r: "1.1",
						fill: "currentColor"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						cx: "4",
						cy: "4.5",
						r: "1.1",
						fill: "currentColor"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						cx: "12",
						cy: "4.5",
						r: "1.1",
						fill: "currentColor"
					})
				]
			});
		}
		/** compressed: stacked bars narrowing upward. */
		function CompressedGlyph() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				width: "16",
				height: "16",
				viewBox: "0 0 16 16",
				fill: "none",
				"aria-hidden": true,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
						x: "3",
						y: "10.5",
						width: "10",
						height: "2",
						rx: "1",
						fill: "currentColor"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
						x: "4.5",
						y: "7",
						width: "7",
						height: "2",
						rx: "1",
						fill: "currentColor"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
						x: "6",
						y: "3.5",
						width: "4",
						height: "2",
						rx: "1",
						fill: "currentColor"
					})
				]
			});
		}
		/** trim: a strip with a scissor cut. */
		function TrimGlyph() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				width: "16",
				height: "16",
				viewBox: "0 0 16 16",
				fill: "none",
				"aria-hidden": true,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
						x: "2.5",
						y: "6.75",
						width: "11",
						height: "2.5",
						rx: "1.25",
						fill: "currentColor"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
						d: "M9 9.25L11 7.25",
						stroke: "currentColor",
						strokeWidth: "1.3",
						strokeLinecap: "round"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						cx: "11.8",
						cy: "11.5",
						r: "1.1",
						fill: "currentColor"
					})
				]
			});
		}
		/** Glyph for one strategy value (the chips' leading icon). */
		function strategyGlyph(value) {
			if (value === "inherit") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(InheritGlyph, {});
			if (value === "trim") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(TrimGlyph, {});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CompressedGlyph, {});
		}
		/**
		* The strategy chip: current strategy glyph + label + chevron, opening an
		* anchored dropdown (side top — the composer row sits at the panel bottom).
		*/
		function StrategySelect({ value, onChange, disabled = false }) {
			const [open, setOpen] = (0, react.useState)(false);
			const options = historyStrategyOptions();
			const current = options.find((option) => option.value === value) ?? options[1];
			const items = options.map((option) => ({
				id: option.value,
				label: option.label,
				icon: strategyGlyph(option.value)
			}));
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Menu, {
				open,
				items,
				selectedId: value,
				onSelect: (id) => {
					setOpen(false);
					onChange(id);
				},
				onClose: () => {
					setOpen(false);
				},
				side: "top",
				align: "start",
				anchor: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
					type: "button",
					className: ask_panel_module_css_default.chip,
					"aria-label": t("strategyAria", { label: current.label }),
					title: current.label,
					disabled,
					onClick: () => {
						setOpen(!open);
					},
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: ask_panel_module_css_default.chipIcon,
							"aria-hidden": true,
							children: strategyGlyph(value)
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: ask_panel_module_css_default.chipLabel,
							children: current.label
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: cx$1(ask_panel_module_css_default.chipChevron, open && ask_panel_module_css_default.chipChevronOpen),
							"aria-hidden": true,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Glyph, { icon: ChevronDown$1 })
						})
					]
				})
			});
		}
		//#endregion
		//#region src/client/use-projection.ts
		/**
		* The React adapter over one session's host-computed projection values.
		*
		* Two panel surfaces read projections and both go through here: the context
		* meter (`contextPressure` / `contextBreakdown`) and the model seat
		* (`modelSelection`, which replaced the removed `session.models` RPC's
		* `current` field). The resolution itself lives in `session-wire.ts` so the
		* "which session, which key" rule stays testable without React.
		*/
		/**
		* One projection key's value for a session, as a React observable. Absent
		* projections (unresolvable session, face undefined, value undefined) read
		* `undefined` — never throw: a projection is always advisory.
		* @param ctx - the plugin's client context.
		* @param sessionId - the session whose projection is read.
		* @param key - the projection key (`contextPressure`, `modelSelection`, …).
		*/
		function useProjectionValue(ctx, sessionId, key) {
			const face = (0, react.useMemo)(() => projectionFaceOf(ctx, sessionId, key), [
				ctx,
				sessionId,
				key
			]);
			return (0, react.useSyncExternalStore)((cb) => face?.subscribe(cb) ?? (() => {}), () => face?.getSnapshot());
		}
		//#endregion
		//#region src/client/model-menu.ts
		/** Build the opaque row id for one provider/model pair. */
		function modelChoiceId(provider, model) {
			return `${provider}/${model}`;
		}
		/**
		* Flatten the advisory directory into selectable rows in provider order.
		* @param models - the directory snapshot from `session.models`.
		*/
		function modelChoicesOf(models) {
			const rows = [];
			for (const group of models.groups) for (const model of group.models) rows.push({
				id: modelChoiceId(group.id, model.id),
				provider: group.id,
				model: model.id,
				name: model.name,
				detail: model.description !== void 0 && model.description !== "" ? `${group.name} · ${model.description}` : group.name,
				...model.reasoning === void 0 ? {} : { reasoning: model.reasoning }
			});
			return rows;
		}
		/**
		* Resolve a picked row id back to a complete selection. The reasoning effort
		* carries the provider default unless the row IS the current route (then the
		* host's reported current effort wins — it may differ from the default).
		* @param models - the directory snapshot the rows were built from.
		* @param id - the picked row id.
		* @returns the selection, or undefined for stale/unknown ids.
		*/
		function modelSelectionOf(models, id) {
			for (const group of models.groups) for (const model of group.models) {
				if (modelChoiceId(group.id, model.id) !== id) continue;
				const reasoningEffort = models.current?.provider === group.id && models.current.model === model.id ? models.current?.reasoningEffort ?? model.reasoning?.defaultEffort : model.reasoning?.defaultEffort;
				return {
					provider: group.id,
					model: model.id,
					...reasoningEffort === void 0 ? {} : { reasoningEffort }
				};
			}
		}
		/**
		* The effort a selection would actually run with: its explicit effort, else the
		* catalog model's advertised `defaultEffort`, else undefined (the provider
		* decides). A selection whose model is absent from the directory keeps its
		* explicit effort verbatim — nothing is invented for a route we cannot describe.
		* @param models - the directory snapshot (its groups carry the reasoning metadata).
		* @param selection - the selection to normalize; null yields undefined.
		* @returns the effective effort id, or undefined.
		*/
		function effectiveEffortOf(models, selection) {
			if (selection === null) return void 0;
			if (selection.reasoningEffort !== void 0) return selection.reasoningEffort;
			for (const group of models.groups) {
				if (group.id !== selection.provider) continue;
				for (const model of group.models) if (model.id === selection.model) return model.reasoning?.defaultEffort;
			}
		}
		/**
		* Whether submitting `next` would change nothing: same provider, same model AND
		* the same EFFECTIVE effort. The seat's earlier provider/model-only guard
		* ignored `reasoningEffort` and therefore swallowed every effort switch
		* (issue #10) — an effort-only pick keeps the route by construction. An unknown
		* current selection is never a no-op.
		* @param models - directory snapshot used to fold in default efforts.
		* @param current - the selection the seat displays, or null.
		* @param next - the selection the user picked.
		* @returns true when the submission would be a pure no-op.
		*/
		function isNoopSelection(models, current, next) {
			if (current === null) return false;
			if (current.provider !== next.provider || current.model !== next.model) return false;
			return effectiveEffortOf(models, current) === effectiveEffortOf(models, next);
		}
		//#endregion
		//#region src/client/ModelSelect.tsx
		/**
		* The AskPanel's model selector: a compact port of the host composer's
		* `conversation.input.model` seat (ModelSelect), driven directly by the same
		* facts, so a switch here is what the host composer and the /model command
		* show next. Two-level menu (模型 / 推理强度) over the provider-grouped
		* directory; failures surface as an inline strip with Retry.
		*
		* The directory is assembled from TWO sources, exactly like the host's own
		* ModelDirectory — the single `session.models` RPC that used to return both
		* halves no longer exists:
		* - `session.modelCatalog()` — the Host-generation advisory catalog (provider
		*   groups, per-provider failures, routable routes, the deployment default).
		*   It carries no session address: one load serves every seat.
		* - the session's `modelSelection` projection — the durable current selection,
		*   subscribed rather than polled, so a switch made in the host composer (or
		*   by `trySelectModel` on a fresh follow-up) reaches this seat on its own.
		*/
		/** Join truthy class names (no clsx dependency in this package). */
		function cx(...names) {
			return names.filter(Boolean).join(" ");
		}
		const ChevronDown = iconOf("IconChevronDownOutline", 14);
		const ChevronRight = iconOf("IconChevronRightOutline", 14);
		const Warning = iconOf("IconWarningOutline", 16);
		const Check = iconOf("IconCheckOutline", 16);
		const IDLE = {
			committed: null,
			routableProviders: [],
			fallback: null,
			loaded: false,
			groups: [],
			failures: [],
			status: "idle",
			error: null
		};
		/**
		* The compact model seat for the side panel. `ctx.remote.session` carries both
		* verbs (`modelCatalog` / `selectModel`) — the very namespace the host's own
		* model surfaces submit through, so no plugin-to-plugin import is involved.
		*/
		function ModelSelect({ ctx, sessionId, mode = "commit", value = null, hint, disabled = false, onChange }) {
			const localeRevision = useLocaleRevision();
			const [dir, setDir] = (0, react.useState)(IDLE);
			const [open, setOpen] = (0, react.useState)(false);
			const [pane, setPane] = (0, react.useState)("root");
			const generation = (0, react.useRef)(0);
			const rootRef = (0, react.useRef)(null);
			const triggerRef = (0, react.useRef)(null);
			const itemRefs = (0, react.useRef)([]);
			const id = (0, react.useId)();
			const projected = useProjectionValue(ctx, sessionId, "modelSelection");
			/** The advisory directory the pure menu helpers consume (catalog + projection). */
			const dirView = (0, react.useMemo)(() => {
				const current = dir.committed ?? modelSelectionOfProjection(projected) ?? dir.fallback;
				return {
					current,
					routable: !dir.loaded || current === null ? null : dir.routableProviders.includes(current.provider),
					groups: dir.groups,
					failures: dir.failures
				};
			}, [dir, projected]);
			const choices = (0, react.useMemo)(() => modelChoicesOf(dirView), [dirView]);
			const selection = mode === "commit" ? dirView.current : value ?? dirView.current;
			const currentChoice = choices[selection === null ? -1 : choices.findIndex((c) => c.provider === selection.provider && c.model === selection.model)];
			const reasoning = currentChoice?.reasoning;
			const effectiveEffort = effectiveEffortOf(dirView, selection);
			const effortLabel = reasoning === void 0 ? void 0 : effectiveEffort === void 0 ? t("commonDefault") : reasoning.efforts.find((level) => level.id === effectiveEffort)?.name ?? effectiveEffort;
			const effortChoices = (0, react.useMemo)(() => reasoning === void 0 ? [] : [...reasoning.defaultEffort === void 0 ? [{
				key: "provider-default",
				effort: void 0,
				label: t("modelProviderDefault")
			}] : [], ...reasoning.efforts.map((effort) => ({
				key: `effort:${effort.id}`,
				effort: effort.id,
				label: effort.name
			}))], [reasoning, localeRevision]);
			const busy = dir.status === "selecting";
			const load = () => {
				const gen = ++generation.current;
				setDir((prev) => ({
					...prev,
					status: "loading",
					error: null
				}));
				ctx.remote.session.modelCatalog().then((result) => {
					if (gen !== generation.current) return;
					if (!result.ok) {
						const detail = remoteErrorText(result.error);
						setDir((prev) => ({
							...prev,
							status: "error",
							error: detail
						}));
						return;
					}
					const { default: fallback, routableProviders, groups, failures } = result.value;
					setDir((prev) => ({
						...prev,
						fallback,
						routableProviders,
						loaded: true,
						groups,
						failures,
						status: "ready",
						error: null
					}));
				}).catch((error) => {
					if (gen !== generation.current) return;
					setDir((prev) => ({
						...prev,
						status: "error",
						error: error instanceof Error ? error.message : String(error)
					}));
				});
			};
			(0, react.useEffect)(() => {
				load();
			}, [sessionId]);
			(0, react.useEffect)(() => {
				if (!open) return;
				const closeOutside = (event) => {
					if (!rootRef.current?.contains(event.target)) setOpen(false);
				};
				document.addEventListener("mousedown", closeOutside);
				return () => {
					document.removeEventListener("mousedown", closeOutside);
				};
			}, [open]);
			const show = () => {
				setPane("root");
				setOpen(true);
				load();
			};
			const close = (restoreFocus = false) => {
				setOpen(false);
				setPane("root");
				if (restoreFocus) queueMicrotask(() => {
					triggerRef.current?.focus();
				});
			};
			const moveFocus = (offset) => {
				const items = itemRefs.current.filter((item) => item !== null);
				if (items.length === 0) return;
				const active = items.findIndex((item) => item === document.activeElement);
				items[(Math.max(active, 0) + offset + items.length) % items.length]?.focus();
			};
			const onRootKeyDown = (event) => {
				if (event.key === "Escape" && open) {
					event.preventDefault();
					if (pane !== "root") setPane("root");
					else close(true);
					return;
				}
				if (!open) return;
				if (event.key === "ArrowDown" || event.key === "ArrowUp") {
					event.preventDefault();
					moveFocus(event.key === "ArrowDown" ? 1 : -1);
				}
			};
			const onBlur = (event) => {
				if (event.relatedTarget instanceof Node && rootRef.current?.contains(event.relatedTarget)) return;
				close();
			};
			const choose = (next) => {
				if (mode === "readonly") {
					close(true);
					return;
				}
				if (mode === "draft") {
					onChange?.(next);
					close(true);
					return;
				}
				if (isNoopSelection(dirView, selection, next)) {
					close(true);
					return;
				}
				const gen = ++generation.current;
				setDir((prev) => ({
					...prev,
					status: "selecting",
					error: null
				}));
				ctx.remote.session.selectModel({
					sessionId,
					provider: next.provider,
					model: next.model,
					...next.reasoningEffort === void 0 ? {} : { reasoningEffort: next.reasoningEffort }
				}).then((result) => {
					if (gen !== generation.current) return;
					if (!result.ok) {
						const detail = remoteErrorText(result.error);
						setDir((prev) => ({
							...prev,
							status: "error",
							error: detail
						}));
						return;
					}
					const { selected } = result.value;
					setDir((prev) => ({
						...prev,
						committed: selected,
						status: "ready",
						error: null
					}));
					onChange?.(selected);
					close(true);
				}).catch((error) => {
					if (gen !== generation.current) return;
					setDir((prev) => ({
						...prev,
						status: "error",
						error: error instanceof Error ? error.message : String(error)
					}));
				});
			};
			const chooseEffort = (effort) => {
				if (selection === null) return;
				choose({
					provider: selection.provider,
					model: selection.model,
					...effort === void 0 ? {} : { reasoningEffort: effort }
				});
			};
			const modelLabel = currentChoice?.name ?? selection?.model ?? t("modelFallbackLabel");
			const triggerLabel = effortLabel === void 0 ? modelLabel : `${modelLabel} · ${effortLabel}`;
			const readonly = mode === "readonly";
			itemRefs.current = [];
			let itemIndex = 0;
			const itemRef = () => {
				const at = itemIndex++;
				return (node) => {
					itemRefs.current[at] = node;
				};
			};
			const root = /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				ref: rootRef,
				className: ask_panel_module_css_default.modelRoot,
				onKeyDown: onRootKeyDown,
				onBlur,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
					ref: triggerRef,
					type: "button",
					className: cx(ask_panel_module_css_default.chip, readonly && ask_panel_module_css_default.chipReadonly),
					"aria-label": t("modelTrigger", { label: triggerLabel }),
					"aria-haspopup": readonly ? void 0 : "menu",
					"aria-expanded": readonly ? void 0 : open,
					"aria-controls": open ? `${id}-menu` : void 0,
					"aria-disabled": readonly ? true : void 0,
					title: hint === void 0 ? triggerLabel : void 0,
					disabled,
					onClick: () => {
						if (readonly) return;
						if (open) close();
						else show();
					},
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: ask_panel_module_css_default.chipLabel,
							children: modelLabel
						}),
						effortLabel !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: ask_panel_module_css_default.chipEffort,
							children: effortLabel
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: cx(ask_panel_module_css_default.chipChevron, open && ask_panel_module_css_default.chipChevronOpen),
							"aria-hidden": true,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Glyph, { icon: ChevronDown })
						})
					]
				}), open && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					id: `${id}-menu`,
					className: ask_panel_module_css_default.modelMenu,
					role: "menu",
					"aria-label": t("modelMenuLabel"),
					"aria-busy": busy || dir.status === "loading",
					children: [
						pane === "root" && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							ref: itemRef(),
							type: "button",
							role: "menuitem",
							className: ask_panel_module_css_default.modelCell,
							onClick: () => {
								setPane("models");
							},
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: ask_panel_module_css_default.modelCellLabel,
									children: t("modelCellModel")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: ask_panel_module_css_default.modelCellValue,
									children: modelLabel
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Glyph, {
									icon: ChevronRight,
									className: ask_panel_module_css_default.modelCellChevron
								})
							]
						}), reasoning !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							ref: itemRef(),
							type: "button",
							role: "menuitem",
							className: ask_panel_module_css_default.modelCell,
							onClick: () => {
								setPane("effort");
							},
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: ask_panel_module_css_default.modelCellLabel,
									children: t("modelCellEffort")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: ask_panel_module_css_default.modelCellValue,
									children: effortLabel
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Glyph, {
									icon: ChevronRight,
									className: ask_panel_module_css_default.modelCellChevron
								})
							]
						})] }),
						pane === "models" && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
							dir.status === "loading" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: ask_panel_module_css_default.modelStatus,
								children: t("commonLoading")
							}),
							dir.error !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: ask_panel_module_css_default.modelError,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Glyph, { icon: Warning }),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("errModelFailed", { detail: dir.error }) }),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: ask_panel_module_css_default.modelRetry,
										onClick: load,
										children: t("commonRetry")
									})
								]
							}),
							dir.failures.map((failure) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: ask_panel_module_css_default.modelWarn,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Glyph, { icon: Warning }),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("modelFailureDetail", {
										name: failure.name,
										message: failure.message ?? t("modelLoadFailed")
									}) }),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: ask_panel_module_css_default.modelRetry,
										onClick: load,
										children: t("commonRetry")
									})
								]
							}, failure.id)),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: ask_panel_module_css_default.modelGroups,
								children: dir.groups.map((group) => {
									const headingId = `${id}-${group.id}`;
									return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
										role: "group",
										"aria-labelledby": headingId,
										className: ask_panel_module_css_default.modelGroup,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: ask_panel_module_css_default.modelGroupTitle,
											id: headingId,
											children: group.name
										}), group.models.map((model) => {
											const selected = selection?.provider === group.id && selection.model === model.id;
											return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
												ref: itemRef(),
												type: "button",
												role: "menuitemradio",
												"aria-checked": selected,
												className: cx(ask_panel_module_css_default.modelOption, selected && ask_panel_module_css_default.modelOptionSelected),
												title: model.name,
												disabled: busy,
												onClick: () => {
													const picked = modelSelectionOf({
														...dirView,
														current: selection
													}, modelChoiceId(group.id, model.id));
													if (picked !== void 0) choose(picked);
												},
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
													className: ask_panel_module_css_default.modelOptionCopy,
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: ask_panel_module_css_default.modelName,
														children: model.name
													}), model.description !== void 0 && model.description !== "" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: ask_panel_module_css_default.modelDesc,
														children: model.description
													})]
												}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: ask_panel_module_css_default.modelCheck,
													children: selected ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Glyph, { icon: Check }) : null
												})]
											}, model.id);
										})]
									}, group.id);
								})
							}),
							dir.status === "ready" && choices.length === 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: ask_panel_module_css_default.modelStatus,
								children: t("modelEmpty")
							})
						] }),
						pane === "effort" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: effortChoices.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: ask_panel_module_css_default.modelStatus,
							children: t("modelNoEfforts")
						}) : effortChoices.map((level) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							ref: itemRef(),
							type: "button",
							role: "menuitemradio",
							"aria-checked": effectiveEffort === level.effort,
							className: cx(ask_panel_module_css_default.modelOption, effectiveEffort === level.effort && ask_panel_module_css_default.modelOptionSelected),
							disabled: busy,
							onClick: () => {
								chooseEffort(level.effort);
							},
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: ask_panel_module_css_default.modelOptionCopy,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: ask_panel_module_css_default.modelName,
									children: level.label
								})
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: ask_panel_module_css_default.modelCheck,
								children: effectiveEffort === level.effort ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Glyph, { icon: Check }) : null
							})]
						}, level.key)) })
					]
				})]
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
				label: hint ?? "",
				side: "top",
				delayMs: 300,
				disabled: hint === void 0,
				children: root
			});
		}
		//#endregion
		//#region src/client/context-meter.ts
		/**
		* Compact token count: 517 / 12.2K / 517K / 1.2M (one decimal under three
		* digits). Port of the host StatsLine helper so both meters read identically.
		*/
		function formatTokens(n) {
			const scaled = (v) => v >= 100 ? String(Math.round(v)) : String(Math.round(v * 10) / 10);
			if (n < 1e3) return String(n);
			if (n < 1e6) return `${scaled(n / 1e3)}K`;
			return `${scaled(n / 1e6)}M`;
		}
		/**
		* Approximate context occupancy: `projectedTokens` (the provider sample
		* carried forward over the surface's movement since) falls back to the bare
		* `pressureTokens`; both numerator and capacity must be known, else null.
		* @param pressure - the session's `contextPressure` projection value.
		* @returns occupancy, or null until both values are known.
		*/
		function contextOccupancy(pressure) {
			const usedTokens = pressure?.projectedTokens ?? pressure?.pressureTokens;
			if (usedTokens === void 0 || pressure?.contextWindow === void 0) return null;
			return {
				percent: Math.min(100, Math.round(usedTokens / pressure.contextWindow * 100)),
				usedTokens,
				contextWindow: pressure.contextWindow
			};
		}
		//#endregion
		//#region src/client/ContextMeter.tsx
		/**
		* The AskPanel's context-occupancy meter: a ring beside the send button fed by
		* the host-computed `contextPressure` projection, with a click-open panel of
		* the `contextBreakdown` composition (system prompt / tools / conversation).
		* Reads the per-session projection store through `ctx.sessions.scope →
		* sessionOf → projections.faceOf` — the same projection values the host
		* composer's ContextMeter renders, reached without any plugin-to-plugin
		* import. Renders nothing until a provider reports both pressure and a route
		* capacity.
		*/
		/** Ring geometry: 14px viewBox, 2px stroke. */
		const RADIUS = 5.5;
		const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
		/** Panel legend rows, in bar-segment order (each color class pairs swatch +
		*  segment). The rows carry the copy KEY, not the copy: a module-level table
		*  holding resolved text would never follow a language switch. */
		const ROWS = [
			{
				key: "systemTokens",
				labelKey: "meterSystem",
				color: ask_panel_module_css_default.meterColorSystem
			},
			{
				key: "toolsTokens",
				labelKey: "meterTools",
				color: ask_panel_module_css_default.meterColorTools
			},
			{
				key: "messageTokens",
				labelKey: "meterMessages",
				color: ask_panel_module_css_default.meterColorMessages
			}
		];
		function ContextMeter({ ctx, sessionId }) {
			const pressure = useProjectionValue(ctx, sessionId, "contextPressure");
			const breakdown = useProjectionValue(ctx, sessionId, "contextBreakdown");
			const [open, setOpen] = (0, react.useState)(false);
			const rootRef = (0, react.useRef)(null);
			const context = contextOccupancy(pressure);
			const available = context !== null;
			(0, react.useEffect)(() => {
				if (!available && open) setOpen(false);
			}, [available, open]);
			if (context === null) return null;
			const percent = context.percent;
			const reading = `${percent}%`;
			const breakdownTotal = breakdown === void 0 ? 0 : breakdown.systemTokens + breakdown.toolsTokens + breakdown.messageTokens;
			const segments = (breakdown === void 0 || breakdownTotal === 0 ? [{
				key: "total",
				color: void 0,
				width: percent
			}] : ROWS.map((row) => ({
				key: row.key,
				color: row.color,
				width: percent * breakdown[row.key] / breakdownTotal
			}))).filter((part) => part.width > 0);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				ref: rootRef,
				className: ask_panel_module_css_default.meterRoot,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
					label: t("meterUsed", { reading }),
					side: "top",
					delayMs: 200,
					disabled: open,
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: ask_panel_module_css_default.meterTrigger,
						"aria-label": t("meterUsed", { reading }),
						"aria-haspopup": "dialog",
						"aria-expanded": open,
						onClick: () => {
							setOpen(!open);
						},
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
							viewBox: "0 0 14 14",
							width: "14",
							height: "14",
							"aria-hidden": true,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
								className: ask_panel_module_css_default.meterTrack,
								cx: "7",
								cy: "7",
								r: RADIUS
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
								className: ask_panel_module_css_default.meterFill,
								cx: "7",
								cy: "7",
								r: RADIUS,
								strokeDasharray: `${CIRCUMFERENCE * percent / 100} ${CIRCUMFERENCE}`,
								transform: "rotate(-90 7 7)"
							})]
						})
					})
				}), open && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: ask_panel_module_css_default.meterPanel,
					role: "dialog",
					"aria-label": t("meterPanelLabel"),
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: ask_panel_module_css_default.meterHeader,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: ask_panel_module_css_default.meterHeadline,
									children: t("meterHeadline")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: ask_panel_module_css_default.meterPercent,
									children: reading
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: ask_panel_module_css_default.meterFigures,
									children: `~${formatTokens(context.usedTokens)} / ${formatTokens(context.contextWindow)}`
								})
							]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: ask_panel_module_css_default.meterBar,
							children: segments.map((segment) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: segment.color === void 0 ? ask_panel_module_css_default.meterSegment : `${ask_panel_module_css_default.meterSegment} ${segment.color}`,
								style: { width: `${segment.width}%` }
							}, segment.key))
						}),
						breakdown !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dl", {
							className: ask_panel_module_css_default.meterRows,
							children: ROWS.map((row) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: ask_panel_module_css_default.meterRow,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("dt", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: `${ask_panel_module_css_default.meterSwatch} ${row.color}`,
									"aria-hidden": true
								}), t(row.labelKey)] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", { children: `~${formatTokens(breakdown[row.key])}` })]
							}, row.key))
						})
					]
				})]
			});
		}
		//#endregion
		//#region src/client/ask-mode.ts
		/**
		* The ask panel's view mode.
		*
		* Pure and dependency-free, so it is testable under the project's `node`
		* environment: `AskPanel` is a `.tsx` module whose import chain ends at a
		* `.module.css` file the Node ESM loader refuses to parse.
		*/
		/**
		* Which of the panel's three faces the current state calls for.
		*
		* A pending quote only owns the view while no follow-up is selected: picking an
		* existing child in the switcher returns to that conversation (the quote stays
		* parked for the 新追问 button), and cancelling the quote without children falls
		* back to the empty hint.
		* @param hasQuote - whether a pending quote (the open's payload, or the store's) is present.
		* @param activeChildId - the selected follow-up session, or null.
		* @returns the view mode.
		*/
		function resolveAskMode(hasQuote, activeChildId) {
			if (activeChildId !== null) return "conversation";
			return hasQuote ? "start" : "empty";
		}
		//#endregion
		//#region src/client/AskPanel.tsx
		/**
		* The `dsh-sidebar-qa:ask` tab: an embedded conversation view for the current
		* session's follow-up thread. A follow-up is a real workspace session, but the
		* Q&A happens IN the panel — the transcript streams here and a composer at the
		* bottom continues the conversation, without ever jumping to the child
		* session's main window. Selecting text + 提问 starts a new (nested) follow-up
		* from whatever session is currently open.
		*/
		/** Sort key for the live row: always after every durable row. */
		const LIVE_ROW_SEQ = Number.MAX_SAFE_INTEGER;
		function AskPanel(props) {
			const { ctx, scope, visible, store, sidebar } = props;
			const localeRevision = useLocaleRevision();
			const sessionId = scope.sessionId;
			const snapshot = (0, react.useSyncExternalStore)((cb) => store.subscribe(cb), () => store.getSnapshot());
			const [openQuote, setOpenQuote] = (0, react.useState)(null);
			const [quoteConsumed, setQuoteConsumed] = (0, react.useState)(false);
			const takeQuote = sidebar?.takeQuote;
			const revision = sidebar?.revision;
			(0, react.useEffect)(() => {
				if (takeQuote === void 0) return;
				setQuoteConsumed(false);
				setOpenQuote(takeQuote());
			}, [takeQuote, revision]);
			const metaQuote = quoteConsumed ? null : openQuote;
			const pendingQuote = metaQuote ?? snapshot.pendingBySession[sessionId] ?? null;
			const children = snapshot.parentToChildren[sessionId] ?? [];
			const sessionList = (0, react.useSyncExternalStore)((cb) => ctx.sessions.list.subscribe(cb), () => ctx.sessions.list.getSnapshot());
			const workspaceList = (0, react.useSyncExternalStore)((cb) => ctx.workspaces.list.subscribe(cb), () => ctx.workspaces.list.getSnapshot());
			const archivedIds = (0, react.useMemo)(() => archivedSetOf(ctx), [ctx, workspaceList]);
			const [activeChildId, setActiveChildId] = (0, react.useState)(null);
			const [question, setQuestion] = (0, react.useState)("");
			const [phase, setPhase] = (0, react.useState)("idle");
			const [error, setError] = (0, react.useState)(null);
			const [strategy, setStrategy] = (0, react.useState)("compressed");
			const [strategyNote, setStrategyNote] = (0, react.useState)(null);
			const [pendingModel, setPendingModel] = (0, react.useState)(null);
			const [config, setConfig] = (0, react.useState)(null);
			const inputRef = (0, react.useRef)(null);
			const markdownLabels = (0, react.useMemo)(() => ({
				code: {
					copyLabel: t("commonCopy"),
					copiedLabel: t("commonCopied")
				},
				footnotes: t("mdFootnotes")
			}), [localeRevision]);
			const feedReady = sessionList.phase === "ready";
			const availabilityOf = (id) => followUpAvailability(id, sessionList.byId, archivedIds, feedReady);
			const activeAvailability = activeChildId === null ? null : availabilityOf(activeChildId);
			const staleStatus = activeAvailability !== null && !isFollowable(activeAvailability);
			const following = staleStatus ? null : activeChildId;
			const activeRunning = following !== null && sessionList.byId[following]?.running === true;
			const toolSessionId = following ?? sessionId;
			const seat = (0, react.useMemo)(() => resolveModelSeat({
				activeChildId: following,
				parentSessionId: sessionId,
				strategy,
				pendingModel,
				config
			}), [
				following,
				sessionId,
				strategy,
				pendingModel,
				config
			]);
			const [loadedEvents, setLoadedEvents] = (0, react.useState)([]);
			const [liveStream, setLiveStream] = (0, react.useState)(null);
			const [anchorSeq, setAnchorSeq] = (0, react.useState)(null);
			const [hasOlder, setHasOlder] = (0, react.useState)(false);
			const [loadingOlder, setLoadingOlder] = (0, react.useState)(false);
			const seededRef = (0, react.useRef)(false);
			const anchoredRef = (0, react.useRef)(false);
			const scrollRef = (0, react.useRef)(null);
			const anchorRowRef = (0, react.useRef)(null);
			const cursorRef = (0, react.useRef)(null);
			const rows = (0, react.useMemo)(() => {
				const durable = transcriptRowsOf(loadedEvents);
				if (liveStream === null || liveStream.text === "" && liveStream.failure === void 0) return durable;
				if (loadedEvents.some(({ event }) => (event.type === "assistant/message" || event.type === "assistant/attempt") && event.seq > liveStream.startedAfterSeq)) return durable;
				return [...durable, {
					role: "assistant",
					text: liveStream.text,
					seq: LIVE_ROW_SEQ,
					live: true,
					...liveStream.failure === void 0 ? {} : { failure: liveStream.failure }
				}];
			}, [loadedEvents, liveStream]);
			(0, react.useEffect)(() => {
				const list = store.childrenOf(sessionId);
				const feed = ctx.sessions.list.getSnapshot();
				setActiveChildId(lastFollowableFollowUp(list, feed.byId, archivedSetOf(ctx), feed.phase === "ready"));
				setQuestion("");
				setPhase("idle");
				setError(null);
				setStrategyNote(null);
				setPendingModel(null);
			}, [
				sessionId,
				store,
				ctx
			]);
			(0, react.useEffect)(() => {
				seededRef.current = false;
				anchoredRef.current = false;
				setLoadedEvents([]);
				setLiveStream(null);
				setAnchorSeq(null);
				setHasOlder(false);
				setLoadingOlder(false);
				cursorRef.current = null;
				if (scrollRef.current !== null) scrollRef.current.scrollTop = 0;
			}, [following]);
			(0, react.useEffect)(() => {
				let cancelled = false;
				sidebarqaApi.config().then((view) => {
					if (cancelled) return;
					setStrategy(view.historyStrategy ?? "compressed");
					setConfig(view);
				}).catch(() => {});
				return () => {
					cancelled = true;
				};
			}, []);
			(0, react.useEffect)(() => {
				if (pendingQuote !== null) {
					setActiveChildId(null);
					setPhase("idle");
					setError(null);
				}
			}, [pendingQuote !== null]);
			(0, react.useEffect)(() => {
				if (visible) inputRef.current?.focus();
			}, [visible]);
			(0, react.useEffect)(() => {
				if (following === null || !visible) return;
				return followSession(ctx, following, {
					snapshot: ({ entries, cursor, hasMore, assistantStream }) => {
						cursorRef.current = cursor;
						setLiveStream(liveStreamOf(assistantStream));
						if (!seededRef.current) {
							seededRef.current = true;
							const seedIndex = lastEndSeedIndex(entries);
							setAnchorSeq(seedIndex >= 0 ? entries[seedIndex]?.event.seq ?? null : null);
							setHasOlder(seedIndex >= 0 || hasMore);
							setLoadedEvents(entries);
							return;
						}
						setLoadedEvents((prev) => mergeEntries(prev, entries));
						if (hasMore) setHasOlder(true);
					},
					append: (entry) => {
						setLoadedEvents((prev) => mergeEntries(prev, [entry]));
						if (entry.event.type === "assistant/message" || entry.event.type === "assistant/attempt") setLiveStream((prev) => prev === null || entry.event.seq <= prev.startedAfterSeq ? prev : null);
					},
					assistantStream: (frame) => {
						setLiveStream((prev) => applyAssistantStreamFrame(prev, frame));
					}
				});
			}, [
				following,
				visible,
				ctx
			]);
			(0, react.useEffect)(() => {
				if (following === null || loadedEvents.length === 0) return;
				const ownEvents = anchorSeq === null ? loadedEvents : loadedEvents.filter((entry) => entry.event.seq > anchorSeq);
				if (ownEvents.length === 0) return;
				titleSideSessionOnce(ctx, store, {
					sideSessionId: following,
					parentSessionId: store.parentOf(following) ?? sessionId,
					events: ownEvents
				});
			}, [
				loadedEvents,
				anchorSeq,
				following,
				ctx,
				store,
				sessionId
			]);
			(0, react.useEffect)(() => {
				if (anchorSeq === null || anchoredRef.current) return;
				const scrollEl = scrollRef.current;
				const anchorEl = anchorRowRef.current;
				if (scrollEl === null || anchorEl === null) return;
				anchoredRef.current = true;
				requestAnimationFrame(() => {
					const containerTop = scrollEl.getBoundingClientRect().top;
					const anchorTop = anchorEl.getBoundingClientRect().top;
					scrollEl.scrollTop += anchorTop - containerTop;
				});
			}, [anchorSeq, rows]);
			const loadOlder = async () => {
				if (following === null || loadingOlder || !hasOlder) return;
				const first = loadedEvents[0];
				const throughSeq = cursorRef.current;
				if (first === void 0 || throughSeq === null) return;
				setLoadingOlder(true);
				try {
					const before = first.event.seq;
					const result = await ctx.remote.session.page({
						address: sessionAddress(following),
						throughSeq,
						beforeSeq: before,
						maxMessages: 60
					});
					if (!result.ok) return;
					const older = eventsOfRecords(result.value.records).filter((entry) => entry.event.seq < before);
					if (older.length > 0) {
						const scrollEl = scrollRef.current;
						const heightBefore = scrollEl?.scrollHeight ?? 0;
						setLoadedEvents((prev) => [...older, ...prev]);
						setHasOlder(result.value.hasMore);
						if (scrollEl !== null) requestAnimationFrame(() => {
							scrollEl.scrollTop += scrollEl.scrollHeight - heightBefore;
						});
					} else setHasOlder(result.value.hasMore);
				} catch {} finally {
					setLoadingOlder(false);
				}
			};
			const onScroll = () => {
				const el = scrollRef.current;
				if (el === null) return;
				if (el.scrollTop <= 48) loadOlder();
			};
			(0, react.useEffect)(() => {
				if (!activeRunning) setPhase((prev) => prev === "answering" ? "idle" : prev);
			}, [activeRunning]);
			const submit = async () => {
				const q = question.trim();
				if (q === "" || phase === "asking" || staleStatus) return;
				setPhase("asking");
				setError(null);
				setStrategyNote(null);
				try {
					if (following === null) {
						const result = await askFollowUp(ctx, store, {
							parentSessionId: sessionId,
							quote: pendingQuote ?? { text: "" },
							question: q,
							strategy,
							modelOverride: pendingModel ?? void 0
						}, (next) => {
							if (next === "answering") setPhase("answering");
						});
						setActiveChildId(result.sideSessionId);
						if (result.strategy !== strategy) setStrategyNote(t("askDegradedToCompressed"));
						store.setPendingQuote(sessionId, null);
						consumeMeta();
						setPhase("answering");
					} else {
						await sendFollowUp(ctx, following, q);
						setPhase("answering");
					}
					setQuestion("");
				} catch (err) {
					setPhase("error");
					setError(err instanceof Error ? err.message : String(err));
				}
			};
			const busy = phase === "asking";
			const mode = resolveAskMode(pendingQuote !== null, following);
			const consumeMeta = () => {
				if (metaQuote !== null) setQuoteConsumed(true);
			};
			const clearQuote = () => {
				store.setPendingQuote(sessionId, null);
				consumeMeta();
				setActiveChildId(latestFollowableChild(ctx, store, sessionId));
				setPhase("idle");
				setError(null);
			};
			/** Drop a stale row (and its subtree) from this plugin's own mapping. */
			const removeStale = (id) => {
				store.removeSession(id);
				setActiveChildId(latestFollowableChild(ctx, store, sessionId));
				setPhase("idle");
				setError(null);
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: ask_panel_module_css_default.root,
				children: [
					children.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: ask_panel_module_css_default.switcher,
						children: [children.map((id) => {
							const availability = availabilityOf(id);
							const stale = !isFollowable(availability);
							const label = titleOf$1(ctx, id);
							const statusLabel = availability === "archived" ? t("histArchived") : t("histDeleted");
							return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: [
									ask_panel_module_css_default.switcherItem,
									activeChildId === id ? ask_panel_module_css_default.switcherActive : "",
									stale ? ask_panel_module_css_default.switcherStale : ""
								].filter(Boolean).join(" "),
								title: stale ? `${label} · ${statusLabel}` : label,
								disabled: stale,
								onClick: () => {
									setActiveChildId(id);
									setPhase("idle");
									setError(null);
								},
								children: stale ? `${label} · ${statusLabel}` : label
							}, id);
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: ask_panel_module_css_default.newAsk,
							onClick: () => {
								setActiveChildId(null);
								setPhase("idle");
								setError(null);
							},
							children: t("askNewAsk")
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: ask_panel_module_css_default.body,
						ref: scrollRef,
						onScroll,
						children: [
							staleStatus && activeChildId !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: ask_panel_module_css_default.staleNotice,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: ask_panel_module_css_default.emptyHint,
									children: activeAvailability === "archived" ? t("askStaleArchived") : t("askStaleDeleted")
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: ask_panel_module_css_default.staleRemove,
									title: t("askStaleRemoveTitle"),
									onClick: () => {
										removeStale(activeChildId);
									},
									children: t("commonRemove")
								})]
							}),
							!staleStatus && mode === "conversation" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Transcript, {
								rows,
								running: activeRunning,
								labels: markdownLabels,
								anchorSeq,
								anchorRef: anchorRowRef,
								hasOlder
							}),
							!staleStatus && mode === "start" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: ask_panel_module_css_default.startHint,
								children: pendingQuote !== null && pendingQuote.text !== "" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: ask_panel_module_css_default.quoteChip,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: ask_panel_module_css_default.quoteChipHead,
										children: [t("askQuoteHead"), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: ask_panel_module_css_default.quoteCancel,
											onClick: clearQuote,
											children: t("commonCancel")
										})]
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: ask_panel_module_css_default.quoteChipText,
										children: pendingQuote.text
									})]
								}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: ask_panel_module_css_default.emptyHint,
									children: t("askNoQuoteHint")
								})
							}),
							mode === "empty" && !staleStatus && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: ask_panel_module_css_default.emptyHint,
								children: t("askEmptyHint")
							})
						]
					}),
					strategyNote !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: ask_panel_module_css_default.strategyNote,
						children: strategyNote
					}),
					phase === "asking" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: ask_panel_module_css_default.busyHint,
						children: t("askPreparing")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: ask_panel_module_css_default.card,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
							ref: inputRef,
							className: ask_panel_module_css_default.input,
							placeholder: staleStatus ? t("askStaleComposer") : t("askComposerPlaceholder"),
							value: question,
							disabled: staleStatus,
							onChange: (event) => {
								setQuestion(event.target.value);
							},
							onKeyDown: (event) => {
								if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
									event.preventDefault();
									submit();
								}
							}
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: ask_panel_module_css_default.row,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: ask_panel_module_css_default.tools,
								children: following === null && !staleStatus && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(StrategySelect, {
									value: strategy,
									disabled: busy,
									onChange: setStrategy
								})
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: ask_panel_module_css_default.trailing,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModelSelect, {
										ctx,
										sessionId: seat.sessionId,
										mode: seat.mode,
										value: seat.value,
										...seat.hintKey === void 0 ? {} : { hint: t(seat.hintKey) },
										disabled: busy || staleStatus,
										onChange: seat.mode === "draft" ? setPendingModel : void 0
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ContextMeter, {
										ctx,
										sessionId: toolSessionId
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
										label: t("askSend"),
										side: "top",
										delayMs: 500,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: ask_panel_module_css_default.primary,
											"aria-label": t("askSend"),
											disabled: question.trim() === "" || busy || staleStatus,
											onClick: () => {
												submit();
											},
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
												viewBox: "0 0 16 16",
												width: "16",
												height: "16",
												"aria-hidden": true,
												children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
													d: "M8.3125 0.980183C8.66767 1.0531 8.97902 1.20418 9.2627 1.43233C9.48724 1.61297 9.73029 1.85793 9.97949 2.10714L14.707 6.83468L13.293 8.24874L9 3.95577V15.0417H7V3.95577L2.70703 8.24874L1.29297 6.83468L6.02051 2.10714C6.26971 1.85793 6.51277 1.61297 6.7373 1.43233C6.97662 1.23986 7.28445 1.04402 7.6875 0.980183C7.8973 0.947006 8.1031 0.95516 8.3125 0.980183Z",
													fill: "currentColor"
												})
											})
										})
									})
								]
							})]
						})]
					}),
					phase === "error" && error !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: ask_panel_module_css_default.error,
						children: t("errAskFailed", { detail: error })
					})
				]
			});
		}
		/** The streaming transcript (user right, assistant left; assistant is plain
		*  markdown). When the followed session is a fork child, the inherited parent
		*  history renders ABOVE the anchor divider — the divider sits at the child's
		*  own first message (the quote + question), which is also the initial
		*  scroll anchor. */
		function Transcript({ rows, running, anchorSeq, anchorRef, hasOlder, labels }) {
			if (rows.length === 0) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: ask_panel_module_css_default.emptyHint,
				children: t("askGenerating")
			});
			const lastIndex = rows.length - 1;
			let dividerPlaced = false;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: ask_panel_module_css_default.transcript,
				children: rows.map((row, index) => {
					const isAnchor = !dividerPlaced && anchorSeq !== null && row.seq > anchorSeq;
					if (isAnchor) dividerPlaced = true;
					const streaming = row.live === true || running && index === lastIndex && row.role === "assistant" && row.failure === void 0;
					return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						ref: isAnchor ? anchorRef : void 0,
						children: [isAnchor && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: ask_panel_module_css_default.seedDivider,
							children: hasOlder ? t("askSeedDividerMore") : t("askSeedDivider")
						}), row.role === "user" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(UserRow, { text: row.text }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AssistantRow, {
							text: row.text,
							streaming,
							...row.failure === void 0 ? {} : { failure: row.failure },
							labels
						})]
					}, row.seq);
				})
			});
		}
		/** One assistant message: raw markdown, no card (mirrors the main conversation).
		*  A failed/aborted attempt also carries its reason, and may still show the
		*  partial text the model produced before it failed. */
		function AssistantRow({ text, streaming, failure, labels }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: ask_panel_module_css_default.assistantRow,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: ask_panel_module_css_default.assistantColumn,
					children: [failure !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: ask_panel_module_css_default.turnFailure,
						children: t("askTurnFailed", { detail: failure })
					}), text !== "" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: ask_panel_module_css_default.assistantMarkdown,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.MarkdownText, {
							text,
							streaming,
							labels
						})
					})]
				})
			});
		}
		/** One user message: strip the summary, render the quote as a blockquote, then the question. */
		function UserRow({ text }) {
			const { quote, question } = parseUserMessage(text);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: ask_panel_module_css_default.userRow,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: ask_panel_module_css_default.userContent,
					children: [quote !== null && quote !== "" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("blockquote", {
						className: ask_panel_module_css_default.quoteBlock,
						children: quote
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: ask_panel_module_css_default.questionText,
						children: question
					})]
				})
			});
		}
		/**
		* The archive set as this client knows it, read at call time.
		*
		* Read through the service rather than cached in state: the set is a
		* registry-global HOST fact, and a panel that cached it would keep offering a
		* conversation that has just been archived. Any failure reads as "nothing is
		* archived", which is the same assumption the feature had before this guard —
		* a read that cannot work must not disable the panel.
		* @param ctx - the client plugin context.
		* @returns the archived session ids.
		*/
		function archivedSetOf(ctx) {
			try {
				return new Set(ctx.workspaces.list.getSnapshot().archivedSessionIds ?? []);
			} catch {
				return /* @__PURE__ */ new Set();
			}
		}
		/**
		* The follow-up to select after the current selection is gone: the newest one
		* this client can still read, else null (the panel's "no follow-up selected"
		* state). Reads the feeds at call time for the same reason {@link archivedSetOf}
		* does.
		* @param ctx - the client plugin context.
		* @param store - the plugin's lineage store.
		* @param sessionId - the session whose follow-ups are listed.
		* @returns the id to select, or null.
		*/
		function latestFollowableChild(ctx, store, sessionId) {
			const feed = ctx.sessions.list.getSnapshot();
			return lastFollowableFollowUp(store.childrenOf(sessionId), feed.byId, archivedSetOf(ctx), feed.phase === "ready");
		}
		/** Resolve a session's display title (fallback to the id). */
		function titleOf$1(ctx, id) {
			try {
				const summary = ctx.sessions.list.getSnapshot().byId[id];
				if (summary?.displayTitle !== void 0 && summary.displayTitle !== "") return summary.displayTitle;
				if (summary?.title !== void 0 && summary.title !== "") return summary.title;
			} catch {}
			return id;
		}
		//#endregion
		//#region src/client/current-session.ts
		/**
		* The session the main pane retains, or undefined when none does.
		*
		* More than one row can hold a `mainView` reference during a switch (the outgoing
		* session is released after the incoming one is retained), so the newest
		* `updatedAt` wins; rows without one sort last, and `ids` order breaks the
		* remaining ties so the answer is deterministic.
		* @param list - the session list snapshot.
		* @returns the session id, or undefined.
		*/
		function resolveCurrentSessionId(list) {
			if (list === void 0) return void 0;
			const rows = list.byId ?? {};
			const order = list.ids ?? Object.keys(rows);
			const rank = new Map(order.map((id, index) => [id, index]));
			let best;
			for (const [key, row] of Object.entries(rows)) {
				if ((row.retainedBy?.mainView ?? 0) <= 0) continue;
				const id = row.id === void 0 || row.id === "" ? key : row.id;
				const candidate = {
					id,
					updatedAt: row.updatedAt ?? Number.NEGATIVE_INFINITY,
					rank: rank.get(id) ?? Number.POSITIVE_INFINITY
				};
				if (best === void 0 || candidate.updatedAt > best.updatedAt || candidate.updatedAt === best.updatedAt && candidate.rank < best.rank) best = candidate;
			}
			return best?.id;
		}
		//#endregion
		//#region src/client/history-time.ts
		/**
		* Compact relative-time formatting for the 追问记录 (history) rows — the same
		* presentation as the DSH left (workspace browser) panel: a bucketed relative
		* label ("刚刚"/"5分钟"/… in zh, "now"/"5m"/… in en) computed from the session's
		* last-activity `updatedAt`. The label follows the DSH language through the
		* dependency-free `locales.ts` dictionary; the bucketing itself is locale-free.
		*
		* The bucketing mirrors `relativeTime` from @deepseek-ai/dsh-client-ui-workspace
		* (the left panel's source of truth), restated here so the client bundle stays
		* free of a value-import from another plugin package.
		*/
		const MIN = 6e4;
		const HOUR = 36e5;
		const DAY = 864e5;
		/** Bucket an epoch-ms `updatedAt` relative to `now` (both injected for pure rendering). */
		function relativeTime(updatedAt, now) {
			const diff = Math.max(0, now - updatedAt);
			if (diff < MIN) return {
				unit: "now",
				n: 0
			};
			if (diff < HOUR) return {
				unit: "minutes",
				n: Math.floor(diff / MIN)
			};
			if (diff < DAY) return {
				unit: "hours",
				n: Math.floor(diff / HOUR)
			};
			if (diff < 30 * DAY) return {
				unit: "days",
				n: Math.floor(diff / DAY)
			};
			if (diff < 365 * DAY) return {
				unit: "months",
				n: Math.floor(diff / (30 * DAY))
			};
			return {
				unit: "years",
				n: Math.floor(diff / (365 * DAY))
			};
		}
		/** The compact label ("刚刚" / "5分钟" / … in zh; "now" / "5m" / … in en) —
		*  mirror of the left panel row label. The en forms are unit abbreviations,
		*  which need no plural rules and fit the row chip better than "5 minutes". */
		function timeLabel(updatedAt, now) {
			const { unit, n } = relativeTime(updatedAt, now);
			switch (unit) {
				case "now": return t("timeNow");
				case "minutes": return t("timeMinutes", { n });
				case "hours": return t("timeHours", { n });
				case "days": return t("timeDays", { n });
				case "months": return t("timeMonths", { n });
				case "years": return t("timeYears", { n });
			}
		}
		//#endregion
		//#region \0dsh-css:/home/runner/work/dsh-sidebar-qa/dsh-sidebar-qa/src/client/history-panel.module.css.mjs
		const css$4 = ".QRyt0W_root{height:100%;color:var(--dsw-alias-label-primary);flex-direction:column;gap:10px;padding:12px;font-size:13px;display:flex;overflow-y:auto}.QRyt0W_empty{color:var(--dsw-alias-label-dimmed)}.QRyt0W_workspaceLabel{color:var(--dsw-alias-label-dimmed);word-break:break-word;padding:0 8px;font-size:12px}.QRyt0W_group{flex-direction:column;display:flex}.QRyt0W_mainRow{border-radius:6px;align-items:center;gap:8px;padding:6px 8px;display:flex}.QRyt0W_mainRow:hover{background:var(--dsw-alias-interactive-bg-hover)}.QRyt0W_sideRow{border-radius:6px;align-items:center;gap:6px;padding:5px 8px;display:flex}.QRyt0W_sideRow:hover{background:var(--dsw-alias-interactive-bg-hover)}.QRyt0W_rowOpen{appearance:none;min-width:0;color:inherit;text-align:left;cursor:pointer;background:0 0;border:none;flex:1;align-items:center;gap:8px;padding:0;font-size:13px;display:flex}.QRyt0W_dot{background:var(--dsw-alias-state-business-primary);border-radius:50%;flex:none;width:8px;height:8px}.QRyt0W_mainLabel{word-break:break-word;font-weight:600}.QRyt0W_sideLabel{color:var(--dsw-alias-state-business-primary);word-break:break-word}.QRyt0W_time{color:var(--dsw-alias-label-tertiary);white-space:nowrap;flex:none;font-size:12px;line-height:20px}.QRyt0W_collapse{appearance:none;color:var(--dsw-alias-label-tertiary);cursor:pointer;background:0 0;border:none;border-radius:4px;flex:none;justify-content:center;align-items:center;padding:2px;display:inline-flex}.QRyt0W_collapse:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.QRyt0W_collapseSpacer{flex:none;width:18px}.QRyt0W_arrow{transition:transform .15s var(--ds-ease-in-out);display:block}.QRyt0W_arrowOpen{transform:rotate(90deg)}.QRyt0W_children{border-left:1px solid var(--dsw-alias-border-l2);flex-direction:column;margin-left:12px;padding-left:10px;display:flex}.QRyt0W_connector{background:var(--dsw-alias-border-l2);flex:none;width:10px;height:1px}.QRyt0W_stale{opacity:.55}.QRyt0W_stale:hover{background:0 0}.QRyt0W_rowOpenDisabled{cursor:default}.QRyt0W_staleBadge{color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-interactive-bg-hover);white-space:nowrap;border-radius:8px;flex:none;padding:0 6px;font-size:11px;line-height:16px}.QRyt0W_remove{appearance:none;color:var(--dsw-alias-label-tertiary);cursor:pointer;white-space:nowrap;background:0 0;border:none;border-radius:4px;flex:none;padding:1px 6px;font-size:12px;line-height:18px}.QRyt0W_remove:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}";
		const tagId$4 = "dsh-external/dsh-sidebar-qa/history-panel.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$4) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-external/dsh-sidebar-qa";
			tag.dataset.pluginCss = tagId$4;
			tag.textContent = css$4;
			document.head.appendChild(tag);
		}
		var history_panel_module_css_default = {
			"remove": "QRyt0W_remove",
			"arrowOpen": "QRyt0W_arrowOpen",
			"staleBadge": "QRyt0W_staleBadge",
			"collapse": "QRyt0W_collapse",
			"dot": "QRyt0W_dot",
			"mainLabel": "QRyt0W_mainLabel",
			"arrow": "QRyt0W_arrow",
			"mainRow": "QRyt0W_mainRow",
			"time": "QRyt0W_time",
			"collapseSpacer": "QRyt0W_collapseSpacer",
			"rowOpenDisabled": "QRyt0W_rowOpenDisabled",
			"rowOpen": "QRyt0W_rowOpen",
			"stale": "QRyt0W_stale",
			"sideRow": "QRyt0W_sideRow",
			"group": "QRyt0W_group",
			"sideLabel": "QRyt0W_sideLabel",
			"empty": "QRyt0W_empty",
			"children": "QRyt0W_children",
			"connector": "QRyt0W_connector",
			"workspaceLabel": "QRyt0W_workspaceLabel",
			"root": "QRyt0W_root"
		};
		//#endregion
		//#region src/client/HistoryPanel.tsx
		/**
		* The `dsh-sidebar-qa:history` tab: every follow-up session grouped by its ROOT
		* (main) session, rendered as a layered tree (main → follow-up → nested
		* follow-up). Clicking a node jumps into it. The tree is driven by the
		* plugin's self-maintained parent→children mapping, restricted to the CURRENT
		* workspace: only sessions accounted in the workspace owning the active
		* session are shown (mirror of the DSH runtime's current-workspace projection
		* over the `workspaces` list, where each workspace carries its sessionIds).
		*
		* Rows with follow-ups (leaf nodes) carry a right-aligned fold button whose
		* chevron rotates with the collapse state, and the row's most recent activity
		* time to its left — the same compact relative label ("刚刚"/"5分钟"/…) the
		* DSH left (workspace browser) panel uses.
		*/
		/**
		* The fold chevron, resolved by NAME rather than imported: DSH renamed its whole
		* icon set in 0.1.7 (size suffix → weight suffix, no aliases), so the named import
		* this file used to carry is `undefined` at render time — and React renders
		* `undefined` as "Element type is invalid" (error #130). `primitives.ts` owns the
		* rule and the fallback chain; `undefined` means "this host has no such glyph",
		* which {@link Glyph} draws as nothing.
		*/
		const FoldArrow = iconOf("IconTriangleRightFill", 14);
		/** How often the relative-time labels refresh while the tab is visible. */
		const NOW_TICK_MS = 6e4;
		function HistoryPanel({ ctx, store, scope, visible, sidebar, tab }) {
			useLocaleRevision();
			const snapshot = (0, react.useSyncExternalStore)((cb) => store.subscribe(cb), () => store.getSnapshot());
			const openHistory = (0, react.useCallback)((sessionId) => {
				sidebar?.openHistory({ sessionId });
			}, [sidebar]);
			const workspaceList = (0, react.useSyncExternalStore)((cb) => ctx.workspaces.list.subscribe(cb), () => ctx.workspaces.list.getSnapshot());
			const sessionList = (0, react.useSyncExternalStore)((cb) => ctx.sessions.list.subscribe(cb), () => ctx.sessions.list.getSnapshot());
			const [now, setNow] = (0, react.useState)(() => Date.now());
			(0, react.useEffect)(() => {
				if (!visible) return;
				const timer = window.setInterval(() => {
					setNow(Date.now());
				}, NOW_TICK_MS);
				return () => {
					window.clearInterval(timer);
				};
			}, [visible]);
			const currentSessionId = scope.sessionId !== "" ? scope.sessionId : resolveCurrentSessionId(sessionList);
			const currentWorkspace = currentSessionId === void 0 ? void 0 : workspaceOwningSession(workspaceList.items, currentSessionId);
			const parentToChildren = currentWorkspace === void 0 ? snapshot.parentToChildren : filterHistoryToWorkspace(snapshot.parentToChildren, new Set(currentWorkspace.sessionIds));
			const archivedIds = new Set(workspaceList.archivedSessionIds);
			const roots = rootsOf(parentToChildren);
			if (roots.length === 0) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: history_panel_module_css_default.root,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: history_panel_module_css_default.empty,
					children: currentWorkspace === void 0 ? t("histEmptyAll") : t("histEmptyWorkspace")
				})
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: history_panel_module_css_default.root,
				role: "tree",
				"aria-label": t("histTabTitle"),
				children: [currentWorkspace !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: history_panel_module_css_default.workspaceLabel,
					children: t("histWorkspace", { name: currentWorkspace.title || currentWorkspace.workspaceId })
				}), roots.map((rootId) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(TreeNode, {
					ctx,
					id: rootId,
					depth: 0,
					store,
					sessionList,
					now,
					parentToChildren,
					archivedIds,
					openHistory
				}, rootId))]
			});
		}
		/** One tree node: the session row plus its recursive children. */
		function TreeNode(props) {
			const { ctx, id, depth, store, sessionList, now, parentToChildren, archivedIds, openHistory } = props;
			const children = parentToChildren[id] ?? [];
			const isRoot = depth === 0;
			const hasChildren = children.length > 0;
			const collapsed = store.isCollapsed(id);
			const status = sessionStatus(id, sessionList.byId, archivedIds);
			const stale = status !== "live";
			const updatedAt = subtreeLatestUpdatedAt(id, parentToChildren, (sid) => sessionList.byId[sid]?.updatedAt);
			const time = updatedAt === void 0 ? void 0 : timeLabel(updatedAt, now);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: history_panel_module_css_default.group,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					role: "treeitem",
					"aria-level": depth + 1,
					"aria-expanded": hasChildren ? !collapsed : void 0,
					"aria-disabled": stale || void 0,
					className: `${isRoot ? history_panel_module_css_default.mainRow : history_panel_module_css_default.sideRow}${stale ? ` ${history_panel_module_css_default.stale}` : ""}`,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							type: "button",
							className: stale ? `${history_panel_module_css_default.rowOpen} ${history_panel_module_css_default.rowOpenDisabled}` : history_panel_module_css_default.rowOpen,
							disabled: stale,
							onClick: () => {
								openHistory(id);
							},
							children: [
								isRoot && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: history_panel_module_css_default.dot }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: isRoot ? history_panel_module_css_default.mainLabel : history_panel_module_css_default.sideLabel,
									children: titleOf(ctx, id)
								}),
								stale && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: history_panel_module_css_default.staleBadge,
									children: status === "archived" ? t("histArchived") : t("histDeleted")
								})
							]
						}),
						time !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: history_panel_module_css_default.time,
							children: time
						}),
						stale ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: history_panel_module_css_default.remove,
							title: t("histRemoveTitle"),
							onClick: () => {
								store.removeSession(id);
							},
							children: t("commonRemove")
						}) : hasChildren ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: history_panel_module_css_default.collapse,
							"aria-label": collapsed ? t("histExpand") : t("histCollapse"),
							"aria-expanded": !collapsed,
							onClick: () => {
								store.toggleCollapsed(id);
							},
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Glyph, {
								icon: FoldArrow,
								className: collapsed ? history_panel_module_css_default.arrow : `${history_panel_module_css_default.arrow} ${history_panel_module_css_default.arrowOpen}`
							})
						}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: history_panel_module_css_default.collapseSpacer,
							"aria-hidden": "true"
						})
					]
				}), hasChildren && !collapsed && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					role: "group",
					className: history_panel_module_css_default.children,
					children: children.map((childId) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(TreeNode, {
						ctx,
						id: childId,
						depth: depth + 1,
						store,
						sessionList,
						now,
						parentToChildren,
						archivedIds,
						openHistory
					}, childId))
				})]
			});
		}
		/** Resolve a session's display title (fallback to the id). */
		function titleOf(ctx, id) {
			try {
				const summary = ctx.sessions.list.getSnapshot().byId[id];
				if (summary?.displayTitle !== void 0 && summary.displayTitle !== "") return summary.displayTitle;
				if (summary?.title !== void 0 && summary.title !== "") return summary.title;
			} catch {}
			return id;
		}
		/** Resolve the chat-anchor element owning a DOM node (text nodes → parent). */
		function chatAnchorOf(node) {
			const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
			if (element === null || typeof element.closest !== "function") return null;
			return element.closest("[data-chat-anchor-key]");
		}
		/** Whether the owning message is still streaming (unfinished). */
		function isStreaming(anchor) {
			return anchor.hasAttribute("data-streaming") || anchor.querySelector("[data-streaming]") !== null;
		}
		/** Derive the quoted_context role from the chat-flow kind. */
		function roleOfKind(kind) {
			return kind.toLowerCase().includes("user") ? "user" : "assistant";
		}
		/** Capture and validate the current window selection, or null when invalid. */
		function captureSelection(currentSessionId) {
			const sel = window.getSelection();
			if (sel === null || sel.isCollapsed || sel.rangeCount === 0) return null;
			const text = sel.toString();
			if (text.trim() === "" || text.length > 2e3) return null;
			const range = sel.getRangeAt(0);
			const startAnchor = chatAnchorOf(range.startContainer);
			const endAnchor = chatAnchorOf(range.endContainer);
			if (startAnchor === null || startAnchor !== endAnchor) return null;
			if (isStreaming(startAnchor)) return null;
			const kind = startAnchor.dataset.chatFlowKind ?? "";
			const anchorKey = startAnchor.dataset.chatAnchorKey;
			const rect = range.getBoundingClientRect();
			return {
				text,
				kind,
				anchorKey,
				rect: {
					left: rect.left,
					top: rect.top,
					width: rect.width,
					bottom: rect.bottom
				},
				sessionId: currentSessionId
			};
		}
		/** Debounce for selectionchange (ms). */
		const DEBOUNCE_MS = 200;
		/** Create one selection controller (call once per plugin activation). */
		function createSelectionController(getSessionId) {
			let selection = null;
			const listeners = /* @__PURE__ */ new Set();
			let debounceTimer;
			let state = { selection: null };
			const notify = () => {
				state = { selection };
				for (const fn of [...listeners]) fn();
			};
			const recompute = () => {
				const next = captureSelection(getSessionId());
				if (!(selection === null !== (next === null) || selection !== null && next !== null && (selection.text !== next.text || selection.anchorKey !== next.anchorKey || selection.sessionId !== next.sessionId || selection.kind !== next.kind))) return;
				selection = next;
				notify();
			};
			const onSelectionChange = () => {
				if (debounceTimer !== void 0) window.clearTimeout(debounceTimer);
				debounceTimer = window.setTimeout(recompute, DEBOUNCE_MS);
			};
			document.addEventListener("selectionchange", onSelectionChange);
			document.addEventListener("mouseup", recompute);
			document.addEventListener("keyup", onSelectionChange);
			return {
				getSnapshot: () => state,
				subscribe(fn) {
					listeners.add(fn);
					return () => {
						listeners.delete(fn);
					};
				},
				clear() {
					selection = null;
					notify();
				},
				dispose() {
					document.removeEventListener("selectionchange", onSelectionChange);
					document.removeEventListener("mouseup", recompute);
					document.removeEventListener("keyup", onSelectionChange);
					if (debounceTimer !== void 0) window.clearTimeout(debounceTimer);
				}
			};
		}
		//#endregion
		//#region \0dsh-css:/home/runner/work/dsh-sidebar-qa/dsh-sidebar-qa/src/client/selection-popover.module.css.mjs
		const css$3 = ".J3Jv2W_popover{z-index:2147483000;pointer-events:auto;white-space:nowrap;align-items:center;gap:6px;display:flex;position:fixed;transform:translate(-50%,-100%)}.J3Jv2W_action{appearance:none;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-button-floating-fill);color:var(--dsw-alias-label-primary);cursor:pointer;border-radius:8px;padding:7px 12px;font-size:13px;line-height:1;box-shadow:0 4px 16px #00000059}.J3Jv2W_action:hover{background:var(--dsw-alias-button-floating-hover)}.J3Jv2W_action:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:1px}.J3Jv2W_primary{border-color:var(--dsw-alias-state-business-primary)}.J3Jv2W_secondary{color:var(--dsw-alias-label-secondary)}";
		const tagId$3 = "dsh-external/dsh-sidebar-qa/selection-popover.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$3) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-external/dsh-sidebar-qa";
			tag.dataset.pluginCss = tagId$3;
			tag.textContent = css$3;
			document.head.appendChild(tag);
		}
		var selection_popover_module_css_default = {
			"primary": "J3Jv2W_primary",
			"action": "J3Jv2W_action",
			"secondary": "J3Jv2W_secondary",
			"popover": "J3Jv2W_popover"
		};
		//#endregion
		//#region src/client/SelectionPopover.tsx
		/**
		* The floating action bar shown over a validated selection. Two buttons:
		* 「添加到对话」 appends the selection to the CURRENT session's main composer,
		* and 「提问」 parks the quote and opens the sidebar ask tab. Rendered into the
		* plugin's own body host root; `onMouseDown` is prevented so clicking a button
		* never collapses the selection before it is captured.
		*/
		function SelectionPopover({ controller, onAsk, onAddToConversation }) {
			useLocaleRevision();
			const selection = (0, react.useSyncExternalStore)((cb) => controller.subscribe(cb), () => controller.getSnapshot()).selection;
			if (selection === null) return null;
			const { rect, text, kind, anchorKey, sessionId } = selection;
			const left = rect.left + rect.width / 2;
			const top = rect.top - 10;
			const quoteOf = () => ({
				text,
				role: roleOfKind(kind),
				...anchorKey !== void 0 ? { messageId: anchorKey } : {}
			});
			const ask = () => {
				const quote = quoteOf();
				controller.clear();
				onAsk(quote, sessionId);
			};
			const add = () => {
				if (onAddToConversation(quoteOf(), sessionId)) controller.clear();
			};
			const keepSelection = (event) => {
				event.preventDefault();
			};
			const fire = (run) => (event) => {
				event.preventDefault();
				event.stopPropagation();
				run();
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: selection_popover_module_css_default.popover,
				style: {
					left,
					top
				},
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: `${selection_popover_module_css_default.action} ${selection_popover_module_css_default.secondary}`,
					onMouseDown: keepSelection,
					onMouseUp: keepSelection,
					onClick: fire(add),
					children: t("askAddToConversation")
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: `${selection_popover_module_css_default.action} ${selection_popover_module_css_default.primary}`,
					onMouseDown: keepSelection,
					onMouseUp: keepSelection,
					onClick: fire(ask),
					children: t("askPopoverButton")
				})]
			});
		}
		//#endregion
		//#region src/client/quote-draft.ts
		/**
		* Pure formatting for the popover's 「添加到对话」 action: render a captured
		* selection as a Markdown `>` blockquote and decide the whole next composer
		* draft. Zero DOM, zero ctx — `draft-insert.ts` is the only impure consumer.
		*
		* The composer's single public write path is `setDraft(wholeDraft)`, so the
		* decision this module makes is always "what is the NEXT COMPLETE draft",
		* never "what to splice in at the caret".
		*/
		/** Bound for one inserted quote (mirror of selection.ts's MAX_SELECTION_CHARS). */
		const QUOTE_DRAFT_MAX_LEN = 2e3;
		/**
		* Characters the composer strips on the way in (`REFERENCE_PLACEHOLDER_RE` in
		* ui-conversation's `src/client/input/facade.ts` — a reference chip is the only
		* legitimate source of U+FFFC). Stripped HERE too so {@link DraftInsertPlan}'s
		* `changed` flag stays honest: a `next` differing from the draft only by these
		* would be an invisible `setDraft` no-op.
		*/
		const COMPOSER_PLACEHOLDER_RE = /[\uE100-\uE11D\uFFFC]/gu;
		/** CRLF/CR → LF, composer placeholders out, control chars out, length bounded. */
		function normalizeQuote(text) {
			return boundText(text.replace(/\r\n?/g, "\n").replace(COMPOSER_PLACEHOLDER_RE, ""), QUOTE_DRAFT_MAX_LEN);
		}
		/**
		* Render text as ONE Markdown blockquote. Every line is prefixed; an interior
		* blank line becomes a bare `>` (a truly empty line would END the block and
		* split one quote into two); leading and trailing blank lines are dropped, and
		* per-line trailing whitespace with them. Blank input yields ''.
		*/
		function blockquote(text) {
			const lines = normalizeQuote(text).split("\n").map((line) => line.replace(/\s+$/, ""));
			while (lines.length > 0 && lines[0] === "") lines.shift();
			while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
			if (lines.length === 0) return "";
			return lines.map((line) => line === "" ? ">" : `> ${line}`).join("\n");
		}
		/**
		* Plan the next draft for one inserted quote.
		*
		* The block is APPENDED — the user's existing text reads as a lead-in and is
		* never destroyed — separated by exactly one blank line however many newlines the
		* draft happened to end with. The result itself ends with a blank line so the
		* caret, which `setDraft` parks at the very end, lands on a fresh paragraph
		* BELOW the quote and OUTSIDE it: a line written directly under `> x` would be
		* a Markdown lazy continuation and stay inside the quote.
		*
		* Deliberately NOT idempotent: clicking twice appends two quotes.
		*/
		function planQuoteInsert(draft, text) {
			const block = blockquote(text);
			if (block === "") return {
				next: draft,
				changed: false
			};
			const head = draft.replace(/\s+$/, "");
			const next = head === "" ? `${block}\n\n` : `${head}\n\n${block}\n\n`;
			return {
				next,
				changed: next !== draft
			};
		}
		//#endregion
		//#region src/client/show-session.ts
		/**
		* Make `sessionId` the session on screen, when it is not already.
		* @param ctx - the client plugin context.
		* @param sessionId - the session a gesture belongs to ('' means "unknown").
		* @returns whether a navigation was issued (i.e. whether the surface will change).
		*/
		function showSessionFirst(ctx, sessionId) {
			if (sessionId === "") return false;
			const sessions = ctx.sessions;
			if (sessions === void 0) return false;
			if (resolveCurrentSessionId(sessions.list.getSnapshot()) === sessionId) return false;
			const uiWorkspace = ctx.get("uiWorkspace");
			if (uiWorkspace === void 0 || typeof uiWorkspace.openSession !== "function") {
				console.warn("[dsh-sidebar-qa] this DSH has no uiWorkspace navigation service; the target session stays off screen.");
				return false;
			}
			uiWorkspace.openSession(sessionId);
			return true;
		}
		//#endregion
		//#region src/client/draft-insert.ts
		/** How many frames a deferred composer write may wait for its session to mount. */
		const RETRY_FRAMES = 3;
		/**
		* Append `text` to `sessionId`'s composer draft as a `>` blockquote, then focus
		* the box with the caret at the end. Never opens (or expands) the sidebar.
		* @param ctx - this plugin's own activation context.
		* @param sessionId - the session whose composer receives the quote; an empty id
		*   is re-resolved from the live session feed.
		* @param text - the raw selected text (formatting happens in quote-draft.ts).
		* @returns the attempt's outcome; `ok: false` keeps the selection alive and
		*   leaves 提问 one click away.
		*/
		function insertQuoteIntoComposer(ctx, sessionId, text) {
			const target = resolveSessionId(ctx, sessionId);
			if (target === "") return {
				ok: false,
				failure: "missing-session"
			};
			showSessionFirst(ctx, target);
			return attemptInsert(ctx, target, text);
		}
		/**
		* Retry the write over a few frames.
		*
		* The failure modes this can fix are both about the session FEED rather than the
		* scope: an empty recorded id, and a target the controller cannot resolve yet. A
		* bounded loop covers them without turning a click into a polling loop.
		* @param ctx - the plugin's activation context.
		* @param sessionId - the session whose composer receives the quote (may be empty).
		* @param text - the raw selected text.
		*/
		function insertQuoteIntoComposerDeferred(ctx, sessionId, text) {
			const attempt = (framesLeft) => {
				const result = insertQuoteIntoComposer(ctx, sessionId, text);
				if (result.ok) return;
				if ((result.failure === "missing-session" || result.failure === "scope-unavailable") && framesLeft > 0 && typeof requestAnimationFrame === "function") {
					requestAnimationFrame(() => {
						attempt(framesLeft - 1);
					});
					return;
				}
				report(result, sessionId, framesLeft === RETRY_FRAMES ? "first attempt" : "retry");
			};
			attempt(RETRY_FRAMES);
		}
		/**
		* The session to write into: the selection's own id when it has one, else
		* whatever the live session feed now reports as current.
		*
		* Best-effort by design — a deployment without the client sessions service
		* keeps whatever the selection carried.
		* @param ctx - the plugin's activation context.
		* @param sessionId - the id the selection recorded.
		* @returns the id to target, or '' when neither source has one.
		*/
		function resolveSessionId(ctx, sessionId) {
			if (sessionId !== "") return sessionId;
			const sessions = ctx.sessions;
			if (sessions === void 0) return "";
			try {
				return resolveCurrentSessionId(sessions.list.getSnapshot()) ?? "";
			} catch (error) {
				console.warn("[dsh-sidebar-qa] reading the current session failed:", error);
				return "";
			}
		}
		/**
		* One write attempt against the session's composer facade.
		* @param ctx - the plugin's activation context.
		* @param sessionId - the session whose composer receives the quote.
		* @param text - the raw selected text.
		* @returns the attempt's outcome.
		*/
		function attemptInsert(ctx, sessionId, text) {
			try {
				const actx = ctx.sessions.scope(sessionId);
				if (actx === void 0) return {
					ok: false,
					failure: "scope-unavailable"
				};
				const conversation = ctx.get("conversation");
				if (conversation === void 0) return {
					ok: false,
					failure: "no-conversation-service"
				};
				const input = conversation.input.for(actx);
				const plan = planQuoteInsert(input.state.getSnapshot().draft, text);
				if (plan.changed) input.setDraft(plan.next);
				focusComposer(input);
				return { ok: true };
			} catch (error) {
				console.warn("[dsh-sidebar-qa] composer insert failed:", error);
				return {
					ok: false,
					failure: "threw",
					error
				};
			}
		}
		/**
		* Say why the button did nothing.
		*
		* The popover deliberately keeps the selection and itself alive on failure, so
		* from the user's side a refused write and a broken one look identical — the
		* console line is the only thing that tells them apart.
		* @param result - the failed outcome.
		* @param sessionId - the session the write targeted (as the selection recorded it).
		* @param phase - which attempt failed.
		*/
		function report(result, sessionId, phase) {
			console.warn(`[dsh-sidebar-qa] 「添加到对话」 could not reach the composer (${phase}): ${String(result.failure)} (selectionSession=${sessionId === "" ? "<empty>" : sessionId})`, ...result.error === void 0 ? [] : [result.error]);
		}
		/**
		* Take composer focus — `setDraft` never does. Its own try/catch: a focus failure
		* must not report an already-landed draft write as a failure.
		*
		* Prefers the public `input.focus()`, which upstream implements as exactly the two
		* calls this used to hand-roll (`ui-conversation/src/client/input/facade.ts:460`).
		* The `editor` path and then the DOM hook remain for an upstream that lacks it.
		*/
		function focusComposer(input) {
			try {
				if (typeof input.focus === "function") {
					input.focus();
					return;
				}
				const editor = input.editor;
				if (editor !== void 0) {
					editor.getRootElement()?.focus({ preventScroll: true });
					editor.focus();
					return;
				}
				if (typeof document === "undefined") return;
				const nodes = document.querySelectorAll("[data-composer-input][contenteditable=\"true\"]");
				nodes[nodes.length - 1]?.focus({ preventScroll: true });
			} catch (error) {
				console.warn("[dsh-sidebar-qa] composer focus failed:", error);
			}
		}
		//#endregion
		//#region src/client/store.ts
		/**
		* Client store for dsh-sidebar-qa: the parent→children mapping between
		* follow-up (side) sessions and the session they were asked from (localStorage
		* persisted) plus the transient per-session pending quote. One instance per
		* plugin activation (created in apply(), never a module-level singleton).
		*
		* The mapping is the plugin's self-maintained lineage, generalized to support
		* NESTED follow-ups: a side session can itself be the parent of another side
		* session (select text inside a 追问 and ask again). A session is a "side
		* session" when it appears as a child; its root (main) session is reached by
		* walking the parent chain to the top.
		*/
		const STORAGE_KEY = "dsh-sidebar-qa:map";
		const TITLED_STORAGE_KEY = "dsh-sidebar-qa:titled";
		const COLLAPSED_STORAGE_KEY = "dsh-sidebar-qa:collapsed";
		/** Parse the persisted map, tolerating any corruption. */
		function loadMap() {
			try {
				const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
				if (raw === null || raw === void 0 || raw === "") return {};
				const parsed = JSON.parse(raw);
				if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return {};
				const out = {};
				for (const [key, value] of Object.entries(parsed)) if (Array.isArray(value)) out[key] = value.filter((item) => typeof item === "string");
				return out;
			} catch {
				return {};
			}
		}
		/** Persist the map (best-effort; localStorage may be unavailable). */
		function saveMap(map) {
			try {
				globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(map));
			} catch {}
		}
		/** Compute the reverse index from the forward map. */
		function reverseIndex(map) {
			const out = {};
			for (const [parentId, childIds] of Object.entries(map)) for (const childId of childIds) out[childId] = parentId;
			return out;
		}
		/** Parse the persisted titled-session set, tolerating any corruption. */
		function loadTitled() {
			try {
				const raw = globalThis.localStorage?.getItem(TITLED_STORAGE_KEY);
				if (raw === null || raw === void 0 || raw === "") return /* @__PURE__ */ new Set();
				const parsed = JSON.parse(raw);
				if (!Array.isArray(parsed)) return /* @__PURE__ */ new Set();
				return new Set(parsed.filter((item) => typeof item === "string"));
			} catch {
				return /* @__PURE__ */ new Set();
			}
		}
		/** Persist the titled-session set (best-effort; localStorage may be unavailable). */
		function saveTitled(sessions) {
			try {
				globalThis.localStorage?.setItem(TITLED_STORAGE_KEY, JSON.stringify([...sessions]));
			} catch {}
		}
		/** Parse the persisted collapsed-session set (追问记录 fold state), tolerating corruption. */
		function loadCollapsed() {
			try {
				const raw = globalThis.localStorage?.getItem(COLLAPSED_STORAGE_KEY);
				if (raw === null || raw === void 0 || raw === "") return /* @__PURE__ */ new Set();
				const parsed = JSON.parse(raw);
				if (!Array.isArray(parsed)) return /* @__PURE__ */ new Set();
				return new Set(parsed.filter((item) => typeof item === "string"));
			} catch {
				return /* @__PURE__ */ new Set();
			}
		}
		/** Persist the collapsed-session set (best-effort; localStorage may be unavailable). */
		function saveCollapsed(sessions) {
			try {
				globalThis.localStorage?.setItem(COLLAPSED_STORAGE_KEY, JSON.stringify([...sessions]));
			} catch {}
		}
		/** Create one store instance (call once per plugin activation). */
		function createSidebarqaStore() {
			let parentToChildren = loadMap();
			let titledSessions = loadTitled();
			let collapsedSessions = loadCollapsed();
			let pendingBySession = {};
			const listeners = /* @__PURE__ */ new Set();
			let cachedSnapshot = null;
			const notify = () => {
				cachedSnapshot = null;
				for (const fn of [...listeners]) fn();
			};
			const subscribe = (fn) => {
				listeners.add(fn);
				return () => {
					listeners.delete(fn);
				};
			};
			const getSnapshot = () => {
				if (cachedSnapshot === null) cachedSnapshot = {
					parentToChildren,
					childToParent: reverseIndex(parentToChildren),
					pendingBySession
				};
				return cachedSnapshot;
			};
			return {
				getSnapshot,
				subscribe,
				setPendingQuote(sessionId, quote) {
					const next = { ...pendingBySession };
					if (quote === null) delete next[sessionId];
					else next[sessionId] = quote;
					pendingBySession = next;
					notify();
				},
				addChild(parentSessionId, childSessionId) {
					if (parentSessionId === "" || childSessionId === "") return;
					if (parentSessionId === childSessionId) return;
					const existing = parentToChildren[parentSessionId] ?? [];
					if (existing.includes(childSessionId)) return;
					const next = {
						...parentToChildren,
						[parentSessionId]: [...existing, childSessionId]
					};
					parentToChildren = next;
					saveMap(next);
					notify();
				},
				childrenOf(parentSessionId) {
					return parentToChildren[parentSessionId] ?? [];
				},
				parentOf(childSessionId) {
					return reverseIndex(parentToChildren)[childSessionId];
				},
				isSideSession(sessionId) {
					return reverseIndex(parentToChildren)[sessionId] !== void 0;
				},
				rootOf(sessionId) {
					let current = sessionId;
					const reverse = reverseIndex(parentToChildren);
					const seen = /* @__PURE__ */ new Set();
					while (reverse[current] !== void 0 && !seen.has(current)) {
						seen.add(current);
						current = reverse[current];
					}
					return current;
				},
				isTitled(sessionId) {
					return titledSessions.has(sessionId);
				},
				markTitled(sessionId) {
					if (titledSessions.has(sessionId)) return;
					const next = new Set(titledSessions);
					next.add(sessionId);
					titledSessions = next;
					saveTitled(titledSessions);
				},
				isCollapsed(sessionId) {
					return collapsedSessions.has(sessionId);
				},
				toggleCollapsed(sessionId) {
					const next = new Set(collapsedSessions);
					if (next.has(sessionId)) next.delete(sessionId);
					else next.add(sessionId);
					collapsedSessions = next;
					saveCollapsed(collapsedSessions);
					notify();
				},
				removeSession(sessionId) {
					if (sessionId === "") return;
					if (!(parentToChildren[sessionId] !== void 0 || Object.values(parentToChildren).some((children) => children.includes(sessionId)))) return;
					const subtree = subtreeIds(parentToChildren, sessionId);
					const next = removeSubtree(parentToChildren, sessionId);
					parentToChildren = next;
					saveMap(next);
					if (subtree.some((id) => titledSessions.has(id))) {
						const nextTitled = new Set(titledSessions);
						for (const id of subtree) nextTitled.delete(id);
						titledSessions = nextTitled;
						saveTitled(nextTitled);
					}
					if (subtree.some((id) => collapsedSessions.has(id))) {
						const nextCollapsed = new Set(collapsedSessions);
						for (const id of subtree) nextCollapsed.delete(id);
						collapsedSessions = nextCollapsed;
						saveCollapsed(nextCollapsed);
					}
					notify();
				}
			};
		}
		//#endregion
		//#region \0dsh-css:/home/runner/work/dsh-sidebar-qa/dsh-sidebar-qa/src/client/config-panel.module.css.mjs
		const css$2 = "._3_aARG_root{flex-direction:column;width:100%;display:flex}._3_aARG_section{flex-direction:column;width:100%;max-width:720px;display:flex}._3_aARG_sectionTitle{color:var(--dsw-alias-label-primary);margin:0;font-size:15px;font-weight:600;line-height:24px}._3_aARG_sectionDesc{color:var(--dsw-alias-label-tertiary);margin:2px 0 10px;font-size:12px;line-height:18px}._3_aARG_rows{flex-direction:column;width:100%;display:flex}._3_aARG_row{border-bottom:1px solid var(--dsw-alias-border-l2);justify-content:space-between;align-items:center;gap:16px;padding:14px 2px;display:flex}._3_aARG_rows>:last-child{border-bottom:none}._3_aARG_rowText{flex-direction:column;gap:4px;min-width:0;display:flex}._3_aARG_title{color:var(--dsw-alias-label-primary);font-size:14px;line-height:22px}._3_aARG_desc{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}._3_aARG_textInput,._3_aARG_numberInput,._3_aARG_select{font:inherit;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:6px;flex:none;padding:5px 8px;font-size:13px;line-height:1.5}._3_aARG_textInput{width:200px}._3_aARG_numberInput{width:76px}._3_aARG_select{width:200px}._3_aARG_textInput:focus,._3_aARG_numberInput:focus,._3_aARG_select:focus{border-color:var(--dsw-alias-state-business-primary);outline:none}._3_aARG_loading{color:var(--dsw-alias-label-tertiary);padding:14px 2px;font-size:13px;line-height:20px}._3_aARG_error{color:var(--dsw-alias-state-error-primary);padding:10px 0 2px;font-size:12px;line-height:17px}";
		const tagId$2 = "dsh-external/dsh-sidebar-qa/config-panel.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$2) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-external/dsh-sidebar-qa";
			tag.dataset.pluginCss = tagId$2;
			tag.textContent = css$2;
			document.head.appendChild(tag);
		}
		var config_panel_module_css_default = {
			"section": "_3_aARG_section",
			"sectionDesc": "_3_aARG_sectionDesc",
			"title": "_3_aARG_title",
			"desc": "_3_aARG_desc",
			"root": "_3_aARG_root",
			"textInput": "_3_aARG_textInput",
			"numberInput": "_3_aARG_numberInput",
			"row": "_3_aARG_row",
			"rowText": "_3_aARG_rowText",
			"select": "_3_aARG_select",
			"error": "_3_aARG_error",
			"loading": "_3_aARG_loading",
			"sectionTitle": "_3_aARG_sectionTitle",
			"rows": "_3_aARG_rows"
		};
		//#endregion
		//#region src/client/ConfigPanel.tsx
		/**
		* The config panel for dsh-sidebar-qa, rendered as a page in DSH's own settings
		* (`settings-section.tsx` registers it as a `settings.section`).
		*
		* It edits the host's own `sidebarqa` settings namespace through the
		* revision-guarded /sidebarqa/api config routes, so the host summarize/title routes
		* keep reading the same live values the panel just wrote. It takes no props and
		* knows nothing about where it is mounted.
		*
		* Persistence mirrors DSH's own settings rows: text rows commit on
		* blur/Enter; number rows parse + clamp to their declared range and revert to
		* the stored value on invalid input. Writes are serialized and revision-guarded;
		* a stale write reverts the optimistic row and shows an inline conflict message.
		*/
		/** Map one wire failure to an inline message (the conflict gets friendly copy). */
		function messageOf(error) {
			if (error instanceof Error && "code" in error && error.code === "settings-conflict") return t("errSaveConflict");
			return t("errSaveFailed", { detail: error instanceof Error ? error.message : String(error) });
		}
		/** One config row: a controlled input with a local draft committed on blur/Enter. */
		function FieldRow(props) {
			const { field, value, options, onCommit } = props;
			const [draft, setDraft] = (0, react.useState)(value);
			const number = field.type === "number";
			const select = field.type === "select" || field.type === "catalog";
			const commit = (raw) => {
				setDraft(onCommit(raw));
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: config_panel_module_css_default.row,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
					className: config_panel_module_css_default.rowText,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: config_panel_module_css_default.title,
						children: field.label
					}), field.desc !== void 0 && field.desc !== "" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: config_panel_module_css_default.desc,
						children: field.desc
					})]
				}), select ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
					className: config_panel_module_css_default.select,
					value: draft,
					"aria-label": field.label,
					onChange: (event) => {
						commit(event.currentTarget.value);
					},
					children: options?.map((option) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
						value: option.value,
						children: option.label
					}, option.value))
				}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
					type: number ? "number" : "text",
					className: number ? config_panel_module_css_default.numberInput : config_panel_module_css_default.textInput,
					value: draft,
					min: field.min,
					max: field.max,
					step: 1,
					placeholder: field.placeholder,
					"aria-label": field.label,
					onChange: (event) => {
						setDraft(event.currentTarget.value);
					},
					onBlur: () => {
						commit(draft);
					},
					onKeyDown: (event) => {
						if (event.key === "Enter") event.currentTarget.blur();
					}
				})]
			});
		}
		/**
		* The config panel body. Mounted only while the gear popup is open, so it
		* re-reads the live config on every open and commits each row on blur/Enter.
		*/
		function ConfigPanel() {
			useLocaleRevision();
			const [config, setConfig] = (0, react.useState)(null);
			const [catalog, setCatalog] = (0, react.useState)(null);
			const [error, setError] = (0, react.useState)(null);
			const configRef = (0, react.useRef)(null);
			const revisionRef = (0, react.useRef)(void 0);
			const dirtyRef = (0, react.useRef)(false);
			const inFlightRef = (0, react.useRef)(Promise.resolve());
			const update = (next) => {
				configRef.current = next;
				setConfig(next);
			};
			(0, react.useEffect)(() => {
				let cancelled = false;
				sidebarqaApi.configGet().then((view) => {
					if (cancelled) return;
					revisionRef.current = view.revision;
					if (dirtyRef.current) return;
					update(view.value ?? null);
				}).catch(() => {});
				sidebarqaApi.catalog().then((next) => {
					if (!cancelled) setCatalog(next);
				}).catch(() => {});
				return () => {
					cancelled = true;
				};
			}, []);
			/** Persist one patch (serialized, revision-guarded); revert on failure. */
			const commit = (patch) => {
				const previous = configRef.current;
				dirtyRef.current = true;
				const optimistic = {
					...previous ?? {},
					...patch
				};
				update(optimistic);
				setError(null);
				const run = inFlightRef.current.then(async () => {
					const view = await sidebarqaApi.configUpdate(patch, revisionRef.current);
					revisionRef.current = view.revision;
					const settled = view.value ?? optimistic;
					update(settled);
					return settled;
				});
				inFlightRef.current = run.then(() => void 0, () => void 0);
				run.catch((caught) => {
					update(previous);
					setError(messageOf(caught));
				});
			};
			/** Commit one row; return the canonical value the row should display. */
			const onCommit = (field, raw) => {
				const current = configRef.current;
				const fallback = String(current?.[field.key] ?? "");
				if (field.type === "number") {
					const clamped = coerceNumberField(raw, field.min, field.max);
					if (clamped === null) return fallback;
					commit({ [field.key]: clamped });
					return String(clamped);
				}
				if (field.type === "catalog" && field.source === "answerProvider") {
					const chosen = (catalog?.providers ?? []).find((provider) => provider.provider === raw);
					const previousModel = String(current?.answerModel ?? "");
					const nextModel = (chosen?.models.some((model) => model.id === previousModel) ?? false) || chosen === void 0 ? previousModel : chosen.models[0]?.id ?? previousModel;
					commit({
						answerProvider: raw,
						...nextModel === previousModel ? {} : { answerModel: nextModel }
					});
					return raw;
				}
				if (field.type === "catalog" && field.source === "summarizeProvider") {
					const providers = catalog?.providers ?? [];
					const previousModel = String(current?.summarizeModel ?? "");
					if (raw === "") {
						commit({ summarizeProvider: raw });
						return raw;
					}
					const chosen = providers.find((provider) => provider.provider === raw);
					const nextModel = (chosen?.models.some((model) => model.id === previousModel) ?? false) || chosen === void 0 ? previousModel : chosen.models[0]?.id ?? previousModel;
					commit({
						summarizeProvider: raw,
						...nextModel === previousModel ? {} : { summarizeModel: nextModel }
					});
					return raw;
				}
				commit({ [field.key]: raw });
				return raw;
			};
			if (config === null) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: config_panel_module_css_default.loading,
				children: t("cfgLoading")
			});
			const currentConfig = config;
			const optionsOf = (field) => {
				if (field.type !== "catalog") return field.options;
				const providers = catalog?.providers ?? [];
				const stored = String(currentConfig[field.key] ?? "");
				const source = field.source;
				const scoping = source === "answerModel" ? currentConfig.answerProvider : source === "summarizeModel" ? currentConfig.summarizeProvider : null;
				const base = scoping === null ? providerOptionsOf(providers, source ?? "") : source === "answerModel" && scoping === "" ? [] : modelOptionsOf(providers, scoping);
				return stored !== "" && !base.some((option) => option.value === stored) ? [...base, {
					value: stored,
					label: stored
				}] : base;
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: config_panel_module_css_default.root,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: config_panel_module_css_default.rows,
					children: configFields().map((field) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(FieldRow, {
						field,
						value: String(currentConfig[field.key] ?? ""),
						options: optionsOf(field),
						onCommit: (raw) => onCommit(field, raw)
					}, `${field.key}:${String(currentConfig[field.key] ?? "")}`))
				}), error !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: config_panel_module_css_default.error,
					role: "alert",
					children: error
				})]
			});
		}
		//#endregion
		//#region src/client/settings-section.tsx
		/**
		* The plugin's configuration page, as a DSH settings section.
		*
		* This module is only the PAGE. Where it is registered, and why that seat, lives in
		* `settings-slot.ts` — which keeps the registration testable under the `node`
		* environment that this file's CSS import rules out.
		*
		* `ConfigPanel` never knew about the sidebar framework it used to hang off: it writes
		* the host's `sidebarqa` namespace through this plugin's own revision-guarded API. So
		* nothing about it changes here except who renders it.
		*/
		/** The section body. Rendered by DSH's settings shell, so it takes no props. */
		function ConfigSection() {
			useLocaleRevision();
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: config_panel_module_css_default.section,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
						className: config_panel_module_css_default.sectionTitle,
						children: t("cfgSectionTitle")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: config_panel_module_css_default.sectionDesc,
						children: t("cfgSectionDesc")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ConfigPanel, {})
				]
			});
		}
		//#endregion
		//#region src/client/slots.ts
		/**
		* The slot registry, or undefined when DSH's UI is not composed.
		* @param ctx - the client plugin context.
		* @returns the service face, or undefined.
		*/
		function slotsServiceOf(ctx) {
			const slots = ctx.get("slots");
			if (slots === void 0) return void 0;
			if (typeof slots.register !== "function" || typeof slots.inject !== "function") return void 0;
			return slots;
		}
		//#endregion
		//#region src/client/settings-slot.ts
		/**
		* The section's identity. DSH also keys the nav icon by it, and an id it does not
		* know falls back to a gear — the right glyph for a settings page.
		*/
		const SETTINGS_SECTION_ID = "sidebar-qa";
		/**
		* Contribute `component` as a DSH settings section, as soon as that is possible.
		*
		* Owned by this plugin's effect, so it unregisters with the plugin (HMR-safe).
		* @param ctx - the client plugin context.
		* @param opts - the nav label (re-read per projection) and the section component.
		*/
		function installSettingsSection(ctx, opts) {
			/** Set once contributed, so later service arrivals are ignored. */
			let installed = false;
			const installIfPossible = () => {
				if (installed) return;
				const slots = slotsServiceOf(ctx);
				if (slots === void 0) return;
				installed = true;
				ctx.effect(() => slots.inject("settings.section", () => slots.register({
					name: "settings.section",
					id: SETTINGS_SECTION_ID,
					order: 30,
					label: opts.label
				}, opts.component)), "dsh-sidebar-qa: settings section");
			};
			ctx.effect(() => {
				const off = ctx.on("internal/service", () => {
					installIfPossible();
				});
				installIfPossible();
				return off;
			}, "dsh-sidebar-qa: settings slot watch");
		}
		//#endregion
		//#region \0dsh-css:/home/runner/work/dsh-sidebar-qa/dsh-sidebar-qa/src/client/panel-boundary.module.css.mjs
		const css$1 = ".WKlfmW_root{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-radius:8px;flex-direction:column;align-items:flex-start;gap:8px;margin:12px 10px;padding:10px 12px;font-size:13px;display:flex}.WKlfmW_title{color:var(--dsw-alias-state-error-primary,var(--dsw-alias-label-primary));word-break:break-word}.WKlfmW_hint{color:var(--dsw-alias-label-tertiary);font-size:12px}.WKlfmW_retry{appearance:none;border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border-radius:6px;padding:2px 8px;font-size:12px}";
		const tagId$1 = "dsh-external/dsh-sidebar-qa/panel-boundary.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$1) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-external/dsh-sidebar-qa";
			tag.dataset.pluginCss = tagId$1;
			tag.textContent = css$1;
			document.head.appendChild(tag);
		}
		var panel_boundary_module_css_default = {
			"title": "WKlfmW_title",
			"retry": "WKlfmW_retry",
			"root": "WKlfmW_root",
			"hint": "WKlfmW_hint"
		};
		//#endregion
		//#region src/client/panel-boundary.tsx
		/**
		* In-panel containment for this plugin's two tab bodies.
		*
		* DSH's own per-entry boundary does NOT isolate a crashed tab body in place: it
		* ABDICATES the registration (`ui-slots/src/index.ts:1541`, `abdicated.add(entry)`),
		* which retires the tab body for EVERY session until the page reloads. The user
		* sees exactly one thing — the panel goes blank and re-opening the tab cannot
		* bring it back — and there is no message anywhere in the UI explaining why.
		* That is the failure mode this boundary removes: a render (or effect) error
		* inside OUR subtree is caught here, rendered as a readable strip with a 重试
		* button, and the tab stays alive and re-renderable.
		*
		* It is deliberately the OUTERMOST thing this plugin contributes to a tab body
		* (see `sidebar-native.ts`'s `bodyFor`), because everything else in the subtree —
		* including the host-provided hooks the panels call — is a place a future
		* upstream change can break.
		*/
		/**
		* Mount one panel INSIDE the boundary.
		*
		* Takes the component and its props rather than a ready-made element, which makes
		* the mistake this function exists to prevent a TYPE error instead of a silent
		* one: calling the panel (`component(props)`, the shape this plugin used before
		* the boundary existed) runs it in the CALLER's render, where the boundary above
		* it cannot catch anything. Only React may mount the panel.
		* @param resetKey - the panel's scope identity (see {@link PanelBoundaryProps}).
		* @param Panel - the panel component.
		* @param props - the panel's props.
		* @returns the contained element to return from the tab body.
		*/
		function containPanel(resetKey, Panel, props) {
			return (0, react.createElement)(PanelBoundary, {
				resetKey,
				children: (0, react.createElement)(Panel, props)
			});
		}
		/**
		* Contain one panel subtree's failures so the tab body is never retired.
		*/
		var PanelBoundary = class extends react.Component {
			state = {
				error: null,
				resetKey: this.props.resetKey
			};
			static getDerivedStateFromError(error) {
				return { error: error instanceof Error ? error : new Error(String(error)) };
			}
			/**
			* Drop the crash face when the panel moves to another scope.
			* @param props - the incoming props.
			* @param state - the current state.
			* @returns the next state, or null when nothing changes.
			*/
			static getDerivedStateFromProps(props, state) {
				if (state.resetKey === props.resetKey) return null;
				return {
					error: null,
					resetKey: props.resetKey
				};
			}
			componentDidCatch(error, info) {
				console.error("[dsh-sidebar-qa] a panel failed to render; contained in place:", error, info.componentStack);
			}
			render() {
				if (this.state.error === null) return this.props.children;
				return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PanelCrashFace, {
					error: this.state.error,
					onRetry: () => {
						this.setState({ error: null });
					}
				});
			}
		};
		/**
		* The crash face. A FUNCTION component on purpose: the class cannot subscribe to
		* the locale revision, and this strip is user-visible copy like any other.
		* @param props.error - the contained failure.
		* @param props.onRetry - clears the boundary and re-renders the panel.
		*/
		function PanelCrashFace({ error, onRetry }) {
			useLocaleRevision();
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: panel_boundary_module_css_default.root,
				role: "alert",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: panel_boundary_module_css_default.title,
						children: t("errPanelCrashed", { detail: error.message })
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: panel_boundary_module_css_default.hint,
						children: t("panelCrashHint")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: panel_boundary_module_css_default.retry,
						onClick: onRetry,
						children: t("commonRetry")
					})
				]
			});
		}
		//#endregion
		//#region \0dsh-css:/home/runner/work/dsh-sidebar-qa/dsh-sidebar-qa/src/client/tab-title.module.css.mjs
		const css = "._1Pupyq_titleIcon{color:var(--dsw-alias-label-tertiary);flex:none}";
		const tagId = "dsh-external/dsh-sidebar-qa/tab-title.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-external/dsh-sidebar-qa";
			tag.dataset.pluginCss = tagId;
			tag.textContent = css;
			document.head.appendChild(tag);
		}
		var tab_title_module_css_default = { "titleIcon": "_1Pupyq_titleIcon" };
		//#endregion
		//#region src/client/sidebar-native.ts
		/**
		* The sidebar seam: DSH's own dockable right column
		* (`@deepseek-ai/dsh-client-ui-sidebar-right`, DSH ≥ 0.1.5-alpha.1).
		*
		* This is the ONLY module that knows the right column's vocabulary and the only
		* one that registers anything into it. `index.tsx` describes its tabs in this
		* module's terms; `AskPanel` / `HistoryPanel` never see a service.
		*
		* ## One tab type, three registrations, one implementation id
		*
		* 1. **the type** into `ctx.sidebarRightTabs` — identity, kind, title, guide;
		* 2. **the body** into the keyed `sidebar.right.pane.tab` slot, under that same
		*    id (the seat resolves the tab's `kind` to its implementation and dispatches
		*    on the implementation's `id`, not on the kind);
		* 3. **the live chip text** into the keyed `sidebar.right.pane.tab.title` slot,
		*    also under that id.
		*
		* Stage 3 is optional to the host and load-bearing for this plugin: without it a
		* tab keeps whatever `title(address)` produced when it was OPENED, because the
		* layout record is never retitled — so a language switch would leave the chip
		* stale forever. Registering a component there is what makes an already-open
		* tab's chip follow the language, since a component can subscribe to the locale
		* revision and the host renders it in place of the frozen string.
		*
		* All three live inside `ctx.effect`, so a plugin reload unregisters them with
		* the fiber (HMR-safe).
		*
		* ## `id` and `kind` are two names, and neither is derived from the other
		*
		* - `id` — implementation identity: unique across every registration, and the key
		*   the body and the title register under.
		* - `kind` — the dispatch name `openTab(kind)` resolves. `placeTab` looks the
		*   registry up BY KIND and throws `no tab type is registered as "<kind>"`
		*   otherwise.
		*
		* Both are fields of ONE {@link SidebarTab} object, and an open reads its `kind`
		* back off the object that was registered. An earlier revision kept the ask
		* tab's kind in a module constant derived from the tab's KEY, which registered
		* `ask` and opened `dsh-sidebar-qa:ask` — a mismatch that only appears at click
		* time. Deriving one name from the other is now unrepresentable.
		*
		* ## Why the services are probed, not injected
		*
		* `sidebarRightTabs` / `sidebarRight` are published by `ui-sidebar-right`'s own
		* `apply`, and cordis has NO optional-dependency form: every key of an `inject`
		* descriptor is a requirement (`Fiber._refresh` drops the fiber to INACTIVE when
		* any key has no implementation). Injecting them would park this plugin's fiber
		* on any host whose DSH predates the native sidebar — and `boot-client.ts` fails
		* the WHOLE web boot on a parked fiber, so that is a white screen, not a
		* graceful degradation. `ctx.get()` needs no inject (exactly like
		* `conversation`), and the `internal/service` event that `ReflectService.notify`
		* emits on every `provide` is what keeps the contribution correct whichever
		* fiber happens to land first.
		*
		* ## Zero value imports of DSH UI
		*
		* Everything here goes through cordis services and the slot registry. That is not
		* a style choice: a third-party client bundle may only `require` the nine
		* PLATFORM_MODULES seed words, and DSH policy forbids a feature plugin from
		* requesting another feature plugin's values (`packages/client/AGENTS.md:37,79`).
		* `ui-sidebar-right` is not a seed word, so importing it would fail the purity
		* gate at build time AND the module table at runtime. Its service faces live in
		* `../context-types.ts`.
		*/
		/**
		* How many frames an open may wait for its target's session surface to mount.
		* Roughly 100ms: long enough for the navigation that preceded it to reach a React
		* commit, short enough that the confirmation check cannot race a user's own click.
		*/
		const OPEN_RETRY_FRAMES = 6;
		/**
		* Whether a probed value exposes a callable member under `name`.
		*
		* A type predicate, so a probe narrows the service it just checked. Probing the
		* wrong verb is invisible until the one deployment that exercises it, which is
		* exactly the failure this helper exists to prevent.
		* @param value - the probed service, if any.
		* @param name - the member the service must expose as a function.
		* @returns whether the value is usable.
		*/
		function hasMethod(value, name) {
			return typeof value?.[name] === "function";
		}
		/**
		* DSH's right-column services, or undefined when this host has no native sidebar.
		*
		* All three must be present. The registry and the navigation face are provided
		* by `ui-sidebar-right` in the same `apply` body, and a tab type with no
		* registered body renders the sidebar owner's "nothing can view this" notice
		* instead of the panel — so a half-composed deployment is a composition fault,
		* and degrading to "no sidebar" beats crashing at activation.
		* @param ctx - the client plugin context.
		* @returns the service trio, or undefined.
		*/
		function nativeSidebarServicesOf(ctx) {
			const tabs = ctx.get("sidebarRightTabs");
			const sidebar = ctx.get("sidebarRight");
			const slots = slotsServiceOf(ctx);
			if (!hasMethod(tabs, "register") || !hasMethod(sidebar, "openTab") || slots === void 0) return;
			return {
				tabs,
				sidebar,
				slots
			};
		}
		/**
		* Whether this client already KNOWS the target session is archived.
		*
		* The archive set is registry-global and arrives whole from the host, so a
		* positive answer is a fact, not a guess — which is what makes it safe to turn
		* the gesture into a no-op. Everything about the read is defensive: a host whose
		* workspaces feed is missing or malformed answers "not archived", because a
		* guard that cannot read its input must not start refusing opens.
		* @param ctx - the client plugin context.
		* @param sessionId - the session an open is aimed at.
		* @returns whether the session is archived.
		*/
		function isArchivedTarget(ctx, sessionId) {
			try {
				const archived = ctx.workspaces.list.getSnapshot().archivedSessionIds;
				return Array.isArray(archived) && archived.includes(sessionId);
			} catch {
				return false;
			}
		}
		/**
		* Validate a native open payload into a quote.
		*
		* `navigation.params` is unvalidated by design (caller and body meet at a typed
		* same-process boundary), so a foreign caller may have put anything there.
		* @param params - the tab's `navigation.params`.
		* @returns the quote, or null when absent or malformed.
		*/
		function quoteOfNavParams(params) {
			if (params === null || typeof params !== "object") return null;
			const record = params;
			if (typeof record.quote !== "string" || record.quote === "") return null;
			const quote = { text: record.quote };
			if (typeof record.messageId === "string") quote.messageId = record.messageId;
			if (typeof record.role === "string") quote.role = record.role;
			return quote;
		}
		/**
		* Wrap a params reader into a quote reader that hands its quote over ONCE.
		*
		* The payload rides `navigation.params`, which the layout record cannot clear
		* (there is no per-tab update on this host), so "already delivered" has to live
		* in the caller. One wrapper per navigation is what makes a SECOND external open
		* into the same tab deliver its new quote: a fresh occurrence starts armed.
		* @param paramsOf - reads the tab's current `navigation.params`.
		* @returns the reader.
		*/
		function takeQuoteOnce(paramsOf) {
			let taken = false;
			return () => {
				if (taken) return null;
				const quote = quoteOfNavParams(paramsOf());
				if (quote === null) return null;
				taken = true;
				return quote;
			};
		}
		/**
		* Build the native navigation params for an open.
		* @param quote - the quote to hand the panel.
		* @returns the params object, or undefined when there is nothing to carry.
		*/
		function nativeAskParams(quote) {
			if (typeof quote === "string" && quote !== "") return { quote };
			if (quote === null || typeof quote !== "object") return void 0;
			const record = quote;
			if (typeof record.quote !== "string" || record.quote === "") return void 0;
			const params = { quote: record.quote };
			if (typeof record.messageId === "string") params.messageId = record.messageId;
			if (typeof record.role === "string") params.role = record.role;
			return params;
		}
		/**
		* The live chip content for one tab type: the type's glyph, then its title text.
		*
		* A COMPONENT, not a string: the seat renders whatever this returns, and only a
		* component can subscribe to the plugin's locale revision. `title(address)` is
		* read once, when the tab opens, and the layout record is never retitled — so
		* this seat is the only way an already-open tab's chip follows a language switch.
		*
		* The glyph belongs HERE rather than in the registration's `title`: the layout
		* record keeps a tab's title as a plain STRING, so a title-captured glyph could
		* only ever be text — and, on this host, only this seat draws anything before it.
		* `createElement`, not JSX: this module is a `.ts`. The fragment mirrors the
		* guide type's own chip (`ui-sidebar-right/tabs/guide/GuideTitle.tsx`), which is
		* what the strip's row layout is written against.
		*
		* The glyph goes through {@link Glyph} because a tab may have none on this host:
		* `createElement(undefined, …)` is React error #130, and this seat sits OUTSIDE
		* this plugin's containment boundary, so the throw would be handled by the host's
		* per-entry boundary — which retires the registration for every session.
		* @param tab - the registered tab.
		* @returns the component to register in the title seat.
		*/
		function titleFor(tab) {
			return function NativeSidebarTitle() {
				useLocaleRevision();
				return (0, react.createElement)(react.Fragment, null, (0, react.createElement)(Glyph, {
					icon: tab.icon,
					className: tab_title_module_css_default.titleIcon
				}), tab.title());
			};
		}
		/**
		* The tab information to fall back to when the host's reader throws.
		*
		* A detached occurrence: nothing to navigate, nothing to read, not visible. It
		* renders the panel inert for one commit instead of retiring the tab FOR THE
		* WHOLE PAGE (see {@link useTabInfoSafely}).
		*/
		const DETACHED_TAB_INFO = {
			sidebar: {
				expanded: false,
				fullscreen: false
			},
			panel: { id: "" },
			tab: {
				id: "",
				visible: false,
				navigation: {
					address: "",
					params: void 0,
					revision: 0
				}
			}
		};
		/**
		* Read the host's per-tab information WITHOUT letting a throw escape.
		*
		* `useTabInfo()` throws (`sidebarRight: tab "<id>" is not committed in session
		* "<id>"`, `ui-sidebar-right/src/client/tab-info.ts:35`) whenever the store's
		* committed layout does not list the tab being drawn. That is a transient
		* inconsistency the HOST can produce on its own — a store commit that drops or
		* re-mints a layout lands a render before the dock unmounts the body — and an
		* escaping error here is not a cosmetic problem: the seat's per-entry boundary
		* handles it by ABDICATING this registration (`ui-slots/src/index.ts:1541`,
		* `abdicated.add(entry)`), which retires this plugin's tab body for EVERY
		* session until a page reload. Re-opening the tab cannot bring it back, because
		* the registration is gone — the exact "the panel went blank and never returns"
		* symptom this guard exists to make impossible.
		*
		* The hook order is unaffected: `tabInfoFactory` calls its own hooks before the
		* `useMemo` whose factory throws, so every hook this call makes is made either
		* way. A host that instead throws BETWEEN hooks would be an upstream API break,
		* which React reports on its own terms.
		* @param useTabInfo - the seat's injected reader.
		* @returns the information, or a detached stand-in when the reader failed.
		*/
		function useTabInfoSafely(useTabInfo) {
			try {
				return useTabInfo();
			} catch (error) {
				console.warn("[dsh-sidebar-qa] the right column handed this tab no committed record (the panel stays alive and re-reads on the next commit):", error);
				return DETACHED_TAB_INFO;
			}
		}
		/**
		* The body component for one tab: it reads the seat's injected tab-information
		* hook and renders the (hook-free, service-free) panel under it.
		*
		* The panel is wrapped in this plugin's OWN containment boundary. Letting a
		* render error reach the seat instead is not a per-tab problem: DSH's per-entry
		* boundary ABDICATES the crashed registration, so the tab body dies for every
		* session until the page reloads — the "panel went white and never came back"
		* report, with no message anywhere.
		* @param tab - the registered tab.
		* @param ctx - the plugin's activation context, handed to the panel.
		* @param openHistory - the plugin's own history open, for the tree's 跳转 action.
		* @returns the component to register in the body seat.
		*/
		function bodyFor(tab, ctx, openHistory) {
			return function NativeSidebarBody(props) {
				const tabInfo = useTabInfoSafely(props.useTabInfo);
				const tabId = tabInfo.tab.id;
				const { revision } = tabInfo.tab.navigation;
				const occurrence = (0, react.useMemo)(() => ({
					tabId,
					revision,
					takeQuote: takeQuoteOnce(() => tabInfo.tab.navigation.params),
					openHistory
				}), [
					tabId,
					revision,
					openHistory
				]);
				const bodyProps = {
					ctx,
					scope: { sessionId: props.sessionId },
					tab: { id: tabId },
					visible: tabInfo.tab.visible,
					sidebar: occurrence
				};
				return containPanel(props.sessionId, tab.component, bodyProps);
			};
		}
		/**
		* Register one tab type: the type, its body, and its live chip title.
		* @param services - the mounted right column.
		* @param tab - the tab to contribute.
		* @param ctx - the plugin's activation context.
		* @param openHistory - the plugin's own history open.
		* @returns disposer for all three registrations.
		*/
		function registerTab(services, tab, ctx, openHistory) {
			const { tabs, slots } = services;
			const disposers = [];
			disposers.push(tabs.register({
				id: tab.id,
				kind: tab.kind,
				priority: "extension",
				title: () => tab.title(),
				guide: [{
					id: tab.role,
					order: tab.order,
					title: tab.title,
					description: tab.description,
					...tab.icon === void 0 ? {} : { icon: tab.icon }
				}]
			}));
			disposers.push(slots.inject("sidebar.right.pane.tab", () => slots.register({
				name: "sidebar.right.pane.tab",
				key: tab.id
			}, bodyFor(tab, ctx, openHistory))));
			disposers.push(slots.inject("sidebar.right.pane.tab.title", () => slots.register({
				name: "sidebar.right.pane.tab.title",
				key: tab.id
			}, titleFor(tab))));
			return () => {
				for (const dispose of disposers.reverse()) dispose();
			};
		}
		/**
		* Contribute this plugin's tabs to DSH's right column, as soon as it exists.
		*
		* The contribution is owned by this plugin's effect, so it unregisters with the
		* plugin (HMR-safe) and re-registers if the sidebar is replaced.
		* @param ctx - the client plugin context.
		* @param opts - the tab types to contribute.
		* @returns the opener surface (always usable; a no-op until a sidebar exists).
		*/
		function installSidebarTabs(ctx, opts) {
			const { tabs } = opts;
			/** The mounted sidebar, once it exists. */
			let services;
			/**
			* The kind each role registered under, recorded from the registered object.
			*
			* `openTab` resolves the registry BY KIND, so an open naming anything else
			* throws `no tab type is registered as "<kind>"` at click time. Reading the
			* kind back off the same object that was registered is what makes that
			* unrepresentable.
			*/
			const kindByRole = /* @__PURE__ */ new Map();
			/** Set once a sidebar was found, so later service arrivals are ignored. */
			let settled = false;
			/** Open a tab in the session already on screen (the contract path). */
			const openNow = (kind, params) => {
				const mounted = services;
				if (mounted === void 0) return;
				try {
					mounted.sidebar.openTab(kind, params === void 0 ? void 0 : { params });
				} catch (error) {
					console.warn("[dsh-sidebar-qa] opening the sidebar tab failed:", error);
				}
			};
			/**
			* Open a tab in `sessionId`'s right column, across a few frames.
			*
			* Needed ONLY when a navigation precedes the open, because the navigation face
			* acts on the binding published by the seat MOUNTED for the session on screen —
			* and that binding is republished from a React `useEffect`. A plain `openTab`
			* issued right after the switch therefore still targets the session we LEFT, and
			* does so SILENTLY, since a stale binding does not throw. Waiting without a signal
			* cannot be made exact, so this uses the primitive that cannot be wrong:
			* `openTabIn(sessionId, …)` addresses that session's store directly and does
			* nothing while the store is not adopted. It reports nothing, so it is re-issued
			* across the budget — re-opening the same kind only reveals the tab that is
			* already there — and confirmed through `active()`, a read that cannot throw.
			*
			* A host without `openTabIn` (it is not on the frozen `ISidebarRight` face) waits
			* the same budget out and then falls back to `openTab`, guarded by a check that no
			* later navigation has taken over.
			*/
			const openInSession = (sessionId, kind, params, framesLeft) => {
				const mounted = services;
				if (mounted === void 0) return;
				const options = params === void 0 ? void 0 : { params };
				const openIn = mounted.sidebar.openTabIn;
				if (typeof openIn !== "function") {
					if (framesLeft > 0 && typeof requestAnimationFrame === "function") {
						requestAnimationFrame(() => {
							openInSession(sessionId, kind, params, framesLeft - 1);
						});
						return;
					}
					if (resolveCurrentSessionId(ctx.sessions.list.getSnapshot()) !== sessionId) return;
					openNow(kind, params);
					return;
				}
				openIn.call(mounted.sidebar, sessionId, kind, options);
				if (framesLeft <= 0) {
					if (mounted.sidebar.active?.()?.kind !== kind) console.warn(`[dsh-sidebar-qa] the ${kind} tab did not open in session ${sessionId}.`);
					return;
				}
				if (typeof requestAnimationFrame !== "function") return;
				requestAnimationFrame(() => {
					openInSession(sessionId, kind, params, framesLeft - 1);
				});
			};
			/** Open one of this plugin's tabs in its target session's sidebar. */
			const openRole = (role, scope, quote) => {
				const kind = kindByRole.get(role);
				if (kind === void 0) {
					console.warn(`[dsh-sidebar-qa] the ${role} tab is not registered; nothing to open.`);
					return;
				}
				if (isArchivedTarget(ctx, scope.sessionId)) {
					console.warn(`[dsh-sidebar-qa] session ${scope.sessionId} is archived; not navigating to it.`);
					return;
				}
				const params = quote === void 0 ? void 0 : nativeAskParams(quote);
				let switched = false;
				try {
					switched = showSessionFirst(ctx, scope.sessionId);
				} catch (error) {
					console.warn("[dsh-sidebar-qa] switching to the target session failed:", error);
				}
				if (switched) openInSession(scope.sessionId, kind, params, OPEN_RETRY_FRAMES);
				else openNow(kind, params);
			};
			const installIfPossible = () => {
				if (settled) return;
				const found = nativeSidebarServicesOf(ctx);
				if (found === void 0) return;
				settled = true;
				services = found;
				const disposers = tabs.map((tab) => {
					kindByRole.set(tab.role, tab.kind);
					return registerTab(found, tab, ctx, (scope) => {
						openRole("history", scope);
					});
				});
				console.info(`[dsh-sidebar-qa] registered ${String(tabs.length)} tabs in DSH's own right sidebar`);
				ctx.effect(() => () => {
					for (const dispose of disposers.reverse()) dispose();
					kindByRole.clear();
					if (services === found) services = void 0;
					settled = false;
				}, "dsh-sidebar-qa: sidebar tab registrations");
			};
			ctx.effect(() => {
				const off = ctx.on("internal/service", () => {
					installIfPossible();
				});
				installIfPossible();
				return off;
			}, "dsh-sidebar-qa: sidebar service watch");
			const warnIfAbsent = () => {
				if (settled || nativeSidebarServicesOf(ctx) !== void 0) return;
				console.warn("[dsh-sidebar-qa] this DSH has no right sidebar (@deepseek-ai/dsh-client-ui-sidebar-right, DSH >= 0.1.5-alpha.1); the selection popover and 「添加到对话」 stay available, the sidebar tabs do not.");
			};
			warnIfAbsent();
			queueMicrotask(warnIfAbsent);
			return {
				installed: () => services !== void 0,
				openAsk: (scope, quote) => {
					openRole("ask", scope, quote);
				},
				openHistory: (scope) => {
					openRole("history", scope);
				}
			};
		}
		//#endregion
		//#region src/client/index.tsx
		/**
		* Client half of dsh-sidebar-qa: the selection-capture controller + floating
		* 「添加到对话」/「提问」 popover, and this plugin's two sidebar tabs (追问 /
		* 追问记录).
		*
		* ## The sidebar seam
		*
		* The tabs go into DSH's OWN dockable right column
		* (`@deepseek-ai/dsh-client-ui-sidebar-right`, DSH ≥ 0.1.5-alpha.1).
		* `sidebar-native.ts` owns that vocabulary — it probes for the services, registers
		* the types, their bodies and their live titles, and opens them. This file only
		* describes its two tabs in that module's terms; the panels never see a service.
		*
		* ## Degradation
		*
		* The sidebar services are deliberately NOT in the cordis `inject` list, and must
		* never be added to it: cordis has no optional-dependency form, so an injected
		* service that a host does not provide parks this plugin's fiber — and a parked
		* fiber fails the ENTIRE web boot rather than skipping this plugin. They are
		* probed with `ctx.get` instead. On a DSH without the native sidebar the tabs are
		* simply not registered; everything else (the selection popover and
		* 「添加到对话」) still works, because neither of those needs a sidebar.
		*/
		/**
		* Services required before mounting. `remote` is the typed client RPC service
		* and `remote.session` its session namespace — each generated namespace is its
		* own cordis service, so BOTH names must be injected before `ctx.remote.session`
		* may be touched.
		*
		* The sidebar services are NOT here — `sidebarRightTabs`, `sidebarRight`, `slots`
		* — and neither are `locale`, `conversation`, `uiWorkspace` or `webRuntime`. Every
		* one of them is probed with `ctx.get` instead: cordis has no optional dependency,
		* and an injected service a host does not provide leaves the fiber PENDING, which
		* fails the whole web boot rather than skipping this plugin. See the module doc.
		*/
		const inject = [
			"sessions",
			"remote",
			"remote.session",
			"workspaces"
		];
		/**
		* This plugin's two sidebar tabs, in `sidebar-native.ts`'s terms.
		*
		* Each tab spells out `id` and `kind` separately on purpose. `id` is the
		* implementation identity DSH keys the body and the live-title seats by; `kind`
		* is the dispatch name `openTab` resolves. Deriving either from the other is what
		* once registered a type as `ask` and then opened `dsh-sidebar-qa:ask`.
		*
		* `icon` is the glyph the host's own chrome draws — the tab chip (through the
		* live title seat) and the guide capsule (`+`). Both fall back to something
		* generic without it (bare text / the guide's cube placeholder), so it is part of
		* the tab's identity, not decoration: these are the two glyphs the pre-native
		* registration used (`IconQuestionOutline` for 追问, `IconQueueOutline` for
		* 追问记录) and they are the host's own icon set, which the platform module table
		* already provides — no value import from another feature plugin.
		*
		* They are RESOLVED by name rather than imported, because the host renamed its
		* whole icon set in 0.1.7 (size suffix → weight suffix) and a named import of a
		* deleted export is `undefined` at render time. `primitives.ts` owns that rule and
		* the fallback chain; `undefined` here means "this host has no such glyph", which
		* the host itself renders as its placeholder.
		* @param store - the plugin's own store, merged into every panel's props.
		* @returns the tab descriptors.
		*/
		function sidebarTabSpecs(store) {
			return [{
				role: "ask",
				id: "dsh-sidebar-qa:ask",
				kind: "ask",
				order: 60,
				icon: iconOf("IconQuestionOutline", 14),
				title: () => t("askTabTitle"),
				description: () => t("askGuideDesc"),
				component: (props) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AskPanel, {
					...props,
					store
				})
			}, {
				role: "history",
				id: "dsh-sidebar-qa:history",
				kind: "history",
				order: 70,
				icon: iconOf("IconQueueOutline", 14),
				title: () => t("histTabTitle"),
				description: () => t("histGuideDesc"),
				component: (props) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(HistoryPanel, {
					...props,
					store
				})
			}];
		}
		/**
		* Client plugin body.
		* @param ctx - the client cordis context (sessions, remote, workspaces, and
		*   whichever sidebar backend the deployment composed).
		*/
		function apply(ctx) {
			console.info("[dsh-sidebar-qa] applied");
			const store = createSidebarqaStore();
			const selectionController = createSelectionController(() => resolveCurrentSessionId(ctx.sessions.list.getSnapshot()) ?? "");
			ctx.inject(["locale"], (lctx) => {
				attachLocale(lctx.locale);
				lctx.effect(() => {
					try {
						const offZh = lctx.locale.register(LOCALE_NS, "zh", zh);
						const offEn = lctx.locale.register(LOCALE_NS, "en", en);
						return () => {
							offZh();
							offEn();
						};
					} catch (error) {
						console.warn("[dsh-sidebar-qa] locale registration failed:", error);
						return () => {};
					}
				}, "dsh-sidebar-qa: locale dictionaries");
				lctx.effect(() => () => {
					attachLocale(void 0);
				}, "dsh-sidebar-qa: locale detach");
			});
			const sidebar = installSidebarTabs(ctx, { tabs: sidebarTabSpecs(store) });
			installSettingsSection(ctx, {
				label: () => t("cfgNavLabel"),
				component: ConfigSection
			});
			const onAsk = (quote, sessionId) => {
				store.setPendingQuote(sessionId, quote);
				sidebar.openAsk({ sessionId }, {
					quote: quote.text,
					messageId: quote.messageId,
					role: quote.role
				});
			};
			const onAddToConversation = (quote, sessionId) => {
				insertQuoteIntoComposerDeferred(ctx, sessionId, quote.text);
				return true;
			};
			ctx.effect(() => {
				const host = document.createElement("div");
				host.setAttribute("data-dsh-sidebar-qa", "");
				document.body.appendChild(host);
				const root = (0, react_dom_client.createRoot)(host);
				root.render(/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SelectionPopover, {
					controller: selectionController,
					onAsk,
					onAddToConversation
				}));
				return () => {
					root.unmount();
					host.remove();
				};
			}, "dsh-sidebar-qa: selection popover mount");
			ctx.effect(() => () => {
				selectionController.dispose();
			}, "dsh-sidebar-qa: selection listeners");
		}
		//#endregion
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client-registry.js.map