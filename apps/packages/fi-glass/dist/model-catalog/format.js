// src/model-catalog/format.ts
const PROVIDER_INFO = {
	openai: { label: "OpenAI" },
	anthropic: { label: "Anthropic" },
	azure: { label: "Azure" },
	ollama: { label: "Ollama (Local)" }
};
const COST_TIER_INFO = {
	low: {
		label: "Económico",
		symbol: "$"
	},
	medium: {
		label: "Balance",
		symbol: "$$"
	},
	high: {
		label: "Premium",
		symbol: "$$$"
	}
};
const SOURCE_INFO = {
	gpt4all: { label: "GPT4All" },
	huggingface: { label: "HuggingFace" },
	ollama: { label: "Ollama" }
};
const QUANT_INFO = {
	Q4_0: {
		label: "Q4_0",
		quality: "Básica"
	},
	Q4_K_M: {
		label: "Q4_K_M",
		quality: "Balanceada"
	},
	Q5_K_M: {
		label: "Q5_K_M",
		quality: "Alta"
	},
	Q8_0: {
		label: "Q8_0",
		quality: "Muy Alta"
	},
	F16: {
		label: "F16",
		quality: "Máxima"
	},
	unknown: {
		label: "Desconocida",
		quality: "N/A"
	}
};
const CATALOG_SOURCES = [
	"ollama",
	"gpt4all",
	"huggingface"
];
const FEATURED_MODEL_IDS = [
	"llama-3.2-3b-instruct",
	"phi-3-mini",
	"mistral-7b-instruct",
	"qwen2.5-3b-instruct",
	"gemma-2-2b"
];
const CATALOG_SIZE_OPTIONS = [
	{
		value: "",
		label: "Tamaño"
	},
	{
		value: "2",
		label: "≤ 2 GB"
	},
	{
		value: "4",
		label: "≤ 4 GB"
	},
	{
		value: "8",
		label: "≤ 8 GB"
	},
	{
		value: "16",
		label: "≤ 16 GB"
	}
];
function isLocalProvider(provider) {
	return provider === "ollama";
}
function formatBytes(bytes) {
	if (!bytes) return "0 B";
	const sizes = [
		"B",
		"KB",
		"MB",
		"GB",
		"TB"
	];
	const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(1e3)));
	return `${(bytes / Math.pow(1e3, i)).toFixed(1)} ${sizes[i]}`;
}
function formatCount(n) {
	if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
	if (n >= 1e3) return `${(n / 1e3).toFixed(0)}K`;
	return String(n);
}
function formatDate(iso, locale) {
	const date = new Date(iso);
	return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString(locale, {
		year: "numeric",
		month: "short",
		day: "numeric"
	});
}
function formatTimeUntil(iso, now = /* @__PURE__ */ new Date()) {
	if (!iso) return "Persistente";
	const diffMs = new Date(iso).getTime() - now.getTime();
	if (diffMs <= 0) return "Descargando...";
	const minutes = Math.floor(diffMs / 6e4);
	if (minutes < 60) return `${minutes}m`;
	return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
function usageLevel(percent) {
	if (percent < 50) return "ok";
	if (percent < 75) return "warn";
	if (percent < 90) return "danger";
	return "critical";
}
function isFeaturedModel(model) {
	const id = model.id.toLowerCase();
	return FEATURED_MODEL_IDS.some((featured) => id.includes(featured));
}
/** The registry entry an installed catalog model becomes (always a local, low-cost Ollama model). */
function catalogModelToCreate(model) {
	return {
		id: model.id,
		label: model.name,
		provider: "ollama",
		cost_tier: "low",
		max_tokens: 4096,
		context_window: model.context_length || 4096,
		is_active: true,
		description: model.description || `${model.name} (${model.quantization})`,
		size_bytes: model.size_bytes,
		ram_required_gb: model.ram_required_gb || null
	};
}
function isAlreadyRegisteredError(err) {
	const message = err instanceof Error ? err.message : "";
	return message.includes("already exists") || message.includes("duplicate");
}
export { CATALOG_SIZE_OPTIONS, CATALOG_SOURCES, COST_TIER_INFO, FEATURED_MODEL_IDS, PROVIDER_INFO, QUANT_INFO, SOURCE_INFO, catalogModelToCreate, formatBytes, formatCount, formatDate, formatTimeUntil, isAlreadyRegisteredError, isFeaturedModel, isLocalProvider, usageLevel };

//# sourceMappingURL=format.js.map