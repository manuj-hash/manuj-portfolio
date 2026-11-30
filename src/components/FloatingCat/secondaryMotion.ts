/**
 * Tiny spring chains for secondary motion (tail, scarf ends).
 * Every segment is a damped spring chasing its own target angle, so later
 * segments lag behind earlier ones: that lag is the follow-through that makes
 * the tail and fabric feel soft instead of rigid.
 */
export interface Chain {
  a: number[]; // current local angle (deg)
  v: number[]; // angular velocity (deg/s)
}

export const makeChain = (n: number, rest: number[]): Chain => ({
  a: rest.slice(0, n),
  v: new Array(n).fill(0),
});

export function stepChain(ch: Chain, targets: number[], k: number[], d: number[], dt: number) {
  for (let i = 0; i < ch.a.length; i++) {
    const f = -k[i] * (ch.a[i] - targets[i]) - d[i] * ch.v[i];
    ch.v[i] += f * dt;
    ch.a[i] += ch.v[i] * dt;
  }
}
