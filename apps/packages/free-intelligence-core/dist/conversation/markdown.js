// src/conversation/markdown.ts
function etiqueta(m, o) {
	if (m.role === "user") return o.labels?.user ?? "Tú";
	if (m.role === "assistant") return o.labels?.assistant ?? "Asistente";
	return m.role;
}
/** El documento completo, listo para escribir a un archivo `.md`. */
function conversationToMarkdown(record, options = {}) {
	const partes = [`# ${record.title || "Conversación"}`, ""];
	const fecha = record.createdAt || record.updatedAt;
	if (fecha) partes.push(`*${new Date(fecha).toLocaleString()}*`, "");
	if (options.source) partes.push(`*${options.source}*`, "");
	for (const m of record.messages) {
		const contenido = (m.content ?? "").trim();
		if (!contenido) continue;
		partes.push(`## ${etiqueta(m, options)}`, "", contenido, "");
	}
	return `${partes.join("\n").trimEnd()}\n`;
}
/**
* Un nombre de archivo seguro derivado del título.
*
* Los títulos vienen del primer mensaje del usuario, así que traen de todo:
* `/`, `:`, saltos de línea, emoji. Un nombre sin sanear rompe la descarga en
* silencio o crea directorios que nadie pidió.
*/
function conversationFileName(record) {
	return `${(record.title || "conversacion").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 60).replace(/-+$/, "") || "conversacion"}.md`;
}
export { conversationFileName, conversationToMarkdown };

//# sourceMappingURL=markdown.js.map