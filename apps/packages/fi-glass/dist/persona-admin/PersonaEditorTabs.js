"use client";
import { useId, useState } from "react";
import { List, Plus, Trash2, Zap } from "lucide-react";
import { AdminAlert, AdminButton } from "../admin-kit/controls.js";
import { FieldLabel } from "./controls.js";
import { errorMessage } from "./types.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/persona-admin/PersonaEditorTabs.tsx
function PersonaPromptTab({ persona, onChange }) {
	const id = useId();
	return /* @__PURE__ */ jsxs("div", {
		className: "fi-persona-field",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "fi-persona-hint",
			children: [/* @__PURE__ */ jsx(FieldLabel, {
				htmlFor: id,
				children: "System Prompt"
			}), /* @__PURE__ */ jsxs("span", { children: [persona.system_prompt.length, " caracteres"] })]
		}), /* @__PURE__ */ jsx("textarea", {
			id,
			className: "fi-persona-input fi-persona-mono",
			rows: 22,
			value: persona.system_prompt,
			onChange: (e) => onChange({ system_prompt: e.target.value }),
			placeholder: "Eres un..."
		})]
	});
}
function outputText(output) {
	return typeof output === "string" ? output : JSON.stringify(output, null, 2);
}
function PersonaExamplesTab({ persona, onChange }) {
	const uid = useId();
	const examples = persona.examples;
	const update = (index, field, value) => onChange({ examples: examples.map((ex, i) => i === index ? {
		...ex,
		[field]: value
	} : ex) });
	return /* @__PURE__ */ jsxs("div", {
		className: "fi-persona-stack",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "fi-persona-hint",
			children: [/* @__PURE__ */ jsxs("h3", {
				className: "fi-persona-title",
				children: [
					"Few-shot examples (",
					examples.length,
					")"
				]
			}), /* @__PURE__ */ jsx(AdminButton, {
				icon: Plus,
				onClick: () => onChange({ examples: [...examples, {
					input: "",
					output: ""
				}] }),
				children: "Agregar example"
			})]
		}), examples.length === 0 ? /* @__PURE__ */ jsxs("div", {
			className: "fi-persona-empty",
			children: [
				/* @__PURE__ */ jsx(List, {
					size: 40,
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ jsx("p", { children: "No hay examples configurados" }),
				/* @__PURE__ */ jsx("p", { children: "Agrega examples para mejorar la precisión de la persona" })
			]
		}) : examples.map((example, index) => /* @__PURE__ */ jsxs("div", {
			className: "fi-persona-example",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "fi-persona-hint",
					children: [/* @__PURE__ */ jsxs("strong", { children: ["Example ", index + 1] }), /* @__PURE__ */ jsx(AdminButton, {
						variant: "ghost",
						iconOnly: true,
						icon: Trash2,
						"aria-label": `Eliminar example ${index + 1}`,
						onClick: () => onChange({ examples: examples.filter((_, i) => i !== index) })
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "fi-persona-field",
					children: [/* @__PURE__ */ jsx(FieldLabel, {
						htmlFor: `${uid}-in-${index}`,
						children: "Input"
					}), /* @__PURE__ */ jsx("textarea", {
						id: `${uid}-in-${index}`,
						className: "fi-persona-input fi-persona-mono",
						rows: 3,
						value: example.input,
						onChange: (e) => update(index, "input", e.target.value),
						placeholder: "Entrada de ejemplo..."
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "fi-persona-field",
					children: [/* @__PURE__ */ jsx(FieldLabel, {
						htmlFor: `${uid}-out-${index}`,
						children: "Output"
					}), /* @__PURE__ */ jsx("textarea", {
						id: `${uid}-out-${index}`,
						className: "fi-persona-input fi-persona-mono",
						rows: 3,
						value: outputText(example.output),
						onChange: (e) => update(index, "output", e.target.value),
						placeholder: "Salida esperada..."
					})]
				})
			]
		}, index))]
	});
}
function PersonaTestTab({ personaId, store }) {
	const id = useId();
	const [input, setInput] = useState("");
	const [result, setResult] = useState(null);
	const [testing, setTesting] = useState(false);
	const [error, setError] = useState(null);
	const run = async () => {
		if (!input.trim()) return;
		setTesting(true);
		setError(null);
		try {
			setResult(await store.test(personaId, input));
		} catch (err) {
			setError(errorMessage(err, "Error al probar la persona"));
		} finally {
			setTesting(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "fi-persona-stack",
		children: [
			/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", {
				className: "fi-persona-title",
				children: "Probar persona"
			}), /* @__PURE__ */ jsx("p", {
				className: "fi-persona-subtitle",
				children: "Prueba la persona con un input de ejemplo para ver cómo responde"
			})] }),
			/* @__PURE__ */ jsxs("div", {
				className: "fi-persona-field",
				children: [/* @__PURE__ */ jsx(FieldLabel, {
					htmlFor: id,
					children: "Input de prueba"
				}), /* @__PURE__ */ jsx("textarea", {
					id,
					className: "fi-persona-input",
					rows: 6,
					value: input,
					onChange: (e) => setInput(e.target.value),
					placeholder: "Ingresa un caso de prueba..."
				})]
			}),
			/* @__PURE__ */ jsx(AdminButton, {
				variant: "primary",
				icon: Zap,
				loading: testing,
				disabled: testing || !input.trim(),
				onClick: () => void run(),
				children: testing ? "Probando..." : "Probar persona"
			}),
			error ? /* @__PURE__ */ jsx(AdminAlert, { children: error }) : null,
			result ? /* @__PURE__ */ jsxs("div", {
				className: "fi-persona-stack",
				children: [
					/* @__PURE__ */ jsx("h4", {
						className: "fi-persona-title",
						children: "Resultado"
					}),
					/* @__PURE__ */ jsx("pre", {
						className: "fi-persona-pre",
						"data-testid": "persona-test-output",
						children: typeof result.output === "string" ? result.output : JSON.stringify(result.output, null, 2)
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "fi-persona-card-stats",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "fi-persona-row",
								children: [/* @__PURE__ */ jsx("span", { children: "Latencia" }), /* @__PURE__ */ jsxs("b", { children: [result.latency_ms.toFixed(0), "ms"] })]
							}),
							result.tokens_used !== void 0 ? /* @__PURE__ */ jsxs("div", {
								className: "fi-persona-row",
								children: [/* @__PURE__ */ jsx("span", { children: "Tokens" }), /* @__PURE__ */ jsx("b", { children: result.tokens_used })]
							}) : null,
							result.cost_usd !== void 0 ? /* @__PURE__ */ jsxs("div", {
								className: "fi-persona-row",
								children: [/* @__PURE__ */ jsx("span", { children: "Costo" }), /* @__PURE__ */ jsxs("b", { children: ["$", result.cost_usd.toFixed(4)] })]
							}) : null
						]
					})
				]
			}) : null
		]
	});
}
export { PersonaExamplesTab, PersonaPromptTab, PersonaTestTab };

//# sourceMappingURL=PersonaEditorTabs.js.map