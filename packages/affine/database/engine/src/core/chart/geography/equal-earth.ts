/**
 * Spherical Equal Earth on a unit sphere (Šavrič, Patterson & Jenny, 2018,
 * doi:10.1080/13658816.2018.1504949). The ordinate increases downwards for
 * ECharts custom projections. The source and scatter data stay in degrees.
 */
type Pair = [number, number];
const RAD = Math.PI / 180;
const SCALE = Math.sqrt(3) / 2;
const LIMIT = Math.asin(SCALE);
const A = 1.340264;
const B = -0.081106;
const C = 0.000893;
const D = 0.003796;
const ITERATIONS = 12;
const TOLERANCE = 1e-13;

function ordinate(theta: number) {
  const t = theta * theta;
  return theta * (A + t * B + t ** 3 * (C + D * t));
}

function slope(theta: number) {
  const t = theta * theta;
  return A + 3 * B * t + t ** 3 * (7 * C + 9 * D * t);
}

function parallel(theta: number) {
  return Math.cos(theta) / (SCALE * slope(theta));
}

export const equalEarth = {
  project([longitude, latitude]: Pair): Pair {
    const theta = Math.asin(SCALE * Math.sin(latitude * RAD));
    return [longitude * RAD * parallel(theta), -ordinate(theta)];
  },

  unproject([x, y]: Pair): Pair {
    // At the poles and outside the globe a pointer may be beyond the
    // polynomial's physical domain. Keep the inverse finite at the edge.
    const north = Math.max(-ordinate(LIMIT), Math.min(ordinate(LIMIT), -y));
    let theta = north / A;
    for (let i = 0; i < ITERATIONS; i++) {
      const error = (ordinate(theta) - north) / slope(theta);
      theta -= error;
      if (Math.abs(error) < TOLERANCE) break;
    }
    const sine = Math.max(-1, Math.min(1, Math.sin(theta) / SCALE));
    return [x / parallel(theta) / RAD, Math.asin(sine) / RAD];
  },
};
