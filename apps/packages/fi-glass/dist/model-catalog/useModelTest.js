"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { isLocalProvider } from "./format.js";
import { errorMessage } from "./types.js";
import { useLatestRef } from "../shell/useLatestRef.js";
// src/model-catalog/useModelTest.ts
function modelTestStages(model) {
	if (isLocalProvider(model.provider)) return [
		{
			title: `Probando ${model.label}...`,
			text: "Iniciando conexión con Ollama",
			delay: 0
		},
		{
			title: "Cargando modelo en memoria...",
			text: "Los modelos locales requieren cargarse en RAM",
			delay: 3e3
		},
		{
			title: "Generando respuesta...",
			text: "Esto puede tardar varios minutos para modelos grandes",
			delay: 15e3
		},
		{
			title: "Procesando...",
			text: "El modelo está respondiendo a la consulta",
			delay: 6e4
		},
		{
			title: "Casi listo...",
			text: "Finalizando generación de respuesta",
			delay: 18e4
		}
	];
	return [{
		title: `Probando ${model.label}...`,
		text: "Conectando con la API",
		delay: 0
	}, {
		title: "Generando respuesta...",
		text: "El modelo está procesando la consulta",
		delay: 3e3
	}];
}
function useModelTest(store) {
	const storeRef = useLatestRef(store);
	const timers = useRef([]);
	const runId = useRef(0);
	const [model, setModel] = useState(null);
	const [running, setRunning] = useState(false);
	const [stage, setStage] = useState(null);
	const [result, setResult] = useState(null);
	const [error, setError] = useState(null);
	const clearTimers = useCallback(() => {
		timers.current.forEach(clearTimeout);
		timers.current = [];
	}, []);
	useEffect(() => clearTimers, [clearTimers]);
	return {
		model,
		running,
		stage,
		result,
		error,
		run: useCallback(async (next) => {
			clearTimers();
			const id = ++runId.current;
			const stages = modelTestStages(next);
			setModel(next);
			setResult(null);
			setError(null);
			setRunning(true);
			setStage(stages[0]);
			timers.current = stages.slice(1).map((s) => setTimeout(() => setStage(s), s.delay));
			try {
				const outcome = await storeRef.current.testModel(next.id);
				if (id === runId.current) setResult(outcome);
			} catch (err) {
				if (id === runId.current) setError(errorMessage(err, "Error al probar el modelo"));
			} finally {
				if (id === runId.current) {
					clearTimers();
					setRunning(false);
					setStage(null);
				}
			}
		}, [clearTimers, storeRef]),
		close: useCallback(() => {
			runId.current += 1;
			clearTimers();
			setModel(null);
			setRunning(false);
			setStage(null);
			setResult(null);
			setError(null);
		}, [clearTimers])
	};
}
export { modelTestStages, useModelTest };

//# sourceMappingURL=useModelTest.js.map