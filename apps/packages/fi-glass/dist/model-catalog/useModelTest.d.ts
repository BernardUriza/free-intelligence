import { LLMModel, ModelCatalogStore, ModelTestResult } from "./types.js";
export interface ModelTestStage {
  title: string;
  text: string;
  /** Milliseconds after the test starts at which this stage is shown. */
  delay: number;
}
export declare function modelTestStages(model: LLMModel): [ModelTestStage, ...ModelTestStage[]];
export interface ModelTestState {
  model: LLMModel | null;
  running: boolean;
  stage: ModelTestStage | null;
  result: ModelTestResult | null;
  error: string | null;
  run: (model: LLMModel) => Promise<void>;
  close: () => void;
}
export declare function useModelTest(store: Pick<ModelCatalogStore, 'testModel'>): ModelTestState;