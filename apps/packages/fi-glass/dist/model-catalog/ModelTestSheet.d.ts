import { ModelTestState } from "./useModelTest.js";
export type ModelTestSheetProps = Pick<ModelTestState, 'model' | 'running' | 'stage' | 'result' | 'error' | 'close'>;
export declare function ModelTestSheet({ model, running, stage, result, error, close }: ModelTestSheetProps): import("react").JSX.Element | null;