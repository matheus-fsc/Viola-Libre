const MIN_FREQUENCY = 26;
const MAX_FREQUENCY = 2000;
const YIN_THRESHOLD = 0.15;

export function midiToFrequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function frequencyToMidi(frequency: number): number {
  return 69 + 12 * Math.log2(frequency / 440);
}

/** Estima a fundamental de um sinal monofônico. Retorna Hz ou null sem altura confiável. */
export function detectPitch(samples: Float32Array, sampleRate: number): number | null {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0) return null;

  // A média de blocos reduz o custo da busca e atenua as frequências acima da faixa útil.
  const step = Math.max(1, Math.floor(sampleRate / 12000));
  const rate = sampleRate / step;
  const available = Math.floor(samples.length / step);
  const maxLag = Math.min(Math.ceil(rate / MIN_FREQUENCY), Math.floor((available - 1) / 2));
  const minLag = Math.max(2, Math.floor(rate / MAX_FREQUENCY));
  const length = Math.min(available, maxLag * 3);
  const windowSize = length - maxLag - 1;
  if (windowSize < maxLag || minLag >= maxLag) return null;

  const signal = new Float32Array(length);
  const start = samples.length - length * step;
  let sum = 0;
  let squares = 0;
  for (let i = 0; i < length; i++) {
    let value = 0;
    for (let j = 0; j < step; j++) value += samples[start + i * step + j];
    signal[i] = value /= step;
    if (i <= maxLag) continue;
    sum += value;
    squares += value * value;
  }
  const mean = sum / windowSize;
  if (!(squares / windowSize - mean * mean > 0.003 ** 2)) return null;

  // YIN compara a janela mais recente com cópias atrasadas e normaliza a diferença
  // pela média acumulada. O primeiro vale confiável corresponde ao período fundamental.
  const normalized = new Float64Array(maxLag + 2);
  const differences = new Float64Array(maxLag + 2);
  normalized[0] = 1;
  let cumulative = 0;
  for (let lag = 1; lag <= maxLag + 1; lag++) {
    let difference = 0;
    for (let i = maxLag + 1; i < length; i++) {
      const delta = signal[i] - signal[i - lag];
      difference += delta * delta;
    }
    differences[lag] = difference;
    cumulative += difference;
    normalized[lag] = cumulative > 0 ? difference * lag / cumulative : 1;

    const period = lag - 1;
    if (period < minLag) continue;

    const left = normalized[period - 1];
    const center = normalized[period];
    const right = normalized[lag];
    if (center < YIN_THRESHOLD && center < left && center <= right) {
      // A diferença bruta preserva a simetria do vale, principalmente em notas agudas.
      const slope = differences[period - 1] - differences[lag];
      const curvature = differences[period - 1] - 2 * differences[period] + differences[lag];
      const refinement = curvature > 0 ? Math.max(-1, Math.min(1, slope / (2 * curvature))) : 0;
      const frequency = sampleRate / refinePeriod(samples, (period + refinement) * step, step);
      return frequency >= MIN_FREQUENCY && frequency <= MAX_FREQUENCY ? frequency : null;
    }
  }
  return null;
}

/**
 * Refina o período na taxa original. A busca reduzida erra alguns cents nas notas agudas,
 * onde o período tem poucas amostras; aqui só os atrasos vizinhos são recalculados.
 */
function refinePeriod(samples: Float32Array, coarse: number, step: number): number {
  if (step === 1) return coarse;
  const low = Math.max(2, Math.floor(coarse - step));
  const high = Math.ceil(coarse + step);
  const windowSize = Math.min(samples.length - high - 1, Math.max(1024, high * 2));
  if (windowSize < high) return coarse;
  const end = samples.length;
  const difference = (lag: number) => {
    let total = 0;
    for (let i = end - windowSize; i < end; i++) {
      const delta = samples[i] - samples[i - lag];
      total += delta * delta;
    }
    return total;
  };
  const values = new Map<number, number>();
  const at = (lag: number) => {
    let value = values.get(lag);
    if (value === undefined) values.set(lag, value = difference(lag));
    return value;
  };
  let best = low;
  for (let lag = low + 1; lag <= high; lag++) if (at(lag) < at(best)) best = lag;
  if (best === low || best === high) return coarse;
  const left = at(best - 1);
  const center = at(best);
  const right = at(best + 1);
  const curvature = left - 2 * center + right;
  return curvature > 0 ? best + Math.max(-1, Math.min(1, (left - right) / (2 * curvature))) : best;
}
