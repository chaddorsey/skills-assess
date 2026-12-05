// Types for core.js (plain JavaScript, served as is from the simulation's bundle).

export declare const MODEL_HOST_PREFIX: string;
export declare const INTERACTIVES: readonly string[];
export declare const FOLLOW_ON_CHANGE: readonly string[];
export declare const FOLLOW_ACTION: readonly string[];
export declare const FOLLOW_TEXT_OFF: string;
export declare const FOLLOW_TEXT_ON: string;
export declare const SET_ORDER: readonly string[];

export interface LabSlider {
  readonly id: string;
  readonly title: string;
  readonly min: number;
  readonly max: number;
  readonly steps: number;
  readonly property: string;
  readonly labelId?: string;
}
export interface LabPulldown {
  readonly id: string;
  readonly label: string;
  readonly labelOn: string;
  readonly property: string;
  readonly options: readonly { readonly text: string; readonly value: string }[];
}
export interface LabInteractive {
  readonly title: string;
  readonly modelUrl: string;
  readonly aspectRatio: number;
  readonly modelAspectRatio: number;
  readonly controlButtons: string;
  readonly initial: {
    readonly template: string;
    readonly rainProbability: number;
    readonly evapProbability: number;
    readonly controls: { readonly [k: string]: boolean };
  };
  readonly follow: { readonly id: string; readonly text: string; readonly width: string };
  readonly rain: LabSlider;
  readonly pulldown: LabPulldown | null;
  readonly rows: readonly (readonly string[])[];
  readonly boundProperties: readonly string[];
  readonly reloadOnTemplateChange: boolean;
}
export interface SliderDrag {
  readonly startVal: number;
  readonly minVal: number;
  readonly maxVal: number;
  readonly endVal: number;
  readonly time: number;
}

export declare function localModelUrl(url: unknown): string;
export declare function readInteractive(def: unknown): LabInteractive;
export declare function alignSlider(value: number, min: number, max: number, steps: number): number;
export declare function propertiesPayload(bound: readonly string[], values: { readonly [k: string]: unknown }): { [k: string]: unknown };
export declare function sliderPayload(slider: LabSlider, drag: SliderDrag): { [k: string]: unknown };
export declare function pulldownPayload(pulldown: LabPulldown, option: { readonly text: string; readonly value: string }): { [k: string]: unknown };
export declare function buttonPayload(id: string, label: string): { id: string; label: string };
