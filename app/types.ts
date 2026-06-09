export interface DiatomiteParams {
  pressure: number;    // 地圧 0–1 (warp intensity)
  heat: number;        // 地熱 0–1 (flow fiber complexity)
  density: number;     // 堆積密度 0–1 (line count)
  seed: number;        // ランダムシード integer 0–9999
}

export const DEFAULT_PARAMS: DiatomiteParams = {
  pressure: 0.5,
  heat: 0.5,
  density: 0.6,
  seed: 1,
};
